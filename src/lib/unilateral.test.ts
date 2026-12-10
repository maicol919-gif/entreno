import { describe, expect, it } from 'vitest'
import { sideChangeSeconds } from './unilateral'

describe('changing sides in a working set', () => {
  it.each(['Extensión unilateral de cuádriceps', 'Remo a una mano con mancuerna', 'Curl femoral unilateral sentado', 'Pallof press de pie', 'Plancha lateral'])('offers a 15-second transition for %s', (name) => {
    expect(sideChangeSeconds(name)).toBe(15)
  })
  it.each(['Press plano con mancuernas', 'Curl martillo alterno de pie', 'Plancha frontal', 'Elevación lateral mancuernas', 'Extensión de cuádriceps'])('preserves ordinary rests for %s', (name) => {
    expect(sideChangeSeconds(name)).toBeNull()
  })
})
