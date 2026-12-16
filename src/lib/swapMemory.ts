import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { exerciseChoiceKey } from './exerciseAliases'

type Swap = { from: string; to: string }
const incline = /^(?:plancha(?: frontal)? inclinada|plancha en banco)$/i
const flat = /^(?:plancha(?: frontal)?(?: peso corporal)?)$/i
export const isInclinePlank = (ex: Exercise) => ex.muscle_primary === 'Abdomen' && incline.test(ex.name.trim())

/** Only explicit swaps or linked legacy split rows. Ordinary rotation isn't evidence. */
export function recordedSwaps(plan: SavedWorkout | null | undefined): Swap[] {
  if (plan?.version !== 1 || plan.special || plan.freeStyle || !Array.isArray(plan.items)) return []
  if (Array.isArray(plan.exerciseSwaps)) return plan.exerciseSwaps.filter(s=>s && typeof s.from==='string' && typeof s.to==='string' && s.from!==s.to)
  const items = new Map(plan.items.map(row=>[row.id,row]))
  return plan.items.flatMap(row=>{
    if (!row.id.endsWith('-replacement')) return []
    const before = items.get(row.id.slice(0,-'-replacement'.length))
    return before && before.position===row.position && before.day_id===row.day_id && before.exercise_id!==row.exercise_id
      ? [{from:before.exercise_id,to:row.exercise_id}] : []
  })
}

/** Input chronologically ordered. Explicit newer choices can reverse older choices. */
export function swapPreferences(plans: readonly (SavedWorkout | null | undefined)[], exercises: readonly Exercise[]) {
  const members = new Map(exercises.map(ex=>[ex.id,ex]))
  const pickedFlat = exercises.filter(ex=>ex.available && !ex.avoid_in_plans && ex.muscle_primary==='Abdomen' && flat.test(ex.name.trim()))
    .sort((a,b)=>(b.preference??0)-(a.preference??0))[0]
  const choices = new Map<string,string|null>(exercises.filter(isInclinePlank).map(ex=>[ex.id,pickedFlat?.id??null]))
  const explicitTargets: string[] = []
  const byKey = new Map<string, string[]>()
  for (const ex of exercises) {
    const key = exerciseChoiceKey(ex)
    byKey.set(key, [...(byKey.get(key) ?? []), ex.id])
  }
  for(const plan of plans) for(const {from,to} of recordedSwaps(plan)) {
    const before = members.get(from), after = members.get(to)
    if (!before || !after) continue
    const sourceKey = exerciseChoiceKey(before), targetKey = exerciseChoiceKey(after)
    // An alternate spelling of the replaced exercise must not reappear via rotation.
    for (const id of byKey.get(targetKey) ?? []) choices.delete(id)
    for (const id of byKey.get(sourceKey) ?? []) if (id !== to) choices.set(id,to)
    explicitTargets.push(to)
  }
  const mainFor = (id: string) => {
    const seen = new Set([id])
    let next = choices.get(id)
    while(next && choices.has(next) && !seen.has(next)) { seen.add(next); next=choices.get(next) }
    return next && !seen.has(next) ? next : null
  }
  const alternativesFor = (id:string) => [...choices.keys()].filter(from=>mainFor(from)===id)
  const preferred = new Set([...choices.keys()].flatMap(id=>{const target=mainFor(id);return target?[target]:[]}))
  const explicitRank = new Map<string,number>()
  explicitTargets.forEach((id, i) => { if (!choices.has(id)) explicitRank.set(id, i + 1) })
  return { choices, mainFor, alternativesFor, preferred, explicitRank }
}

export function applySwapPreferences(rows: RoutineItem[], prefs: ReturnType<typeof swapPreferences>, catalog: readonly Exercise[]) {
  const acceptable = new Map(catalog.filter(ex=>ex.available && !ex.avoid_in_plans).map(ex=>[ex.id,ex]))
  return rows.flatMap(row=>{
    if(!prefs.choices.has(row.exercise_id))return [row]
    const id = prefs.mainFor(row.exercise_id)
    const target = id ? acceptable.get(id) : undefined
    return target ? [{...row,exercise_id:target.id,rep_min:target.rep_min,rep_max:target.rep_max}] : []
  })
}
