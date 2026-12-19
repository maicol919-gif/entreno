import { describe, expect, it } from 'vitest'
import type { PastSession } from '../types'
import { timedProgression } from './timedProgression'

const entry = (date: string, times: number[], uncomfortable = false): PastSession => ({
  session_id: date, date, note: '', uncomfortable,
  sets: times.map((reps, i) => ({ set_number: i + 1, reps, load_kg: null, rir: null })),
})
const base = { today: '2026-12-16', sets: 2, baseSeconds: 30 }
const last = entry('2026-12-14', [80,80])
const prior = entry('2026-12-12', [80,80])
const goal = (p: Parameters<typeof timedProgression>[0]) => timedProgression(p).targets.map(t => t.reps)

describe('timed progression', () => {
  it('does not cap recent recorded seconds at the plan template', () => {
    expect(goal({...base, past:[last]})).toEqual([80,80])
  })
  it('only adds five seconds after comparable complete sessions on separate days', () => {
    expect(goal({...base,past:[last,prior]})).toEqual([85,85])
    expect(goal({...base,past:[last,last]})).toEqual([80,80])
    expect(goal({...base,past:[last,entry('2026-12-12',[80])]})).toEqual([80,80])
    expect(goal({...base,past:[last,entry('2026-12-12',[90,90])]})).toEqual([80,80])
  })
  it('separates sets and does not inflate new sets', () => {
    expect(goal({...base, sets:3, past:[entry('2026-12-14',[80,72]),prior]})).toEqual([80,72,30])
  })
  it('holds back after discomfort, stale history, or in a deload', () => {
    expect(goal({...base,past:[last,prior],discomfort:true})).toEqual([30,30])
    expect(goal({...base,past:[last,prior],deload:true})).toEqual([30,30])
    expect(goal({...base,past:[{...last,uncomfortable:true},prior]})).toEqual([30,30])
    expect(goal({...base,past:[last,{...prior,uncomfortable:true}]})).toEqual([80,80])
    expect(goal({...base,today:'2026-12-25',past:[last,prior]})).toEqual([30,30])
  })
  it('fills only omitted slots from the nearest recent date without adding seconds', () => {
    const partial = { ...last, sets: [{ ...last.sets[0], reps: 78 }] }
    const result = timedProgression({ ...base, baseSeconds: 40, sets: 3, past: [partial, prior, entry('2026-12-11', [95, 95])] })
    expect(result.kind).toBe('repeat')
    expect(result.targets.map(t => t.reps)).toEqual([78, 80, 40])
    expect(result.message).toMatch(/series que faltaron/)
  })

  it('honors actual set numbers even when the previous session missed its first slot', () => {
    const partial = { ...last, sets: [{ ...last.sets[1], reps: 74 }] }
    expect(goal({ ...base, baseSeconds: 40, past: [partial, prior] })).toEqual([80, 74])
    expect(goal({ ...base, baseSeconds: 40, past: [entry('2026-12-14', [0, -5]), prior] })).toEqual([80, 80])
  })

  it('never restores stale or discomfort-carryover targets, or bypasses a deload', () => {
    const partial = { ...last, sets: [last.sets[0]] }
    expect(goal({ ...base, baseSeconds: 40, past: [partial, entry('2026-12-08', [80, 80])] })).toEqual([80, 40])
    expect(goal({ ...base, baseSeconds: 40, past: [partial, { ...prior, uncomfortable: true }, entry('2026-12-11', [90, 90])] })).toEqual([80, 40])
    expect(goal({ ...base, baseSeconds: 40, past: [partial, prior], discomfort: true })).toEqual([40, 40])
    expect(goal({ ...base, baseSeconds: 40, past: [partial, prior], deload: true })).toEqual([40, 40])
  })

  it('uses the base with no valid seconds', () => {
    expect(goal({...base,past:[]})).toEqual([30,30])
    expect(goal({...base,past:[entry('2026-12-14',[0,-10])]})).toEqual([30,30])
  })
})
