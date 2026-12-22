import { describe, expect, it } from 'vitest'
import { PERSONAL_DURATION_OPTIONS, personalProtocolFor, twoHillsProtocolFor } from './personalWalk'
import { totalSeconds } from './treadmill'
import { personalWalkingContext } from './treadmillContext'
import { isWalkingIntervalProtocol } from './norwegianWalk'

describe('optional two hills walk', () => {
  it('keeps the existing duration and intensity ceiling for every leg feeling and effort', () => {
    for (const minutes of PERSONAL_DURATION_OPTIONS) {
      for (const feel of ['frescas','normales','cargadas',null] as const) {
        for (const level of ['suave','media','dura'] as const) {
          const segments = twoHillsProtocolFor(minutes,level,feel)
          const normal = personalProtocolFor(minutes,level,feel)
          expect(totalSeconds(segments)).toBe(minutes*60)
          expect(segments.every(s=>s.sec>0 && s.speed<=4 && s.incline>=0)).toBe(true)
          expect(segments[0]).toMatchObject({kind:'warm',incline:0})
          expect(segments.at(-1)).toMatchObject({kind:'cool',incline:0})
          expect(Math.max(...segments.map(s=>s.incline))).toBe(Math.max(...normal.map(s=>s.incline)))
          const first = segments.findIndex(s=>s.label==='Primera cuesta')
          const rec = segments.findIndex(s=>s.label==='Recuperación entre cuestas')
          const second = segments.findIndex(s=>s.label==='Segunda cuesta')
          expect(first).toBeLessThan(rec)
          expect(rec).toBeLessThan(second)
          expect(segments[rec].incline).toBeLessThan(segments[first].incline)
          expect(segments[rec].incline).toBeLessThan(segments[second].incline)
          expect(segments[second].sec).toBeLessThanOrEqual(300)
          if (level==='suave'||feel==='cargadas') expect(segments.some(s=>s.kind==='fast')).toBe(false)
        }
      }
    }
    expect(twoHillsProtocolFor(9,'dura','frescas')).toEqual([])
    expect(twoHillsProtocolFor(46,'dura','normales')).toEqual([])
  })
  it('respects post-leg, recent intensity, match and discomfort caps, and is not 4×4', () => {
    const base={feel:'frescas',cap:'dura',optional:false,hold:false,match:'no',recentHard:false} as const
    for (const [ctx,peak] of [
      [{...base,optional:true},8],
      [{...base,recentHard:true},8],
      [{...base,hold:true},2],
      [{...base,match:'hoy'},2],
      [{...base,feel:'cargadas'},1],
    ] as const) {
      const effort=personalWalkingContext(ctx,false,'dura').effort
      expect(Math.max(...twoHillsProtocolFor(25,effort,ctx.feel).map(s=>s.incline))).toBe(peak)
    }
    expect(isWalkingIntervalProtocol('recommended_walk')).toBe(false)
  })
})
