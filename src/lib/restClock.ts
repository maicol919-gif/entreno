const REST_RESUME_MS = 15 * 60_000
const MAX_REST_MS = 2 * 60 * 60_000

/** Un descanso vence en hora de reloj aunque el navegador suspenda su JavaScript. */
export function restRemaining(end: number | null, now: number): number {
  return end == null ? 0 : Math.max(0, Math.ceil((end - now) / 1000))
}

/** Recupera también un descanso recién vencido, para avisar al volver a abrir. */
export function recoverRestEnd(saved: string | null, now: number): number | null {
  if (saved == null || saved.trim() === '') return null
  const end = Number(saved)
  return Number.isSafeInteger(end) && end > 0 && end <= now + MAX_REST_MS && end >= now - REST_RESUME_MS ? end : null
}
