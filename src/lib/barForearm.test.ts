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
  it('separa la guía escrita de cada ejercicio sin prestar animaciones de otras variantes', () => {
    for(const x of BAR_FOREARM) {
      expect(GUIDES[x.name]?.setup).toBe(x.setup)
      expect(sideChangeSeconds(x.name)).toBeNull()
      const files = ['flexion-muneca-barra-polea-alta-v1.mp4','extension-muneca-barra-polea-baja-v1.mp4',undefined,'flexion-muneca-barra-por-detras-v1.mp4']
      expect(getAnimatedGuide(x.name)?.video).toBe(files[BAR_FOREARM.indexOf(x)])
    }
  })
})
