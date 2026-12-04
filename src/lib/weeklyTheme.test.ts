import { describe, expect, it } from 'vitest'
import { weeklyTheme, WEEKLY_THEMES } from './weeklyTheme'

const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min)
describe('color de la semana calendario', () => {
  it('mantiene lavanda hasta el domingo y cambia el lunes local', () => {
    expect(weeklyTheme(local(2026, 11, 30)).id).toBe('lavanda')
    expect(weeklyTheme(local(2026, 12, 6, 23, 59)).id).toBe('lavanda')
    expect(weeklyTheme(local(2026, 12, 7)).id).toBe('azul')
  })
  it('no se reinicia al cambiar de año', () => {
    expect(weeklyTheme(local(2026, 12, 31))).toBe(weeklyTheme(local(2027, 1, 1)))
    expect(weeklyTheme(local(2027, 1, 4))).not.toBe(weeklyTheme(local(2027, 1, 3)))
  })
  it('rota seis colores y luego vuelve a lavanda', () => {
    const ids = Array.from({ length: 7 }, (_, i) => weeklyTheme(local(2026, 11, 30 + 7 * i)).id)
    expect(ids.slice(0, 6)).toEqual(WEEKLY_THEMES.map((theme) => theme.id))
    expect(ids[6]).toBe('lavanda')
    expect(weeklyTheme(local(2026, 11, 29)).id).toBe('rosa')
  })
})
