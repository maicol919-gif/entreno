import type { RealTreadmillStep } from './manualTreadmill'
import type { Segment } from './treadmill'

/** Checkpoint in active seconds. It affects the current planned segment only. */
export type TreadmillAdjustment = { segment: number; at: number; speed: number; incline: number }

const decimal = (input: string, max: number) => {
  const value = input.trim().replace(',', '.')
  return /^\d{1,2}(\.\d{1,2})?$/.test(value) && Number(value) <= max ? Number(value) : null
}
export function parseTreadmillAdjustment(speed: string, incline: string) {
  const a = decimal(speed, 35), b = decimal(incline, 45)
  return a === null || b === null ? null : { speed: a, incline: b }
}

export function activeTreadmillAdjustment(adjustments: readonly TreadmillAdjustment[], segment: number, elapsed: number) {
  return adjustments.filter(a => a.segment === segment && a.at <= elapsed).at(-1)
}

export function recordedTreadmillSteps(segments: readonly Segment[], adjustments: readonly TreadmillAdjustment[], elapsed: number): RealTreadmillStep[] {
  const rows: RealTreadmillStep[] = []
  let offset = 0
  segments.forEach((s, segment) => {
    const end = Math.min(offset + s.sec, elapsed)
    if (end > offset) {
      const saved = new Map<number, TreadmillAdjustment>()
      for (const a of adjustments) if(a.segment === segment && a.at >= offset && a.at < end) saved.set(a.at, a)
      const starts = [...new Set([offset, ...saved.keys()])].sort((a,b)=>a-b)
      starts.forEach((from, i) => {
        const a = saved.get(from)
        rows.push({ start_seconds: from, end_seconds: starts[i+1] ?? end, speed_kmh: a?.speed ?? null, incline_pct: a?.incline ?? null })
      })
    }
    offset += s.sec
  })
  return rows.some(row=>row.speed_kmh != null) ? rows : []
}
