import { describe, expect, it } from 'vitest'
import type { Exercise, SavedWorkout } from '../types'
import { addSessionExercise } from './addSessionExercise'
import { BENCH_KNEE_ELBOW, DECLINE_CRUNCH, ONE_ARM_PREACHER, manualExerciseOptions } from './manualExercise'
import { availableForWorkout } from './sessionDesign'
import { sideChangeSeconds } from './unilateral'

const plan: SavedWorkout = { version:1, variant:'A', items:[], maxMinutes:null, cardioMinutes:0,
  cardioOptional:true, restSeconds:120, week:1 }
const manual = (name:string):Exercise => ({ ...manualExerciseOptions(plan,[],'').find(x=>x.seed.name===name)!.seed, id:name })
describe('explicit exercise options from reels', () => {
  it('offers the variants before creating any catalog entries', () => {
    expect(manualExerciseOptions(plan,[],'predicador brazo').map(x=>x.seed.name)).toEqual([ONE_ARM_PREACHER])
    expect(manualExerciseOptions(plan,[],'crunch declinado').map(x=>x.seed.name)).toEqual([DECLINE_CRUNCH])
    expect(manualExerciseOptions({...plan,special:'smith'},[],'')).toEqual([])
  })
  it('reuses the available account entry, excludes variants from auto plans and retains unilateral behavior', () => {
    const curl = manual(ONE_ARM_PREACHER), crunch = manual(DECLINE_CRUNCH)
    expect(manualExerciseOptions(plan,[curl,crunch],'predicador')[0]?.exercise).toBe(curl)
    expect(manualExerciseOptions(plan,[{...crunch,available:false}],'crunch declinado')).toEqual([])
    expect([curl,crunch].map(availableForWorkout)).toEqual([false,false])
    expect([curl.name,crunch.name].map(sideChangeSeconds)).toEqual([15,null])
  })
  it('adds the bench knee-to-elbow only as a manual bodyweight option', () => {
    const option = manualExerciseOptions(plan,[],'rodilla codo banco')[0]!
    expect(option.seed.name).toBe(BENCH_KNEE_ELBOW)
    expect(option.seed.load_type).toBe('bodyweight')
    const bench = manual(BENCH_KNEE_ELBOW)
    expect(availableForWorkout(bench)).toBe(false)
    expect(sideChangeSeconds(bench.name)).toBeNull()
    const updated = addSessionExercise(plan,bench,'day',2)!
    expect(updated.items).toEqual([expect.objectContaining({exercise_id:bench.id,manuallyAdded:true})])
    expect(manualExerciseOptions(updated,[bench],'rodilla codo')).toEqual([])
  })
  it('adds only on explicit selection and never duplicates recased rows in the plan', () => {
    const crunch = manual(DECLINE_CRUNCH)
    const updated = addSessionExercise(plan,crunch,'day',2)!
    expect(plan.items).toEqual([])
    expect(updated.items).toEqual([expect.objectContaining({exercise_id:crunch.id,manuallyAdded:true,sets:2})])
    expect(manualExerciseOptions(updated,[{...crunch,name:crunch.name.toUpperCase()}],'crunch declinado')).toEqual([])
  })
})

it('seated calf substitution keeps the original slot, other items and series, only before work', async()=>{
  const {SEATED_CALF_SEED,replaceUnstartedCalf}=await import('./manualExercise')
  const a={id:'a',day_id:'1',exercise_id:'smith-calf',position:1,sets:3,rep_min:8,rep_max:12,rir_target:2,start_week:1,note:null,block:null}
  const b={...a,id:'b',exercise_id:'extension'}
  const base={...plan,items:[a,b]}
  const newEx={...SEATED_CALF_SEED,id:'seated-calf'}
  const amended=replaceUnstartedCalf(base,'a',newEx,0)!
  expect(amended.items[0]).toMatchObject({id:'a',sets:3,exercise_id:'seated-calf'})
  expect(amended.items[1]).toEqual(b)
  expect(base.items[0]).toEqual(a)
  expect(replaceUnstartedCalf(base,'a',newEx,1)).toBeNull()
  expect(newEx.load_type).toBe('per_side')
})

it('conserva las tres opciones de core como manuales y no altera rutinas', async()=>{
  const {REVERSE_CRUNCH,VERTICAL_SCISSORS,SEATED_PEDAL}=await import('./manualExercise')
  for(const name of [REVERSE_CRUNCH,VERTICAL_SCISSORS,SEATED_PEDAL]){
    const ex=manual(name)
    expect(availableForWorkout(ex)).toBe(false)
    expect(ex.load_type).toBe('bodyweight')
    expect(manualExerciseOptions({...plan,items:[{...addSessionExercise(plan,ex,'day',2)!.items[0]}]},[ex],name)).toEqual([])
  }
  expect(plan.items).toEqual([])
})
