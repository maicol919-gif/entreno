import { describe, expect, it } from 'vitest'
import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { additionalExerciseOptions, addSessionExercise, RUSSIAN_TWIST_SEED } from './addSessionExercise'
import { replaceableCore } from './guidedCore'
import { sessionCoverage } from './sessionCompletion'

const ex: Exercise = { ...RUSSIAN_TWIST_SEED, id:'twist', load_type:'total',
  muscles_secondary:[], bar_kg:0, available:true, fixed_note:null }
const base: RoutineItem = { id:'base', day_id:'day', exercise_id:'base-ex', position:1, sets:3,
  rep_min:10, rep_max:12, rir_target:2, start_week:1, note:null, block:null }
const plan: SavedWorkout = { version:1, variant:'A', items:[base], maxMinutes:null,
  cardioMinutes:30, cardioOptional:true, restSeconds:120, week:2, guidedCoreEnabled:true }
describe('add exercise to current session', ()=>{
  it('creates three real planned slots for the requested exercise and preserves original items', ()=>{
    const updated=addSessionExercise(plan,ex,'day',3)!
    expect(updated).toMatchObject({cardioMinutes:30,week:2})
    expect(updated.items).toEqual([base,expect.objectContaining({exercise_id:ex.id,sets:3,rep_min:12,rir_target:2,manuallyAdded:true})])
    expect(updated.items[0]).toBe(base)
    expect(plan.items).toEqual([base])
  })
  it('searches accent-insensitively and rejects duplicates and unavailable equipment', ()=>{
    expect(additionalExerciseOptions(plan,[ex],'róso')).toEqual([])
    expect(additionalExerciseOptions(plan,[ex],'rúsó kettlebell')).toEqual([ex])
    const updated=addSessionExercise(plan,ex,'day',1)!
    expect(addSessionExercise(updated,ex,'day',1)).toBeNull()
    expect(addSessionExercise(plan,{ ...ex,available:false },'day',1)).toBeNull()
    expect(addSessionExercise(plan,ex,'day',0)).toBeNull()
    expect(addSessionExercise({...plan,special:'smith'},ex,'day',3)).toBeNull()
  })
  it('does not make extra sets mandatory or eligible to disappear into a guided block', ()=>{
    const updated=addSessionExercise(plan,ex,'day',3)!
    expect(sessionCoverage(updated.items,{'base-ex':3,twist:0})).toMatchObject({total:3,performed:3,qualifies:true})
    expect(replaceableCore(updated,new Map([[ex.id,ex]]),{})).toEqual([])
  })
})
