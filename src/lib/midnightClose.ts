import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toISODate } from './plan'
import { sessionCoverage } from './sessionCompletion'
import { ordinaryItems } from './guidedCore'
import { readRun, writeRun } from './cardioRun'
import type { Session } from '../types'
import { syncExerciseWritesBeforeClose } from './exerciseWrites'

export function localCutoff(date: string) {
  const [y,m,d] = date.split('-').map(Number)
  return new Date(y, m-1, d+1).getTime()
}

export function midnightPatch(session: Session, done: Readonly<Record<string,number>>, clock: { pause?: number; prior?: number } = {}) {
  const cutoff = localCutoff(session.date)
  const plan = session.workout_plan
  const patch = { ended_at: new Date(cutoff).toISOString() }
  if (plan?.freeStyle) {
    const start = Date.parse(session.started_at ?? '')
    const total = (plan.freeSteps ?? []).reduce((n, step) => n + step.seconds, 0)
    const prior = Number.isFinite(clock.prior) ? Math.max(0, clock.prior ?? 0) : 0
    const pause = Number.isFinite(clock.pause) ? (clock.pause ?? cutoff) : cutoff
    const elapsed = Number.isFinite(start) ? Math.max(0, Math.floor((Math.min(cutoff,pause)-start-prior)/1000)) : 0
    return { ...patch, status:'incomplete' as const, workout_plan:{...plan, freeEndedElapsed:Math.min(total,elapsed)} }
  }
  const qualifies = !!plan && !!session.day_id && sessionCoverage(ordinaryItems(plan.items,plan.guidedCore),done).qualifies
  return { ...patch, status: qualifies ? 'done' as const : 'incomplete' as const }
}

export async function closeOverdue(userId: string, floor: string, today: string, signal: AbortSignal) {
  const {data,error} = await supabase.from('sessions').select('*').eq('user_id',userId).eq('source','app').eq('status','in_progress')
    .gte('date',floor).lt('date',today).order('date').limit(20).abortSignal(signal)
  if (error) throw error
  let closed=0
  for (const session of (data ?? []) as Session[]) {
    if (signal.aborted) break
    if(!await syncExerciseWritesBeforeClose(session.id))throw Error('Series pendientes de sincronización')
    if(signal.aborted)break
    const done: Record<string,number> = {}
    let clock: {pause?:number;prior?:number} = {}
    if (session.workout_plan?.freeStyle) {
      try { clock=JSON.parse(localStorage.getItem('entreno.free.'+session.id)??'{}') ?? {} } catch { /* no saved pause */ }
    } else {
      const sets = await supabase.from('sets').select('exercise_id').eq('session_id',session.id).eq('done',true).eq('is_warmup',false).abortSignal(signal)
      if (sets.error) throw sets.error
      for (const row of sets.data ?? []) done[row.exercise_id]=(done[row.exercise_id]??0)+1
    }
    const patch=midnightPatch(session,done,clock)
    const guarded = () => supabase.from('sessions').update(patch).eq('id',session.id).eq('user_id',userId).eq('date',session.date).eq('source','app').eq('status','in_progress').select('id').abortSignal(signal)
    let result = await guarded()
    if (result.error?.code === '23514' && patch.status==='incomplete' && !session.workout_plan?.freeStyle) {
      result=await supabase.from('sessions').update({...patch,status:'done',source:'app_incomplete'}).eq('id',session.id).eq('user_id',userId).eq('date',session.date).eq('source','app').eq('status','in_progress').select('id').abortSignal(signal)
    }
    if (result.error) throw result.error
    if (!result.data?.length) continue
    closed++
    if (readRun()?.sessionId===session.id) writeRun(null)
    try { localStorage.removeItem('entreno.free.'+session.id) } catch { /* no local storage */ }
  }
  return { closed, more:(data?.length??0)>=20 }
}

export function useMidnightClose(userId: string | null) {
  const [state,setState]=useState<{ userId:string; date:string; closed:boolean; retry:boolean } | null>(null)
  useEffect(()=>{
    if(!userId) return
    const key='entreno.midnight.since.'+userId
    const initial=toISODate(new Date())
    let floor=initial
    try {
      const saved=localStorage.getItem(key)
      if(saved && /^\d{4}-\d{2}-\d{2}$/.test(saved) && saved <= initial) floor=saved
      else localStorage.setItem(key,initial)
    } catch { /* use the day this app instance started */ }
    let checked=''
    let busy=false
    let closed=false
    let active=true
    let timer:number
    let request: AbortController | null=null
    async function check() {
      const now=new Date()
      const today=toISODate(now)
      if(!active || busy || checked===today) return
      busy=true
      const controller = new AbortController()
      request=controller
      const timeout=window.setTimeout(()=>controller.abort(),10000)
      try {
        if(today>floor) {
          const result=await closeOverdue(userId!,floor,today,controller.signal)
          closed ||= result.closed>0
          if(!result.more) checked=today
        } else checked=today
        if(active) setState({userId:userId!,date:today,closed,retry:false})
      } catch {
        if(active) setState({userId:userId!,date:today,closed,retry:true})
      } finally { window.clearTimeout(timeout); request=null; busy=false }
    }
    function schedule() {
      window.clearTimeout(timer)
      const now=new Date()
      const delay=Math.max(100,Math.min(30_000,localCutoff(toISODate(now))-now.getTime()+25))
      timer=window.setTimeout(()=>{ void check();schedule() },delay)
    }
    function wake() { void check(); schedule() }
    wake()
    window.addEventListener('focus',wake)
    window.addEventListener('online',wake)
    document.addEventListener('visibilitychange',wake)
    return ()=>{
      active=false; request?.abort();window.clearTimeout(timer)
      window.removeEventListener('focus',wake)
      window.removeEventListener('online',wake)
      document.removeEventListener('visibilitychange',wake)
    }
  },[userId])
  return state?.userId===userId ? state : null
}
