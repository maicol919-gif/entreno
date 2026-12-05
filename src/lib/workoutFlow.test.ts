import { describe, expect, it } from 'vitest'
import type {Exercise,RoutineItem,PastSession} from '../types'
import { calendarVariant, canDefer, nextPlanned, orderWorkout, sameWorkoutTiming, startingLoad, wholeWorkout } from './workoutFlow'
import { fullVariant } from './fullRotation'

const ex=(name:string,muscle_primary:string,id=name,load_type:Exercise['load_type']='per_hand'):Exercise=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type,bar_kg:0,min_increment_kg:2,rest_seconds:null,rep_min:8,rep_max:12,fixed_note:null,available:true})
const item=(x:Exercise,position:number):RoutineItem=>({id:'i'+position,day_id:'1',exercise_id:x.id,position,sets:3,rep_min:8,rep_max:12,rir_target:2,start_week:1,block:null,note:null})
describe('flujo de Entreno',()=>{
  it('rota por lunes calendario incluso al cambiar de año',()=>{
    expect(['2026-12-06','2026-12-07','2026-12-13','2026-12-14'].map(calendarVariant)).toEqual(['A','B','B','A'])
    expect(calendarVariant('2027-01-03')).toBe(calendarVariant('2026-12-31'))
    expect(calendarVariant('2027-03-29')).not.toBe(calendarVariant('2027-03-28'))
  })
  it('puede rotar el primer ejercicio y no rellena con un ejercicio fijo por detrás',()=>{
    const a=ex('Press de pecho máquina horizontal','Pecho'), b=ex('Press plano con mancuernas','Pecho')
    expect(fullVariant([item(a,1)],[a,b],'A').items[0].exercise_id).toBe(a.id)
    expect(fullVariant([item(a,1)],[a,b],'B').items[0].exercise_id).toBe(b.id)
    const missing=fullVariant([item(a,1)],[a,{...b,available:false}],'B')
    expect(missing.items).toEqual([]);expect(missing.unavailable).toEqual([a.name])
  })
  it('reconoce los dos remos del catálogo activo que no están en la rutina inicial',()=>{
    const a=ex('Remo sentado en polea baja','Espalda'), b=ex('Remo Hammer máquina','Espalda'), c=ex('Remo unilateral banco en polea','Espalda'), d=ex('Remo a una mano con mancuerna','Espalda');
    const result=fullVariant([item(a,1),item(b,2)],[a,b,c,d],'B');
    expect(result.items.map(i=>i.exercise_id)).toEqual([c.id,d.id]); expect(result.unavailable).toEqual([])
  });
  it('respeta la prioridad, alterna si puede y deja abdomen y agarre al final',()=>{
    const xs=[ex('Press','Pecho'),ex('Aperturas','Pecho'),ex('Remo','Espalda'),ex('Agarre','Antebrazo'),ex('Core','Abdomen')]
    const plan=orderWorkout(xs.map(item),new Map(xs.map(x=>[x.id,x])))
    expect(plan.map(i=>i.exercise_id)).toEqual(['Press','Remo','Aperturas','Core','Agarre'])
  })
  it('permite aplazar solo con cero series y continúa sin sustituir el ejercicio',()=>{
    expect(canDefer(true,0,true)).toBe(true)
    expect(canDefer(true,1,true)).toBe(false)
    expect(canDefer(false,0,true)).toBe(false)
    expect(canDefer(true,0,false)).toBe(false)
    const rows=[{id:'press'},{id:'remo'},{id:'jalón'}]
    expect(nextPlanned(rows,new Set(['remo']),new Set(['press']))?.id).toBe('jalón')
    expect(nextPlanned(rows,new Set(['remo','jalón']),new Set(['press']))).toBeUndefined()
    expect(nextPlanned(rows,new Set(['remo','jalón']),new Set())?.id).toBe('press')
  })
  it('usa peso conservador con equipo y unidad comparables',()=>{
    const newEx=ex('Press banca inclinado mancuernas','Pecho'), source=ex('Press plano con mancuernas','Pecho')
    const last:PastSession={date:'2026-12-01',session_id:'s',note:'',sets:[{load_kg:12,reps:10,rir:2,set_number:1}]}
    expect(startingLoad(newEx,[{source,last}],8)?.kg).toBe(10)
    expect(startingLoad(newEx,[{source:{...source,load_type:'total'},last}],8)).toBeNull()
    expect(startingLoad(newEx,[{source,last:{...last,sets:[{...last.sets[0],rir:0}]} }],8)).toBeNull()
  })
  it('distingue el tiempo elegido del plan cuando 105 y 120 coinciden', () => {
    const items = [{ id: 'legs', sets: 3, group: 'strength' }, { id: 'core', sets: 2, group: 'core' }] as Parameters<typeof wholeWorkout>[0]
    const a = wholeWorkout(items, 105, 30, 120, false)
    const b = wholeWorkout(items, 120, 30, 120, false)
    expect(sameWorkoutTiming(a,b)).toBe(true)
    expect(120 - b.totalMin).toBe(105 - a.totalMin + 15)
    expect(sameWorkoutTiming(a,wholeWorkout(items,45,30,120,false))).toBe(false)
  })
  it('mantiene cardio, core y calentamiento dentro del límite, con agarre voluntario',()=>{
    const plan=[{id:'core',sets:3,group:'core'},{id:'grip',sets:2,group:'grip'},...['a','b','c','d','e'].map(id=>({id,sets:3,group:'strength'}))] as Parameters<typeof wholeWorkout>[0]
    const b=wholeWorkout(plan,45,20,120,false)
    expect(b.totalMin).toBeLessThanOrEqual(45)
    expect(b.totalMin).toBe(b.warmup+b.strength+b.core+b.grip+b.cardio+b.transition)
    expect(b.sets.core).toBeGreaterThan(0);expect(b.sets.grip).toBe(0)
    expect(wholeWorkout(plan,90,20,120,true).sets.grip).toBe(2)
    expect(wholeWorkout(plan,2,20,120,false).overBudget).toBe(true)
  })
})
