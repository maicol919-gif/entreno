import type { IntervalConfig, Level, LegsFeel, MatchSoon, Phase, Segment, SpeechTest } from './treadmill'

import type { TreadmillAdjustment } from './liveTreadmill'

const KEY = 'entreno.cardio.run'
/** Un cardio en curso se considera abandonado pasadas 12 h. */
const MAX_AGE_MS = 12 * 3600 * 1000

export interface Run {
  start: number
  treadmillAdjustments?: TreadmillAdjustment[]
  saveId?: string
  mode?: 'guided' | 'custom'
  protocolId?: string
  protocolTitle?: string
  walkEffort?: Level
  walkVariant?: string
  customSegments?: Segment[]
  guided?: Segment[]
  reducedFromPlan?: boolean
  /** Comprobación opcional, marcada mientras el aviso está activo. */
  speechResult?: SpeechTest
  pausedAt?: number
  /** Hora de cierre anticipado, congelada al volver o recargar. */
  endedAt?: number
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

/** Revalidar justo al iniciar evita usar una cuenta visual que ya quedó obsoleta. */
export function cardioStartBudget(plannedSec: number, at: number, deadline: number | null, maxMinutes: number | null) {
  const remainingMs = deadline != null ? Math.max(0, deadline - at) : maxMinutes != null ? maxMinutes * 60_000 : Infinity
  return { fits: plannedSec * 1000 <= remainingMs, remainingWholeMinutes: Number.isFinite(remainingMs) ? Math.floor(remainingMs / 60_000) : null }
}

export function cardioElapsedSeconds(run: Pick<Run, 'start' | 'pausedAt' | 'endedAt'>, at: number, deadline: number | null) {
  return Math.max(0, Math.floor((Math.min(at, deadline ?? Infinity, run.pausedAt ?? Infinity, run.endedAt ?? Infinity) - run.start) / 1000))
}

/** No reutilizar la pausa al cerrar ni registrar una comprobación fuera de su momento. */
export function canRecordCardioSpeech(run: Pick<Run, 'mode' | 'level' | 'pausedAt' | 'endedAt'> | null, seconds: number, window: { from: number; to: number } | null): boolean {
  return run != null && run.mode !== 'custom' && run.level !== 'suave' &&
    run.pausedAt == null && run.endedAt == null && window != null &&
    seconds >= window.from && seconds < window.to
}
