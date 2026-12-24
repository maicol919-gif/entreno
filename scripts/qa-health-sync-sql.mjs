// In-memory PGlite test creates fabricated UUIDs, health counts and dates. Never connects to production.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
const A='11111111-1111-4111-8111-111111111111', B='22222222-2222-4222-8222-222222222222';
const H='a'.repeat(64), H2='b'.repeat(64), H3='c'.repeat(64);
const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
const scalar=async(sql,params=[]) => Object.values((await q(sql,params))[0])[0];
await db.exec(`
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${A}'),('${B}');
create function auth.uid() returns uuid language sql stable as $$
select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
create table public.health_daily_metrics(
 user_id uuid not null references auth.users,
 day date not null, metric text not null, source text not null, value double precision not null, updated_at timestamptz not null default now(), primary key(user_id,day,metric,source));
alter table public.health_daily_metrics enable row level security;
revoke all on public.health_daily_metrics from public,anon,authenticated,service_role;
grant select,insert,update,delete on public.health_daily_metrics to authenticated;
create policy own on public.health_daily_metrics for all to authenticated using (auth.uid()=user_id) with check(auth.uid()=user_id);
`);
await db.exec(readFileSync(new URL('../supabase/migrations/20261224012210_health_sync_owner_write_only_revocable.sql',import.meta.url),'utf8'));
await db.exec(readFileSync(new URL('../supabase/migrations/20261224013439_health_sync_attempt_status.sql',import.meta.url),'utf8'));
const activate=async(role,uid='')=>{await db.exec('reset role');await q('select set_config(\'request.jwt.claim.sub\',$1,false)',[uid]);await db.exec('set role '+role)};
const issue=async(h,m)=>scalar('select public.issue_health_sync_credential($1,$2)',[h,m]);
const list=async()=>scalar('select public.list_health_sync_credentials()');
const revoke=async(id)=>scalar('select public.revoke_health_sync_credential($1)',[id]);
const ingest=async(h,p)=>scalar('select public.ingest_health_sync($1,$2)',[h,JSON.stringify(p)]);
const date=await scalar("select (((now() at time zone 'Europe/Madrid')::date)-1)::text");
const payload={version:1,days:[{day:date,metrics:{steps:123}}]};
const cooldown=async(h)=>{await db.exec('reset role');await q("update health_sync_private.credentials set last_attempt_at=now()-interval '31 seconds' where token_hash=$1",[h]);await activate('service_role')};
let total=0;
function check(name, condition){assert(condition,name);total++;console.log('PASS',name)}
async function deny(name,f){await assert.rejects(f,/permission denied|Authentication required|Invalid credential request/);total++;console.log('PASS',name)}
await activate('anon');await deny('anon no issue',()=>issue(H,['steps']));await deny('anon no ingest',()=>ingest(H,payload));
await activate('authenticated',A);
await deny('invalid scope',()=>issue(H,['unknown']));
await deny('duplicate scope',()=>issue(H,['steps','steps']));
const c=await issue(H,['steps','sleep_minutes']);
check('issue owner metadata',c.id && c.metrics.length===2 && !('token_hash' in c) && !('user_id' in c));
check('own list', (await list()).length===1 && (await list())[0].id===c.id);
await deny('authenticated cannot ingest',()=>ingest(H,payload));
await deny('authenticated no private credentials select',()=>q('select * from health_sync_private.credentials'));
await activate('authenticated',B);check('owner B cannot view', (await list()).length===0);check('owner B cannot revoke', await revoke(c.id)===false);
await activate('service_role');check('bad token', (await ingest(H2,payload)).status===401);
await deny('service no direct health reads',()=>q('select * from public.health_daily_metrics'));await deny('service no management',()=>list());
check('success with scope', (await ingest(H,payload)).status===200);
check('rate 30s', (await ingest(H,payload)).status===429);
await db.exec('reset role');let rows=await q('select user_id,day::text,metric,value,source,updated_at::text from public.health_daily_metrics');
check('owner bound and stable source',rows.length===1 && rows[0].user_id===A && rows[0].source==='apple_health_shortcut' && rows[0].value===123);const timestamp=rows[0].updated_at;
await cooldown(H);
check('idempotent retry', (await ingest(H,payload)).status===200);await db.exec('reset role');check('retry timestamp same',(await scalar('select updated_at::text from public.health_daily_metrics'))===timestamp);
await cooldown(H);
check('reject out of scope, atomic', (await ingest(H,{version:1,days:[{day:date,metrics:{steps:999,workout_count:1}}]})).status===400);await db.exec('reset role');check('no partial write', (await scalar('select value from public.health_daily_metrics'))===123);
await activate('authenticated',A);const afterError=(await list())[0];check('own attempt metadata records failed authorized attempt without revealing payload or hash',Date.parse(afterError.last_attempt_at)>=Date.parse(afterError.last_used_at)&&!('token_hash' in afterError)&&!('user_id' in afterError));await activate('authenticated',B);check('owner B cannot view attempt metadata',(await list()).length===0);
await cooldown(H);check('reject injected owner',(await ingest(H,{...payload,user_id:B})).status===400);
await cooldown(H);check('reject duplicated day',(await ingest(H,{version:1,days:[payload.days[0],payload.days[0]]})).status===400);
await cooldown(H);check('reject invalid number',(await ingest(H,{version:1,days:[{day:date,metrics:{steps:-1}}]})).status===400);
await cooldown(H);check('reject nonexistent date',(await ingest(H,{version:1,days:[{day:'2026-02-31',metrics:{steps:1}}]})).status===400);
await cooldown(H);check('reject unknown text numeric',(await ingest(H,{version:1,days:[{day:date,metrics:{steps:'123'}}]})).status===400);
await cooldown(H);check('reject empty data',(await ingest(H,{version:1,days:[{day:date,metrics:{}}]})).status===400);
await db.exec('reset role');await q("update health_sync_private.credentials set attempt_count=20,last_attempt_at=now()-interval '31 seconds' where token_hash=$1",[H]);await activate('service_role');check('daily rate', (await ingest(H,payload)).status===429);
await activate('authenticated',A);const next=await issue(H2,['steps']);check('rotating revokes old', (await list()).find(x=>x.id===c.id).revoked_at!==null);
await activate('service_role');check('rotated bearer unusable',(await ingest(H,payload)).status===401);check('new bearer works',(await ingest(H2,payload)).status===200);
await activate('authenticated',A);check('revoke own', await revoke(next.id));check('revocation idempotent', await revoke(next.id));await activate('service_role');check('revoked bearer blocked',(await ingest(H2,payload)).status===401);
await activate('authenticated',B);const b=await issue(H3,['steps']);await db.exec('reset role');await q("update health_sync_private.credentials set expires_at=now()-interval '1 second' where id=$1",[b.id]);await activate('service_role');check('expired bearer blocked',(await ingest(H3,payload)).status===401);
await activate('authenticated',B);check('health row invisible to B',(await q('select * from public.health_daily_metrics')).length===0);
await activate('authenticated',A);check('A data intact',(await q('select * from public.health_daily_metrics')).length===1);
console.log('PASS TOTAL',total);await db.close();
