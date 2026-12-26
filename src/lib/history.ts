import { supabase } from './supabase'
import type { PastSession } from '../types'

interface Row {
  id: string
  session_id: string
  set_number: number
  reps: number | null
  load_kg: number | null
  rir: number | null
  sessions: { date: string; started_at?: string | null; status: string; workout_plan?: {curl37ExerciseId?: string} | null } | { date: string; started_at?: string | null; status: string; workout_plan?: {curl37ExerciseId?: string} | null }[]
}

/** Sesiones anteriores (completadas) de un ejercicio, de la más reciente a la más antigua. */
export async function loadPast(exerciseId: string, excludeSessionId?: string, includeMethods = false): Promise<PastSession[]> {
  // Stable pagination avoids silently losing recent results after PostgREST's row cap.
  const data:Row[] = []
  for(let offset=0;;offset+=1000) {
    let q = supabase.from('sets')
      .select('id,session_id,set_number,reps,load_kg,rir,sessions!inner(date,started_at,status,workout_plan)')
      .eq('exercise_id',exerciseId).eq('sessions.status','done').neq('sessions.source','app_incomplete')
      .eq('done',true).eq('is_warmup',false)
    if(excludeSessionId)q=q.neq('session_id',excludeSessionId)
    const result = await q.order('id').range(offset,offset+999)
    if(result.error)throw result.error
    const page=(result.data??[]) as unknown as Row[]
    data.push(...page)
    if(page.length<1000)break
  }
  type Note = {session_id:string;note?:string|null;note_type?:string|null;uncomfortable?:boolean|null;discomfort_reason?:string|null}
  const notesData:Note[]=[]
  // Match exactly the sessions read above, small batches avoid oversized URL filters.
  const sessionIds=[...new Set(data.map(r=>r.session_id))]
  for(let i=0;i<sessionIds.length;i+=100){
    const ids=sessionIds.slice(i,i+100)
    const typedNotes = await supabase.from('session_exercise_notes').select('session_id,note,note_type,uncomfortable,discomfort_reason').eq('exercise_id',exerciseId).in('session_id',ids)
    const result = typedNotes.error?.code==='42703' ? await supabase.from('session_exercise_notes').select('session_id,note,uncomfortable,discomfort_reason').eq('exercise_id',exerciseId).in('session_id',ids) : typedNotes
    // Missing feedback can hide a prior discomfort flag; do not silently infer safety.
    if(result.error)throw result.error
    notesData.push(...(result.data??[]) as Note[])
  }
  const noteBy = new Map<string, { note: string; note_type?: string; uncomfortable?: boolean; discomfort_reason?: string | null }>()
  for (const n of notesData ?? []) noteBy.set(String(n.session_id), { note: String(n.note ?? ''), note_type: 'note_type' in n ? (n.note_type as string | null) ?? undefined : undefined, uncomfortable: n.uncomfortable === true, discomfort_reason: n.discomfort_reason })
  const by = new Map<string, PastSession>()
  const startedBySession=new Map<string,string>()
  const seen=new Set<string>()
  for (const r of data) {
    if(r.id && seen.has(r.id))continue
    if(r.id)seen.add(r.id)
    const session = Array.isArray(r.sessions) ? r.sessions[0] : r.sessions
    if(!session)continue
    const method = session.workout_plan?.curl37ExerciseId === exerciseId ? '3/7' : undefined
    if(method && !includeMethods) continue
    const date = session.date
    let s = by.get(r.session_id)
    if (!s) {
      const previousNote = noteBy.get(r.session_id)
      s = { method, session_id: r.session_id, date, sets: [], note: previousNote?.note ?? '', note_type: previousNote?.note_type, uncomfortable: previousNote?.uncomfortable, discomfort_reason: previousNote?.discomfort_reason }
      by.set(r.session_id, s)
      startedBySession.set(r.session_id, session.started_at??'')
    }
    s.sets.push({ reps: r.reps, load_kg: r.load_kg, rir: r.rir, set_number: r.set_number })
  }
  const out = [...by.values()]
  for (const s of out) s.sets.sort((a, b) => a.set_number - b.set_number)
  return out.sort((a,b)=>b.date.localeCompare(a.date)||(startedBySession.get(b.session_id)??'').localeCompare(startedBySession.get(a.session_id)??'')||a.session_id.localeCompare(b.session_id))
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function fmtSets(sets: PastSession['sets'], formatLoad?: (kg:number)=>string): string {
  return sets
    .map((s) => `${s.reps ?? '–'}×${s.load_kg==null ? '–' : formatLoad ? formatLoad(s.load_kg) : s.load_kg}${s.rir != null ? ` (RIR ${s.rir >= 3 ? '3+' : s.rir})` : ''}`)
    .join(' · ')
}


export async function loadDiscomfortHistory(exerciseId: string): Promise<{ id: string; date: string; reason: string | null }[]> {
  const { data, error } = await supabase.from('session_exercise_notes')
    .select('session_id,discomfort_reason,sessions!inner(date,status)')
    .eq('exercise_id', exerciseId).eq('uncomfortable', true).neq('sessions.status', 'in_progress')
  if (error) throw error
  return ((data ?? []) as unknown as {session_id: string; discomfort_reason: string | null; sessions: {date: string} | {date: string}[]}[])
    .flatMap(row => {
      const session = Array.isArray(row.sessions) ? row.sessions[0] : row.sessions
      return session ? [{ id: row.session_id, date: session.date, reason: row.discomfort_reason }] : []
    }).sort((a,b) => b.date.localeCompare(a.date))
}
