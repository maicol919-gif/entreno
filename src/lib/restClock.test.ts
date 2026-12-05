import { describe, expect, it } from 'vitest'
import { recoverRestEnd, restRemaining } from './restClock'

const now = Date.parse('2026-12-05T13:00:00Z')
describe('descanso al volver de pantalla bloqueada', () => {
  it('recalcula contra la hora de fin aunque no haya habido ningún tick', () => {
    const end = now + 90_000
    expect(restRemaining(end, now)).toBe(90)
    expect(restRemaining(end, now + 64_999)).toBe(26)
    expect(restRemaining(end, now + 90_000)).toBe(0)
    expect(restRemaining(end, now + 460_000)).toBe(0)
  })
  it('permite recuperar un descanso pendiente o recién vencido después de recargar', () => {
    expect(recoverRestEnd(String(now + 12_500), now)).toBe(now + 12_500)
    expect(recoverRestEnd(String(now - 8_000), now)).toBe(now - 8_000)
    expect(recoverRestEnd(String(now - 16 * 60_000), now)).toBeNull()
  })
  it('ignora campos vacíos, inválidos o restos de una hora imposible', () => {
    for (const saved of [null, '', 'no', 'Infinity', '0', String(now + 10_000_000)]) {
      expect(recoverRestEnd(saved, now)).toBeNull()
    }
  })
})
