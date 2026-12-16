import { describe, expect, it, vi } from 'vitest'
import { freeStationGuide } from './FreeSession'
import { generateFree } from '../lib/freeWorkout'

vi.mock('../lib/supabase', () => ({supabase: {}}))

describe('free station guides', () => {
  it('offers the exact written guide and clip for the built-in forearm plank', () => {
    const plank = generateFree('calisthenics', 20, new Set(['body']), []).find(step=>step.name==='Plancha frontal')
    expect(plank).toBeDefined()
    const guide = freeStationGuide(plank!)
    expect(guide?.written?.setup).toContain('antebrazos')
    expect(guide?.animation?.guideName).toBe('Plancha frontal')
  })

  it('offers exact motion for every generated work station across the three styles', () => {
    for (const style of ['functional','calisthenics','hybrid'] as const) {
      const steps = generateFree(style, 20, new Set(['body','dumbbells','treadmill','pullup']), [])
      for (const step of steps.filter(s => s.kind === 'work')) {
        expect(freeStationGuide(step)?.animation?.guideName, step.name).toBe(step.name)
        expect(freeStationGuide(step)?.written?.setup, step.name).toBeTruthy()
      }
    }
  })

  it('never substitutes a similar exercise or adds a guide to a custom or non-work station', () => {
    for (const name of ['Plancha frontal inclinada', 'Mi plancha']) {
      expect(freeStationGuide({name,kind:'work'})).toBeUndefined()
    }
    expect(freeStationGuide({name:'Plancha frontal',kind:'rest'})).toBeUndefined()
  })
})
