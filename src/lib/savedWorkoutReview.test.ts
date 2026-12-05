import { describe, expect, it } from 'vitest'
import { reviewCardioTime, reviewGroups, type ReviewSet } from './savedWorkoutReview'

const row = (id: string, exercise_id: string, set_number: number, reps: number | null, load_kg: number | null): ReviewSet =>
  ({ id, exercise_id, set_number, reps, load_kg, is_warmup: false })

describe('revisión de una sesión anterior', () => {
  it('agrupa solo las filas recibidas y mantiene sus pesos y repeticiones en orden de serie', () => {
    const sets = [row('2', 'r', 2, 8, 22.5), row('1', 'r', 1, 12, 20)]
    const [group] = reviewGroups(sets, [
      { id: 'r', name: 'Remo', load_type: 'per_hand' },
      { id: 'p', name: 'Solo en el plan', load_type: 'total' },
    ])
    expect(group.sets.map((set) => set.value)).toEqual(['20 kg/mano · 12 reps', '22,5 kg/mano · 8 reps'])
    expect(sets[0].id).toBe('2')
    expect(reviewGroups([], [])).toEqual([])
  })

  it('muestra planchas como tiempo, sin dar por registrados pesos o series faltantes', () => {
    const sets = [row('1', 'p', 1, 45, 0), row('2', 'p', 2, 60, null), row('3', 'p', 3, 75, null)]
    const [group] = reviewGroups(sets, [{ id: 'p', name: 'Plancha frontal', load_type: 'bodyweight' }])
    expect(group.sets.map((set) => set.value)).toEqual(['45 s', '1 min', '1 min 15 s'])
    expect(reviewGroups([row('4', 'old', 1, null, null)], [])[0].sets[0].value).toBe('Sin detalle')
  })

  it('no redondea una duración de cardio a minutos enteros', () => {
    expect(reviewCardioTime(12.4)).toBe('12,4 min')
    expect(reviewCardioTime(null)).toBe('Sin duración')
  })
})
