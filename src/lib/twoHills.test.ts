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
          expect(segments.every(s=>s.sec>0 && s.speed<=4.5 && s.incline>=0)).toBe(true)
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
          if (level==='suave') expect(segments.some(s=>s.kind==='fast')).toBe(false)
        }
      }
    }
    expect(twoHillsProtocolFor(9,'dura','frescas')).toEqual([])
    expect(twoHillsProtocolFor(46,'dura','normales')).toEqual([])
  })
  it('context advises a recovery level but all explicit intensities produce different protocols', () => {
    const base={feel:'frescas',cap:'dura',optional:false,hold:false,match:'no',recentHard:false} as const
    for (const [ctx,recommendation] of [
      [{...base,optional:true},'media'],
      [{...base,recentHard:true},'media'],
      [{...base,hold:true},'suave'],
      [{...base,match:'hoy'},'suave'],
      [{...base,feel:'cargadas'},'suave'],
    ] as const) {
      expect(personalWalkingContext(ctx,false,null).effort).toBe(recommendation)
      const peaks = (['suave','media','dura'] as const).map(choice=>{
        const effort=personalWalkingContext(ctx,false,choice).effort
        expect(effort).toBe(choice)
        return Math.max(...twoHillsProtocolFor(30,effort,ctx.feel).map(s=>s.incline))
      })
      expect(peaks[0]).toBeLessThan(peaks[1])
      expect(peaks[1]).toBeLessThan(peaks[2])
    }
    expect(isWalkingIntervalProtocol('recommended_walk')).toBe(false)
  })
})
