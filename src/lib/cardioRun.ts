import type { IntervalConfig, Level, LegsFeel, MatchSoon, Phase, Segment } from './treadmill'

const KEY = 'entreno.cardio.run'
/** Un cardio en curso se considera abandonado pasadas 12 h. */
const MAX_AGE_MS = 12 * 3600 * 1000

export interface Run {
  start: number
  saveId?: string
  mode?: 'guided' | 'custom'
  protocolTitle?: string
  customSegments?: Segment[]
  guided?: Segment[]
  reducedFromPlan?: boolean
  pausedAt?: number
  sessionDate?: string
  level: Level
  phase: Phase
  cfg: IntervalConfig
  reduced: boolean
  sessionId: string
  feel: LegsFeel | null
  match?: MatchSoon
  /** minutos de cardio disponibles (null = sesión completa) */
  minutes?: number | null
  /** minutos de caminata suave extra */
  extraMin?: number
}

/** Cardio guiado en curso. Se guarda la hora de inicio: el tiempo sigue corriendo aunque la página se recargue. */
export function readRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Run | null
    // una sesión guardada por una versión anterior (sin nivel) se descarta
    return r && r.level && Date.now() - r.start < MAX_AGE_MS ? r : null
  } catch {
    return null
  }
}

export function writeRun(r: Run | null) {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r))
    else localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento: el cronómetro sigue en memoria */
  }
}
