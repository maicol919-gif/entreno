import type { PastSession } from '../types'

export const equipmentKey = (exerciseId: string) => 'entreno.equipment.v1.' + exerciseId

export function previousSetSummary(sets: PastSession['sets'], weight: (kg: number) => string, timed = false) {
  const num = (n: number | null | undefined) => n ?? '–'
  const rir = (n: number | null | undefined) => n == null ? 'sin RIR' : 'RIR ' + (n >= 3 ? '3+' : n)
  if (sets.length === 0) return ''
  if (timed) return sets.map(s => num(s.reps)).join(' / ') + ' s'
  const first = sets[0]
  if (sets.every(s => s.load_kg === first.load_kg && s.rir === first.rir)) {
    return [first.load_kg == null ? null : weight(first.load_kg), sets.map(s => num(s.reps)).join(' / ') + ' reps', rir(first.rir)].filter(Boolean).join(' · ')
  }
  return sets.map((s, i) => 'S' + (s.set_number ?? i + 1) + ': ' + [s.load_kg == null ? null : weight(s.load_kg), num(s.reps) + ' reps', rir(s.rir)].filter(Boolean).join(' · ')).join(' / ')
}
