import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getAnimatedGuide } from './animatedGuides'
import { GUIDES } from './guides'

describe('guías animadas propias', () => {
  it('comparte el remo bilateral solo entre variantes compatibles del catálogo', () => {
    const row = getAnimatedGuide('Remo sentado en polea baja')
    expect(row).toBeDefined()
    for (const name of ['Remo sentado polea agarre neutro', 'Remo sentado a dos manos en polea baja']) {
      expect(getAnimatedGuide(name)).toBe(row)
    }
    for (const incompatible of ['Remo unilateral banco en polea', 'Remo Hammer máquina', 'Jalón al pecho']) {
      expect(getAnimatedGuide(incompatible)).toBeUndefined()
    }
  })

  it('incluye un vídeo y una imagen propios y conserva la guía escrita', () => {
    const row = getAnimatedGuide('Remo sentado en polea baja')!
    expect(GUIDES[row.guideName].steps).toHaveLength(3)
    for (const file of [row.video, row.poster]) {
      expect(existsSync(new URL('../../public/exercise-guides/' + file, import.meta.url))).toBe(true)
    }
  })
})
