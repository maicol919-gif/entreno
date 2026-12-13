import type {Exercise} from '../types'

export type ProgressSeries = {
  id:string; exercise_id:string; session_id:string; date:string; startedAt?:string | null;
  set_number:number; reps:number|null; load_kg:number|null; rir:number|null
}
type Usable = ProgressSeries & {load_kg:number; reps:number; rir:number}
const usable = (r:ProgressSeries):r is Usable => Number.isInteger(r.reps) && Number(r.reps)>0 &&
  r.load_kg!=null && Number.isFinite(r.load_kg) && r.load_kg>=0 && [0,1,2].some(x=>x===r.rir)
const when = (r:ProgressSeries) => [r.date,r.startedAt??''].join(' ')
export function compareFirstSeries(ex:Exercise, rows:readonly ProgressSeries[]) {
  if(ex.load_type==='bodyweight') return {reason:'unsupported'} as const
  const logged=rows.filter(r=>r.exercise_id===ex.id)
  const bySession=new Map<string,ProgressSeries[]>()
  for(const r of logged) {
    const list=bySession.get(r.session_id)??[]
    list.push(r);bySession.set(r.session_id,list)
  }
  const sessions=[...bySession.values()].sort((a,b)=>when(b[0]).localeCompare(when(a[0])))
  if(sessions.length<2) return {reason:'history'} as const
  const first = (sets:ProgressSeries[]) => {
    const rows=sets.filter(r=>r.set_number===1)
    return rows.length===1 ? rows[0] : null
  }
  const latest=first(sessions[0])
  if(!latest||!usable(latest)) return {reason:'effort'} as const
  const previous=sessions.slice(1).flatMap(sets=>{
    const row=first(sets)
    return row && usable(row) && when(row)<when(latest) && Math.abs(row.rir-latest.rir)<=1 ? [row] : []
  })[0]
  if(!previous) return {reason:'match'} as const
  const load=(latest.load_kg-previous.load_kg)*(ex.load_type==='assistance'?-1:1)
  const reps=latest.reps-previous.reps
  const harder=latest.rir<previous.rir
  const result=!harder && load>=0 && reps>=0 && (load>0 || reps>0) ? 'improved'
    : load===0 && reps===0 && latest.rir===previous.rir ? 'same'
    : load===0 && reps===0 && latest.rir>previous.rir ? 'reserve'
    : 'mixed'
  return {latest,previous,result} as const
}
