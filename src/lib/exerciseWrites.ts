import type { SetRow } from '../types'
import { supabase } from './supabase'
import { createSetHydration } from './setHydration'

// Pending training sets only, never auth credentials or health metrics. The
// owner namespace is activated from the authenticated App lifecycle.
const prefix = 'entreno.set-outbox.v1:'
const fields = ['reps', 'load_kg', 'rir', 'done'] as const
type Values = Pick<SetRow, typeof fields[number]>
type Pending = { row: SetRow; expected: Values; conflict?: boolean; restored?: boolean }
const valueFields = (row: Values): Values => ({reps:row.reps,load_kg:row.load_kg,rir:row.rir,done:row.done})
const sameValues = (a: Values,b: Values) => fields.every(k=>a[k]===b[k])
let owner: string | null = null
let epoch = 0
let revision = 0
const pending = new Map<string,Pending>()
const confirmed = new Map<string,Values>()
const confirmedAt = new Map<string,number>()
const deferred = new Map<string,number>()
const writing = new Set<string>()
let storageFailed = false
export const exerciseHydration = createSetHydration()

function key(account:string,id:string) { return prefix+encodeURIComponent(account)+':'+encodeURIComponent(id) }
function isValues(v: unknown): v is Values {
  if(!v || typeof v!=='object')return false
  const x=v as Values
  return typeof x.done==='boolean' && (x.reps===null||Number.isSafeInteger(x.reps)) &&
    (x.load_kg===null||(typeof x.load_kg==='number'&&Number.isFinite(x.load_kg))) && (x.rir===null||Number.isSafeInteger(x.rir))
}
function readEntry(raw:string|null):Pending|null {
  try {
    const v=JSON.parse(raw??'null') as Pending|null
    if(!v||!isValues(v.row)||!isValues(v.expected)||!['id','session_id','exercise_id'].every(k=>typeof v.row[k as keyof SetRow]==='string')||!Number.isSafeInteger(v.row.set_number)||typeof v.row.is_warmup!=='boolean')return null
    // Discard unexpected/extraneous input fields when hydrating old versions.
    return {row:{id:v.row.id,session_id:v.row.session_id,exercise_id:v.row.exercise_id,set_number:v.row.set_number,is_warmup:v.row.is_warmup,...valueFields(v.row)},expected:valueFields(v.expected),...(v.conflict===true?{conflict:true}:{})}
  } catch {return null}
}
function persist(account:string,entry:Pending,prior?:Pending):'saved'|'collision'|'unavailable' {
  try {
    const k=key(account,entry.row.id),stored=readEntry(localStorage.getItem(k)), expected=prior??entry
    if(stored&&(!sameValues(stored.row,expected.row)||!sameValues(stored.expected,expected.expected))) {
      // Another tab queued a different value. Keep its durable draft untouched,
      // retain ours in memory, and surface a conflict (do not attempt a write).
      storageFailed=true;return 'collision'
    }
    localStorage.setItem(k,JSON.stringify(entry));return 'saved'
  }catch{storageFailed=true;return 'unavailable'}
}
function forget(account:string,entry:Pending) {
  try {
    // Never delete a replacement queued by another browser tab.
    const stored=readEntry(localStorage.getItem(key(account,entry.row.id)))
    if(stored&&sameValues(stored.row,entry.row)&&sameValues(stored.expected,entry.expected))localStorage.removeItem(key(account,entry.row.id))
  }catch{storageFailed=true}
}
export function setExerciseWriteAccount(account:string|null) {
  if(owner===account)return
  owner=account; ++epoch; pending.clear(); confirmed.clear(); confirmedAt.clear(); writing.clear(); storageFailed=false
  for(const timer of deferred.values())clearTimeout(timer)
  deferred.clear()
  if(!account)return
  try {
    const start=prefix+encodeURIComponent(account)+':'
    for(let i=0;i<localStorage.length;i++) {
      const k=localStorage.key(i)
      if(!k?.startsWith(start))continue
      const entry=readEntry(localStorage.getItem(k))
      if(entry&&k===key(account,entry.row.id))pending.set(entry.row.id,{...entry,restored:true})
    }
  } catch {storageFailed=true}
  if(typeof window!=='undefined')window.setTimeout(flushExerciseWrites,0)
}
/** Register only actual server rows, not their hydrated optimistic overlays. */
export function beginExerciseServerRead() {return {owner,epoch,revision}}
export function exerciseScopeActive(scope:ReturnType<typeof beginExerciseServerRead>) {return !!scope.owner&&scope.owner===owner&&scope.epoch===epoch}
export function rememberServerExerciseRows(rows:readonly SetRow[],scope=beginExerciseServerRead()) {
  if(!exerciseScopeActive(scope))return
  for(const row of rows)if(!pending.has(row.id)&&(confirmedAt.get(row.id)??-1)<=scope.revision) {
    confirmed.set(row.id,valueFields(row));confirmedAt.set(row.id,++revision)
  }
}
export function pendingExerciseRows(): SetRow[] {return [...pending.values()].map(e=>e.row)}
export function exercisePendingCount() {return pending.size}
export function hasPendingExerciseWrites() {return pending.size>0||writing.size>0}
export function exerciseStorageFailed() {return storageFailed}
export function conflictingExerciseRows(sessionId?:string,exerciseId?:string) {return [...pending.values()].filter(e=>e.conflict&&(!sessionId||e.row.session_id===sessionId)&&(!exerciseId||e.row.exercise_id===exerciseId)).map(e=>e.row)}
export function isExerciseWritePending(id:string) {return pending.has(id)||writing.has(id)}
export function discardConflictingExerciseWrite(id:string) {
  const entry=pending.get(id)
  if(!owner||!entry?.conflict||writing.has(id))return false
  forget(owner,entry);pending.delete(id);confirmed.delete(id);confirmedAt.delete(id);return true
}

export async function saveExerciseRow(row:SetRow,debounce=false) {
  const account=owner
  if(!account)return false
  const prior=pending.get(row.id)
  const expected=prior?.expected??confirmed.get(row.id)
  if(!expected)return false // only update a set whose actual server state was read
  if(!prior&&sameValues(expected,row))return true
  // A completed set must retain an actual recorded repetition/duration.
  if(row.done&&(!Number.isSafeInteger(row.reps)||Number(row.reps)<=0))return false
  const entry:Pending={row:{id:row.id,session_id:row.session_id,exercise_id:row.exercise_id,set_number:row.set_number,is_warmup:row.is_warmup,...valueFields(row)},expected,...(prior?.conflict?{conflict:true}:{}),...(prior?.restored?{restored:true}:{})}
  pending.set(row.id,entry)
  if(persist(account,entry,prior)==='collision') {pending.set(row.id,{...entry,conflict:true});return true}
  exerciseHydration.noteWrite(entry.row)
  const old=deferred.get(row.id)
  if(old!=null)clearTimeout(old)
  deferred.delete(row.id)
  if(debounce&&typeof window!=='undefined') {
    // Persist immediately but coalesce typing to limit network traffic.
    deferred.set(row.id,window.setTimeout(()=>{deferred.delete(row.id);void send(row.id)},350))
  } else await send(row.id)
  return true
}
async function send(id:string) {
  const account=owner, startedEpoch=epoch
  if(!account||writing.has(id))return
  writing.add(id)
  const currentAccount = () => owner===account&&epoch===startedEpoch
  try {
    while(currentAccount()) {
      const entry=pending.get(id)
      if(!entry||entry.conflict)return
      // An old browser draft must not silently edit a workout another device
      // already closed. An acknowledged matching value is still safe to clear.
      let closedDraft=false
      if(entry.restored) {
        const session=await supabase.from('sessions').select('status').eq('id',entry.row.session_id).eq('user_id',account).maybeSingle()
        if(!currentAccount()||session.error)return
        closedDraft=session.data?.status!=='in_progress'
      }
      // Guard the row identity and previous values. A stale local outbox must
      // never silently overwrite a different edit made on another device.
      let q=supabase.from('sets').update(valueFields(entry.row)).eq('id',id).eq('session_id',entry.row.session_id).eq('exercise_id',entry.row.exercise_id).eq('user_id',account)
      for(const field of fields)q=entry.expected[field]===null?q.is(field,null):q.eq(field,entry.expected[field])
      const result=closedDraft?{data:[],error:null}:await q.select('id,reps,load_kg,rir,done')
      if(!currentAccount()||result.error)return
      let actual=result.data?.length===1?result.data[0]:null
      if(!actual) {
        // A zero-row update may mean a lost ACK, a deletion, or another
        // device's edit. Only acknowledge when the intended values exist.
        const check=await supabase.from('sets').select('id,reps,load_kg,rir,done').eq('id',id).eq('session_id',entry.row.session_id).eq('exercise_id',entry.row.exercise_id).eq('user_id',account).maybeSingle()
        if(!currentAccount()||check.error)return
        actual=check.data
      }
      if(!actual||actual.id!==id||!sameValues(actual,entry.row)) {
        const latest=pending.get(id)
        if(latest) {const conflict={...latest,conflict:true};pending.set(id,conflict);persist(account,conflict,latest)}
        return
      }
      confirmed.set(id,valueFields(entry.row));confirmedAt.set(id,++revision)
      const latest=pending.get(id)
      if(latest===entry) {pending.delete(id);forget(account,entry)}
      else if(latest) {
        const next={...latest,expected:valueFields(entry.row)}
        pending.set(id,next);if(persist(account,next,latest)==='collision'){pending.set(id,{...next,conflict:true});return}
      }
    }
  } catch { /* retain pending for retry on network restoration */ }
  finally {if(currentAccount())writing.delete(id)}
}
export function flushExerciseWrites() {for(const [id,entry] of pending)if(!entry.conflict)void send(id)}
export async function syncExerciseWritesBeforeClose(sessionId:string):Promise<boolean> {
  const relevant=()=>[...pending.values()].filter(entry=>entry.row.session_id===sessionId)
  if(!relevant().length)return true
  const until=Date.now()+3500
  let nextRetry=-Infinity
  while(Date.now()<until) {
    const rows=relevant()
    if(!rows.length)return true
    if(rows.some(e=>e.conflict))return false
    if(Date.now()>=nextRetry) {for(const entry of rows)void send(entry.row.id);nextRetry=Date.now()+900}
    await new Promise(resolve=>setTimeout(resolve,70))
  }
  return !relevant().length
}
if(typeof window!=='undefined') {
  window.setInterval(flushExerciseWrites,5000)
  window.addEventListener('online',flushExerciseWrites)
  // Browser backup only; the persisted outbox survives an ordinary reload even
  // if the browser doesn't display a beforeunload prompt (e.g. on mobile).
  window.addEventListener('beforeunload',event=>{if(hasPendingExerciseWrites()&&storageFailed){event.preventDefault();event.returnValue=''}})
}
