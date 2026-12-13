import {describe,it,expect} from 'vitest'
import type {Exercise} from '../types'
import {equivalentPerWeek,muscleVolume} from './muscleVolume'

describe('Objetivo semanal',()=>{
  it('suma directas e indirectas sin duplicarlas y muestra el promedio semanal',()=>{
    const ex = (id:string,muscle_primary:string,muscles_secondary:string[])=>({id,muscle_primary,muscles_secondary} as Exercise)
    const catalog=new Map([['bench',ex('bench','Pecho',['Pecho','Tríceps','Tríceps'])],['tri',ex('tri','Tríceps',[])]])
    const rows=[...Array.from({length:6},()=>({exercise_id:'bench'})),...Array.from({length:9},()=>({exercise_id:'tri'})),{exercise_id:'no-exercise'}]
    const counts=muscleVolume(rows,catalog)
    expect(equivalentPerWeek(counts.get('Pecho')!.values(),7)).toBe(6)
    expect(equivalentPerWeek(counts.get('Tríceps')!.values(),7)).toBe(12)
    expect(equivalentPerWeek(counts.get('Tríceps')!.values(),30)).toBe(2.8)
    expect(counts.get('Tríceps')!.get('bench')).toEqual({direct:0,indirect:6})
    expect(equivalentPerWeek([],7)).toBe(0)
  })
})
