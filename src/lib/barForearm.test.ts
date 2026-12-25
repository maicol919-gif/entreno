import { describe, expect, it } from 'vitest'
import { BAR_FOREARM, missingBarForearm } from './barForearm'
import { GUIDES } from '../data/guides'
import { getAnimatedGuide } from '../data/animatedGuides'
import { sideChangeSeconds } from './unilateral'
describe('variantes de antebrazo con barra en polea', () => {
  it('solo añade variantes nuevas y no las vuelve obligatorias', () => {
    const rows = missingBarForearm([{name:BAR_FOREARM[0].name}])
    expect(rows).toHaveLength(3)
    expect(rows.every(x=>x.load_type==='total' && x.avoid_in_plans && x.available)).toBe(true)
    expect(missingBarForearm(BAR_FOREARM)).toEqual([])
  })
  it('documenta el giro de los dedos y muñecas, sin cambiar la identidad del ejercicio', () => {
    const row = BAR_FOREARM[2]
    expect(row.name).toBe('Rotación de antebrazo con barra en polea baja')
    expect(row.setup).toContain('palmas hacia arriba')
    expect(row.steps.join(' ')).toContain('hacia los dedos')
    expect(getAnimatedGuide(row.name)?.video).toBe('giro-barra-polea-baja-v1.mp4')
  })
  it('separa la guía escrita de cada ejercicio sin prestar animaciones de otras variantes', () => {
    for(const x of BAR_FOREARM) {
      expect(GUIDES[x.name]?.setup).toBe(x.setup)
      expect(sideChangeSeconds(x.name)).toBeNull()
      const files = ['flexion-muneca-barra-polea-alta-v1.mp4','extension-muneca-barra-polea-baja-v1.mp4','giro-barra-polea-baja-v1.mp4','flexion-muneca-barra-por-detras-v1.mp4']
      expect(getAnimatedGuide(x.name)?.video).toBe(files[BAR_FOREARM.indexOf(x)])
    }
  })
})
