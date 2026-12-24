-- Add last authorized attempt to own-credential metadata, no data values or token hash.
create or replace function health_sync_private.list_own()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise insufficient_privilege using message = 'Authentication required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'metrics',metrics,'created_at',created_at,'expires_at',expires_at,'revoked_at',revoked_at,'last_used_at',last_used_at,'last_attempt_at',last_attempt_at) order by created_at desc) from health_sync_private.credentials where user_id=uid),'[]'::jsonb);
end;
$$;
