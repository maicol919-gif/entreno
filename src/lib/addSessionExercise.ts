import { exerciseSearchNames } from './exerciseNames'
import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { isSmithEquipment } from './smithWorkout'

export const RUSSIAN_TWIST = 'Giro ruso con kettlebell'
export const RUSSIAN_TWIST_SEED = {
  name: RUSSIAN_TWIST, muscle_primary: 'Abdomen', equipment: 'Kettlebell',
  load_type: 'total', min_increment_kg: 2, rep_min: 12, rep_max: 12, rest_seconds: 45,
} as const

export const SIDE_PLANK = 'Plancha lateral'

export const EXTRA_CORE_SEEDS = [
  { ...RUSSIAN_TWIST_SEED, name:SIDE_PLANK, equipment:'Peso corporal y colchoneta', load_type:'bodyweight', min_increment_kg:1, rep_min:20, rep_max:30 },
  RUSSIAN_TWIST_SEED,
  { ...RUSSIAN_TWIST_SEED, name:'Rueda abdominal', equipment:'Rueda abdominal y colchoneta', load_type:'bodyweight', min_increment_kg:1 },
  { ...RUSSIAN_TWIST_SEED, name:'Elevaciones de piernas colgado', equipment:'Barra de dominadas', load_type:'bodyweight', min_increment_kg:1 },
] as const

export function exerciseSearchText(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function additionalExerciseOptions(plan: SavedWorkout, catalog: readonly Exercise[], query: string) {
  if (plan.freeStyle) return []
  const included = new Set(plan.items.map(item => item.exercise_id))
  const terms = exerciseSearchText(query).split(/\s+/).filter(Boolean)
  return catalog.filter(ex => ex.available && !included.has(ex.id)
    && (plan.special !== 'smith' || isSmithEquipment(ex))
    && terms.every(term => exerciseSearchText(`${exerciseSearchNames(ex)} ${ex.muscle_primary} ${ex.equipment ?? ''}`).includes(term)))
}

export function addSessionExercise(plan: SavedWorkout, ex: Exercise, dayId: string, sets: number) {
  if (!dayId || !Number.isInteger(sets) || sets < 1 || sets > 10
    || !additionalExerciseOptions(plan, [ex], '').length) return null
  const row: RoutineItem = {
    id: `added-${ex.id}`, day_id: dayId, exercise_id: ex.id, position: 0,
    sets, rep_min: ex.rep_min, rep_max: ex.rep_max, rir_target: 2,
    start_week: 1, note: null, block: null, manuallyAdded: true,
  }
  // An addition must not split an existing adjacent superset.
  const items = [...plan.items]
  items.push(row)
  return { ...plan, items }
}
