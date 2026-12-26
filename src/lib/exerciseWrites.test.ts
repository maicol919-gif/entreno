import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SetRow } from '../types'
const state=vi.hoisted(()=>({row:null as (SetRow&{user_id:string})|null,writes:[] as unknown[],online:true,loseResponse:false,sessionStatus:'in_progress'}))
vi.mock('./supabase',()=>({supabase:{from:(table:string)=>{
  const cond:Record<string,unknown>={};let patch:Partial<SetRow>|null=null
  const matches=()=>!!state.row&&Object.entries(cond).every(([k,v])=>state.row![k as keyof typeof state.row]===v)
  const chain={update:(v:Partial<SetRow>)=>{patch=v;return chain},eq:(k:string,v:unknown)=>{cond[k]=v;return chain},is:(k:string,v:unknown)=>{cond[k]=v;return chain},select:()=>{
    if(patch){state.writes.push({patch,cond:{...cond}});if(!state.online)return Promise.resolve({error:Error('offline')});if(!matches())return Promise.resolve({data:[]});Object.assign(state.row!,patch);return Promise.resolve(state.loseResponse?{error:Error('lost ACK')}:{data:[{...state.row}]})}return chain
  },maybeSingle:async()=>state.online?(table==='sessions'?{data:{status:state.sessionStatus}}:{data:matches()?{...state.row}:null}):{error:Error('offline')}}
  return chain
}}}))
import { beginExerciseServerRead, conflictingExerciseRows, discardConflictingExerciseWrite, exercisePendingCount, pendingExerciseRows, rememberServerExerciseRows, saveExerciseRow, setExerciseWriteAccount, syncExerciseWritesBeforeClose } from './exerciseWrites'
const server={id:'set-a',user_id:'account-a',session_id:'session-a',exercise_id:'exercise-a',set_number:1,reps:10,load_kg:40,rir:2,done:false,is_warmup:false}
const getStored=()=>[...Array(localStorage.length)].map((_,i)=>localStorage.getItem(localStorage.key(i)!))
const mockStorage=()=>{const store=new Map<string,string>();return {get length(){return store.size},key:(i:number)=>[...store.keys()][i]??null,getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)}}
beforeEach(()=>{
  setExerciseWriteAccount(null);vi.stubGlobal('localStorage',mockStorage());state.row={...server};state.writes=[];state.online=true;state.loseResponse=false;state.sessionStatus='in_progress'
  setExerciseWriteAccount('account-a');rememberServerExerciseRows([server])
})
describe('durable exercise write outbox',()=>{
  it('keeps done sets during an offline reload and confirms exactly the same ID when online',async()=>{
    state.online=false
    await saveExerciseRow({...server,reps:12,load_kg:45,done:true})
    expect(state.row?.done).toBe(false);expect(exercisePendingCount()).toBe(1)
    expect(getStored()[0]).toContain('"done":true')
    expect(getStored()[0]).not.toContain('user_id')
    setExerciseWriteAccount(null);setExerciseWriteAccount('account-a')
    expect(pendingExerciseRows()[0]).toMatchObject({id:server.id,reps:12,done:true})
    state.online=true;expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(true)
    expect(state.row).toMatchObject({id:server.id,reps:12,load_kg:45,done:true})
    expect(getStored()).toEqual([])
  })
  it('does not acknowledge an empty update or overwrite a changed server record',async()=>{
    state.row!.reps=15
    await saveExerciseRow({...server,reps:12,done:true})
    expect(state.row).toMatchObject({reps:15,done:false});expect(exercisePendingCount()).toBe(1)
    expect(conflictingExerciseRows()[0]).toMatchObject({reps:12,done:true})
    expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(false)
    expect(discardConflictingExerciseWrite(server.id)).toBe(true)
    expect(getStored()).toEqual([]);expect(state.row?.reps).toBe(15)
  })
  it('recognizes a prior successful server update if its acknowledgment was lost',async()=>{
    state.loseResponse=true
    await saveExerciseRow({...server,done:true})
    expect(state.row?.done).toBe(true);expect(exercisePendingCount()).toBe(1)
    state.loseResponse=false
    expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(true)
    expect(exercisePendingCount()).toBe(0);expect(getStored()).toEqual([])
  })
  it('does not replay the previous user’s pending rows when another account signs in',async()=>{
    state.online=false;await saveExerciseRow({...server,done:true});expect(exercisePendingCount()).toBe(1)
    setExerciseWriteAccount('account-b');state.online=true;const before=state.writes.length
    expect(exercisePendingCount()).toBe(0);expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(true)
    expect(state.writes.length).toBe(before);expect(state.row?.done).toBe(false)
    setExerciseWriteAccount('account-a');expect(exercisePendingCount()).toBe(1)
    expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(true);expect(state.row?.done).toBe(true)
  })
  it('does not regress a confirmed baseline to a stale in-flight read',async()=>{
    const stale=beginExerciseServerRead();await saveExerciseRow({...server,reps:11})
    rememberServerExerciseRows([server],stale)
    await saveExerciseRow({...server,reps:12});expect(state.row?.reps).toBe(12)
    expect(exercisePendingCount()).toBe(0)
  })
  it('preserves a different pending draft from another browser tab instead of replacing it',async()=>{
    const key='entreno.set-outbox.v1:account-a:set-a'
    const first={row:{...server,reps:15,done:true},expected:{reps:10,load_kg:40,rir:2,done:false}}
    localStorage.setItem(key,JSON.stringify(first));const previous=localStorage.getItem(key)
    expect(await saveExerciseRow({...server,reps:12,done:true})).toBe(true)
    expect(localStorage.getItem(key)).toBe(previous);expect(state.writes).toEqual([])
    expect(conflictingExerciseRows()[0]).toMatchObject({reps:12,done:true})
    expect(discardConflictingExerciseWrite(server.id)).toBe(true);expect(localStorage.getItem(key)).toBe(previous)
  })
  it('ignores a server read from a previous signed-in owner',async()=>{
    const stale=beginExerciseServerRead();setExerciseWriteAccount('account-b');rememberServerExerciseRows([server],stale)
    expect(await saveExerciseRow({...server,done:true})).toBe(false);expect(exercisePendingCount()).toBe(0);expect(state.writes).toEqual([])
  })
  it('rejects an optimistic write whose server baseline was never loaded',async()=>{
    expect(await saveExerciseRow({...server,id:'unknown',done:true})).toBe(false);expect(exercisePendingCount()).toBe(0)
  })
  it('flags a restored unsent draft when another device already closed the session',async()=>{
    state.online=false;await saveExerciseRow({...server,reps:12,done:true});setExerciseWriteAccount(null);setExerciseWriteAccount('account-a')
    state.sessionStatus='done';state.online=true;const attempted=state.writes.length
    expect(await syncExerciseWritesBeforeClose(server.session_id)).toBe(false)
    expect(state.writes.length).toBe(attempted);expect(state.row?.done).toBe(false)
    expect(conflictingExerciseRows()[0]).toMatchObject({reps:12,done:true})
  })
  it('will flag deleted rows, not report them as saved',async()=>{
    state.row=null;await saveExerciseRow({...server,reps:11,done:true});expect(exercisePendingCount()).toBe(1)
    expect(conflictingExerciseRows().length).toBe(1)
  })
})
