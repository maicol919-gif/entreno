begin;
alter table public.sessions add column if not exists workout_plan jsonb;
alter table public.exercises drop constraint if exists exercises_load_type_check;
alter table public.exercises add constraint exercises_load_type_check check (load_type in ('total','per_side','per_hand','plates_per_side_plus_bar','assistance','bodyweight'));
insert into public.exercises(user_id,name,muscle_primary,equipment,load_type,min_increment_kg,rep_min,rep_max,muscles_secondary,available)
select u.user_id,v.name,v.muscle,v.equipment,v.load_type,v.increment,v.mn,v.mx,v.secondary,v.available
from (select distinct user_id from public.routine_days where is_active) u
cross join (values
('Press plano con mancuernas','Pecho','Mancuernas y banco','per_hand',2,8,12,ARRAY['Tríceps','Hombros']::text[],true),
('Press inclinado con mancuernas agarre neutro','Pecho','Mancuernas y banco','per_hand',2,8,12,ARRAY['Tríceps','Hombros']::text[],true),
('Press banca inclinado mancuernas','Pecho','Mancuernas y banco','per_hand',2.5,8,12,ARRAY['Tríceps','Hombros']::text[],true),
('Press cerrado con mancuernas','Pecho','Mancuernas y banco','per_hand',2,8,12,ARRAY['Tríceps']::text[],true),
('Remo sentado polea agarre neutro','Espalda','Polea + agarre neutro','total',2.5,8,12,ARRAY['Bíceps']::text[],true),
('Remo sentado a dos manos en polea baja','Espalda','Polea baja','total',2.5,8,12,ARRAY['Bíceps']::text[],true),
('Remo unilateral banco en polea','Espalda','Polea','total',5,10,12,ARRAY['Bíceps']::text[],true),
('Remo a una mano con mancuerna','Espalda','Mancuernas y banco','per_hand',2,8,12,ARRAY['Bíceps']::text[],true),
('Jalón al pecho agarre neutro','Espalda','Polea + agarre neutro','total',2.5,8,12,ARRAY['Bíceps']::text[],true),
('Elevación posterior mancuernas con apoyo','Hombros','Mancuernas y banco','per_hand',1,12,15,ARRAY['Espalda']::text[],true),
('Elevación posterior mancuernas','Hombros','Mancuernas y banco','per_hand',1,12,15,ARRAY['Espalda']::text[],true),
('Elevación lateral mancuernas','Hombros','Mancuernas','per_hand',1,12,20,'{}'::text[],true),
('Elevación lateral en polea','Hombros','Polea','total',1,12,15,'{}'::text[],true),
('Press sentado con mancuernas agarre neutro','Hombros','Mancuernas y banco','per_hand',2,8,12,ARRAY['Tríceps']::text[],true),
('Press militar mancuernas','Hombros','Mancuernas y banco','per_hand',2.5,8,12,ARRAY['Tríceps']::text[],true),
('Encogimiento de hombros mancuernas','Trapecio','Mancuernas','per_hand',2.5,12,15,'{}'::text[],true),
('Encogimiento de hombros polea baja','Trapecio','Polea baja','total',2.5,12,15,'{}'::text[],true),
('Curl martillo alterno de pie','Bíceps','Mancuernas','per_hand',2.5,8,12,'{}'::text[],true),
('Curl martillo en polea con cuerda','Bíceps','Polea + cuerda','total',1,8,12,'{}'::text[],true),
('Curl de bíceps sentado mancuernas','Bíceps','Mancuernas y banco','per_hand',2.5,10,15,'{}'::text[],true),
('Curl de bíceps con barra Z','Bíceps','Barra Z','total',2.5,10,15,'{}'::text[],true),
('Curl inclinado mancuernas','Bíceps','Mancuernas y banco','per_hand',2,10,15,'{}'::text[],true),
('Curl concentrado con mancuerna','Bíceps','Mancuernas y banco','per_hand',1,10,15,'{}'::text[],true),
('Extensión de tríceps tumbado con mancuernas','Tríceps','Mancuernas y banco','per_hand',1,8,12,'{}'::text[],true),
('Extensión tríceps con cuerda','Tríceps','Polea + cuerda','total',1,10,15,'{}'::text[],true),
('Sentadilla Perfect Squat','Cuádriceps','Perfect Squat (palanca con discos)','total',5,8,12,ARRAY['Glúteos']::text[],true),
('Sentadilla a banco con mancuerna','Cuádriceps','Mancuerna y banco','total',2,8,12,ARRAY['Glúteos']::text[],true),
('Sentadilla abierta con mancuerna','Cuádriceps','Mancuerna','total',2,8,12,ARRAY['Glúteos']::text[],true),
('Subida a escalón bajo con apoyo','Cuádriceps','Escalón y apoyo','bodyweight',1,8,12,ARRAY['Glúteos']::text[],true),
('Extensión unilateral de cuádriceps','Cuádriceps','Máquina de extensión','total',2.5,10,15,'{}'::text[],true),
('Curl femoral unilateral sentado','Isquiotibiales','Máquina de curl femoral','total',2.5,10,12,'{}'::text[],true),
('Glute Trainer','Glúteos','Máquina Glute Trainer','total',5,10,15,ARRAY['Isquiotibiales']::text[],true),
('Peso muerto rumano con mancuernas','Isquiotibiales','Mancuernas','per_hand',2,8,12,ARRAY['Glúteos']::text[],true),
('Aducción de cadera en polea','Aductores','Polea baja','total',1,12,15,'{}'::text[],true),
('Gemelo en prensa','Gemelos','Prensa','total',5,10,15,'{}'::text[],true),
('Crunch abdominal máquina','Abdomen','Máquina abdominal','total',2.5,10,15,'{}'::text[],true),
('Crunch en polea con cuerda','Abdomen','Polea + cuerda','total',1,10,15,'{}'::text[],true),
('Dead bug con deslizamiento de talón','Abdomen','Peso corporal y colchoneta','bodyweight',1,6,10,'{}'::text[],true),
('Pallof press con pausa','Abdomen','Polea o banda','total',1,8,12,ARRAY['Oblicuos']::text[],true),
('Abducción de cadera de pie en polea','Glúteos','Polea baja','total',1,12,20,ARRAY['Abductores de cadera']::text[],true),
('Sentadilla Smith','Cuádriceps','Smith','plates_per_side_plus_bar',2.5,8,12,ARRAY['Glúteos']::text[],true),
('Hip thrust','Glúteos','Smith / máquina de glúteo','total',5,8,12,ARRAY['Isquiotibiales']::text[],true),
('Flexión de muñeca polea baja','Antebrazo','Polea baja','total',0.5,12,20,'{}'::text[],true),
('Extensión de muñeca polea baja','Antebrazo','Polea baja','total',0.5,12,20,'{}'::text[],true),
('Flexión de muñeca mancuerna sentado','Antebrazo','Mancuernas y banco','per_hand',1,12,20,'{}'::text[],true),
('Extensión de muñeca mancuerna sentado','Antebrazo','Mancuernas y banco','per_hand',1,12,20,'{}'::text[],true)
) v(name,muscle,equipment,load_type,increment,mn,mx,secondary,available)
on conflict (user_id,name) do nothing;
-- Old clients retain their original protection. New clients use the primary key saved when the cardio starts.
create unique index if not exists cardio_logs_legacy_save on public.cardio_logs(session_id,kind,minutes,(coalesce(protocol->>'goal','')))
where session_id is not null and (protocol->>'save_id') is null;
drop index if exists public.cardio_logs_no_double_save;
commit;
