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

export const CARDIO_SHORT_DURATIONS = [10, 15, 20] as const

export const TREADMILL_DURATION_OPTIONS = [...CARDIO_SHORT_DURATIONS, 25, 30, 35, 40, 45] as const

/** Keep the standard choice when possible; otherwise start on the longest preset that fits. */
export function preferredCardioOption<T>(options: readonly { value: T; minutes: number }[], preferred: T, budget: number | null): T {
  if (budget == null) return preferred
  const fitting = options.filter(option => option.minutes <= budget)
  return fitting.find(option => option.value === preferred)?.value ?? fitting.reduce<(typeof options)[number] | undefined>(
    (best, option) => !best || option.minutes > best.minutes ? option : best, undefined,
  )?.value ?? preferred
}
