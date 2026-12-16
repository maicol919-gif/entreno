import { CARDIO_SHORT_DURATIONS } from './cardioDuration'
import { mergeSteadySegments, type Segment } from './treadmill'

/** High-load walking presets without a running pace, each with a progressive entry and exit. */
function shortWalking(minutes: number): Segment[] | null {
  const blocks = minutes === 10 ? [2, 2, 4, 1, 1] : minutes === 15 ? [3, 3, 6, 1, 2] : minutes === 20 ? [4, 3, 9, 2, 2] : null
  if (!blocks) return null
  const [warm, build, strong, down, cool] = blocks
  return [
    { label: 'Calentamiento', sec: warm * 60, speed: 4, incline: 3, kind: 'warm' },
    { label: 'Entrada progresiva', sec: build * 60, speed: 4, incline: 7, kind: 'warm' },
    { label: 'Caminata exigente', sec: strong * 60, speed: 4, incline: 10, kind: 'fast' },
    { label: 'Bajada', sec: down * 60, speed: 3.8, incline: 6, kind: 'rec' },
    { label: 'Enfriamiento', sec: cool * 60, speed: 3.5, incline: 1, kind: 'cool' },
  ]
}

/** Protocolo personal compartido por Maycol. Se guarda separado del progreso automático de la cinta. */
const PERSONAL_PROTOCOL: Segment[] = [
  { label: 'Calentamiento', sec: 3 * 60, speed: 4.0, incline: 2, kind: 'warm' },
  { label: 'Entrada en ritmo', sec: 5 * 60, speed: 4.5, incline: 8, kind: 'warm' },
  { label: 'Bloque de trabajo', sec: 5 * 60, speed: 5.0, incline: 10, kind: 'fast' },
  { label: 'Pico de intensidad', sec: 5 * 60, speed: 5.0, incline: 14, kind: 'fast' },
  { label: 'Segundo bloque', sec: 5 * 60, speed: 5.5, incline: 10, kind: 'fast' },
  { label: 'Bajada', sec: 4 * 60, speed: 4.5, incline: 5, kind: 'rec' },
  { label: 'Enfriamiento', sec: 3 * 60, speed: 3.5, incline: 0, kind: 'cool' },
]
export const PERSONAL_DURATION_OPTIONS = [...CARDIO_SHORT_DURATIONS, 30, 35, 40, 45]

export function personalProtocolFor(minutes: number, reduced = false): Segment[] {
  if (!Number.isFinite(minutes) || minutes < 10 || minutes > 45) return []
  const rounded = Math.floor(minutes)
  const anchor = rounded >= 20 ? 20 : rounded >= 15 ? 15 : 10
  const short = rounded < 30 ? shortWalking(anchor) : null
  if (short) {
    const extra = rounded - anchor
    // Añade duración gradualmente sin quitar la entrada, la bajada ni el enfriamiento.
    const extraWork = Math.floor(extra / 2) * 60
    return short.map((step, i) => ({
      ...step,
      sec: step.sec + (i === 2 ? extraWork : i === 3 ? extra * 60 - extraWork : 0),
      ...(reduced ? { speed: Math.min(step.speed, 4), incline: Math.min(step.incline, 2) } : {}),
    }))
  }
  const extraMin = Math.max(0, rounded - 30)
  const base = reduced
    ? PERSONAL_PROTOCOL.map((segment) => ({ ...segment, speed: Math.min(segment.speed, 5.0), incline: Math.min(segment.incline, 2), label: `${segment.label} · suave` }))
    : PERSONAL_PROTOCOL
  if (!extraMin) return mergeSteadySegments(base)
  const cooldown = PERSONAL_PROTOCOL[PERSONAL_PROTOCOL.length - 1]
  return mergeSteadySegments([
    ...base.slice(0, -1),
    { label: reduced ? 'Caminata suave extra' : 'Caminata continua extra', sec: extraMin * 60, speed: 4.5, incline: reduced ? 2 : 5, kind: 'rec' },
    reduced ? { ...cooldown, speed: 3.5, incline: 0, label: 'Enfriamiento suave' } : cooldown,
  ])
}


/** La duración recomendada es un techo, no una obligación ni una extensión de la sesión. */
export function recommendedWalkMinutes(planned: number | null | undefined, remaining: number | null, choice: number | null) {
  const recommended = Number.isFinite(planned) && (planned ?? 0) > 0
    ? Math.max(10, Math.min(45, Math.floor(planned!))) : 30
  const max = remaining == null ? recommended : Math.max(0, Math.min(recommended, Math.floor(remaining)))
  return { recommended, max, selected: max < 10 ? null : Math.min(max, Math.max(10, Math.floor(choice ?? max))) }
}
