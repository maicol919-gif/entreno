import type { Exercise, SavedWorkout } from '../types'

export const ONE_ARM_PREACHER = 'Curl predicador a un brazo con mancuerna'
export const DECLINE_CRUNCH = 'Crunch en banco declinado con pies sujetos'
export const BENCH_KNEE_ELBOW = 'Rodilla al codo en banco'

type ManualSeed = Omit<Exercise, 'id'>
const manualSeeds: readonly ManualSeed[] = [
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
