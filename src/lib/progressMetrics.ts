import type { Exercise } from '../types'
import { isometricCore } from './sessionDesign'

export type ProgressMetric = 'load' | 'reps' | 'rir'
export type ProgressMeasure = Pick<Exercise, 'name' | 'load_type'>
type RecordedSet = { load_kg: number | null; reps: number | null; rir: number | null }

/** Trend values use the same stored unit as exercise logging; a nominal machine load is separate. */
export function progressMetricFor(ex: ProgressMeasure | undefined, requested: ProgressMetric): ProgressMetric {
  return ex && (isometricCore(ex.name) || (ex.load_type === 'bodyweight' && requested === 'load')) ? 'reps' : requested
}
export function progressMetricUnit(ex: ProgressMeasure | undefined, metric: ProgressMetric): string {
  if (metric === 'rir') return ' RIR medio'
  if (metric === 'reps') return ex && isometricCore(ex.name) ? ' s' : ' reps en una serie'
  switch(ex?.load_type) {
    case 'assistance': return ' kg de asistencia'
    case 'per_hand': return ' kg por mano'
    case 'per_side': return ' kg por lado'
    case 'plates_per_side_plus_bar': return ' kg de discos por lado'
    default: return ' kg'
  }
}
export function progressMetricValue(ex: ProgressMeasure, series: readonly RecordedSet[], metric: ProgressMetric): number | null {
  const effective = progressMetricFor(ex, metric)
  const field = effective === 'load' ? 'load_kg' : effective === 'reps' ? 'reps' : 'rir'
  const values = series.map(s=>s[field]).filter((v): v is number=>v != null && Number.isFinite(v) && (effective === 'reps' ? v>0 : v>=0))
  if (!values.length) return null
  if (effective === 'rir') return Math.round(values.reduce((a,b)=>a+b,0)/values.length*10)/10
  return effective === 'load' && ex.load_type === 'assistance' ? Math.min(...values) : Math.max(...values)
}

/** Subtract calendar days, not elapsed 24-hour periods (DST and near midnight). */
export function civilDaysAgo(today: string, daysAgo: number): string {
  const date = new Date(today + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date.toISOString().slice(0,10)
}

export function bodyWeightInput(input: string): number | null {
  const cleaned = input.trim().replace(',', '.')
  if (!/^\d{1,4}(?:\.\d{1,2})?$/.test(cleaned)) return null
  const kg = Number(cleaned)
  return Number.isFinite(kg) && kg > 0 && kg <= 1000 ? kg : null
}
export type BodyWeightRecord = { date: string; kg: number }
export function bodyWeightWeekStats(rows: readonly BodyWeightRecord[], today: string) {
  const currentStart = civilDaysAgo(today,6), previousStart = civilDaysAgo(today,13)
  const valid = rows.filter(r=>Number.isFinite(r.kg) && r.kg>0 && r.date<=today)
  const current = valid.filter(r=>r.date>=currentStart)
  const previous = valid.filter(r=>r.date>=previousStart && r.date<currentStart)
  const average = (a:BodyWeightRecord[]) => a.length ? a.reduce((sum,r)=>sum+r.kg,0)/a.length : null
  return {current:average(current), previous:average(previous), currentDays:current.length, previousDays:previous.length}
}
