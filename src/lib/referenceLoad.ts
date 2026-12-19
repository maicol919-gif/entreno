import type { SetRow } from '../types'

type WeightRow = Pick<SetRow, 'done' | 'is_warmup' | 'load_kg'>

/** The suggested load only fills changed, unfinished working sets. */
export function referenceLoadChanges<T extends WeightRow>(rows: readonly T[], kg: number): T[] {
  return rows.filter(row => !row.done && !row.is_warmup && row.load_kg !== kg)
}
