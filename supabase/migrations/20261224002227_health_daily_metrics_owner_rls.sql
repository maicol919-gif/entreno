create table public.health_daily_metrics (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null check (isfinite(day)),
  metric text not null check (metric in ('steps','resting_heart_rate','average_heart_rate','sleep_minutes','active_energy_kcal','exercise_minutes','workout_count')),
  source text not null check (length(btrim(source)) between 1 and 128),
  value double precision not null check (value >= 0 and value < 'Infinity'::double precision),
  updated_at timestamptz not null default now() check (isfinite(updated_at)),
  primary key (user_id, day, metric, source)
);
alter table public.health_daily_metrics enable row level security;
revoke all on table public.health_daily_metrics from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.health_daily_metrics to authenticated;
create policy health_daily_metrics_select_own on public.health_daily_metrics for select to authenticated using ((select auth.uid()) = user_id);
create policy health_daily_metrics_insert_own on public.health_daily_metrics for insert to authenticated with check ((select auth.uid()) = user_id);
create policy health_daily_metrics_update_own on public.health_daily_metrics for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy health_daily_metrics_delete_own on public.health_daily_metrics for delete to authenticated using ((select auth.uid()) = user_id);
