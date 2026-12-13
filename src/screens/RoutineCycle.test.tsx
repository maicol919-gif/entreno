import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import RoutineCycle from './RoutineCycle'

const names = { 1: 'Pierna A', 2: 'Espalda, bíceps y core', 4: 'Pierna B' }
describe('Tu constancia', () => {
  it('empieza con cinco espacios vacíos y sin días de la semana', () => {
    const html = renderToStaticMarkup(<RoutineCycle cycle={6} order={[]} names={names} />)
    expect(html).toContain('0 de 5')
    expect(html.match(/aria-label="Espacio pendiente"/g)).toHaveLength(5)
    expect(html).not.toContain('<svg')
    expect(html).not.toMatch(/Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo/)
  })
  it('muestra los iconos y etiquetas en el orden completado', () => {
    const html = renderToStaticMarkup(<RoutineCycle cycle={6} order={[2, 1]} names={names} />)
    expect(html).toContain('2 de 5')
    expect(html.match(/<svg/g)).toHaveLength(2)
    expect(html).toContain('>Espalda<')
    expect(html).toContain('>Cuádr.<')
    expect(html.indexOf('Espalda, bíceps y core')).toBeLessThan(html.indexOf('Pierna A'))
    expect(html).not.toContain('✓')
  })
})


it('muestra ×2 y ×3 en el mismo icono sin aumentar las rutinas distintas', () => {
  const html = renderToStaticMarkup(<RoutineCycle cycle={6} order={[2, 1, 4]} counts={{ 2:2, 1:3, 4:1 }} names={names} />)
  expect(html).toContain('3 de 5')
  expect(html).toContain('Espalda, bíceps y core · 2 veces en este ciclo')
  expect(html).toContain('Pierna A · 3 veces en este ciclo')
  expect(html).toContain('>×2<')
  expect(html).toContain('>×3<')
  expect(html).not.toContain('×1')
  expect(html.match(/<svg/g)).toHaveLength(3)
})
