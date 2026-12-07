export const WORKOUT_DURATION_OPTIONS = [45, 60, 90, 105, 120] as const

export interface DurationPlan {
  target: number
  totalMin: number
  strength: number
}

export interface RecentDuration {
  sameRoutine: boolean
  date: string
  started_at: string
  ended_at: string | null
}

const MAX_SAMPLES = 5
const MIN_REAL_MINUTES = 30
const MAX_REAL_MINUTES = 150
const ATTAINABLE_MARGIN = 7

/** Suggest a target chip, not a time limit. Samples must be completed workouts with real timestamps. */
export function suggestDuration(
  plans: readonly DurationPlan[],
  recent: readonly RecentDuration[],
  baseEstimate?: number,
): number | null {
  const valid = plans.filter(plan => WORKOUT_DURATION_OPTIONS.some(x => x === plan.target)
    && Number.isFinite(plan.totalMin) && plan.totalMin > 0
    && Number.isFinite(plan.strength) && plan.strength > 0)
  if (valid.length === 0) return null

  const samples = recent.flatMap((row) => {
    if (!row.ended_at || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(Date.parse(row.date))) return []
    const start = Date.parse(row.started_at)
    const end = Date.parse(row.ended_at)
    const minutes = (end - start) / 60000
    return minutes >= MIN_REAL_MINUTES && minutes <= MAX_REAL_MINUTES
      ? [{ sameRoutine: row.sameRoutine, date: row.date, start, minutes }] : []
  }).sort((a,b) => b.date.localeCompare(a.date) || b.start-a.start)
  const sameRoutine = samples.filter(row => row.sameRoutine)
  const typical = (sameRoutine.length ? sameRoutine : samples).slice(0,MAX_SAMPLES)
    .map(row => row.minutes).sort((a,b) => a-b)
  const midpoint = Math.floor(typical.length/2)
  const reference = typical.length ? (typical[midpoint] + typical[Math.floor((typical.length-1)/2)])/2
    : baseEstimate != null && Number.isFinite(baseEstimate) && baseEstimate > 0 ? baseEstimate : null

  const mismatch = (plan: DurationPlan) => Math.abs(plan.target - plan.totalMin)
  // Prefer honest choices rather than suggesting a duration that the routine cannot deliver.
  const attainable = valid.filter(plan => mismatch(plan) <= ATTAINABLE_MARGIN)
  const pool = attainable.length ? attainable : valid
  return [...pool].sort((a,b) =>
    (reference == null ? 0 : Math.abs(a.totalMin-reference) - Math.abs(b.totalMin-reference)
      || Math.abs(a.target-reference) - Math.abs(b.target-reference))
    || mismatch(a)-mismatch(b) || a.target-b.target
  )[0].target
}
