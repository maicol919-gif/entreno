import type { Exercise, PastSession, RoutineItem } from '../types'
import { MIN_CARDIO_MIN } from './treadmill'

/** Calendario civil: ancla lunes 30/11/2026, sin saltos al cambiar de año o pasar al horario de verano. */
export function calendarVariant(date: string): 'A' | 'B' {
  const ms = Date.parse(date + 'T00:00:00Z')
  const week = Math.floor((ms - Date.UTC(2026, 10, 30)) / 604800000)
  return week % 2 === 0 ? 'A' : 'B'
}

export function canDefer(ready: boolean, recorded: number, hasOther: boolean): boolean {
  return ready && recorded === 0 && hasOther
}

export function nextPlanned<T extends { id: string }>(plan: T[], done: ReadonlySet<string>, deferred: ReadonlySet<string>, current?: T): T | undefined {
  return plan.find((item) => item.id !== current?.id && !done.has(item.id) && !deferred.has(item.id))
}

export function orderWorkout(rows: RoutineItem[], byId: ReadonlyMap<string, Exercise>): RoutineItem[] {
  const tail = (i: RoutineItem) => ['Abdomen','Antebrazo'].includes(byId.get(i.exercise_id)?.muscle_primary ?? '')
  const work = rows.filter((i) => !tail(i))
  const out: RoutineItem[] = []
  while (work.length) {
    const prev = byId.get(out.at(-1)?.exercise_id ?? '')
    const group = (ex: Exercise) => [ex.muscle_primary, ...ex.muscles_secondary]
    // Preserve the first (priority) slot. After it, prefer minimal overlap without reordering equally suitable work.
    const idx = !prev ? 0 : work.findIndex((i) => {
      const ex = byId.get(i.exercise_id)
      return !!ex && !group(ex).some((m) => group(prev).includes(m))
    })
    out.push(...work.splice(Math.max(0, idx), 1))
  }
  return [...out, ...rows.filter(i=>byId.get(i.exercise_id)?.muscle_primary==='Abdomen'), ...rows.filter(i=>byId.get(i.exercise_id)?.muscle_primary==='Antebrazo')]
}

const pairs = [
  ['Press plano con mancuernas','Press banca inclinado mancuernas','Press inclinado con mancuernas agarre neutro'],
  ['Press militar mancuernas','Press sentado con mancuernas agarre neutro'],
  ['Curl de bíceps sentado mancuernas','Curl inclinado mancuernas','Curl martillo','Curl martillo alterno de pie'],
  ['Elevación posterior sentado','Elevación posterior mancuernas'],
  ['Remo pecho en banco mancuernas','Remo a una mano con mancuerna'],
] as const

export function comparableCandidates(exercise: Exercise, all: Exercise[]): Exercise[] {
  const pair: readonly string[] | undefined = pairs.find((group: readonly string[]) => group.includes(exercise.name))
  if (!pair || exercise.load_type !== 'per_hand') return []
  return all.filter((x) => x.id !== exercise.id && pair.includes(x.name) && x.load_type === exercise.load_type
    && x.muscle_primary === exercise.muscle_primary && /mancuerna/i.test(x.equipment ?? '') && /mancuerna/i.test(exercise.equipment ?? ''))
}

export function startingLoad(exercise: Exercise, history: { source: Exercise; last: PastSession }[], repMin: number) {
  const comparable = comparableCandidates(exercise, history.map((h) => h.source))
  for (const { source, last } of [...history].sort((a,b) => b.last.date.localeCompare(a.last.date))) {
    if (!comparable.includes(source)) continue
    const sample = last.sets.find((s) => (s.load_kg ?? 0) > 0 && (s.reps ?? 0) >= repMin && (s.rir ?? -1) >= 1)
    if (!sample?.load_kg) continue
    const step = exercise.min_increment_kg
    if (!Number.isFinite(step) || step <= 0) return null
    const kg = Math.floor((sample.load_kg * 0.85 + 1e-8) / step) * step
    if (kg > 0) return { kg: Number(kg.toFixed(2)), source: source.name, sample, date: last.date }
  }
  return null
}

export type TimeGroup = 'strength' | 'core' | 'grip'
export interface TotalItem { id: string; sets: number; group: TimeGroup; restSeconds?: number }

export function sameWorkoutTiming(a: ReturnType<typeof wholeWorkout>, b: ReturnType<typeof wholeWorkout>) {
  return a.warmup === b.warmup && a.strength === b.strength && a.core === b.core && a.grip === b.grip &&
    a.cardio === b.cardio && a.transition === b.transition && a.overBudget === b.overBudget &&
    Object.keys(a.sets).length === Object.keys(b.sets).length &&
    Object.keys(a.sets).every(id => a.sets[id] === b.sets[id])
}

export function wholeWorkout(items: TotalItem[], budget: number | null, cardioTarget: number, restSeconds: number, grip: boolean) {
  const sets = Object.fromEntries(items.map((i) => [i.id, i.group === 'grip' && !grip ? 0 : i.sets]))
  const warmup = 8, transition = cardioTarget > 0 ? 2 : 0
  let cardio = cardioTarget
  const secs = (g: TimeGroup) => items.filter((i) => i.group === g).reduce((a,i) => {
    const n = sets[i.id]
    return a + (n > 0 ? 75 + n * 60 + (n - 1) * Math.max(restSeconds, i.restSeconds ?? 0) : 0)
  },0)
  const total = () => warmup + cardio + transition + Math.ceil(secs('strength')/60) + Math.ceil(secs('core')/60) + Math.ceil(secs('grip')/60)
  const fits = () => budget == null || total() <= budget
  const strength = items.filter((i) => i.group === 'strength')
  const tail = [...strength.slice(1).reverse(), ...strength.slice(0,1), ...items.filter((i) => i.group !== 'strength')]
  while (!fits() && tail.some((i) => sets[i.id] > 1)) {
    for (const i of tail) {
      if (sets[i.id] > 1) sets[i.id]--
      if (fits()) break
    }
  }
  if (!fits()) for (const i of [...items].reverse().filter((i) => i.group === 'grip')) {
    if (fits()) break
    sets[i.id] = 0
  }
  while (!fits() && cardio > Math.min(MIN_CARDIO_MIN,cardioTarget)) cardio--
  if (!fits()) for (const i of strength.slice(1).reverse()) {
    if (fits()) break
    sets[i.id] = 0
  }
  if (!fits()) for (const i of items.filter(i => i.group === 'core').slice(1).reverse()) {
    if (fits()) break
    sets[i.id] = 0
  }
  if (budget != null && cardioTarget > 0) cardio += Math.min(10, Math.max(0, budget - total()))
  return { sets, warmup, strength: Math.ceil(secs('strength')/60), core: Math.ceil(secs('core')/60), grip: Math.ceil(secs('grip')/60), cardio, transition, totalMin: total(), overBudget: !fits() }
}
