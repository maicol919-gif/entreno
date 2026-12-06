begin;
create or replace function public.start_curl37(p_session uuid, p_exercise uuid)
returns setof public.sets
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_plan jsonb;
  v_items jsonb;
  v_status text;
begin
  if v_owner is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  select s.workout_plan, s.status into v_plan, v_status from public.sessions s
  where s.id = p_session and s.user_id = v_owner for update;
  if not found or v_status <> 'in_progress' or v_plan is null or v_plan ? 'freeStyle' or
     not exists (select 1 from jsonb_array_elements(v_plan->'items') a where a->>'exercise_id' = p_exercise::text)
     or not exists(select 1 from public.exercises e where e.id=p_exercise and e.user_id=v_owner and e.name='Curl de pie polea a dos manos') then
    raise exception 'El método no está disponible para este ejercicio' using errcode = '22023';
  end if;
  if v_plan->>'curl37ExerciseId' = p_exercise::text then
    return query select x.* from public.sets x where x.session_id=p_session and x.exercise_id=p_exercise and x.user_id=v_owner and not x.is_warmup order by x.set_number;
    return;
  end if;
  if coalesce(v_plan->>'curl37ExerciseId','') <> '' then raise exception '3/7 ya iniciado'; end if;
  perform 1 from public.sets x where x.session_id=p_session and x.exercise_id=p_exercise and x.user_id=v_owner and not x.is_warmup for update;
  if exists (select 1 from public.sets x where x.session_id=p_session and x.exercise_id=p_exercise and x.user_id=v_owner and not x.is_warmup and x.done) then
    raise exception 'Ya hay series hechas' using errcode = '22023';
  end if;
  select jsonb_agg(case when a->>'exercise_id' = p_exercise::text then jsonb_set(a,'{sets}', '10'::jsonb) else a end order by n)
    into v_items from jsonb_array_elements(v_plan->'items') with ordinality as t(a,n);
  update public.sessions s set workout_plan=jsonb_set(v_plan || jsonb_build_object('curl37ExerciseId',p_exercise),'{items}',v_items)
  where s.id=p_session and s.user_id=v_owner;
  delete from public.sets x where x.session_id=p_session and x.exercise_id=p_exercise and x.user_id=v_owner and not x.is_warmup;
  insert into public.sets (user_id,session_id,exercise_id,set_number,reps)
  select v_owner,p_session,p_exercise,n::int,r
  from unnest(array[3,4,5,6,7,3,4,5,6,7]) with ordinality as t(r,n);
  return query select x.* from public.sets x where x.session_id=p_session and x.exercise_id=p_exercise and x.user_id=v_owner and not x.is_warmup order by x.set_number;
end;
$$;
revoke all on function public.start_curl37(uuid,uuid) from public, anon;
grant execute on function public.start_curl37(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
