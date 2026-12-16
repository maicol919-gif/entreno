import { describe, expect, it } from 'vitest'
import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { corePosition,guidedPhases,ordinaryItems,replaceableCore } from './guidedCore'

const mk=(id:string,name:string,change:Partial<Exercise>={}):Exercise=>({id,name,muscle_primary:'Abdomen',available:true,rep_min:8,rep_max:12,muscles_secondary:[],equipment:null,load_type:'total',bar_kg:0,min_increment_kg:1,rest_seconds:null,fixed_note:null,...change})
const front=mk('f','Plancha frontal'),side=mk('s','Plancha lateral'),cable=mk('p','Pallof press de pie'),bird=mk('b','Bird dog')
const row=(id:string,exercise_id:string):RoutineItem=>({id,exercise_id,day_id:'d',position:1,sets:2,rep_min:8,rep_max:12,rir_target:2,start_week:1,block:null,note:null})
const base:SavedWorkout={version:1,variant:'A',items:[row('i1','f'),row('i2','s'),row('strong','x')],maxMinutes:null,cardioMinutes:10,cardioOptional:true,restSeconds:100,week:1,guidedCoreEnabled:true}
const map=new Map([front,side,cable,bird].map(e=>[e.id,e]))
describe('guided core',()=>{
  it('uses the mat if an eligible block exists and labels both sides',()=>{
    const phases=guidedPhases([front,side,cable,bird],new Set())
    expect(phases.map(p=>p.seconds)).toEqual([20,10,20,10,20,10,20])
    expect(phases.filter(p=>p.move).map(p=>p.move?.id)).toEqual(['f','s','s','b'])
    expect(phases[3]?.label).toBe('Cambia de lado')
    expect(phases[2]?.move?.name).toContain('izquierda')
    expect(phases[4]?.move?.name).toContain('derecha')
  })
  it('ignores flagged aliases, unavailable options, excluded dead bug and avoided movements',()=>{
    expect(guidedPhases([front,mk('alias','Plancha Peso corporal'),side,{...cable,available:false},{...bird,avoid_in_plans:true},mk('dead','Dead Bug')],new Set(['f']))).toEqual([])
  })
  it('rotates order using recently performed moves, including across aliases',()=>{
    const phases=guidedPhases([front,side,bird,mk('alias','Plancha Peso corporal')],new Set(),[new Set(['alias','s']),new Set(['f'])])
    expect(phases[0]?.move?.id).toBe('b')
  })
  it('offers two rounds of flexion, stability and obliques without restoring excluded aliases',()=>{
    const crunch=mk('cr','Crunch'), alias=mk('cr-alias','Crunch en colchoneta')
    const phases=guidedPhases([crunch,front,side,cable,bird],new Set())
    expect(phases.flatMap(p=>p.move?[p.move.id]:[])).toEqual(['cr','b','s','s','cr','b','s','s'])
    expect(phases.find(p=>p.label==='Vuelta 2')?.seconds).toBe(15)
    expect(phases.reduce((total,p)=>total+p.seconds,0)).toBe(165)
    expect(guidedPhases([crunch,front,side,cable,bird],new Set(),[new Set(['b','s'])]).flatMap(p=>p.move?[p.move.id]:[])).toEqual(['cr','f','p','p','cr','f','p','p'])
    expect(guidedPhases([crunch,alias,front,side,bird],new Set([alias.id])).some(p=>p.move?.id===crunch.id)).toBe(false)
  })
  it('handles phase boundaries and large clock jumps without skipping repetitions in saved data',()=>{
    const phases=guidedPhases([front,side,cable,bird],new Set())
    expect(corePosition(phases,19_998)).toEqual({index:0,seconds:1})
    expect(corePosition(phases,20_000)).toEqual({index:1,seconds:10})
    expect(corePosition(phases,30_500)).toEqual({index:2,seconds:20})
    expect(corePosition(phases,110_000)).toEqual({index:7,seconds:0})
  })
  it('only replaces untouched optional core, preserving original workouts and strength rows',()=>{
    expect(replaceableCore(base,map,{}).map(i=>i.id)).toEqual(['i1','i2'])
    expect(replaceableCore(base,map,{f:1})).toEqual([])
    expect(replaceableCore({...base,guidedCoreEnabled:false},map,{})).toEqual([])
    expect(replaceableCore({...base,superset:{firstId:'strong',secondId:'i2'}},map,{})).toEqual([])
    const log={seconds:80,moves:['f','s'],replacedItemIds:['i1','i2']}
    expect(ordinaryItems(base.items,log).map(i=>i.id)).toEqual(['strong'])
    expect(base.items).toHaveLength(3)
  })
})
