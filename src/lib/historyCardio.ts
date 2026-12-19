import { hasSavedTreadmillSteps } from './manualTreadmill'
import { recordedCardioSeconds } from './cardioDuration'

export const INCLINE_WALK = 'Caminata con inclinación'
export const cardioKinds = {
  liss: 'Cardio suave', hiit: 'HIIT', intervalos: 'Intervalos', media: 'Cardio moderado',
  recuperacion: 'Recuperación', otra: 'Otro cardio',
} as const
export type CardioKind = keyof typeof cardioKinds
export type HistoryCardioMode = 'keep' | 'incline' | CardioKind
export type HistoryCardioLog = {
  id: string; user_id: string; session_id: string; date: string; kind: CardioKind
  machine: string | null; minutes: number; protocol: unknown
}
export type HistoryCardioSession = { id: string; date: string; started_at: string | null }
export type HistoryCardioEntry = HistoryCardioLog & { sessions: HistoryCardioSession }

const dateFormat = new Intl.DateTimeFormat('es-ES', {dateStyle:'long', timeZone:'UTC'})
const clockFormat = new Intl.DateTimeFormat('es-ES', {timeStyle:'short'})
export function historyCardioDate(session: HistoryCardioSession) {
  const started = session.started_at && new Date(session.started_at)
  return dateFormat.format(new Date(session.date + 'T12:00:00Z'))
    + (started && Number.isFinite(started.getTime()) ? ' · ' + clockFormat.format(started) : '')
}

export function historyCardioTitle(row: HistoryCardioLog) {
  const protocol = row.protocol
  if (protocol && typeof protocol === 'object' && 'title' in protocol && typeof protocol.title === 'string' && protocol.title.trim()) {
    return protocol.title
  }
  return cardioKinds[row.kind] ?? 'Cardio'
}

export function historyCardioMinutes(row: HistoryCardioLog) {
  // Decimal input may round stored seconds, but keeping that input untouched is a no-op.
  return String(Math.round(recordedCardioSeconds(row) / 0.6) / 100).replace('.', ',')
}

export function correctionFor(row: HistoryCardioLog, mode: HistoryCardioMode, input: string) {
  const raw = input.trim().replace(',', '.')
  const minutes = Number(raw)
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(raw) || minutes < 0.02 || minutes > 600) return { error: 'Escribe una duración mayor que 0 y de hasta 600 minutos.' } as const
  const durationSame = Number(historyCardioMinutes(row).replace(',', '.')) === minutes
  if ((mode === 'keep' || (mode === 'incline' && historyCardioTitle(row) === INCLINE_WALK)) && durationSame) return { unchanged: true } as const

  if (hasSavedTreadmillSteps(row)) return {error:'Corrige los tramos desde Hoy → Tu constancia para conservar el registro.'} as const

  const kind = mode === 'incline' ? 'otra' : mode === 'keep' ? row.kind : mode
  const machine = mode === 'incline' ? 'Cinta' : row.machine
  const title = mode === 'incline' ? INCLINE_WALK : mode === 'keep' ? historyCardioTitle(row) : cardioKinds[mode]
  const elapsed_seconds = durationSame ? recordedCardioSeconds(row) : Math.round(minutes * 60)
  const oldProtocol = row.protocol
  const save_id = oldProtocol && typeof oldProtocol === 'object' && 'save_id' in oldProtocol && typeof oldProtocol.save_id === 'string'
    ? oldProtocol.save_id : null
  if (mode === 'keep') return {patch:{
    minutes,
    protocol: {...(oldProtocol && typeof oldProtocol === 'object' && !Array.isArray(oldProtocol) ? oldProtocol : {}), elapsed_seconds},
  }} as const
  return { patch: {
    kind, machine, minutes: durationSame ? row.minutes : minutes,
    protocol: { type: 'correccion_manual', title, elapsed_seconds, ...(save_id ? {save_id} : {}) },
    rpe: null, avg_hr: null, distance_km: null, speech_test: null,
  } } as const
}
