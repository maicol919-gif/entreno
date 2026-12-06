const assert=require('node:assert/strict');
const read=(p)=>require('node:fs').readFileSync(p,'utf8');
const {PGlite}=require(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const migration='supabase/migrations/20261206_optional_curl37.sql';
const userA='00000000-0000-4000-8000-000000000001', userB='00000000-0000-4000-8000-000000000002', session='00000000-0000-4000-8000-000000000003', curl='00000000-0000-4000-8000-000000000004', other='00000000-0000-4000-8000-000000000005';
(async()=>{
 const db=new PGlite();
 try {
 await db.exec(`create schema auth; create role anon; create role authenticated;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('application_name',true),'')::uuid $$;
 create table public.exercises(id uuid primary key,user_id uuid not null,name text not null);
 create table public.sessions(id uuid primary key,user_id uuid not null,status text not null,workout_plan jsonb);
 create table public.sets(id uuid primary key default gen_random_uuid(), user_id uuid not null,session_id uuid not null,exercise_id uuid not null,set_number int not null,reps int,load_kg numeric,rir int,is_warmup boolean not null default false,done boolean not null default false);
 grant usage on schema auth to authenticated; grant select,insert,delete,update on all tables in schema public to authenticated;
 do $ddl$ declare tbl text; begin foreach tbl in array array['exercises','sessions','sets'] loop
 execute format('alter table public.%I enable row level security',tbl);
 execute format('create policy own_rows on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',tbl);
 end loop; end $ddl$;`);
 await db.exec(read(migration));
 await db.query('insert into exercises values ($1,$2,$3),($4,$2,$5)',[curl,userA,'Curl de pie polea a dos manos',other,'Press banca']);
 await db.query("insert into sessions values ($1,$2,'in_progress',$3)",[session,userA,{items:[{exercise_id:curl,sets:3},{exercise_id:other,sets:4}],week:2}]);
 await db.query("insert into sets(user_id,session_id,exercise_id,set_number,reps,is_warmup,done) values ($1,$2,$3,1,10,false,false),($1,$2,$3,0,6,true,true),($1,$2,$4,1,8,false,true)",[userA,session,curl,other]);
 const start=(exercise=curl)=>db.query('select * from start_curl37($1,$2)',[session,exercise]);
 const role=(r,user)=>db.exec(`reset role; set application_name='${user||''}'; set role ${r};`);
 await role('anon',null);await assert.rejects(start(),/permission denied/);
 await role('authenticated',userB);await assert.rejects(start(),/no está disponible/);
 await role('authenticated',userA);await assert.rejects(start(other),/no está disponible/);
 await db.query('update sets set done=true where exercise_id=$1 and not is_warmup',[curl]);await assert.rejects(start(),/Ya hay series hechas/);
 await db.query('update sets set done=false where exercise_id=$1 and not is_warmup',[curl]);
 const rows=(await start()).rows;assert.deepEqual(rows.map(r=>r.reps),[3,4,5,6,7,3,4,5,6,7]);
 const plan=(await db.query('select workout_plan from sessions where id=$1',[session])).rows[0].workout_plan;
 assert.equal(plan.curl37ExerciseId,curl);assert.deepEqual(plan.items.map(i=>i.sets),[10,4]);assert.equal(plan.week,2);
 await db.query('update sets set done=true,load_kg=12.5 where id=$1',[rows[0].id]);
 const again=(await start()).rows;assert.deepEqual(again.map(r=>r.id),rows.map(r=>r.id));assert.equal(again[0].done,true);assert.equal(Number(again[0].load_kg),12.5);
 assert.equal((await db.query('select count(*) from sets where is_warmup or exercise_id=$1',[other])).rows[0].count,2);
 await db.query("update sessions set status='done' where id=$1",[session]);await assert.rejects(start(),/no está disponible/);
 console.log('PASS: migration, access, transaction, other exercise/warmup preservation, retry and closed guard.');
 } finally {await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
