import { describe, it, expect } from 'vitest'
import type { Exercise, PastSession } from '../types'
import { recentLoad, recentLoadCandidates } from './recentLoad'

const day = '2026-12-06'
const exercise: Exercise = { id:'row', name:'Remo sentado en polea baja', equipment:'Polea baja', muscle_primary:'Espalda', muscles_secondary:[], load_type:'total', bar_kg:0, min_increment_kg:2.5, rest_seconds:null, rep_min:8, rep_max:12, fixed_note:null, available:true }
const source = { ...exercise, id:'row2', name:'Remo sentado polea agarre neutro' }
function past(date:string, load_kg:number, reps:number, rir:number|null, count=3):PastSession {
  return { date, session_id:date, note:'', sets:Array.from({length:count}, (_,i)=>({load_kg,reps,rir,set_number:i+1})) }
}
const last = past('2026-11-06',35,10,2)
const anchor = past('2026-11-07',50,10,2)
const gain = past('2026-12-03',50,12,2)
const base = { last, sets:3, repMin:8, repMax:12, rirTarget:2, loadType:'total' as const, increment:2.5 }
const weights=(s: ReturnType<typeof recentLoad>) => s.targets.map(t=>t.load_kg)

describe('recentLoad',()=>{
  it('uses the target baseline and one increment, not the other station kilos',()=>{
    const r=recentLoad(base,exercise,day,[{source,past:[gain,anchor]}])
    expect(r.kind).toBe('raise')
    expect(weights(r)).toEqual([37.5,37.5,37.5])
    expect(r.message).toContain(source.name)
  })
  it('does not equate machine or unrelated variants merely because the same muscles work',()=>{
    const machine={...source,equipment:'Máquina'}
    expect(recentLoadCandidates(exercise,[machine])).toEqual([])
    expect(weights(recentLoad(base,exercise,day,[{source:machine,past:[gain,anchor]}]))).toEqual([35,35,35])
  })
  it('requires a recent gain and a paired baseline',()=>{
    for(const history of [[gain],[past('2026-11-28',50,12,2),anchor],[past('2026-12-03',50,10,2),anchor],[gain,past('2026-10-25',50,10,2)]]) {
      const r=recentLoad(base,exercise,day,[{source,past:history}])
      expect(r.referenceOnly).toBe(true)
      expect(weights(r)).toEqual([35,35,35])
    }
  })
  it('does not reward missing RIR, greater effort, fewer sets, or a method block',()=>{
    for(const recent of [past('2026-12-03',50,12,null),past('2026-12-03',50,12,1),past('2026-12-03',50,12,2,2),{...gain,method:'3/7' as const}]) {
      expect(recentLoad(base,exercise,day,[{source,past:[recent,anchor]}]).referenceOnly).toBe(true)
    }
  })
  it('blocks increases on discomfort, deload, and an excessive step',()=>{
    const stats=[{source,past:[gain,anchor]}]
    for(const x of [recentLoad(base,exercise,day,stats,true),recentLoad(base,exercise,day,stats,false,true),
      recentLoad({...base,increment:5},exercise,day,stats),
      recentLoad(base,exercise,day,[{source,past:[{...gain,uncomfortable:true},anchor]}])]) {
      expect(x.referenceOnly).toBe(true)
    }
  })
  it('guards a large automatic load jump without changing the recorded work',()=>{
    const prior = past('2026-12-04',20,12,2)
    const r = recentLoad({...base, last:prior, increment:5},exercise,day,[])
    expect(weights(r)).toEqual([20,20,20])
    expect(r.showReason).toBe(true)
    expect(r.message).toContain('De 20 a 25 kg')
    expect(prior.sets).toHaveLength(3)
    expect(weights(recentLoad({...base,last:prior,increment:2},exercise,day,[]))).toEqual([22,22,22])
    expect(weights(recentLoad({...base,last:prior,increment:5},{...exercise,equipment:'Barra'},day,[]))).toEqual([20,20,20])
    const demonstrated = {...prior, sets:[...prior.sets,{load_kg:25, reps:8, rir:2,set_number:4}]}
    expect(weights(recentLoad({...base,last:demonstrated,increment:5},exercise,day,[]))).toEqual([25,25,25])
  })
  it('guards oversized fixed dumbbell steps but uses the recorded bar weight for a loaded bar',()=>{
    const dumbbell=past('2026-12-04',2.5,12,2)
    const result=recentLoad({...base,last:dumbbell,loadType:'per_hand',increment:2.5},{...exercise,load_type:'per_hand'},day,[])
    expect(result.kind).toBe('repeat');expect(weights(result)).toEqual([2.5,2.5,2.5]);expect(result.message).toContain('kg por mano')
    const bar=past('2026-12-04',20,12,2)
    expect(weights(recentLoad({...base,last:bar,loadType:'plates_per_side_plus_bar',increment:2.5},{...exercise,load_type:'plates_per_side_plus_bar',bar_kg:20},day,[]))).toEqual([22.5,22.5,22.5])
  })
  it('fresh history must have all prescribed sets at the top and the RIR actually recorded',()=>{
    const done = past('2026-12-04',35,12,2)
    expect(weights(recentLoad({...base,last:done},exercise,day,[]))).toEqual([37.5,37.5,37.5])
    for(const x of [past('2026-12-04',35,12,null),past('2026-12-04',35,11,2),past('2026-12-04',35,12,2,2)]) {
      expect(weights(recentLoad({...base,last:x},exercise,day,[]))).toEqual([35,35,35])
    }
  })
})
