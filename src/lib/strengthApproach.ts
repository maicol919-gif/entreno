import type { Exercise } from '../types'

export interface StrengthApproach {
  reps: number[]
  betweenSeconds: 60
  beforeWorkSeconds: 120 | 180
  estimatedSeconds: number
}

/** Practical presets, not a universal optimal rest or load. See PMID 32971729 and 40423278. */
export function strengthApproach(exercise: Pick<Exercise,'name'|'load_type'>, workRepMin: number): StrengthApproach {
  const compound = /press|sentadilla|prensa|peso muerto|remo|jal[oó]n|hip thrust|glute trainer|dominada/i.test(exercise.name)
  const two = compound && workRepMin <= 8 && exercise.load_type !== 'bodyweight' && exercise.load_type !== 'assistance'
  const reps = two ? [6, 4] : [6]
  const betweenSeconds = 60
  const beforeWorkSeconds = two && workRepMin <= 6 ? 180 : 120
  // About 30 seconds to perform each set; rest after the final set is counted here, not again in work sets.
  return { reps, betweenSeconds, beforeWorkSeconds, estimatedSeconds: reps.length*30+(reps.length-1)*betweenSeconds+beforeWorkSeconds }
}

/** Use the first work set and the same machine/load convention. Never round up into the work load. */
export function approachLoads(reference: number | null, exercise: Pick<Exercise,'load_type'|'min_increment_kg'>, series: number): (number | null)[] {
  const fractions = series >= 2 ? [0.5, 0.75] : series === 1 ? [0.6] : []
  return fractions.map(fraction => {
    const step = exercise.min_increment_kg
    if (reference == null || !Number.isFinite(reference) || reference <= 0 || !Number.isFinite(step) || step <= 0
      || exercise.load_type === 'assistance' || exercise.load_type === 'bodyweight') return null
    const load = Math.floor((reference * fraction + 1e-8) / step) * step
    return load > 0 && load < reference ? Math.round(load * 100) / 100 : null
  })
}
