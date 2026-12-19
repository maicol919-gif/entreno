import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { availableForWorkout, nearDuplicateKey, uniqueExerciseVariants } from './sessionDesign'

export const MAX_WORKOUTS_PER_MOVEMENT_PER_CYCLE = 3

type CompletedWorkout = {
  id: string
  workout_plan: unknown
  sets: readonly { exercise_id: string; is_warmup: boolean | null }[]
}

/** One exposure per movement per completed session, regardless of sets or aliases. */
export function cappedCycleMovements(rows: readonly CompletedWorkout[], cycleIds: readonly string[], catalog: readonly Exercise[]) {
  const members = new Set(cycleIds)
  const byId = new Map(catalog.map(e => [e.id,e]))
  const counts = new Map<string,number>()
  for (const row of rows) {
    if (!members.delete(row.id)) continue
    const plan = row.workout_plan as SavedWorkout | null
    if (plan?.special || plan?.freeStyle) continue
    const done = [...row.sets.filter(s=>!s.is_warmup).map(s=>s.exercise_id), ...(plan?.guidedCore?.moves ?? [])]
    const distinct = new Set(done.flatMap(id=>{ const ex=byId.get(id); return ex ? [nearDuplicateKey(ex)] : [] }))
    for (const key of distinct) counts.set(key,(counts.get(key)??0)+1)
  }
  return new Set([...counts].filter(([,n])=>n>=MAX_WORKOUTS_PER_MOVEMENT_PER_CYCLE).map(([key])=>key))
}

export const inRotationPool = (ex: Exercise, capped: ReadonlySet<string>) => !capped.has(nearDuplicateKey(ex))

/** Refill a capped strength slot with a different supported movement for the same muscle, or leave it out. */
export function replaceCappedStrength(
  rows: RoutineItem[], catalog: readonly Exercise[], capped: ReadonlySet<string>, futureIds: ReadonlySet<string>,
) {
  if (!capped.size) return rows
  const byId = new Map(catalog.map(e=>[e.id,e]))
  const pool = catalog.filter(e=>availableForWorkout(e)&&inRotationPool(e,capped)&&!futureIds.has(e.id)
    && !/elevaci[oó]n a ment[oó]n|sentadilla b[uú]lgara|peso muerto/i.test(e.name))
  const reserved = new Set(rows.flatMap(r=>{const e=byId.get(r.exercise_id);return e&&inRotationPool(e,capped)?[nearDuplicateKey(e)]:[]}))
  return uniqueExerciseVariants(rows.flatMap(row=>{
    const ex=byId.get(row.exercise_id)
    if (!ex || inRotationPool(ex,capped)) return [row]
    if (ex.muscle_primary==='Abdomen') return []
    const candidate=pool.filter(e=>e.muscle_primary===ex.muscle_primary&&!reserved.has(nearDuplicateKey(e)))
      .sort((a,b)=>(b.preference??0)-(a.preference??0)||a.name.localeCompare(b.name,'es'))[0]
    if(!candidate)return []
    reserved.add(nearDuplicateKey(candidate))
    return [{...row,exercise_id:candidate.id,rep_min:candidate.rep_min,rep_max:candidate.rep_max}]
  }),byId)
}
