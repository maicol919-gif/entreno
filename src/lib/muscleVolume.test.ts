import {describe,it,expect} from 'vitest'
import type {Exercise} from '../types'
import {equivalentPerWeek,muscleVolume,muscleVolumePeriodStart} from './muscleVolume'

describe('Objetivo semanal',()=>{
  it('usa la misma ventana inclusiva aunque cambie la hora y al cruzar el año',()=>{
    expect(muscleVolumePeriodStart('2026-10-26',7)).toBe('2026-10-20')
    expect(muscleVolumePeriodStart('2026-03-31',7)).toBe('2026-03-25')
    expect(muscleVolumePeriodStart('2027-01-03',7)).toBe('2026-12-28')
    expect(muscleVolumePeriodStart('2026-03-31',30)).toBe('2026-03-02')
    expect(muscleVolumePeriodStart('2026-03-31',90)).toBe('2026-01-01')
  })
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
