import type { SetRow } from '../types'

/** Preserve writes that overlap a load, even if they finish before its response is bound. */
export function createSetHydration() {
  const reads = new Set<(row: SetRow) => void>()
  return {
    noteWrite(row: SetRow) {
      for (const remember of reads) remember(row)
    },
    begin(sessionId: string, exerciseId: string, pending: Iterable<SetRow>) {
      const overlap = new Map<string, SetRow>()
      function remember(row: SetRow) {
        if (row.session_id === sessionId && row.exercise_id === exerciseId) overlap.set(row.id, row)
      }
      for (const row of pending) remember(row)
      reads.add(remember)
      return {
        close: () => { reads.delete(remember) },
        merge(rows: readonly SetRow[]) {
          return rows.map(row => {
            if (row.session_id !== sessionId || row.exercise_id !== exerciseId) return row
            const local = overlap.get(row.id)
            return local ? { ...row, reps: local.reps, load_kg: local.load_kg, rir: local.rir, done: local.done } : row
          })
        },
      }
    },
  }
}
