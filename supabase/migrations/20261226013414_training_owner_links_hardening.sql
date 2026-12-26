-- Entreno: harden tenant relationships and least privilege for ordinary clients.
-- Additive policies and validation, never modify, delete or reassociate records.
-- Same direct FK relationships retained for PostgREST embedding and existing
-- cascades. The parent must belong to the same owner, not simply exist.
-- Shared Comida/Vértice/Health tables, tokens and RPCs are untouched.
begin;

create policy training_owner_parents on public.routine_items
  as restrictive for all to authenticated
  using (true)
  with check (
    exists (select 1 from public.routine_days p where p.id = routine_items.day_id and p.user_id = routine_items.user_id)
    and exists (select 1 from public.exercises p where p.id = routine_items.exercise_id and p.user_id = routine_items.user_id)
  );
create policy training_owner_parents on public.sessions
  as restrictive for all to authenticated
  using (true)
  with check (
    day_id is null or exists (select 1 from public.routine_days p where p.id = sessions.day_id and p.user_id = sessions.user_id)
  );
create policy training_owner_parents on public.sets
  as restrictive for all to authenticated
  using (true)
  with check (
    exists (select 1 from public.sessions p where p.id = sets.session_id and p.user_id = sets.user_id)
    and exists (select 1 from public.exercises p where p.id = sets.exercise_id and p.user_id = sets.user_id)
  );
create policy training_owner_parents on public.session_exercise_notes
  as restrictive for all to authenticated
  using (true)
  with check (
    exists (select 1 from public.sessions p where p.id = session_exercise_notes.session_id and p.user_id = session_exercise_notes.user_id)
    and exists (select 1 from public.exercises p where p.id = session_exercise_notes.exercise_id and p.user_id = session_exercise_notes.user_id)
  );
create policy training_owner_parents on public.cardio_logs
  as restrictive for all to authenticated
  using (true)
  with check (
    session_id is null or exists (select 1 from public.sessions p where p.id = cardio_logs.session_id and p.user_id = cardio_logs.user_id)
  );
create policy training_owner_parents on public.exercise_feedback
  as restrictive for all to authenticated
  using (true)
  with check (
    exists (select 1 from public.exercises p where p.id = exercise_feedback.exercise_id and p.user_id = exercise_feedback.user_id)
  );
create policy training_owner_photo_path on public.gym_photos
  as restrictive for all to authenticated
  using (true)
  with check (path like user_id::text || '/_%');

-- PostgREST uses only normal CRUD. TRUNCATE (which bypasses row policies), TRIGGER
-- and REFERENCES grants are unnecessary for public clients. Keep service_role
-- unchanged. Exclude body_weight/settings shared with other products.
revoke all on table public.exercises, public.routine_days, public.routine_items,
  public.sessions, public.sets, public.session_exercise_notes, public.cardio_logs,
  public.exercise_feedback, public.gym_photos from public, anon, authenticated;
grant select,insert,update,delete on table public.exercises, public.routine_days, public.routine_items,
  public.sessions, public.sets, public.session_exercise_notes, public.cardio_logs,
  public.exercise_feedback, public.gym_photos to authenticated;

-- Avoid invalid numeric values for future writes. Never rewrite historical sets;
-- zero (warmup ordinal, bodyweight, no assistance) and unknown NULL remain valid.
-- NOT VALID keeps deployment inexpensive and does not invalidate historical rows.
alter table public.sets add constraint sets_valid_nonnegative_values check (
  set_number >= 0
  and (reps is null or reps >= 0)
  and (load_kg is null or (load_kg >= 0 and load_kg::text not in ('NaN','Infinity','-Infinity')))
) not valid;
alter table public.cardio_logs add constraint cardio_logs_finite_values check (
  minutes > 0 and minutes::text not in ('NaN','Infinity','-Infinity')
  and (distance_km is null or (distance_km >= 0 and distance_km::text not in ('NaN','Infinity','-Infinity')))
) not valid;

commit;
