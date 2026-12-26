import {describe,it,expect} from 'vitest'
import type {Exercise} from '../types'
import {equivalentPerWeek,muscleVolume,muscleVolumePeriodStart,sumMuscleContributions,WEEKLY_MUSCLE_GOAL} from './muscleVolume'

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

describe('Atribución relevante para hipertrofia (sin cambiar catálogo)',()=>{
  const ex = (id:string,name:string,muscle_primary:string,muscles_secondary:string[])=>Object.freeze({id,name,muscle_primary,muscles_secondary:Object.freeze(muscles_secondary)}) as unknown as Exercise
  const equivalents = (volume:ReturnType<typeof muscleVolume>,group:string,days=7)=>equivalentPerWeek(volume.get(group)?.values()??[],days)
  it.each([
    'Sentadilla Smith','Sentadilla abierta Smith','Sentadilla goblet sin banco',
    'Sentadilla a banco con mancuerna','Sentadilla abierta con mancuerna','Sentadilla Perfect Squat',
    'Prensa de piernas','Prensa lineal inclinada de discos (Linear Leg Press)',
  ])('cuenta el aductor mayor indirecto en %s pero no presume crecimiento femoral',name=>{
    const item=ex('squat',name,'Cuádriceps',['Glúteos','Isquiotibiales'])
    const volume=muscleVolume([{exercise_id:item.id,series:3}],new Map([[item.id,item]]))
    expect(equivalents(volume,'Cuádriceps')).toBe(3)
    expect(equivalents(volume,'Glúteos')).toBe(1.5)
    expect(equivalents(volume,'Aductores')).toBe(1.5)
    expect(equivalents(volume,'Isquiotibiales')).toBe(0)
    expect(item.muscles_secondary).toEqual(['Glúteos','Isquiotibiales'])
  })
  it.each(['Hip thrust','Hip thrust Technogym de discos','Glute Trainer'])('no acredita trabajo de hipertrofia femoral a %s por defecto',name=>{
    const item=ex('thrust',name,'Glúteos',['Isquiotibiales'])
    const volume=muscleVolume([{exercise_id:item.id,series:3}],new Map([[item.id,item]]))
    expect(equivalents(volume,'Glúteos')).toBe(3)
    expect(equivalents(volume,'Isquiotibiales')).toBe(0)
    expect(item.muscles_secondary).toEqual(['Isquiotibiales'])
  })
  it('mantiene el trabajo directo de curl femoral y rumano, distingue otras variantes y conserva el cálculo 1/0,5',()=>{
    const items=[
      ex('curl','Curl femoral sentado','Isquiotibiales',[]),
      ex('rdl','Peso muerto rumano barra','Isquiotibiales',['Glúteos']),
      ex('calf','Gemelo en prensa','Gemelos',[]),
      ex('press','Press de pecho máquina horizontal','Pecho',['Tríceps','Hombros']),
      ex('add','Encogimiento aductor','Aductores',[]),
      ex('press2','Prensa de piernas','Gemelos',[]), // incompatible custom label, do not infer
      ex('custom','Bisagra de cadera personalizada','Glúteos',['Isquiotibiales']),
    ]
    const rows = items.map(item=>({exercise_id:item.id,series:3}))
    const volume=muscleVolume(rows,new Map(items.map(item=>[item.id,item])))
    expect(equivalents(volume,'Isquiotibiales')).toBe(7.5)
    expect(equivalents(volume,'Glúteos')).toBe(4.5)
    expect(equivalents(volume,'Gemelos')).toBe(6)
    expect(equivalents(volume,'Pecho')).toBe(3)
    expect(equivalents(volume,'Tríceps')).toBe(1.5)
    expect(equivalents(volume,'Hombros')).toBe(1.5)
    expect(equivalents(volume,'Aductores')).toBe(3)
    expect(WEEKLY_MUSCLE_GOAL).toBe(12)
  })
  it('no duplica músculos, excluye calentamientos o no realizadas y distingue total del periodo del promedio semanal',()=>{
    const press=ex('press','Prensa de piernas','Cuádriceps',['Glúteos','Aductores','Aductores'])
    const adductor=ex('adductor','Encogimiento aductor','Aductores',[])
    const rows=[
      {exercise_id:press.id,series:6},
      {exercise_id:press.id,series:3,is_warmup:true,done:true},
      {exercise_id:adductor.id,series:4,done:false},
      {exercise_id:adductor.id,series:2,done:true},
    ]
    const volume=muscleVolume(rows,new Map([[press.id,press],[adductor.id,adductor]]))
    expect(sumMuscleContributions(volume.get('Aductores')!.values())).toEqual({direct:2,indirect:6})
    expect(equivalents(volume,'Aductores')).toBe(5)
    expect(equivalents(volume,'Aductores',14)).toBe(2.5)
    expect(equivalents(volume,'Cuádriceps')).toBe(6)
    expect(sumMuscleContributions([])).toEqual({direct:0,indirect:0})
  })
})
