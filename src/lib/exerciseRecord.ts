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

/** Short, plain-language headline. Exact reps, load and reserve remain in the disclosure. */
export function previousWorkoutHeadline(sets: PastSession['sets'], weight: (kg: number) => string, timed = false) {
  if (sets.length === 0) return 'Sin series registradas'
  const count = sets.length + (sets.length === 1 ? ' serie' : ' series')
  function range(values: (number | null)[], format: (n: number) => string, unit: string) {
    const known = values.filter((n): n is number => n != null)
    if (!known.length) return null
    const low = Math.min(...known), high = Math.max(...known)
    return low === high ? format(low) + unit : format(low) + ' a ' + format(high) + unit
  }
  const reps = range(sets.map(s => s.reps), String, timed ? ' s' : ' reps')
  const first = sets[0].load_kg
  const load = !timed && first != null && sets.every(s => s.load_kg === first) ? 'con ' + weight(first)
    : !timed && sets.some(s => s.load_kg != null) ? 'cargas en detalle' : null
  return [count + (reps ? ' de ' + reps : '') + (load?.startsWith('con ') ? ' ' + load : ''), load === 'cargas en detalle' ? load : null].filter(Boolean).join(' · ')
}
