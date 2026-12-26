import type { LoadType } from '../types'

/** Previously shipped generic alternatives from 20261204_complete_workout_flow.sql.
 * Include only on new-account initialization. Do not migrate/expand existing catalogs.
 * The already-seeded lateral cable alias is omitted; known personal machines not included. */
export const CANONICAL_NEW_ACCOUNT_VARIANTS = [
  {"key":"canonical-1","name":"Press plano con mancuernas","primary":"Pecho","secondary":["Tríceps","Hombros"],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-2","name":"Press inclinado con mancuernas agarre neutro","primary":"Pecho","secondary":["Tríceps","Hombros"],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-4","name":"Press cerrado con mancuernas","primary":"Pecho","secondary":["Tríceps"],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-5","name":"Remo sentado polea agarre neutro","primary":"Espalda","secondary":["Bíceps"],"equipment":"Polea + agarre neutro","load":"total","incr":2.5,"reps":[8,12]},
  {"key":"canonical-6","name":"Remo sentado a dos manos en polea baja","primary":"Espalda","secondary":["Bíceps"],"equipment":"Polea baja","load":"total","incr":2.5,"reps":[8,12]},
  {"key":"canonical-8","name":"Remo a una mano con mancuerna","primary":"Espalda","secondary":["Bíceps"],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-9","name":"Jalón al pecho agarre neutro","primary":"Espalda","secondary":["Bíceps"],"equipment":"Polea + agarre neutro","load":"total","incr":2.5,"reps":[8,12]},
  {"key":"canonical-10","name":"Elevación posterior mancuernas con apoyo","primary":"Hombros","secondary":["Espalda"],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[12,15]},
  {"key":"canonical-11","name":"Elevación posterior mancuernas","primary":"Hombros","secondary":["Espalda"],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[12,15]},
  {"key":"canonical-12","name":"Elevación lateral mancuernas","primary":"Hombros","secondary":[],"equipment":"Mancuernas","load":"per_hand","incr":1.0,"reps":[12,20]},
  {"key":"canonical-14","name":"Press sentado con mancuernas agarre neutro","primary":"Hombros","secondary":["Tríceps"],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-17","name":"Encogimiento de hombros polea baja","primary":"Trapecio","secondary":[],"equipment":"Polea baja","load":"total","incr":2.5,"reps":[12,15]},
  {"key":"canonical-19","name":"Curl martillo en polea con cuerda","primary":"Bíceps","secondary":[],"equipment":"Polea + cuerda","load":"total","incr":1.0,"reps":[8,12]},
  {"key":"canonical-21","name":"Curl de bíceps con barra Z","primary":"Bíceps","secondary":[],"equipment":"Barra Z","load":"total","incr":2.5,"reps":[10,15]},
  {"key":"canonical-22","name":"Curl inclinado mancuernas","primary":"Bíceps","secondary":[],"equipment":"Mancuernas y banco","load":"per_hand","incr":2.0,"reps":[10,15]},
  {"key":"canonical-23","name":"Curl concentrado con mancuerna","primary":"Bíceps","secondary":[],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[10,15]},
  {"key":"canonical-24","name":"Extensión de tríceps tumbado con mancuernas","primary":"Tríceps","secondary":[],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[8,12]},
  {"key":"canonical-25","name":"Extensión tríceps con cuerda","primary":"Tríceps","secondary":[],"equipment":"Polea + cuerda","load":"total","incr":1.0,"reps":[10,15]},
  {"key":"canonical-28","name":"Sentadilla abierta con mancuerna","primary":"Cuádriceps","secondary":["Glúteos"],"equipment":"Mancuerna","load":"total","incr":2.0,"reps":[8,12]},
  {"key":"canonical-29","name":"Subida a escalón bajo con apoyo","primary":"Cuádriceps","secondary":["Glúteos"],"equipment":"Escalón y apoyo","load":"bodyweight","incr":1.0,"reps":[8,12]},
  {"key":"canonical-30","name":"Extensión unilateral de cuádriceps","primary":"Cuádriceps","secondary":[],"equipment":"Máquina de extensión","load":"total","incr":2.5,"reps":[10,15]},
  {"key":"canonical-31","name":"Curl femoral unilateral sentado","primary":"Isquiotibiales","secondary":[],"equipment":"Máquina de curl femoral","load":"total","incr":2.5,"reps":[10,12]},
  {"key":"canonical-33","name":"Peso muerto rumano con mancuernas","primary":"Isquiotibiales","secondary":["Glúteos"],"equipment":"Mancuernas","load":"per_hand","incr":2.0,"reps":[8,12]},
  {"key":"canonical-34","name":"Aducción de cadera en polea","primary":"Aductores","secondary":[],"equipment":"Polea baja","load":"total","incr":1.0,"reps":[12,15]},
  {"key":"canonical-35","name":"Gemelo en prensa","primary":"Gemelos","secondary":[],"equipment":"Prensa","load":"total","incr":5.0,"reps":[10,15]},
  {"key":"canonical-37","name":"Crunch en polea con cuerda","primary":"Abdomen","secondary":[],"equipment":"Polea + cuerda","load":"total","incr":1.0,"reps":[10,15]},
  {"key":"canonical-38","name":"Dead bug con deslizamiento de talón","primary":"Abdomen","secondary":[],"equipment":"Peso corporal y colchoneta","load":"bodyweight","incr":1.0,"reps":[6,10]},
  {"key":"canonical-39","name":"Pallof press con pausa","primary":"Abdomen","secondary":["Oblicuos"],"equipment":"Polea o banda","load":"total","incr":1.0,"reps":[8,12]},
  {"key":"canonical-40","name":"Abducción de cadera de pie en polea","primary":"Glúteos","secondary":["Abductores de cadera"],"equipment":"Polea baja","load":"total","incr":1.0,"reps":[12,20]},
  {"key":"canonical-43","name":"Flexión de muñeca polea baja","primary":"Antebrazo","secondary":[],"equipment":"Polea baja","load":"total","incr":0.5,"reps":[12,20]},
  {"key":"canonical-44","name":"Extensión de muñeca polea baja","primary":"Antebrazo","secondary":[],"equipment":"Polea baja","load":"total","incr":0.5,"reps":[12,20]},
  {"key":"canonical-45","name":"Flexión de muñeca mancuerna sentado","primary":"Antebrazo","secondary":[],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[12,20]},
  {"key":"canonical-46","name":"Extensión de muñeca mancuerna sentado","primary":"Antebrazo","secondary":[],"equipment":"Mancuernas y banco","load":"per_hand","incr":1.0,"reps":[12,20]}
] satisfies Array<{key:string;name:string;primary:string;secondary:string[];equipment:string;load:LoadType;incr:number;reps:[number,number]}>
