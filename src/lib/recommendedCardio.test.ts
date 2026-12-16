import { describe, expect, it } from 'vitest'
import { PERSONAL_DURATION_OPTIONS, personalProtocolFor, recommendedWalkMinutes } from './personalWalk'
import { totalSeconds, capLevel, levelFor } from './treadmill'
import { walkingContext } from './treadmillContext'
import { cardioStartBudget } from './cardioRun'

describe('recommended treadmill duration',()=>{
  it('offers choices from 10 to 45 and retains choices beyond a recommendation or target',()=>{
    expect(PERSONAL_DURATION_OPTIONS).toEqual([10,15,20,25,30,35,40,45])
    expect(recommendedWalkMinutes(25, 18, 45)).toEqual({recommended:25,selected:45,suggestedRemaining:18})
    expect(recommendedWalkMinutes(20, 0, null).selected).toBe(20)
    expect(recommendedWalkMinutes(undefined, null, null).selected).toBe(30)
    expect(cardioStartBudget(45*60,0,null,null).fits).toBe(true)
    expect(cardioStartBudget(45*60,0,25*60_000,null).fits).toBe(false)
  })
  it('keeps exact time, walking speeds and progressive stages across every duration and effort',()=>{
    for(const minutes of PERSONAL_DURATION_OPTIONS){
      for(const feel of ['frescas','normales','cargadas'] as const) {
        for(const level of ['suave','media','dura'] as const) {
          const segments=personalProtocolFor(minutes,level,feel)
          expect(totalSeconds(segments)).toBe(minutes*60)
          expect(segments[0]?.kind).toBe('warm')
          expect(segments.at(-1)?.kind).toBe('cool')
          expect(Math.max(...segments.map(s=>s.speed))).toBeLessThanOrEqual(4)
          expect(Math.max(...segments.map(s=>s.incline))).toBeLessThanOrEqual(12)
          if (level!=='suave' && feel!=='cargadas') {
            const sustained=segments.find(s=>s.label==='Caminata sostenida')!
            const peak=segments.find(s=>s.label==='Pico de pendiente')!
            expect(peak.incline).toBeGreaterThan(sustained.incline)
          }
        }
      }
    }
    expect(personalProtocolFor(9)).toEqual([])
  })
  it('suggests Media after legs when fresh, and Baja with heaviness, discomfort or match',()=>{
    const fresh={feel:'frescas',cap:'dura',optional:true,hold:false,match:'no',recentHard:false} as const
    const level=capLevel(levelFor(fresh.feel),walkingContext(fresh).cap)
    expect(level).toBe('media')
    expect(Math.max(...personalProtocolFor(45,level,'frescas').map(s=>s.incline))).toBe(8)
    for(const ctx of [{...fresh,feel:'cargadas'},{...fresh,match:'hoy'},{...fresh,hold:true}] as const) {
      expect(capLevel(levelFor(ctx.feel),walkingContext(ctx).cap)).toBe('suave')
    }
  })
})
