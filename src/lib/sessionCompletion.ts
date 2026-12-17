export const CONSISTENCY_MIN_PERCENT = 75

export function sessionCoverage(
  items: readonly { exercise_id: string; sets: number; manuallyAdded?: boolean }[],
  done: Readonly<Record<string, number>>,
) {
  const planned = new Map<string, number>()
  for (const item of items) {
    if (!item.manuallyAdded && Number.isSafeInteger(item.sets) && item.sets > 0) {
      planned.set(item.exercise_id, (planned.get(item.exercise_id) ?? 0) + item.sets)
    }
  }
  let total = 0, performed = 0
  for (const [id, sets] of planned) {
    total += sets
    performed += Math.min(sets, Math.max(0, done[id] ?? 0))
  }
  return {
    total,
    performed,
    qualifies: total > 0 && performed * 100 >= total * CONSISTENCY_MIN_PERCENT,
  }
}
