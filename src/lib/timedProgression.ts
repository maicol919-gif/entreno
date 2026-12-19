import type { PastSession } from '../types'
import type { Suggestion } from './progression'
import { isRecentLoad } from './recentLoad'

interface Params {
  past: PastSession[]
  sets: number
  baseSeconds: number
  today: string
  discomfort?: boolean
  deload?: boolean
}
const flagged = (last: PastSession) => last.uncomfortable || /dolor|molesti|incomod/i.test(last.note_type ?? '')
const secondsBySet = (session: PastSession) => new Map(session.sets.flatMap(s =>
  s.reps != null && Number.isInteger(s.reps) && s.reps > 0 ? [[s.set_number, s.reps] as const] : [],
))

/** Same exercise only. Seconds are stored in reps, not governed by the catalog rep range. */
export function timedProgression({ past, sets, baseSeconds, today, discomfort, deload }: Params): Suggestion {
  const count = Array.from({ length: sets }, (_, i) => i + 1)
  const targets = (fn: (i: number) => number) => count.map(i => ({ reps: fn(i), load_kg: null }))
  const last = past[0]
  const latest = last ? secondsBySet(last) : new Map<number, number>()
  if (discomfort || (last && flagged(last)) || deload || (last && !isRecentLoad(today, last.date))) {
    return {
      kind: 'repeat', referenceOnly: true,
      message: discomfort || (last && flagged(last))
        ? 'Marcaste molestia. No subas el tiempo; acorta la serie o cambia de ejercicio si vuelve a molestar.'
        : deload ? 'En descarga usa el tiempo base como referencia, sin subir.'
        : 'Tras más de una semana sin esta variante, vuelve con el tiempo base y ajústalo según cómo te sientas.',
      targets: targets(i => Math.min(baseSeconds, latest.get(i) ?? baseSeconds)),
    }
  }
  // A partial session may omit a series even though we have a recent, valid
  // result for that exact slot. Never reuse from another variant (loadPast
  // supplies this exercise only), carry over across a discomfort flag, or
  // treat a recovered series as evidence for increasing the goal.
  const recovered = new Map<number, number>()
  if (last && count.some(i => !latest.has(i))) {
    for (const older of past.slice(1)) {
      if (!isRecentLoad(today, older.date) || flagged(older)) break
      if (older.date >= last.date) continue
      const olderTimes = secondsBySet(older)
      for (const i of count) {
        const previousSeconds = olderTimes.get(i)
        if (!latest.has(i) && !recovered.has(i) && previousSeconds != null) recovered.set(i, previousSeconds)
      }
      if (count.every(i => latest.has(i) || recovered.has(i))) break
    }
  }
  if (!last || !(latest.size || recovered.size)) return {
    kind: 'new',
    message: 'Aún no hay un tiempo comparable registrado para esta variante. Empieza por el tiempo base y anota los segundos reales.',
    targets: targets(() => baseSeconds),
  }
  const fallback = Math.min(baseSeconds, ...latest.values())
  const prior = past[1]
  const previous = prior ? secondsBySet(prior) : new Map<number, number>()
  const canRaise = !recovered.size && prior && prior.date < last.date && isRecentLoad(last.date, prior.date) && !flagged(prior)
    && count.every(i => latest.has(i) && previous.has(i) && latest.get(i)! >= Math.max(baseSeconds, previous.get(i)!))
  return {
    kind: canRaise ? 'raise' : 'repeat',
    message: canRaise
      ? 'Ya sostuviste estos tiempos en dos sesiones. Prueba 5 s más por serie solo si mantienes la postura sin molestias.'
      : recovered.size
        ? 'Mantén tus segundos registrados. Para las series que faltaron la última vez, usa su último tiempo reciente sin subir.'
        : 'Usa tus segundos de la última vez en esta misma variante. Registra el tiempo real sin perder la postura.',
    targets: targets(i => (latest.get(i) ?? recovered.get(i) ?? fallback) + (canRaise ? 5 : 0)),
  }
}
