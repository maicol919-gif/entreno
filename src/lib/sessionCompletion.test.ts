import { describe, expect, it } from 'vitest'
import { sessionCoverage } from './sessionCompletion'

describe('series que cuentan para constancia', () => {
  const plan = [{ exercise_id: 'a', sets: 4 }, { exercise_id: 'b', sets: 4 }]
  it('cuenta exactamente el 75 % de las series previstas', () => {
    expect(sessionCoverage(plan, { a: 4, b: 2 })).toEqual({ total: 8, performed: 6, qualifies: true })
  })
  it('no rellena huecos con series extra o ajenas al plan', () => {
    expect(sessionCoverage(plan, { a: 9, b: 1, otro: 5 })).toEqual({ total: 8, performed: 5, qualifies: false })
  })
  it('no cuenta un plan vacío', () => {
    expect(sessionCoverage([], { a: 1 }).qualifies).toBe(false)
  })
  it('suma correctamente bloques prescritos para el mismo ejercicio', () => {
    expect(sessionCoverage([{ exercise_id: 'a', sets: 2 }, { exercise_id: 'a', sets: 2 }], { a: 3 }).qualifies).toBe(true)
  })
})
