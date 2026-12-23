-- Isolated, opt-in Apple Health summaries. Does not read/write the training history.
begin;
create table if not exists public.health_daily_metrics (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  metric text not null check (metric in ('step_count','active_energy','heart_rate','resting_heart_rate','heart_rate_variability','sleep_analysis')),
  source text not null check (length(source) between 1 and 150),
  value numeric not null check (value >= 0 and value <= 10000000),
  unit text not null,
  updated_at timestamptz not null default now(),
  primary key(user_id, day, metric, source)
);
create table if not exists public.health_imported_workouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null check(length(external_id) between 1 and 120),
  name text not null check(length(name) between 1 and 150),
  started_at timestamptz not null,
  finished_at timestamptz not null check(finished_at >= started_at),
  duration_seconds numeric not null check(duration_seconds between 0 and 604800),
  source text not null,
  updated_at timestamptz not null default now(),
  primary key(user_id, external_id)
);
create index if not exists health_workouts_recent on public.health_imported_workouts(user_id, started_at desc);
create table if not exists public.health_link_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token_hash bytea unique not null,
  created_at timestamptz not null default now(),
  last_sync_at timestamptz
);
alter table public.health_daily_metrics enable row level security;
alter table public.health_imported_workouts enable row level security;
alter table public.health_link_keys enable row level security;
revoke all on public.health_daily_metrics, public.health_imported_workouts, public.health_link_keys from public, anon, authenticated;
grant select, delete on public.health_daily_metrics, public.health_imported_workouts to authenticated;
create policy health_metrics_read_own on public.health_daily_metrics for select to authenticated using (user_id = (select auth.uid()));
create policy health_metrics_delete_own on public.health_daily_metrics for delete to authenticated using (user_id = (select auth.uid()));
create policy health_workouts_read_own on public.health_imported_workouts for select to authenticated using (user_id = (select auth.uid()));
create policy health_workouts_delete_own on public.health_imported_workouts for delete to authenticated using (user_id = (select auth.uid()));

-- Only selected fields; no raw payload, locations, routes, medicines or other clinical records are retained.
create or replace function public.health_store_export(owner_id uuid, payload jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  m jsonb;
  p jsonb;
  w jsonb;
  metric_name text;
  src text;
  u text;
  v numeric;
  d date;
  updated_count integer := 0;
  started timestamptz;
  ended timestamptz;
begin
  if owner_id is null or payload is null or jsonb_typeof(payload->'data') is distinct from 'object'
    or octet_length(payload::text) > 2000000 then
    raise exception 'Invalid health export';
  end if;
  if (payload->'data' ? 'metrics') and jsonb_typeof(payload->'data'->'metrics') <> 'array' then
    raise exception 'Invalid metrics';
  end if;
  if (payload->'data' ? 'workouts') and jsonb_typeof(payload->'data'->'workouts') <> 'array' then
    raise exception 'Invalid workouts';
  end if;
  for m in select value from jsonb_array_elements(coalesce(payload->'data'->'metrics','[]'::jsonb)) loop
    metric_name := m->>'name';
    if metric_name in ('heart_rate_variability_sdnn','heart_rate_variability_sdnn_ms') then metric_name := 'heart_rate_variability'; end if;
    if metric_name is null or metric_name not in ('step_count','active_energy','heart_rate','resting_heart_rate','heart_rate_variability','sleep_analysis') then continue; end if;
    if jsonb_typeof(m->'data') is distinct from 'array' then continue; end if;
    u := m->>'units';
    if not coalesce(case metric_name
      when 'step_count' then u = 'count'
      when 'active_energy' then u = 'kcal'
      when 'sleep_analysis' then u in ('hr','h')
      when 'heart_rate_variability' then u = 'ms'
      else u = 'count/min' end, false) then continue; end if;
    for p in select value from jsonb_array_elements(m->'data') loop
      -- Only full-day summaries, not arbitrary samples that would overwrite a day's totals.
      if coalesce(p->>'date','') !~ '^\d{4}-\d{2}-\d{2}[ T]00:00:00([ .Z+-]|$)' then
        raise exception 'Configure daily health metric summaries (JSON v2)';
      end if;
      d := left(p->>'date',10)::date;
      if d < date '2000-01-01' or d > current_date + 1 then continue; end if;
      v := case metric_name
        when 'heart_rate' then case when jsonb_typeof(p->'Avg')='number' then (p->>'Avg')::numeric end
        when 'sleep_analysis' then case when jsonb_typeof(p->'totalSleep')='number' then (p->>'totalSleep')::numeric end
        else case when jsonb_typeof(p->'qty')='number' then (p->>'qty')::numeric end end;
      if v is null or v < 0 or v > 10000000
        or (metric_name = 'sleep_analysis' and v > 24) then continue; end if;
      src := left(coalesce(nullif(p->>'source',''),'Apple Salud'),150);
      insert into public.health_daily_metrics(user_id,day,metric,source,value,unit)
      values(owner_id,d,metric_name,src,v,u)
      on conflict (user_id,day,metric,source) do update set value=excluded.value,unit=excluded.unit,updated_at=now();
      updated_count := updated_count + 1;
    end loop;
  end loop;
  for w in select value from jsonb_array_elements(coalesce(payload->'data'->'workouts','[]'::jsonb)) loop
    if coalesce(length(w->>'id'),0) not between 1 and 120
      or coalesce(length(w->>'name'),0) not between 1 and 150
      or coalesce(w->>'start','') !~ '^\d{4}-\d{2}-\d{2}[ T]'
      or coalesce(w->>'end','') !~ '^\d{4}-\d{2}-\d{2}[ T]'
      or jsonb_typeof(w->'duration') is distinct from 'number' then continue; end if;
    started := (w->>'start')::timestamptz;
    ended := (w->>'end')::timestamptz;
    v := (w->>'duration')::numeric;
    if ended < started or v < 0 or v > 604800 or started > now() + interval '1 day' then continue; end if;
    src := left(coalesce(nullif(w->'source'->>'name',''),'Apple Salud'),150);
    insert into public.health_imported_workouts(user_id,external_id,name,started_at,finished_at,duration_seconds,source)
    values(owner_id,w->>'id',w->>'name',started,ended,v,src)
    on conflict (user_id,external_id) do update set name=excluded.name, started_at=excluded.started_at, finished_at=excluded.finished_at,
      duration_seconds=excluded.duration_seconds,source=excluded.source,updated_at=now();
    updated_count := updated_count + 1;
  end loop;
  return updated_count;
end $$;
revoke all on function public.health_store_export(uuid,jsonb) from public, anon, authenticated;

-- Generate a scoped, revocable random credential (~244 bits); retain only its digest.
create or replace function public.health_create_link()
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); token text;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','');
  insert into public.health_link_keys(user_id,token_hash) values(uid,sha256(convert_to(token,'UTF8')))
  on conflict(user_id) do update set token_hash=excluded.token_hash,created_at=now(),last_sync_at=null;
  return token;
end $$;
create or replace function public.health_link_status()
returns jsonb language sql security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('linked',true,'lastSync',last_sync_at,'createdAt',created_at)
    from public.health_link_keys where user_id=auth.uid()),jsonb_build_object('linked',false));
$$;
create or replace function public.health_revoke_link()
returns void language sql security definer set search_path = '' as $$
  delete from public.health_link_keys where user_id=auth.uid();
$$;
create or replace function public.health_import_export(payload jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return public.health_store_export(auth.uid(),payload);
end $$;

-- PostgREST accepts a raw JSON body via the single unnamed argument.
-- The public key alone grants no write access; the scoped header is mandatory.
create or replace function public.health_ingest(jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare token text; uid uuid; n integer;
begin
  token := nullif(current_setting('request.headers',true),'')::jsonb->>'x-entreno-health-token';
  if token is null or token !~ '^[a-f0-9]{64}$' then raise sqlstate '28000' using message='Invalid health link'; end if;
  select user_id into uid from public.health_link_keys where token_hash=sha256(convert_to(token,'UTF8')) for update;
  if uid is null then raise sqlstate '28000' using message='Invalid health link'; end if;
  n := public.health_store_export(uid,$1);
  if n > 0 then update public.health_link_keys set last_sync_at=now() where user_id=uid; end if;
  return n;
end $$;
revoke all on function public.health_create_link(),public.health_link_status(),public.health_revoke_link(),public.health_import_export(jsonb),public.health_ingest(jsonb) from public,anon,authenticated;
grant execute on function public.health_create_link(),public.health_link_status(),public.health_revoke_link(),public.health_import_export(jsonb) to authenticated;
grant execute on function public.health_ingest(jsonb) to anon,authenticated;
notify pgrst, 'reload schema';
commit;
