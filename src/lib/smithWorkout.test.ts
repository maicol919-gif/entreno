import { describe,expect,it } from 'vitest'
import type {Exercise,Session} from '../types'
import {smithCatalogMissing,smithItems,smithReady,smithSessionId,sessionDayKey,SMITH_DAY,smithPreview} from './smithWorkout'

const stack=smithCatalogMissing([]).map((e,i)=>({...e,id:'id-'+i,available:true} satisfies Exercise))
describe('Solo Smith',()=>{
  it('uses six separate identifiers, prescribed loads and no unapproved equipment',()=>{
    const items=smithItems(stack)
    expect(smithReady(items)).toBe(true)
    expect(items.map(i=>i.sets)).toEqual([3,3,3,3,2,2])
    expect(items.map(i=>i.exercise_id)).toEqual(stack.map(e=>e.id))
    expect(smithCatalogMissing(stack)).toEqual([])
    expect(items.map(i=>i.rep_max)).toEqual(smithPreview.map(e=>e.max))
  })
  it('does not silently replace a blocked or incompatible movement',()=>{
    expect(smithReady(smithItems(stack.map((e,i)=>i===2?{...e,equipment:'Barra'}:e)))).toBe(false)
    expect(smithReady(smithItems(stack.map((e,i)=>i===3?{...e,avoid_in_plans:true}:e)))).toBe(false)
    expect(smithReady(smithItems(stack.map((e,i)=>i===5?{...e,available:false}:e)))).toBe(true)
  })
  it('can resume a stand-alone session and keys duplicate starts per account/date',async()=>{
    expect(sessionDayKey({day_id:null,workout_plan:{special:'smith'}} as Session)).toBe(SMITH_DAY.id)
    expect(sessionDayKey({day_id:'routine'} as Session)).toBe('routine')
    const a=await smithSessionId('a','2026-12-13')
    expect(a).toMatch(/^[a-f0-9-]{36}$/)
    expect(await smithSessionId('a','2026-12-13')).toBe(a)
    expect(await smithSessionId('b','2026-12-13')).not.toBe(a)
    expect(await smithSessionId('a','2026-12-14')).not.toBe(a)
  })
})
