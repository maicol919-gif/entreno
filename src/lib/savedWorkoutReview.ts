import type { Exercise, SetRow } from '../types'
import { isometricCore } from './sessionDesign'
import { cardioDurationLabel, recordedCardioSeconds } from './cardioDuration'

export type ReviewSet = Pick<SetRow, 'id' | 'exercise_id' | 'set_number' | 'reps' | 'load_kg' | 'is_warmup'>
export type ReviewCardio = { id: string; machine: string | null; minutes: number | null; protocol?: unknown }
type ReviewExercise = Pick<Exercise, 'id' | 'name' | 'load_type'>

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 })
function duration(seconds: number) {
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return min ? min + ' min' + (sec ? ' ' + number.format(sec) + ' s' : '') : number.format(sec) + ' s'
}

export function reviewGroups(sets: readonly ReviewSet[], exercises: readonly ReviewExercise[]) {
  const catalog = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const grouped = new Map<string, ReviewSet[]>()
  for (const set of sets) {
    const group = grouped.get(set.exercise_id)
    if (group) group.push(set)
    else grouped.set(set.exercise_id, [set])
  }
  return [...grouped].map(([id, entries]) => {
    const exercise = catalog.get(id)
    const timed = exercise ? isometricCore(exercise.name) : false
    const unit = exercise?.load_type === 'per_hand' ? 'kg/mano'
      : exercise?.load_type === 'per_side' || exercise?.load_type === 'plates_per_side_plus_bar' ? 'kg/lado'
      : exercise?.load_type === 'assistance' ? 'kg de asistencia' : 'kg'
    return {
      id, name: exercise?.name ?? 'Ejercicio sin nombre', timed,
      sets: [...entries].sort((a, b) => a.set_number - b.set_number).map((set) => {
        const reps = set.reps == null ? null : timed ? duration(set.reps) : number.format(set.reps) + ' reps'
        const load = set.load_kg == null || (exercise?.load_type === 'bodyweight' && set.load_kg === 0)
          ? null : number.format(set.load_kg) + ' ' + unit
        return { ...set, repsLabel: reps, value: [load, reps].filter(Boolean).join(' · ') || 'Sin detalle' }
      }),
    }
  })
}
export const reviewCardioTime = (minutes: number | null, protocol?: unknown) =>
  protocol && recordedCardioSeconds({ minutes, protocol }) > 0
    ? cardioDurationLabel(recordedCardioSeconds({ minutes, protocol }))
    : minutes == null ? 'Sin duración' : number.format(minutes) + ' min'
