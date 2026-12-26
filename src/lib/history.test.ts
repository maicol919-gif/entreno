import { afterEach, describe, expect, it, vi } from 'vitest'
const fake=vi.hoisted(()=>({rows:[] as any[],ranges:[] as number[][],noteQueries:[] as string[][],failNotes:false}))
vi.mock('./supabase',()=>({supabase:{from:(table:string)=>{
 const q:any={};for(const method of ['select','eq','neq','order'])q[method]=()=>q
 q.range=(from:number,to:number)=>{fake.ranges.push([from,to]);return Promise.resolve({data:fake.rows.slice(from,to+1),error:null})}
 q.in=(_field:string,ids:string[])=>{fake.noteQueries.push(ids);return Promise.resolve(fake.failNotes?{error:{message:'unavailable'}}:{error:null,data:ids.includes('newer')?[{session_id:'newer',note:'',uncomfortable:true,note_type:'molestia'}]:[]})}
 return q
}}}))
import { loadPast } from './history'
const row=(id:string,date:string,time:string,method=false)=>({id,session_id:id,set_number:1,reps:12,rir:2,load_kg:35,sessions:{date,started_at:date+'T'+time,status:'done',workout_plan:method?{curl37ExerciseId:'ex'}:null}})
afterEach(()=>{fake.rows=[];fake.ranges=[];fake.noteQueries=[];fake.failNotes=false})
describe('long-running history',()=>{
 it('reads past the API cap, sorts exact same-day sessions by timestamp, preserving discomfort notes',async()=>{
   fake.rows=[...Array.from({length:1000},(_,i)=>row('old'+i,'2026-01-01','10:00:00Z')),row('earlier','2026-12-26','10:30:00Z'),row('newer','2026-12-26','17:30:00Z')]
   const past=await loadPast('ex')
   expect(fake.ranges).toEqual([[0,999],[1000,1999]])
   expect(past).toHaveLength(1002);expect(past[0]).toMatchObject({session_id:'newer',uncomfortable:true});expect(past[1].session_id).toBe('earlier')
   expect(fake.noteQueries.flat()).toHaveLength(1002)
 })
 it('does not silently erase the safety flag when notes cannot be read',async()=>{
   fake.rows=[row('newer','2026-12-26','17:30:00Z')];fake.failNotes=true;await expect(loadPast('ex')).rejects.toMatchObject({message:'unavailable'})
 })
})
