import type { Exercise, PastSession, RoutineItem } from '../types'
import { MIN_CARDIO_MIN } from './treadmill'
import { supersetSavingsSeconds } from './supersets'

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
  return [...out, ...rows.filter(i=>byId.get(i.exercise_id)?.muscle_primary==='Antebrazo'), ...rows.filter(i=>byId.get(i.exercise_id)?.muscle_primary==='Abdomen')]
}

const pairs = [
  ['Press plano con mancuernas','Press banca inclinado mancuernas','Press inclinado con mancuernas agarre neutro'],
  ['Press militar mancuernas','Press sentado con mancuernas agarre neutro'],
  ['Curl de bíceps sentado mancuernas','Curl inclinado mancuernas','Curl martillo','Curl martillo alterno de pie'],
  ['Elevación posterior sentado','Elevación posterior mancuernas'],
  ['Remo pecho en banco mancuernas','Remo a una mano con mancuerna'],
] as const

export function comparableCandidates(exercise: Exercise, all: Exercise[]): Exercise[] {
  const verticalCable = ['Jalón al pecho', 'Jalón al pecho agarre neutro']
  if (exercise.load_type === 'total' && verticalCable.includes(exercise.name) && /\bpolea\b/i.test(exercise.equipment ?? '')) {
    return all.filter(x => x.id !== exercise.id && verticalCable.includes(x.name) && x.load_type === 'total'
      && x.muscle_primary === exercise.muscle_primary && /\bpolea\b/i.test(x.equipment ?? ''))
  }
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

export type TimeGroup = 'strength' | 'core'
export interface TotalItem {
  id: string
  sets: number
  group: TimeGroup
  restSeconds?: number
  /** Slots listed after the base routine, added only when they help hit the session target. */
  extra?: boolean
}

export function sameWorkoutTiming(a: ReturnType<typeof wholeWorkout>, b: ReturnType<typeof wholeWorkout>) {
  return a.warmup === b.warmup && a.strength === b.strength && a.core === b.core &&
    a.cardio === b.cardio && a.transition === b.transition && a.overBudget === b.overBudget &&
    Object.keys(a.sets).length === Object.keys(b.sets).length &&
    Object.keys(a.sets).every(id => a.sets[id] === b.sets[id])
}

/** Legacy sessions keep their saved cap; sessions with an explicit target are never cut off. */
export function workoutCutoff(maxMinutes: number | null | undefined, targetMinutes: number | null | undefined, startedAt: number) {
  return targetMinutes === undefined && maxMinutes != null && Number.isFinite(startedAt)
    ? startedAt + maxMinutes * 60000 : null
}

interface PreparationTiming { warmup: number; approach?: { itemId: string; seconds: number }; superset?: { firstId: string; secondId: string }; minimumSets?: Readonly<Record<string, number>> }
export function wholeWorkout(items: TotalItem[], target: number | null, cardioTarget: number, restSeconds: number, timing?: PreparationTiming) {
  const sets = Object.fromEntries(items.map((i) => [i.id, i.extra ? 0 : i.sets]))
  const warmup = timing?.warmup ?? 8, transition = cardioTarget > 0 ? 2 : 0
  let cardio = cardioTarget
  const first = items.find(i=>i.id===timing?.superset?.firstId && !i.extra && i.group==='strength')
  const second = items.find(i=>i.id===timing?.superset?.secondId && !i.extra && i.group==='core')
  const pair = first && second ? [first,second] : []
  const pairedId = (id: string) => pair.some(i=>i.id===id)
  const savings = () => first && second ? supersetSavingsSeconds(sets[first.id], sets[second.id],
    Math.max(restSeconds,first.restSeconds??0), Math.max(restSeconds,second.restSeconds??0)) : 0
  const secs = (g: TimeGroup) => items.filter((i) => i.group === g).reduce((a,i) => {
    const n = sets[i.id]
    return a + (n > 0 ? 75 + n * 60 + (n - 1) * Math.max(restSeconds, i.restSeconds ?? 0) : 0)
  },0) + (g === 'strength' && timing?.approach && sets[timing.approach.itemId] > 0 ? timing.approach.seconds : 0) - (g==='strength' ? savings() : 0)
  const total = () => warmup + cardio + transition + Math.ceil(secs('strength')/60) + Math.ceil(secs('core')/60)
  const fits = () => target == null || total() <= target + (pair.length ? 2 : 0)
  const base = items.filter(i => !i.extra)
  const strength = base.filter(i => i.group === 'strength')
  const core = base.filter(i => i.group === 'core')
  const tail = [...strength.slice(1).reverse(), ...core.slice().reverse(), ...strength.slice(0,1)]
  const reduce = (rows: TotalItem[], min: number) => {
    const floor = (item: TotalItem) => Math.max(min,pairedId(item.id)?2:0,timing?.minimumSets?.[item.id]??0)
    while (!fits() && rows.some(i => sets[i.id] > floor(i))) {
      for (const i of rows) {
        if (sets[i.id] > floor(i)) sets[i.id]--
        if (fits()) break
      }
    }
  }
  if (target != null) {
    // Ajustar un exceso de uno o dos minutos en el plan base sin quitar series ni descansos.
    // No tocar la duración mínima del cardio ni convertir el objetivo en un corte del cronómetro.
    const baseOverage = total() - target
    if (baseOverage > 0 && baseOverage <= 2 && cardio - baseOverage >= MIN_CARDIO_MIN) {
      cardio -= baseOverage
    }
    if (total() > target + 2) {
      // When time is short, keep meaningful strength before dropping whole exercises.
      // First shorten the cardio prescription; every minute here is the same in the guide.
      while (!fits() && cardio > Math.min(MIN_CARDIO_MIN, cardioTarget)) cardio--
      reduce(tail, 2)
      reduce(tail, 1)
      if (!fits()) for (const i of [...strength.slice(1).reverse(), ...core.slice(1).reverse()]) {
        if (fits()) break
        if (!pairedId(i.id) && !timing?.minimumSets?.[i.id]) sets[i.id] = 0
      }
    }
    // Add work only when it gets closer to the target, keeping normal rest, no padding,
    // and allowing a small overage rather than treating the selection as a hard cap.
    for (const i of items.filter(i => i.extra)) {
      const before = total()
      if (before >= target) break
      if (target - before <= 2) break
      sets[i.id] = i.sets
      const after = total()
      if (after > target + 4 || Math.abs(target-after) >= target-before) sets[i.id] = 0
    }
  }
  return { sets, warmup, strength: Math.ceil(secs('strength')/60), core: Math.ceil(secs('core')/60), cardio, transition, totalMin: total(), overBudget: target != null && total() > target + 4 }
}
