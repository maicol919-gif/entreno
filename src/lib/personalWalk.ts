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
  const short = shortWalking(minutes)
  if (short) return short.map(step => reduced ? { ...step, speed: Math.min(step.speed, 4), incline: Math.min(step.incline, 2) } : step)
  const extraMin = Math.max(0, minutes - 30)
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

