import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { latestRoutineDates, routineRecency } from '../lib/routineRecency'
import RoutineChoices from './RoutineChoices'

const routines = [{ id: 'legs', weekday: 1, name: 'Pierna A' }, { id: 'back', weekday: 2, name: 'Espalda' }]
const today = '2026-03-30'

describe('Última vez en el selector', () => {
  it('cuenta días del calendario incluso al cambiar la hora', () => {
    expect(routineRecency('2026-03-30', today)).toBe('Hoy')
    expect(routineRecency('2026-03-29', today)).toBe('Ayer')
    expect(routineRecency('2026-03-26', today)).toBe('Hace 4 días')
    expect(routineRecency('2026-03-31', today)).toBeNull()
    expect(routineRecency('2026-02-30', today)).toBeNull()
  })
  it('usa la más reciente por ID sin confundir rutinas ni exigir que pertenezcan al ciclo actual', () => {
    const dates = latestRoutineDates([
      { day_id: 'back', date: '2026-03-29' },
      { day_id: 'legs', date: '2026-02-28' },
      { day_id: 'back', date: '2026-03-05' },
      { day_id: null, date: today },
      { day_id: 'legs', date: '2026-04-04' },
    ], today)
    expect([...dates]).toEqual([['back', '2026-03-29'], ['legs', '2026-02-28']])
  })
  it('muestra la referencia debajo de cada rutina sin cambiar el orden ni la selección', () => {
    const html = renderToStaticMarkup(<RoutineChoices routines={routines} selected="legs" lastDates={new Map([['legs', '2026-03-29']])} today={today} onChoose={() => {}} />)
    expect(html).toContain('aria-current="true"><span>Pierna A<small>Ayer</small>')
    expect(html).toContain('Espalda<small>Sin registro</small>')
    expect(html).toContain('Última vez que hiciste cada rutina')
    expect(html).not.toContain('Ya hecha en este ciclo')
  })
  it('no afirma que no hay sesiones si el historial aún no está disponible', () => {
    const html = renderToStaticMarkup(<RoutineChoices routines={routines} selected={null} lastDates={null} today={today} onChoose={() => {}} />)
    expect(html).not.toContain('Sin registro')
  })
})
