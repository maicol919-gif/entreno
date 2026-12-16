import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import GuidePanel from './GuidePanel'
import type { Exercise } from '../types'

describe('técnica visible durante el entrenamiento', () => {
  it('muestra la preparación de la apertura, todos los pasos y los errores de montaje', () => {
    const html = renderToStaticMarkup(<GuidePanel exercise={{name:'Aperturas en polea'} as Exercise} />)
    expect(html).toContain('Preparación')
    expect(html).toContain('posición media')
    expect(html).toContain('altura de tus hombros')
    expect(html).toContain('misma carga')
    expect(html).toContain('dos o tres segundos')
    expect(html).toContain('distintas')
  })
  it('conserva la altura del anclaje para ejercicios con guía breve anterior', () => {
    const html = renderToStaticMarkup(<GuidePanel exercise={{name:'Pallof press de pie'} as Exercise} />)
    expect(html).toContain('altura del pecho')
    expect(html).toContain('lado contrario')
  })
})
