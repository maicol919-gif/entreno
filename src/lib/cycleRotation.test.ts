import { describe, expect, it } from 'vitest'
import type { Exercise, RoutineItem } from '../types'
import { cappedCycleMovements, inRotationPool, replaceCappedStrength } from './cycleRotation'
import { computeCycles } from './cycles'
import { durationSlots, nearDuplicateKey, variedCore } from './sessionDesign'
import { swapPreferences, applySwapPreferences } from './swapMemory'
import type { SavedWorkout } from '../types'
const ex=(name:string, muscle_primary:string):Exercise=>({id:name,name,muscle_primary,muscles_secondary:[],equipment:'Banco',load_type:'total',bar_kg:0,min_increment_kg:2,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true})
const row=(e:Exercise,i:number):RoutineItem=>({id:'i'+i,day_id:'routine',exercise_id:e.id,position:i,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2})
const base=ex('Press plano con mancuernas','Pecho'), machine=ex('Press de pecho máquina horizontal','Pecho'), incline=ex('Press banca inclinado mancuernas','Pecho'), crunch=ex('Crunch abdominal máquina','Abdomen'), cable=ex('Crunch en polea con cuerda','Abdomen'), raise=ex('Elevaciones de piernas colgado','Abdomen'), pallof=ex('Pallof press de pie','Abdomen'), side=ex('Plancha lateral','Abdomen')
const moves=[base,machine,incline,crunch,cable,raise,pallof,side]
const performed=(id:string,...ids:Exercise[])=>({id,workout_plan:null,sets:ids.map(e=>({exercise_id:e.id,is_warmup:false}))})
describe('cycle-wide movement cap',()=>{
  it('counts nonconsecutive appearances, aliases and guided core once per session, then resets on day five',()=>{
    const schedule=Array.from({length:6},(_,i)=>({id:String(i),date:'2026-12-0'+(i+1),startedAt:'12:00',dayNumber:i===2?2:i===5?5:i>2?i:i+1}))
    const records=[performed('0',base,base,crunch),performed('1',incline),performed('2',machine,cable),performed('3',incline),{...performed('4',base),workout_plan:{guidedCore:{moves:[crunch.id,cable.id]}}},performed('5',pallof)]
    const before=computeCycles(schedule.slice(0,5))
    const after=computeCycles(schedule)
    expect(before.completed).toBe(0)
    expect(after.current.sessionIds).toEqual([])
    const capped=cappedCycleMovements(records,before.current.sessionIds,moves)
    expect(capped).toEqual(new Set([nearDuplicateKey(base),nearDuplicateKey(crunch)]))
    expect(inRotationPool(machine,capped)).toBe(false)
    expect(inRotationPool(cable,capped)).toBe(false)
    expect(cappedCycleMovements(records,after.current.sessionIds,moves).size).toBe(0)
  })
  it('honors newer machine changes, refills capped strength and excludes aliases and Pallof from automatic core',()=>{
    const saved={version:1,items:[],exerciseSwaps:[{from:cable.id,to:crunch.id}]} as unknown as SavedWorkout
    const prefs=swapPreferences([saved],moves)
    const original=[row(base,0),row(cable,1)]
    const resolved=applySwapPreferences(original,prefs,moves)
    expect(resolved.map(x=>x.exercise_id)).toEqual([base.id,crunch.id])
    const keys=new Set([nearDuplicateKey(base),nearDuplicateKey(crunch)])
    const pool=moves.filter(e=>inRotationPool(e,keys))
    const replacement=replaceCappedStrength(resolved,moves,keys,new Set())
    const proposal=variedCore(replacement,resolved,pool,'A',[],prefs.explicitRank)
    const result=durationSlots(proposal,resolved,pool,1,'A')
    expect(result.base.some(x=>x.exercise_id===incline.id)).toBe(true)
    expect(result.base.some(x=>x.exercise_id===raise.id)).toBe(true)
    expect([...result.base,...result.extras].some(x=>[base.id,machine.id,crunch.id,cable.id,pallof.id].includes(x.exercise_id))).toBe(false)
    expect(original.map(x=>x.exercise_id)).toEqual([base.id,cable.id])
  })
  it('does not count warmup-only or other cycles, or add future/exhausted movements',()=>{
    const old=performed('old',base)
    const warm={id:'2',workout_plan:null,sets:[{exercise_id:base.id,is_warmup:true}]}
    expect(cappedCycleMovements([old,performed('1',base),warm,performed('3',base)],['1','2','3'],moves).size).toBe(0)
    const keys=new Set([nearDuplicateKey(base)])
    expect(replaceCappedStrength([row(base,0)],moves,keys,new Set([incline.id]))).toEqual([])
  })
})
