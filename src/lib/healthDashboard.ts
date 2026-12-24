import { HEALTH_METRICS, type HealthDailyMetric, type HealthMetric } from './healthImport'
export const healthLabels:Record<HealthMetric,[string,string]> = {
  steps:['Pasos','pasos'], resting_heart_rate:['Pulso en reposo','lpm'], average_heart_rate:['Pulso medio de muestras','lpm'],
  sleep_minutes:['Sueño registrado','min'], active_energy_kcal:['Energía activa','kcal'], exercise_minutes:['Tiempo de ejercicio','min'], workout_count:['Entrenamientos registrados','sesiones'],
}
export function formatHealth(row:HealthDailyMetric):string{
  if(row.metric==='sleep_minutes'||row.metric==='exercise_minutes'){
    const minutes=Math.round(row.value)
    return minutes>=60? Math.floor(minutes/60)+' h '+minutes%60+' min':minutes+' min'
  }
  return new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(row.value)+' '+healthLabels[row.metric][1]
}
export const healthDateIndex=(day:string)=>Date.parse(day+'T00:00:00Z')/86400000
export function healthSourceOptions(rows:HealthDailyMetric[]):string[]{
  return [...new Set(rows.map(r=>r.source))].sort((a,b)=>Number(!a.startsWith('Merge'))-Number(!b.startsWith('Merge'))||a.localeCompare(b))
}
export function healthSummary(rows:HealthDailyMetric[],source:string){
  const filtered=rows.filter(r=>r.source===source)
  return HEALTH_METRICS.map(metric=>({metric,latest:filtered.filter(r=>r.metric===metric).sort((a,b)=>b.day.localeCompare(a.day))[0]??null}))
}
export function healthSeries(rows:HealthDailyMetric[],source:string,metric:HealthMetric,start:string,end:string){
  const first=healthDateIndex(start),last=healthDateIndex(end)
  const points=rows.filter(r=>r.source===source&&r.metric===metric&&r.day>=start&&r.day<=end&&Number.isFinite(r.value)).sort((a,b)=>a.day.localeCompare(b.day))
  const segments:HealthDailyMetric[][]=[]
  for(const p of points){const prior=segments.at(-1)?.at(-1);if(prior&&healthDateIndex(p.day)-healthDateIndex(prior.day)===1)segments.at(-1)!.push(p);else segments.push([p])}
  const min=points.length?Math.min(...points.map(r=>r.value)):null,max=points.length?Math.max(...points.map(r=>r.value)):null
  return {points,segments,days:Math.max(1,last-first+1),first,last,min,max}
}
