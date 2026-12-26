import { civilDaysAgo } from './progressMetrics'

export type OverviewSeries = {date: string; session_id: string; rir: number | null}

/** A calendar strip is based on closed, recorded work series only, not inferred rest or recovery. */
export function trainingWeek(rows: readonly OverviewSeries[], today: string) {
  const days = Array.from({length: 7}, (_, index) => ({date: civilDaysAgo(today, 6-index), series: 0}))
  const byDate = new Map(days.map(day => [day.date, day]))
  for (const row of rows) {
    const day = byDate.get(row.date)
    if (day) day.series++
  }
  return days
}

export function overviewEffort(rows: readonly OverviewSeries[]) {
  const valid = rows.map(r => r.rir).filter((value): value is number => value != null && Number.isFinite(value) && value >= 0 && value <= 3)
  // 3 means 3+ in the app. A numerical average would imply false precision.
  return {recorded: valid.length, total: rows.length, nearLimit: valid.filter(value => value <= 1).length}
}

export function muscleMapBand(series: number, target: number): 0 | 1 | 2 | 3 {
  return !Number.isFinite(series) || series <= 0 || target <= 0 ? 0 : series >= target ? 3 : series >= target/2 ? 2 : 1
}
