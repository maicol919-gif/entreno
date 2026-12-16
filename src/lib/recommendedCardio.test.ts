import { describe, expect, it } from 'vitest'
import { personalProtocolFor, recommendedWalkMinutes } from './personalWalk'
import { totalSeconds, capLevel, levelFor } from './treadmill'
import { adaptWalk, walkingContext } from './treadmillContext'

describe('recommended treadmill duration',()=>{
  it('offers any whole minute from 10 to the recommendation, within remaining time',()=>{
    expect(recommendedWalkMinutes(20, 18, 13)).toEqual({recommended:20,max:18,selected:13})
    expect(recommendedWalkMinutes(20, 13.9, 17)).toEqual({recommended:20,max:13,selected:13})
    expect(recommendedWalkMinutes(20, null, 25)).toEqual({recommended:20,max:20,selected:20})
    expect(recommendedWalkMinutes(undefined, null, null)).toEqual({recommended:30,max:30,selected:30})
    expect(recommendedWalkMinutes(8, 20, null)).toEqual({recommended:10,max:10,selected:10})
    expect(recommendedWalkMinutes(20, 9.99, null).selected).toBe(null)
  })
  it('keeps the progressive entry and cooldown at every exact duration',()=>{
    for(let minutes=10;minutes<=45;minutes++){
      for(const feel of ['frescas','normales','cargadas'] as const) {
        const ctx={feel,cap:'dura',optional:false,hold:false,match:'no',recentHard:false} as const
        const level=capLevel(levelFor(feel),walkingContext(ctx).cap)
        const segments=adaptWalk(personalProtocolFor(minutes),level,feel,false)
        expect(totalSeconds(segments)).toBe(minutes*60)
        expect(segments[0]?.kind).toBe('warm')
        expect(segments.at(-1)?.kind).toBe('cool')
      }
    }
    expect(personalProtocolFor(9)).toEqual([])
  })
  it('suggests Media after legs when fresh, and Baja with heaviness or a match',()=>{
    const fresh={feel:'frescas',cap:'dura',optional:true,hold:false,match:'no',recentHard:false} as const
    const heavy={...fresh,feel:'cargadas'} as const
    const match={...fresh,match:'hoy'} as const
    expect(capLevel(levelFor(fresh.feel),walkingContext(fresh).cap)).toBe('media')
    expect(capLevel(levelFor(heavy.feel),walkingContext(heavy).cap)).toBe('suave')
    expect(capLevel(levelFor(match.feel),walkingContext(match).cap)).toBe('suave')
  })
})
