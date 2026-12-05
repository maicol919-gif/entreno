import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ANIMATED_GUIDES, getAnimatedGuide } from './animatedGuides'
import { GUIDES } from './guides'

describe('guías animadas propias', () => {
  it('comparte el remo bilateral solo entre variantes compatibles del catálogo', () => {
    const row = getAnimatedGuide('Remo sentado en polea baja')
    expect(row).toBeDefined()
    for (const name of ['Remo sentado polea agarre neutro', 'Remo sentado a dos manos en polea baja']) {
      expect(getAnimatedGuide(name)).toBe(row)
    }
    for (const incompatible of ['Remo unilateral banco en polea', 'Remo Hammer máquina']) {
      expect(getAnimatedGuide(incompatible)).toBeUndefined()
    }
    expect(getAnimatedGuide('Crunch abdominal máquina')?.video).toBe('crunch-abdominal-maquina-v2.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.variantNote).toContain('almohadilla')
    expect(getAnimatedGuide('Jalón al pecho')).not.toBe(row)
  })

  it('solo muestra las variantes de equipo, postura y agarre que realmente representa', () => {
    for (const incompatible of ['Hip thrust', 'Hip thrust Smith', 'Curl martillo alterno de pie',
      'Crunch en polea con cuerda', 'Press inclinado Smith', 'Press inclinado con mancuernas agarre neutro',
      'Press sentado con mancuernas agarre neutro', 'Jalón máquina unilateral',
      'Elevación lateral mancuernas', 'Extensión tríceps con cuerda', 'Elevación gemelo sentado']) {
      expect(getAnimatedGuide(incompatible), incompatible).toBeUndefined()
    }
    expect(getAnimatedGuide('Glute Trainer')?.variantNote).toContain('Nautilus')
    expect(getAnimatedGuide('Extensión tríceps polea alta (una mano)')?.variantNote).toContain('individual')
    expect(getAnimatedGuide('Crunch')?.video).toBe('crunch-suelo-animado-v2.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.video).toBe('crunch-abdominal-maquina-v2.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.variantNote).toContain('almohadilla')
    expect(getAnimatedGuide('Jalón al pecho')?.video).toBe('jalon-al-pecho-v2.mp4')
    expect(getAnimatedGuide('Jalón al pecho agarre neutro')?.video).toBe('jalon-al-pecho-neutro-v2.mp4')
    expect(getAnimatedGuide('Jalón al pecho agarre neutro')?.variantNote).toContain('palmas enfrentadas')
  })

  it('no confunde estabilidad ni pausas del core entre variantes', () => {
    expect(getAnimatedGuide('Plancha frontal')?.video).toBe('plancha-frontal-loop-v2.mp4')
    expect(getAnimatedGuide('Plancha frontal inclinada')).toBeUndefined()
    expect(getAnimatedGuide('Pallof press de pie')?.video).toBe('pallof-de-pie-v2.mp4')
    expect(getAnimatedGuide('Pallof press con pausa')?.video).toBe('pallof-con-pausa-v2.mp4')
    expect(getAnimatedGuide('Pallof press con pausa')?.variantNote).toContain('Pausa')
  })

  it('tiene archivos distintos para cada vídeo con su póster y guía escrita propios', () => {
    expect(ANIMATED_GUIDES.length).toBeGreaterThanOrEqual(23)
    expect(new Set(ANIMATED_GUIDES.map(g => g.video)).size).toBe(ANIMATED_GUIDES.length)
    expect(new Set(ANIMATED_GUIDES.map(g => g.poster)).size).toBe(ANIMATED_GUIDES.length)
    for (const row of ANIMATED_GUIDES) {
      expect(GUIDES[row.guideName]?.steps?.length ?? 0, row.guideName).toBeGreaterThan(0)
      for (const file of [row.video, row.poster]) {
        const path = new URL('../../public/exercise-guides/' + file, import.meta.url)
        expect(existsSync(path), file).toBe(true)
        expect(statSync(path).size, file).toBeLessThan(400 * 1024)
      }
    }
  })
})
