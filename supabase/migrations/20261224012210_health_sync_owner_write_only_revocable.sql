-- Only opaque hashes stored. Client retains raw bearer token; one active token per owner.
create schema health_sync_private;
revoke all on schema health_sync_private from public, anon, authenticated, service_role;
grant usage on schema health_sync_private to authenticated, service_role;
create table health_sync_private.credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  metrics text[] not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  last_attempt_at timestamptz,
  attempt_day date,
  attempt_count integer not null default 0
);
revoke all on table health_sync_private.credentials from public, anon, authenticated, service_role;
alter table health_sync_private.credentials enable row level security;
create index health_sync_credentials_owner on health_sync_private.credentials(user_id,created_at desc);
create unique index health_sync_credentials_one_active on health_sync_private.credentials(user_id) where revoked_at is null;
create function health_sync_private.issue(p_token_hash text,p_metrics text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  stamp timestamptz := clock_timestamp();
  c health_sync_private.credentials%rowtype;
begin
  if uid is null then raise insufficient_privilege using message = 'Authentication required'; end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
    or p_metrics is null or cardinality(p_metrics) not between 1 and 7
    or coalesce(array_ndims(p_metrics),0) <> 1
    or exists(select 1 from unnest(p_metrics) m where m is null or m not in ('steps','resting_heart_rate','average_heart_rate','sleep_minutes','active_energy_kcal','exercise_minutes','workout_count'))
    or cardinality(p_metrics) <> (select count(distinct m) from unnest(p_metrics) m)
  then raise invalid_parameter_value using message = 'Invalid credential request'; end if;
  perform pg_advisory_xact_lock(hashtextextended('entreno-health-sync:'||uid::text,0));
  -- Refuse pathological repeated issuance. Old credential remains valid if issuing fails.
  if (select count(*) from health_sync_private.credentials where user_id=uid and created_at > stamp-interval '1 day') >= 5
    then raise insufficient_privilege using message = 'Credential rotation limit reached'; end if;
  update health_sync_private.credentials set revoked_at=stamp where user_id=uid and revoked_at is null;
  insert into health_sync_private.credentials(user_id,token_hash,metrics,created_at,expires_at)
  values(uid,p_token_hash,p_metrics,stamp,stamp+interval '90 days')
  returning * into c;
  return jsonb_build_object('id',c.id,'metrics',c.metrics,'created_at',c.created_at,'expires_at',c.expires_at,'revoked_at',c.revoked_at,'last_used_at',c.last_used_at);
end;
$$;
create function health_sync_private.list_own()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise insufficient_privilege using message = 'Authentication required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'metrics',metrics,'created_at',created_at,'expires_at',expires_at,'revoked_at',revoked_at,'last_used_at',last_used_at) order by created_at desc) from health_sync_private.credentials where user_id=uid),'[]'::jsonb);
end;
$$;
create function health_sync_private.revoke_own(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise insufficient_privilege using message = 'Authentication required'; end if;
  update health_sync_private.credentials set revoked_at=coalesce(revoked_at,clock_timestamp()) where id=p_id and user_id=uid;
  return found;
end;
$$;
create function health_sync_private.ingest(p_token_hash text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c health_sync_private.credentials%rowtype;
  stamp timestamptz := clock_timestamp();
  today date := (stamp at time zone 'Europe/Madrid')::date;
  d jsonb;
  dt date;
  k text;
  v jsonb;
  n numeric;
  seen date[] := '{}';
  accepted integer := 0;
  normalized jsonb := '[]'::jsonb;
  bad constant jsonb := '{"status":400,"accepted":0}'::jsonb;
  unauth constant jsonb := '{"status":401,"accepted":0}'::jsonb;
  limited constant jsonb := '{"status":429,"accepted":0}'::jsonb;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return unauth; end if;
  select * into c from health_sync_private.credentials where token_hash=p_token_hash for update;
  if not found or c.revoked_at is not null or c.expires_at <= stamp then return unauth; end if;
  if (c.last_attempt_at is not null and c.last_attempt_at > stamp-interval '30 seconds')
    or (c.attempt_day=today and c.attempt_count>=20)
    then return limited; end if;
  update health_sync_private.credentials set last_attempt_at=stamp,attempt_day=today,
    attempt_count=case when attempt_day=today then attempt_count+1 else 1 end where id=c.id;
  -- Validate every row before writing any metric. Strict structure and bounds; no owner/source accepted.
  if jsonb_typeof(p_payload) is distinct from 'object' or pg_column_size(p_payload)>16384 then return bad; end if;
  if exists(select 1 from jsonb_object_keys(p_payload) key where key not in ('version','days'))
    or p_payload->'version' is distinct from '1'::jsonb
    or jsonb_typeof(p_payload->'days') is distinct from 'array' then return bad; end if;
  if jsonb_array_length(p_payload->'days') not between 1 and 7 then return bad; end if;
  for d in select value from jsonb_array_elements(p_payload->'days') loop
    if jsonb_typeof(d) is distinct from 'object' then return bad; end if;
    if exists(select 1 from jsonb_object_keys(d) key where key not in ('day','metrics'))
      or jsonb_typeof(d->'day') is distinct from 'string'
      or (d->>'day') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or jsonb_typeof(d->'metrics') is distinct from 'object' then return bad; end if;
    begin dt := (d->>'day')::date; exception when datetime_field_overflow or invalid_datetime_format then return bad; end;
    if dt < today-7 or dt >= today or dt=any(seen) then return bad; end if;
    seen := array_append(seen,dt);
    if not exists(select 1 from jsonb_object_keys(d->'metrics')) then return bad; end if;
    for k,v in select key,value from jsonb_each(d->'metrics') loop
      if not k=any(c.metrics) or jsonb_typeof(v) is distinct from 'number' then return bad; end if;
      n := (v#>>'{}')::numeric;
      case k
        when 'steps' then if n<0 or n>200000 or trunc(n)<>n then return bad; end if;
        when 'workout_count' then if n<0 or n>100 or trunc(n)<>n then return bad; end if;
        when 'resting_heart_rate' then if n<20 or n>300 then return bad; end if;
        when 'average_heart_rate' then if n<20 or n>300 then return bad; end if;
        when 'sleep_minutes' then if n<0 or n>1500 then return bad; end if;
        when 'exercise_minutes' then if n<0 or n>1500 then return bad; end if;
        when 'active_energy_kcal' then if n<0 or n>20000 then return bad; end if;
        else return bad;
      end case;
      normalized := normalized || jsonb_build_array(jsonb_build_object('day',dt,'metric',k,'value',n));
      accepted := accepted+1;
    end loop;
  end loop;
  insert into public.health_daily_metrics(user_id,day,metric,source,value,updated_at)
  select c.user_id,x.day,x.metric,'apple_health_shortcut',x.value,stamp
  from jsonb_to_recordset(normalized) as x(day date,metric text,value double precision)
  on conflict(user_id,day,metric,source) do update
    set value=excluded.value,updated_at=excluded.updated_at
    where health_daily_metrics.value is distinct from excluded.value;
  update health_sync_private.credentials set last_used_at=stamp where id=c.id;
  return jsonb_build_object('status',200,'accepted',accepted);
end;
$$;
revoke all on function health_sync_private.issue(text,text[]) from public,anon,authenticated,service_role;
revoke all on function health_sync_private.list_own() from public,anon,authenticated,service_role;
revoke all on function health_sync_private.revoke_own(uuid) from public,anon,authenticated,service_role;
revoke all on function health_sync_private.ingest(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function health_sync_private.issue(text,text[]) to authenticated;
grant execute on function health_sync_private.list_own() to authenticated;
grant execute on function health_sync_private.revoke_own(uuid) to authenticated;
grant execute on function health_sync_private.ingest(text,jsonb) to service_role;
create function public.issue_health_sync_credential(p_token_hash text,p_metrics text[])
returns jsonb language sql security invoker set search_path = '' as $$
  select health_sync_private.issue(p_token_hash,p_metrics);
$$;
create function public.list_health_sync_credentials()
returns jsonb language sql security invoker set search_path = '' as $$
  select health_sync_private.list_own();
$$;
create function public.revoke_health_sync_credential(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select health_sync_private.revoke_own(p_id);
$$;
create function public.ingest_health_sync(p_token_hash text,p_payload jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select health_sync_private.ingest(p_token_hash,p_payload);
$$;
revoke all on function public.issue_health_sync_credential(text,text[]) from public,anon,authenticated,service_role;
revoke all on function public.list_health_sync_credentials() from public,anon,authenticated,service_role;
revoke all on function public.revoke_health_sync_credential(uuid) from public,anon,authenticated,service_role;
revoke all on function public.ingest_health_sync(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.issue_health_sync_credential(text,text[]) to authenticated;
grant execute on function public.list_health_sync_credentials() to authenticated;
grant execute on function public.revoke_health_sync_credential(uuid) to authenticated;
grant execute on function public.ingest_health_sync(text,jsonb) to service_role;
