export type ClosedWorkoutRef = {id:string;date:string;day_id:string|null;started_at:string|null;ended_at:string|null}
export function latestClosedWorkoutByDay(rows:readonly ClosedWorkoutRef[], today:string) {
  const out=new Map<string,ClosedWorkoutRef>()
  for(const row of rows) {
    if(!row.day_id || row.date>today)continue
    const saved=out.get(row.day_id)
    if(!saved || compareClosedWorkout(row,saved)>0)out.set(row.day_id,row)
  }
  return out
}
export function compareClosedWorkout(a:ClosedWorkoutRef,b:ClosedWorkoutRef) {
  return a.date.localeCompare(b.date)||(a.started_at??'').localeCompare(b.started_at??'')||a.id.localeCompare(b.id)
}

function numeric(input:string,min:number,max:number,decimals:boolean) {
  const s=input.trim().replace(',','.')
  if(!s)return null
  const allowed=decimals?/^\d+(\.\d{1,2})?$/:/^\d+$/
  const n=Number(s)
  return allowed.test(s)&&Number.isFinite(n)&&n>=min&&n<=max?n:NaN
}
export function closedTimedSeriesLabels(name: string | undefined) {
  return /^plancha lateral\b/i.test(name ?? '')
    ? { input: 'Segundos por lado', unit: 's por lado' }
    : { input: 'Segundos', unit: 's' }
}

export function closedSeriesValues(reps:string, weight:string, rir:string, timed:boolean) {
  const r=numeric(reps,1,timed?7200:999,false),w=timed?null:numeric(weight,0,5000,true)
  const effort=timed?null:numeric(rir,0,6,false)
  if(r===null || Number.isNaN(r)||Number.isNaN(w)||Number.isNaN(effort))return null
  return {reps:r,load_kg:w,rir:effort}
}
