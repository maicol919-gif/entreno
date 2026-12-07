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
