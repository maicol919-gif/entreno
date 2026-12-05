alter table public.exercises add column if not exists preference smallint not null default 0 check (preference in (-1, 0, 1));
alter table public.exercises add column if not exists avoid_in_plans boolean not null default false;

-- Protect the independent session flow without changing historical routine rows.
create unique index if not exists sessions_one_open_free_per_day
on public.sessions (user_id,date)
where day_id is null and status = 'in_progress' and workout_plan->>'freeStyle' is not null;

insert into public.exercises (user_id,name,muscle_primary,equipment,load_type,rep_min,rep_max,fixed_note)
select distinct e.user_id,v.name,'Abdomen','Peso corporal','total',25,35,'Registra segundos, no repeticiones.'
from public.exercises e cross join (values ('Plancha frontal'),('Plancha frontal inclinada')) v(name)
on conflict (user_id,name) do nothing;
