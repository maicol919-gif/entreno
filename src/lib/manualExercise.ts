import type { Exercise, SavedWorkout } from '../types'

export const SEATED_CALF = 'Gemelo sentado en máquina de discos (Calf Raise)'
export const SEATED_CALF_SEED: Omit<Exercise,'id'> = {name:SEATED_CALF,muscle_primary:'Gemelos',muscles_secondary:[],equipment:'Máquina de discos sentada',load_type:'per_side',bar_kg:0,min_increment_kg:2.5,rep_min:10,rep_max:15,rest_seconds:90,fixed_note:'Registra solo los kg de discos añadidos por lado; 15 kg/lado son 30 kg añadidos en total. La máquina fotografiada indica resistencia inicial 43 kg, no sumarla al registro de discos ni asumirla en otra máquina.',available:true}

export const LINEAR_LEG_PRESS = 'Prensa lineal inclinada de discos (Linear Leg Press)'
export const LINEAR_LEG_PRESS_SEED: Omit<Exercise,'id'> = {name:LINEAR_LEG_PRESS,muscle_primary:'Cuádriceps',muscles_secondary:['Glúteos'],equipment:'Máquina de prensa lineal inclinada de discos',load_type:'per_side',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:120,fixed_note:'Registra solo los discos añadidos por lado. La máquina fotografiada indica resistencia inicial 47 kg (103 lb); no sumarla al registro de discos ni asumirla en otra máquina.',available:true}

export const ROMAN_CHAIR_LEGS = 'Elevaciones de piernas estiradas en silla romana'
export const ROMAN_CHAIR_LEGS_SEED: Omit<Exercise,'id'> = {name:ROMAN_CHAIR_LEGS,muscle_primary:'Abdomen',muscles_secondary:[],equipment:'Estación de elevación de piernas con respaldo y antebrazos Life Fitness',load_type:'bodyweight',bar_kg:0,min_increment_kg:1,rep_min:8,rep_max:15,rest_seconds:60,fixed_note:'Piernas estiradas, antebrazos y espalda apoyados. No confundir con elevaciones colgado de barra ni con elevaciones de rodillas.',available:true,preference:1}

export function replaceUnstartedCalf(plan:SavedWorkout,itemId:string,alternative:Exercise,performed:number):SavedWorkout|null {
  const item=plan.items.find(i=>i.id===itemId)
  if(!item || performed!==0 || !alternative.available || ![SEATED_CALF,LINEAR_LEG_PRESS].includes(alternative.name) || plan.items.some(i=>i.exercise_id===alternative.id))return null
  return {...plan,items:plan.items.map(i=>i.id===itemId?{...i,exercise_id:alternative.id,rep_min:alternative.rep_min,rep_max:alternative.rep_max}:i)}
}

export const ONE_ARM_PREACHER = 'Curl predicador a un brazo con mancuerna'
export const DECLINE_CRUNCH = 'Crunch en banco declinado con pies sujetos'
export const BENCH_KNEE_ELBOW = 'Rodilla al codo en banco'
export const REVERSE_CRUNCH = 'Crunch inverso'
export const VERTICAL_SCISSORS = 'Tijeras verticales tumbado'
export const SEATED_PEDAL = 'Pedaleo sentado con apoyo'

type ManualSeed = Omit<Exercise, 'id'>
const manualSeeds: readonly ManualSeed[] = [
  SEATED_CALF_SEED, LINEAR_LEG_PRESS_SEED,
  ...[REVERSE_CRUNCH, VERTICAL_SCISSORS, SEATED_PEDAL].map((name):ManualSeed=>({name,muscle_primary:'Abdomen',muscles_secondary:[],equipment:name===SEATED_PEDAL?'Banco plano estable':'Peso corporal',load_type:'bodyweight',bar_kg:0,min_increment_kg:1,rep_min:8,rep_max:12,rest_seconds:45,fixed_note:'Alternativa ocasional de core: sustituye otro movimiento si quieres variar. No añade series automáticamente. Hazlo lento, con rango cómodo y sin dolor lumbar.',available:true})),

  { name: ONE_ARM_PREACHER, muscle_primary:'Bíceps', muscles_secondary:[],
    equipment:'Mancuerna y banco inclinado', load_type:'per_hand', bar_kg:0, min_increment_kg:2,
    rep_min:8, rep_max:12, rest_seconds:60, fixed_note:null, available:true },
  { name: DECLINE_CRUNCH, muscle_primary:'Abdomen', muscles_secondary:[],
    equipment:'Banco abdominal declinado con rodillos', load_type:'bodyweight', bar_kg:0, min_increment_kg:1,
    rep_min:8, rep_max:12, rest_seconds:45, fixed_note:null, available:true },
  { name: BENCH_KNEE_ELBOW, muscle_primary:'Abdomen', muscles_secondary:[],
    equipment:'Banco plano estable', load_type:'bodyweight', bar_kg:0, min_increment_kg:1,
    rep_min:8, rep_max:12, rest_seconds:45, fixed_note:'Alterna lados: 8–12 reps totales, sin salto. Úsalo en lugar de otro ejercicio de core si buscas variar, no como bloque extra.', available:true },
]
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
export const isManualExercise = (name: string) => manualSeeds.some(seed => normalize(seed.name) === normalize(name))

export function manualExerciseOptions(plan: SavedWorkout, catalog: readonly Exercise[], query: string) {
  if (plan.freeStyle || plan.special === 'smith') return []
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const ids = new Set(plan.items.map(row => row.exercise_id))
  return manualSeeds.flatMap(seed => {
    const matches = catalog.filter(ex => normalize(ex.name) === normalize(seed.name))
    if (matches.some(ex => ids.has(ex.id))) return []
    const exercise = matches.find(ex => ex.available)
    if (matches.length && !exercise) return []
    const text = normalize([seed.name, seed.muscle_primary, seed.equipment].join(' '))
    return terms.every(term => text.includes(term))
      ? [{ key: 'manual:' + seed.name, seed, exercise }]
      : []
  })
}
