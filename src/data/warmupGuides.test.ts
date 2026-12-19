import { existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildGeneralWarmup } from '../lib/generalWarmup'
import { getAnimatedGuide } from './animatedGuides'
import { getWarmupGuide } from './warmupGuides'
import assets from './warmupGuideAssets.json'

const publicGuide = (file: string) => fileURLToPath(new URL('../../public/exercise-guides/' + file, import.meta.url))

describe('guías revisadas', () => {
  it('cubre los 32 identificadores que programa el calentamiento', () => {
    const found = new Set<string>(), clips = new Set<string>()
    for (const firstMuscle of ['Pecho', 'Espalda', 'Cuádriceps', 'Abdomen']) {
      for (let rotationIndex = 0; rotationIndex < 7; rotationIndex++) {
        for (const { id, label } of buildGeneralWarmup({ targetMinutes: 120, firstMuscle, rotationIndex }).steps) {
          const g = getWarmupGuide(id, label)
          found.add(id)
          expect(g?.description).toBe('Demostración: ' + label)
          expect(existsSync(publicGuide(g!.poster))).toBe(true)
          expect(statSync(publicGuide(g!.video)).size).toBeGreaterThan(8000)
          clips.add(g!.video)
        }
      }
    }
    for (const rotationIndex of [0,1]) {
      const plan = buildGeneralWarmup({ targetMinutes:120, firstMuscle:'Hombros', shoulderDay:true, rotationIndex })
      for (const { id, label } of plan.steps) {
        const g = getWarmupGuide(id, label)!
        found.add(id)
        expect(existsSync(publicGuide(g.poster))).toBe(true)
        expect(statSync(publicGuide(g.video)).size).toBeGreaterThan(8000)
        clips.add(g.video)
      }
    }
    expect([...found].sort()).toEqual(Object.keys(assets).sort())
    expect(found.size).toBe(32)
    expect(clips.size).toBe(24)
    expect(getWarmupGuide('no-existe', 'Prueba')).toBeUndefined()
  })

  it('asigna sus propias guías a los dos primeros gestos de pierna con apoyo', () => {
    const moves = buildGeneralWarmup({ targetMinutes: 120, firstMuscle: 'Cuádriceps', rotationIndex: 0 }).steps.slice(0, 2)
    expect(moves.map(({ id }) => id)).toEqual(['ankle-knee-over-foot', 'hip-mobility-supported'])
    expect(moves.map(({ id, label }) => getWarmupGuide(id, label)?.video)).toEqual([
      'warmup-v1/supported-ankle-knee-over-foot-v1.mp4',
      'warmup-v1/supported-hip-lateral-shift-v1.mp4',
    ])
  })

  it('solo reemplaza las tres variantes aprobadas y no el press neutro', () => {
    const checks = [
      ['Press plano con mancuernas', 'press-plano-mancuernas-v3'],
      ['Press banca inclinado mancuernas', 'press-inclinado-mancuernas-v3'],
      ['Crunch abdominal máquina', 'crunch-abdominal-maquina-v4'],
      ['Press inclinado con mancuernas agarre neutro', 'press-inclinado-mancuernas-neutro-v2'],
    ]
    for (const [name, slug] of checks) {
      const row = getAnimatedGuide(name)!
      expect(row.video).toBe(slug + '.mp4')
      expect(row.poster).toBe(slug + '.webp')
      expect(existsSync(publicGuide(row.video))).toBe(true)
      expect(existsSync(publicGuide(row.poster))).toBe(true)
    }
  })
})
