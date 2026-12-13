import type { Exercise, SavedWorkout, Session, SetRow } from '../types'
import { ordinaryItems } from './guidedCore'
import { muscleVolume } from './muscleVolume'

type SeriesRow = Pick<SetRow, 'id' | 'exercise_id' | 'done' | 'is_warmup'>
export type VolumeSession = Pick<Session, 'id' | 'date' | 'status' | 'source' | 'workout_plan' | 'day_id'> & {
  sets: SeriesRow[]
}

type RoutineSeries = Pick<SavedWorkout['items'][number], 'id' | 'exercise_id' | 'sets'>

export function selectedVolumeSession(sessions: readonly VolumeSession[], today: string) {
  // Yesterday's unclosed workouts belong to recovery in Hoy, not today's plan.
  const current = sessions.filter(s => s.date === today && s.status === 'in_progress' && s.source !== 'app_incomplete')
  if (current.length !== 1) return null
  const session = current[0]
  const plan = session.workout_plan
  if (plan?.version !== 1 || plan.freeStyle || !Array.isArray(plan.items) || (!session.day_id && plan.special !== 'smith')) return null
  return { session, plan }
}

export function remainingMuscleVolume(items: readonly RoutineSeries[], sets: readonly SeriesRow[], catalog: ReadonlyMap<string, Exercise>, guidedCore?: SavedWorkout['guidedCore'], curl37ExerciseId?: string) {
  const logged = new Map<string, number>()
  const seen = new Set<string>()
  const performed = sets.filter(row => {
    if (!row.done || row.is_warmup || row.exercise_id === curl37ExerciseId || seen.has(row.id)) return false
    seen.add(row.id)
    logged.set(row.exercise_id, (logged.get(row.exercise_id) ?? 0) + 1)
    return true
  })
  const planned = new Map<string, number>()
  for (const {exercise_id, sets: target} of ordinaryItems([...items], guidedCore)) {
    if (exercise_id === curl37ExerciseId || !catalog.has(exercise_id) || !Number.isSafeInteger(target) || target <= 0) continue
    // Hoy uses a single set counter for each exercise, even in old plans with
    // duplicate rows; take the same maximum rather than inventing extra sets.
    planned.set(exercise_id, Math.max(planned.get(exercise_id) ?? 0, target))
  }
  const remaining = [...planned].flatMap(([exercise_id, target]) => {
    const series = target - (logged.get(exercise_id) ?? 0)
    return series > 0 ? [{exercise_id, series}] : []
  })
  return { performed: muscleVolume(performed, catalog), remaining: muscleVolume(remaining, catalog) }
}
