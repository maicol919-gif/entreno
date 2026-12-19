import { describe, expect, it } from 'vitest'
import { parseRadar, radarComparison, radarDateAfter, reminderDue, updateRadarReminder, validMark, type RadarMark } from './physicalRadar'
const m = (p: Partial<RadarMark> = {}): RadarMark => ({ area: 'grip', test: 'Agarre mano derecha', value: 30, unit: 'kg', direction: 'more', date: '2026-12-01', id: 'm', ...p })
describe('radar físico', () => {
  it('solo compara la misma medición y unidad', () => {
    const marks = [m(), m({ test: 'Agarre mano izquierda', date: '2026-12-02' }), m({ unit: 's', date: '2026-12-03' }), m({ test: ' agarre  mano derecha ', value: 33, date: '2026-12-04' })]
    expect(radarComparison(marks, 'grip')?.change).toBeCloseTo(0.1)
    expect(radarComparison(marks, 'legs')).toBeNull()
  })
  it('considera mejora un tiempo menor cuando se indica', () => {
    const marks = [m({ direction: 'less', unit: 's', value: 60 }), m({ direction: 'less', unit: 's', value: 54, date: '2026-12-04' })]
    expect(radarComparison(marks, 'grip')?.change).toBeCloseTo(0.1)
  })
  it('no inventa referencias sin comparación válida', () => {
    expect(radarComparison([m(), m({ direction: 'less', date: '2026-12-04' })], 'grip')?.change).toBeNull()
  })
  it('valida fechas, medidas y almacenamiento', () => {
    expect(validMark(m({ date: '2026-02-31' }))).toBe(false)
    expect(validMark(m({ value: 0 }))).toBe(false)
    expect(parseRadar(null)).toEqual({ marks: [], remind: null, intervalWeeks: 4 })
    expect(() => parseRadar('{"marks":[{}],"remind":null}')).toThrow()
    expect(parseRadar(JSON.stringify({ marks: [m()], remind: null })).marks).toEqual([m()])
  })
  it('pospone sin activar un aviso antes de la fecha elegida', () => {
    const date = radarDateAfter(new Date(2026, 11, 28, 12), 7)
    expect(date).toBe('2027-01-04')
    expect(reminderDue(date, '2027-01-03')).toBe(false)
    expect(reminderDue(date, date)).toBe(true)
    expect(reminderDue(null, date)).toBe(false)
  })

  it('preserva marcas y fecha de un aviso antiguo y adopta cuatro semanas sin modificar el almacenamiento', () => {
    const legacy = { marks: [m()], remind: '2026-03-08' }
    expect(parseRadar(JSON.stringify(legacy))).toEqual({ ...legacy, intervalWeeks: 4 })
    expect(parseRadar(JSON.stringify({ ...legacy, intervalWeeks: 6 }))).toEqual({ ...legacy, intervalWeeks: 6 })
    expect(() => parseRadar(JSON.stringify({ ...legacy, intervalWeeks: 7 }))).toThrow()
  })

  it('rearma desde el día de revisión; posponer o quitar no altera la frecuencia ni las marcas', () => {
    const before = parseRadar(JSON.stringify({ marks: [m()], remind:'2026-03-28', intervalWeeks:2 }))
    const now = new Date(2026, 2, 29, 0, 5)
    expect(updateRadarReminder(before, now, 'regular')).toEqual({ ...before, remind: '2026-04-12' })
    expect(updateRadarReminder(before, now, 'snooze')).toEqual({ ...before, remind: '2026-04-05' })
    expect(updateRadarReminder(before, now, 'remove')).toEqual({ ...before, remind: null })
  })
})
