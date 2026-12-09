import type { Exercise, RoutineItem, SupersetPair } from '../types'

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const principalSlots = 3

function isAccessory(ex: Exercise) {
  const name = normalize(ex.name), equipment = normalize(ex.equipment ?? '')
  return (ex.muscle_primary === 'Bíceps' && /mancuerna/.test(equipment) &&
      /^(curl martillo(?: alterno de pie)?|curl de biceps sentado mancuernas)$/.test(name))
    || (ex.muscle_primary === 'Gemelos' && /^(peso corporal(?: y colchoneta)?|sin material)$/.test(equipment))
}

function isFloorCore(ex: Exercise) {
  return ex.muscle_primary === 'Abdomen'
    && /^(peso corporal(?: y colchoneta)?|sin material)$/.test(normalize(ex.equipment ?? ''))
    && /^(plancha(?: frontal)?|crunch(?: en suelo)?)$/.test(normalize(ex.name))
}

export type PairCounts = Readonly<Record<string, number>>

/** One low-complexity pair in short plans only. Never share two stations or change the prescribed exercises. */
export function suggestSuperset(items: readonly RoutineItem[], catalog: ReadonlyMap<string, Exercise>,
  sets: PairCounts, target: number | null, excluded: ReadonlySet<string> = new Set()): SupersetPair | undefined {
  if (target == null || target > 60) return
  const allowed = (item: RoutineItem) => {
    const ex = catalog.get(item.exercise_id)
    return (sets[item.id] ?? 0) >= 2 && ex?.available && !ex.avoid_in_plans && !excluded.has(ex.id)
  }
  const aIndex = items.findIndex((i, index) => index >= principalSlots && allowed(i) && isAccessory(catalog.get(i.exercise_id)!))
  if (aIndex < 0) return
  const first = items[aIndex]
  const second = items.slice(aIndex + 1).find((i) => allowed(i) && isFloorCore(catalog.get(i.exercise_id)!))
  if (second) return { firstId: first.id, secondId: second.id }
}

export function pairedItems(pair: SupersetPair | undefined, items: readonly RoutineItem[]) {
  if (!pair || pair.firstId === pair.secondId) return
  const first = items.find(i=>i.id === pair.firstId), second = items.find(i=>i.id === pair.secondId)
  return first && second ? { first, second } : undefined
}

/** Use persisted working-set totals to resume the same round after a reload. */
export function supersetTurn(firstSets: number, secondSets: number, firstDone: number, secondDone: number) {
  const rounds = Math.min(firstSets, secondSets)
  if (secondDone < firstDone && secondDone < rounds) return { side: 'second' as const, round: secondDone + 1, rounds }
  if (firstDone <= secondDone && firstDone < rounds) return { side: 'first' as const, round: firstDone + 1, rounds }
  return undefined
}

export function sharedRest(first: number, second: number) { return Math.max(first, second) }

/** The last round already has no inter-set rest in the ordinary workout estimate. */
export function supersetSavingsSeconds(firstSets: number, secondSets: number, firstRest: number, secondRest: number) {
  return Math.max(0, Math.min(firstSets, secondSets) - 1) * Math.min(firstRest, secondRest)
}
