const DAY_MS = 86_400_000

function civilDay(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const ms = Date.parse(date + 'T00:00:00Z')
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date ? ms : null
}

/** Recibe las sesiones cerradas con al menos una serie registrada, de todos los ciclos. */
export function latestRoutineDates(rows: readonly { day_id: string | null; date: string }[], today: string): ReadonlyMap<string, string> {
  const dates = new Map<string, string>()
  for (const { day_id: id, date } of rows) {
    if (!id || date > today || civilDay(date) == null) continue
    const saved = dates.get(id)
    if (!saved || date > saved) dates.set(id, date)
  }
  return dates
}

export function routineRecency(date: string | undefined, today: string): string | null {
  const trained = date && civilDay(date)
  const current = civilDay(today)
  if (typeof trained !== 'number' || current == null || trained > current) return null
  const days = (current - trained) / DAY_MS
  return days === 0 ? 'Hoy' : days === 1 ? 'Ayer' : `Hace ${days} días`
}
