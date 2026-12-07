type CardioDurationRow = { minutes: number | string | null; protocol?: unknown }

export function recordedCardioSeconds(row: CardioDurationRow): number {
  const protocol = row.protocol
  if (protocol && typeof protocol === 'object' && 'elapsed_seconds' in protocol) {
    const seconds = protocol.elapsed_seconds
    if (typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds >= 0) return seconds
  }
  const minutes = Number(row.minutes)
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes * 60) : 0
}

export function cardioDurationLabel(seconds: number): string {
  const sec = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0
  const minutes = Math.floor(sec / 60)
  const rest = sec % 60
  return minutes ? minutes + ' min' + (rest ? ' ' + rest + ' s' : '') : rest + ' s'
}


/** Explicitly selected protocol duration, otherwise the saved plan. A legacy cap can only shorten it. */
export function guidedMinutes(chosen: number | null, planned?: number, legacyLimit: number | null = null) {
  const preferred = chosen ?? planned ?? null
  return legacyLimit == null ? preferred : Math.min(preferred ?? legacyLimit, legacyLimit)
}
