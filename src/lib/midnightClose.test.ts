import { describe, expect, it, vi } from 'vitest'
import type { SavedWorkout, Session } from '../types'
import { closeOverdue, localCutoff, midnightPatch } from './midnightClose'
const from=vi.hoisted(()=>vi.fn())
vi.mock('./supabase',()=>({supabase:{from}}))
function query(result: unknown) {
  const chain={ select:vi.fn(), eq:vi.fn(), gte:vi.fn(), lt:vi.fn(), order:vi.fn(), limit:vi.fn(), update:vi.fn(), abortSignal:vi.fn() }
  for(const fn of Object.values(chain)) fn.mockReturnValue(chain)
  chain.abortSignal.mockResolvedValue(result)
  return chain
}

const date='2026-12-16'
const plan={items:[{exercise_id:'x',sets:4}]} as SavedWorkout
const session={id:'s',date,day_id:'d',status:'in_progress',source:'app',workout_plan:plan} as Session
describe('midnight close',()=>{
  it('sets the original date cutoff, without changing that date or recorded data',()=>{
    const patch=midnightPatch(session,{x:3})
    expect(patch).toEqual({status:'done',ended_at:new Date(2026,11,17,0,0,0).toISOString()})
    expect(session.status).toBe('in_progress')
    expect(session.date).toBe(date)
  })
  it('does not credit empty or partial workouts or manufacture sets',()=>{
    expect(midnightPatch(session,{x:2})).toMatchObject({status:'incomplete'})
    expect(midnightPatch({...session,workout_plan:null},{})).toMatchObject({status:'incomplete'})
    expect(midnightPatch({...session,workout_plan:{...plan,special:'smith'},day_id:null},{x:4})).toMatchObject({status:'incomplete'})
  })
  it('keeps an unconfirmed free workout incomplete and caps its timer at its pause and at midnight',()=>{
    const cutoff=localCutoff(date)
    const free={...plan,freeStyle:'functional',freeSteps:[{seconds:600}]} as SavedWorkout
    const started_at=new Date(cutoff-180000).toISOString()
    const s={...session,day_id:null,workout_plan:free,started_at}
    expect(midnightPatch(s,{}, {pause:cutoff-60000,prior:30000})).toMatchObject({status:'incomplete',workout_plan:{freeEndedElapsed:90}})
    expect(midnightPatch(s,{}, {pause:cutoff+120000})).toMatchObject({status:'incomplete',workout_plan:{freeEndedElapsed:180}})
  })
  it('uses the next local midnight when the month or year changes',()=>{
    expect(localCutoff('2026-12-31')).toBe(new Date(2027,0,1).getTime())
  })
})

describe('persisting rollover',()=>{
  it('only closes the signed-in account’s eligible active row and does not write sets',async()=>{
    const candidates=query({data:[session],error:null})
    const sets=query({data:[{exercise_id:'x'}],error:null})
    const write=query({data:[{id:'s'}],error:null})
    from.mockReset().mockReturnValueOnce(candidates).mockReturnValueOnce(sets).mockReturnValueOnce(write)
    expect(await closeOverdue('u','2026-12-15','2026-12-17',new AbortController().signal)).toEqual({closed:1,more:false})
    expect(candidates.eq).toHaveBeenCalledWith('user_id','u')
    expect(candidates.gte).toHaveBeenCalledWith('date','2026-12-15')
    expect(candidates.lt).toHaveBeenCalledWith('date','2026-12-17')
    expect(write.eq).toHaveBeenCalledWith('status','in_progress')
    expect(write.eq).toHaveBeenCalledWith('id','s')
    expect(sets.update).not.toHaveBeenCalled()
    expect(write.update).toHaveBeenCalledWith({status:'incomplete',ended_at:new Date(localCutoff(date)).toISOString()})
  })
  it('does not close a session when reading recorded sets fails',async()=>{
    from.mockReset().mockReturnValueOnce(query({data:[session]})).mockReturnValueOnce(query({error:new Error('offline')}))
    await expect(closeOverdue('u',date,'2026-12-17',new AbortController().signal)).rejects.toThrow('offline')
    expect(from.mock.calls).toEqual([['sessions'],['sets']])
  })
})
