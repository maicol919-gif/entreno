import {describe, expect, it} from 'vitest'
import type {Exercise, RoutineItem, SavedWorkout} from '../types'
import {remainingMuscleVolume, selectedVolumeSession, type VolumeSession} from './plannedMuscleVolume'
import {equivalentPerWeek} from './muscleVolume'

const row = (id: string, exercise_id: string, sets: number) => ({id, exercise_id, sets}) as RoutineItem
const set = (id: string, exercise_id: string, done = true, is_warmup = false) => ({id, exercise_id, done, is_warmup})
const ex = (id: string, muscle_primary: string, muscles_secondary: string[] = []) => ({id, muscle_primary, muscles_secondary}) as Exercise
const catalog = new Map([
  ['press', ex('press', 'Pecho', ['Tríceps','Tríceps'])], ['pushdown', ex('pushdown', 'Tríceps')],
  ['core', ex('core','Abdomen')], ['curl', ex('curl','Bíceps')], ['old', ex('old','Espalda')],
])
const today = '2026-12-13'
const plan: SavedWorkout = {version:1,variant:'A',items:[row('slot-a','press',4)],maxMinutes:null,cardioMinutes:0,cardioOptional:true,restSeconds:120,week:1}
const active: VolumeSession = {id:'active', date:today, status:'in_progress', source:'app', day_id:'day1', workout_plan:plan, sets:[]}
const equivalent = (groups: ReturnType<typeof remainingMuscleVolume>['remaining'], group: string) => equivalentPerWeek(groups.get(group)?.values() ?? [], 7)

describe('Series de la rutina elegida', () => {
  it('solo muestra un plan guardado en curso hoy; nunca sugiere el de otro día', () => {
    expect(selectedVolumeSession([active], today)?.plan).toBe(plan)
    expect(selectedVolumeSession([],today)).toBeNull()
    for (const blocked of [
      {...active, date:'2026-12-12'}, {...active, status:'done' as const}, {...active, status:'incomplete' as const},
      {...active, source:'app_incomplete'}, {...active, workout_plan:null},
      {...active, workout_plan:{...plan, freeStyle:'functional' as const}},
      {...active, day_id:null},
    ]) expect(selectedVolumeSession([blocked],today)).toBeNull()
    expect(selectedVolumeSession([active, {...active,id:'other'}],today)).toBeNull()
    expect(selectedVolumeSession([{...active,day_id:null,workout_plan:{...plan,special:'smith'}}],today)?.plan.special).toBe('smith')
  })

  it('separa sin duplicarlas las hechas de las pendientes, mantiene directas/indirectas e ignora calentamientos y borradores', () => {
    const working = set('w1','press')
    const report = remainingMuscleVolume([row('a','press',4),row('duplicate','press',2),row('t','pushdown',2)], [
      working, working, set('w2','press'), set('warm','press',true,true), set('draft','pushdown',false),
    ],catalog)
    expect(equivalent(report.performed,'Pecho')).toBe(2)
    expect(equivalent(report.performed,'Tríceps')).toBe(1)
    expect(equivalent(report.remaining,'Pecho')).toBe(2)
    expect(equivalent(report.remaining,'Tríceps')).toBe(3)
  })

  it('respeta sustituciones, descartes, core guiado y 3/7, sin borrar series extra', () => {
    const report = remainingMuscleVolume([row('a','press',1),row('t','pushdown',2),row('ab','core',3),row('b','curl',10)], [
      set('w1','press'),set('w2','press'),set('w3','old'),set('w4','curl'),
    ],catalog,{seconds:60,moves:['core'],replacedItemIds:['ab']},'curl')
    expect(equivalent(report.performed,'Pecho')).toBe(2)
    expect(equivalent(report.performed,'Espalda')).toBe(1)
    expect(equivalent(report.performed,'Bíceps')).toBe(0)
    expect(equivalent(report.remaining,'Pecho')).toBe(0)
    expect(equivalent(report.remaining,'Espalda')).toBe(0)
    expect(equivalent(report.remaining,'Abdomen')).toBe(0)
    expect(equivalent(report.remaining,'Bíceps')).toBe(0)
    expect(equivalent(report.remaining,'Tríceps')).toBe(2)
  })
  it('aplica la misma atribución corregida a la sesión en curso, sin cambiar el plan ni los registros',()=>{
    const press={...ex('legpress','Cuádriceps',['Glúteos']),name:'Prensa lineal inclinada de discos (Linear Leg Press)'}
    const thrust={...ex('thrust','Glúteos',['Isquiotibiales']),name:'Hip thrust Technogym de discos'}
    const curl={...ex('hamcurl','Isquiotibiales'),name:'Curl femoral sentado'}
    const currentCatalog=new Map([press,thrust,curl].map(item=>[item.id,item]))
    const items=[row('a','legpress',3),row('b','thrust',3),row('c','hamcurl',3)]
    const sets=[set('p1','legpress'),set('t1','thrust'),set('tw','thrust',true,true),set('draft','hamcurl',false)]
    const before=JSON.stringify({items,sets})
    const report=remainingMuscleVolume(items,sets,currentCatalog)
    expect(equivalent(report.performed,'Aductores')).toBe(.5)
    expect(equivalent(report.remaining,'Aductores')).toBe(1)
    expect(equivalent(report.performed,'Glúteos')).toBe(1.5)
    expect(equivalent(report.remaining,'Glúteos')).toBe(3)
    expect(equivalent(report.performed,'Isquiotibiales')).toBe(0)
    expect(equivalent(report.remaining,'Isquiotibiales')).toBe(3)
    expect(JSON.stringify({items,sets})).toBe(before)
  })

})
