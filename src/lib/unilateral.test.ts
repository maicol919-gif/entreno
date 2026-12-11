import { describe, expect, it } from 'vitest'
import { sideChangeSeconds } from './unilateral'

describe('changing sides in a working set', () => {
  it.each(['Extensión unilateral de cuádriceps', 'Remo a una mano con mancuerna', 'Curl femoral unilateral sentado', 'Pallof press de pie', 'Plancha lateral', 'Elevación lateral en polea', 'Elevación lateral polea baja',
    'Extensión tríceps polea alta (una mano)', 'Sentadilla búlgara', 'Subida a escalón bajo con apoyo',
    'Curl concentrado con mancuerna', 'Aducción de cadera en polea', 'Abducción de cadera de pie en polea',
    'Flexión de muñeca mancuerna sentado', 'Extensión de muñeca polea baja', 'Patada con una pierna'])('offers a 15-second transition for %s', (name) => {
    expect(sideChangeSeconds(name)).toBe(15)
  })
  it.each(['Press plano con mancuernas', 'Curl martillo alterno de pie', 'Plancha frontal', 'Elevación lateral mancuernas', 'Extensión de cuádriceps', 'Elevación lateral máquina', 'Elevación posterior cruzada polea baja', 'Abductor máquina', 'Remo sentado a dos manos en polea baja', 'Dead bug (toques de talón)'])('preserves ordinary rests for %s', (name) => {
    expect(sideChangeSeconds(name)).toBeNull()
  })
})
