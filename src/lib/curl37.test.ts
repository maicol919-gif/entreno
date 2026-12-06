import {describe,it,expect} from 'vitest'
import {CURL37_REPS,CURL37_EXERCISE,curl37Pause,curl37Eligible,withCurl37} from './curl37'
describe('3/7 opcional',()=>{
  it('dos bloques con descanso largo entre bloques, sin descanso al terminar',()=>{
    expect(CURL37_REPS).toEqual([3,4,5,6,7,3,4,5,6,7])
    expect(CURL37_REPS.map((_,i)=>curl37Pause(i+1))).toEqual([15,15,15,15,150,15,15,15,15,0])
  })
  it('solo el curl previsto sin series hechas y con tiempo',()=>{
    expect(curl37Eligible(CURL37_EXERCISE,8,true,false)).toBe(true)
    expect(curl37Eligible(CURL37_EXERCISE,7,true,false)).toBe(false)
    expect(curl37Eligible(CURL37_EXERCISE,8,true,true)).toBe(false)
    expect(curl37Eligible('Press banca',20,true,false)).toBe(false)
  })
  it('no cambia los demás ejercicios ni el plan inicial',()=>{
    const original={items:[{exercise_id:'curl',sets:3},{exercise_id:'otro',sets:4}]}
    expect(withCurl37(original,'curl')).toEqual({curl37ExerciseId:'curl',items:[{exercise_id:'curl',sets:10},{exercise_id:'otro',sets:4}]})
    expect(original.items[0].sets).toBe(3)
  })
})
