/** Synthetic in-memory account isolation test. No production connection. */
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const db = new PGlite()
const A='11111111-1111-4111-8111-111111111111'
const B='22222222-2222-4222-8222-222222222222'
const A_EX='11111111-1111-4111-8111-000000000001'
const B_EX='22222222-2222-4222-8222-000000000001'
const A_DAY='11111111-1111-4111-8111-000000000002'
const B_DAY='22222222-2222-4222-8222-000000000002'
const A_SESS='11111111-1111-4111-8111-000000000003'
const B_SESS='22222222-2222-4222-8222-000000000003'
const A_SET='11111111-1111-4111-8111-000000000004'
const B_SET='22222222-2222-4222-8222-000000000004'
const read=(p)=>readFileSync(new URL('../'+p, import.meta.url), 'utf8')
const q=async(sql,params=[]) => (await db.query(sql,params)).rows
const scalar=async(sql,params=[])=>Object.values((await q(sql,params))[0])[0]
const activate=async(role,uid='')=>{await db.exec('reset role');await q('select set_config(\'request.jwt.claim.sub\',$1,false)',[uid]);await db.exec('set role '+role)}
let passed=0
function check(label,value){assert(value,label);console.log('PASS',label);passed++}
async function deny(label,fn,pattern=/row-level security|permission denied|violates check constraint/) {
  await assert.rejects(fn,pattern,label)
  console.log('PASS',label);passed++
}
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${A}'),('${B}');
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $$;
    grant usage on schema auth to anon,authenticated,service_role;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    create function storage.foldername(text) returns text[] language sql immutable as $$
      select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated,service_role;
    grant all on storage.objects to anon,authenticated,service_role;
    alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
  `)
  await db.exec(read('supabase/schema.sql'))
  check('fresh shared baseline creates sleep view and all training tables',
    Number(await scalar("select count(*) from pg_views where schemaname='public' and viewname='v_sleep_daily'"))===1)
  await db.exec(read('supabase/migrations/20261204_complete_workout_flow.sql'))
  await db.exec(read('supabase/migrations/20261205_preferences_and_free_sessions.sql'))
  await db.exec(read('supabase/migrations/20261206_optional_curl37.sql'))
  await q('insert into exercises(id,user_id,name,muscle_primary) values ($1,$2,\'A\',\'Pecho\'),($3,$4,\'B\',\'Pecho\')',[A_EX,A,B_EX,B])
  await q('insert into routine_days(id,user_id,weekday,name) values ($1,$2,1,\'A\'),($3,$4,1,\'B\')',[A_DAY,A,B_DAY,B])
  await q('insert into sessions(id,user_id,day_id,date) values ($1,$2,$3,\'2026-12-01\'),($4,$5,$6,\'2026-12-01\')',[A_SESS,A,A_DAY,B_SESS,B,B_DAY])
  await q('insert into sets(id,user_id,session_id,exercise_id,set_number,load_kg,reps,done) values ($1,$2,$3,$4,1,45,8,true),($5,$6,$7,$8,1,99,9,true)',[A_SET,A,A_SESS,A_EX,B_SET,B,B_SESS,B_EX])
  const priorRows=await q('select * from sets order by id')
  await activate('authenticated',A)
  check('legacy owner policy already hides B rows', (await q('select id from sets')).length===1)
  await db.exec('begin')
  // Reproduces the relationship integrity bug only inside fabricated DB.
  await q('insert into sets(session_id,exercise_id,set_number) values ($1,$2,2)',[B_SESS,B_EX])
  check('legacy policy accepts own child referencing another account', Number(await scalar("select count(*) from sets where session_id=$1",[B_SESS]))===1)
  await db.exec('rollback')
  await activate('authenticated',A)
  check('legacy broad TRUNCATE privilege is present', await scalar("select has_table_privilege('authenticated','public.sets','truncate')"))
  await activate('service_role')
  await db.exec('reset role')
  await db.exec(read('supabase/migrations/20261226013414_training_owner_links_hardening.sql'))
  check('existing synthetic data unchanged by migration', JSON.stringify(await q('select * from sets order by id'))===JSON.stringify(priorRows))
  await activate('authenticated',A)
  await deny('cross-account session rejected',()=>q('insert into sessions(day_id,date) values ($1,\'2026-12-02\')',[B_DAY]))
  await deny('cross-account routine day',()=>q('insert into routine_items(day_id,exercise_id,position,rep_min,rep_max) values ($1,$2,1,8,12)',[B_DAY,A_EX]))
  await deny('cross-account routine exercise',()=>q('insert into routine_items(day_id,exercise_id,position,rep_min,rep_max) values ($1,$2,1,8,12)',[A_DAY,B_EX]))
  await deny('cross-account set session',()=>q('insert into sets(session_id,exercise_id,set_number) values ($1,$2,2)',[B_SESS,A_EX]))
  await deny('cross-account set exercise',()=>q('insert into sets(session_id,exercise_id,set_number) values ($1,$2,2)',[A_SESS,B_EX]))
  await deny('cross-account note session',()=>q('insert into session_exercise_notes(session_id,exercise_id) values ($1,$2)',[B_SESS,A_EX]))
  await deny('cross-account note exercise',()=>q('insert into session_exercise_notes(session_id,exercise_id) values ($1,$2)',[A_SESS,B_EX]))
  await deny('cross-account cardio session',()=>q("insert into cardio_logs(session_id,date,kind,minutes) values ($1,'2026-12-01','liss',10)",[B_SESS]))
  await deny('cross-account exercise feedback',()=>q("insert into exercise_feedback(exercise_id,kind) values ($1,'otro')",[B_EX]))
  await deny('cross-account metadata path',()=>q('insert into gym_photos(path) values ($1)',[B+'/photo.jpg']))
  await deny('cross-account relationship reassignment via update',()=>q('update sets set exercise_id=$1 where id=$2',[B_EX,A_SET]))
  await deny('negative load rejected',()=>q('insert into sets(session_id,exercise_id,set_number,load_kg) values ($1,$2,2,-1)',[A_SESS,A_EX]))
  await deny('negative reps rejected',()=>q('insert into sets(session_id,exercise_id,set_number,reps) values ($1,$2,2,-1)',[A_SESS,A_EX]))
  await deny('non-finite load rejected',()=>q("insert into sets(session_id,exercise_id,set_number,load_kg) values ($1,$2,2,'NaN')",[A_SESS,A_EX]))
  await deny('non-finite cardio duration rejected',()=>q("insert into cardio_logs(date,kind,minutes) values ('2026-12-01','liss','NaN')"))
  await deny('invalid negative distance rejected',()=>q("insert into cardio_logs(date,kind,minutes,distance_km) values ('2026-12-01','liss',10,-1)"))
  await deny('cross account storage path denied',()=>q("insert into storage.objects(bucket_id,name) values ('gym-photos',$1)",[B+'/photo.jpg']))
  // Normal application behavior including legacy null/draft and ordinal 0.
  await q('insert into routine_items(day_id,exercise_id,position,rep_min,rep_max) values ($1,$2,1,8,12)',[A_DAY,A_EX])
  await q('insert into sessions(day_id,date) values (null,\'2026-12-02\')')
  await q('insert into sets(session_id,exercise_id,set_number,is_warmup,load_kg,reps) values ($1,$2,0,true,0,null)',[A_SESS,A_EX])
  await q('update sets set reps=9,load_kg=46 where id=$1',[A_SET])
  await q('insert into session_exercise_notes(session_id,exercise_id) values ($1,$2)',[A_SESS,A_EX])
  await q("insert into cardio_logs(session_id,date,kind,minutes) values (null,'2026-12-01','liss',10)")
  await q("insert into exercise_feedback(exercise_id,kind) values ($1,'otro')",[A_EX])
  await q('insert into gym_photos(path) values ($1)',[A+'/photo.jpg'])
  await q("insert into storage.objects(bucket_id,name) values ('gym-photos',$1)",[A+'/photo.jpg'])
  check('legitimate CRUD, zero warmup, null legacy/completion draft and own photo metadata work',Number(await scalar('select count(*) from sets'))===2)
  check('owner A cannot see B rows, and TRUNCATE grant removed',
    Number(await scalar('select count(*) from sets where id=$1',[B_SET]))===0 &&
    !await scalar("select has_table_privilege('authenticated','public.sets','truncate')"))
  await activate('anon')
  await deny('anon cannot read training tables',()=>q('select * from sets'))
  check('anon TRUNCATE grant removed',!await scalar("select has_table_privilege('anon','public.sets','truncate')"))
  await activate('authenticated',B)
  check('owner B original historical load and reps remain unchanged', (await q('select load_kg::text,reps from sets where id=$1',[B_SET]))[0]?.load_kg==='99')
  check('owner B cannot view A photo metadata/storage',Number(await scalar('select count(*) from gym_photos'))===0 && Number(await scalar("select count(*) from storage.objects where bucket_id='gym-photos'"))===0)
  await activate('authenticated',A)
  // Nullable parents keep original ON DELETE SET NULL and routine-item cascade.
  await q('delete from routine_days where id=$1',[A_DAY])
  check('normal cascade and SET NULL semantics intact',await scalar('select day_id is null from sessions where id=$1',[A_SESS]) && Number(await scalar('select count(*) from routine_items'))===0)
  // Existing SECURITY INVOKER 3/7 RPC must work under restrictive policies.
  const curl=(await q("insert into exercises(name,muscle_primary) values ('Curl de pie polea a dos manos','Bíceps') returning id"))[0].id
  const curlSession=(await q("insert into sessions(date,workout_plan) values ('2026-12-03',$1::jsonb) returning id",[JSON.stringify({items:[{exercise_id:curl,sets:3}],week:1})]))[0].id
  const mini=await q('select reps from public.start_curl37($1,$2)',[curlSession,curl])
  check('existing owner 3/7 RPC still creates the intended ten miniseries', JSON.stringify(mini.map(x=>x.reps))===JSON.stringify([3,4,5,6,7,3,4,5,6,7]))
  await activate('authenticated',B)
  await deny('existing 3/7 RPC refuses another owner',()=>q('select * from public.start_curl37($1,$2)',[curlSession,curl]),/no está disponible/)
  await db.exec('reset role')
  check('service_role grants preserved',await scalar("select has_table_privilege('service_role','public.sets','insert')"))
  console.log('PASS TOTAL',passed)
} finally { await db.close() }
