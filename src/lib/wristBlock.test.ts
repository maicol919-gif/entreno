import {describe,expect,it} from 'vitest'
import type {Exercise,RoutineItem,SavedWorkout} from '../types'
import {completeSavedWrist,durationSlots,wristSupplement,nearDuplicateKey,isDirectWrist} from './sessionDesign'
import {inRotationPool} from './cycleRotation'
const ex=(name:string,muscle_primary='Antebrazo'):Exercise=>({id:name,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas',load_type:'total',bar_kg:0,min_increment_kg:1,rep_min:12,rep_max:15,rest_seconds:60,fixed_note:null,available:true})
const row=(e:Exercise,i:number):RoutineItem=>({id:'i'+i,day_id:'d',exercise_id:e.id,position:i,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2})
const upper=ex('Press de pecho','Pecho'), leg=ex('Prensa de piernas','Cuádriceps')
const flex=ex('Flexión de muñeca mancuerna sentado'), flexCable={...ex('Flexión de muñeca polea baja'),equipment:'Polea'}
const extension=ex('Extensión de muñeca mancuerna sentado'), rotate=ex('Rotación de antebrazo con mancuerna a una mano'), neutral=ex('Curl de muñeca neutro con mancuernas')
const inverse=ex('Curl inverso con barra Z')
const catalog=[upper,leg,flex,flexCable,extension,rotate,neutral,inverse]
const rows=[row(upper,1),row(flex,2)]
const plan:SavedWorkout={version:1,variant:'A',items:rows,maxMinutes:null,cardioMinutes:20,cardioOptional:true,restSeconds:120,week:2}
describe('mínimo tres movimientos de muñeca',()=>{
  it('completa flexión, extensión y rotación sin duplicar movimientos',()=>{
    expect(wristSupplement(rows,catalog,catalog,'A')).toEqual([extension,rotate])
    expect(wristSupplement(rows,catalog,catalog,'B')).toEqual([extension,neutral])
    expect(wristSupplement([row(upper,1)],catalog,catalog,'A')).toEqual([flex,extension,rotate])
    const result=durationSlots(rows,rows,catalog,3,'A')
    expect(result.focusIds).toHaveLength(3)
    expect(result.base.filter(r=>isDirectWrist(catalog.find(e=>e.id===r.exercise_id)!))).toHaveLength(3)
  })
  it('respeta descartes, cap del ciclo, piernas y disponibilidad',()=>{
    const pool=catalog.filter(e=>inRotationPool(e,new Set([nearDuplicateKey(rotate)])))
    expect(wristSupplement(rows,catalog,pool,'A')).toEqual([extension,neutral])
    expect(wristSupplement(rows,catalog,pool.map(e=>e===extension?{...e,available:false}:e),'A')).toEqual([neutral])
    expect(wristSupplement(rows,catalog,pool.map(e=>e===extension?{...e,avoid_in_plans:true}:e),'A')).toEqual([neutral])
    expect(wristSupplement([row(leg,1)],catalog,catalog,'A')).toEqual([])
    expect(wristSupplement(rows,catalog,catalog,'A',new Set([extension.id,rotate.id]))).toEqual([neutral])
  })
  it('completa el plan ya iniciado de forma idempotente y sin reescribir los ejercicios previos',()=>{
    const amended=completeSavedWrist(plan,catalog,catalog,'d')!
    expect(amended.items.slice(0,rows.length)).toEqual(rows)
    expect(amended.items.slice(rows.length).map(x=>[x.exercise_id,x.sets,x.rir_target,x.manuallyAdded])).toEqual([[extension.id,2,3,true],[rotate.id,2,3,true]])
    expect(amended.cardioMinutes).toBe(plan.cardioMinutes)
    expect(completeSavedWrist(amended,catalog,catalog,'d')).toBeNull()
    expect(completeSavedWrist({...plan,special:'smith'},catalog,catalog,'d')).toBeNull()
    expect(completeSavedWrist({...plan,week:7},catalog,catalog,'d')?.items.slice(2).every(x=>x.sets===1)).toBe(true)
    expect(plan.items).toEqual(rows)
  })
})
