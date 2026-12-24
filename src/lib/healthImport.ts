export const HEALTH_METRICS = ['steps', 'resting_heart_rate', 'average_heart_rate', 'sleep_minutes', 'active_energy_kcal', 'exercise_minutes', 'workout_count'] as const
export type HealthMetric = typeof HEALTH_METRICS[number]
export type HealthRow = { day: string; metric: HealthMetric; source: string; value: number }
export type HealthDailyMetric = HealthRow
export type HealthImport = { rows: HealthRow[]; warnings: string[]; skipped: number }
const RECORD_METRICS: Record<string, HealthMetric> = {
  HKQuantityTypeIdentifierStepCount: 'steps',
  HKQuantityTypeIdentifierRestingHeartRate: 'resting_heart_rate',
  HKQuantityTypeIdentifierHeartRate: 'average_heart_rate',
  HKCategoryTypeIdentifierSleepAnalysis: 'sleep_minutes',
  HKQuantityTypeIdentifierActiveEnergyBurned: 'active_energy_kcal',
  HKQuantityTypeIdentifierAppleExerciseTime: 'exercise_minutes',
}
const ASLEEP = new Set(['HKCategoryValueSleepAnalysisAsleep', 'HKCategoryValueSleepAnalysisAsleepUnspecified', 'HKCategoryValueSleepAnalysisAsleepCore', 'HKCategoryValueSleepAnalysisAsleepDeep', 'HKCategoryValueSleepAnalysisAsleepREM', '1', '3', '4', '5'])
const MINUTE = 60000, DAY = 86400000
const SUM_METRICS = new Set<HealthMetric>(['steps', 'active_energy_kcal', 'exercise_minutes'])
const HEART_METRICS = new Set<HealthMetric>(['average_heart_rate', 'resting_heart_rate'])
export type HealthSample = { type: string; sourceName: string | null; startDate: string | null; endDate: string | null; unit: string | null; value: string | null; workoutActivityType?: string | null }
export function parseHealthDate(input: string | null): { instant: number; offset: number; day: string } | null {
  const m = input?.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?\s*(Z|[+-]\d{2}:?\d{2})$/)
  if (!m) return null
  const [,y,mo,d,h,mi,s,ms,zone] = m
  const local = Date.UTC(+y,+mo-1,+d,+h,+mi,+s,+(ms||'0').padEnd(3,'0'))
  const dt = new Date(local)
  if (+y < 1900 || +y > 2200 || !Number.isFinite(local) || dt.getUTCFullYear()!==+y || dt.getUTCMonth()!==+mo-1 || dt.getUTCDate()!==+d || dt.getUTCHours()!==+h || dt.getUTCMinutes()!==+mi || dt.getUTCSeconds()!==+s) return null
  const zh=zone==='Z'?0:+zone.slice(1,3), zm=zone==='Z'?0:+zone.slice(-2)
  if (zh>14 || zm>59 || (zh===14 && zm!==0)) return null
  const offset=(zh*60+zm)*(zone[0]==='-'?-1:1)
  return {instant:local-offset*MINUTE,offset,day:dt.toISOString().slice(0,10)}
}
async function aliasFor(sourceName: string): Promise<string> {
  const category = /merge/i.test(sourceName) ? 'Merge' : /apple watch/i.test(sourceName) ? 'Apple Watch' : /iphone/i.test(sourceName) ? 'iPhone' : /samsung health/i.test(sourceName) ? 'Samsung Health' : /galaxy watch/i.test(sourceName) ? 'Galaxy Watch' : 'Otra fuente'
  // No raw source names, serial numbers, or device metadata leave the device.
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(sourceName)))
  return category + ' · ' + Array.from(digest.subarray(0,8),n=>n.toString(16).padStart(2,'0')).join('')
}
type Group = {day:string; source:string; metric:HealthMetric; sum:number; count:number; intervals:[number,number][]}
export async function aggregateHealthRecords(samples: Iterable<HealthSample>, selected: readonly HealthMetric[]): Promise<HealthImport> {
  const selectedSet = new Set(selected.filter(metric=>HEALTH_METRICS.includes(metric)))
  if (!selectedSet.size) throw new Error('Selecciona al menos una métrica.')
  const sources = new Map<string,Promise<string>>(), groups=new Map<string,Group>(), seen=new Set<string>(), warnings=new Set<string>(); let skipped=0
  const group = (day:string,source:string,metric:HealthMetric) => {
    const key=JSON.stringify([day,source,metric]); let found=groups.get(key)
    if (!found) {found={day,source,metric,sum:0,count:0,intervals:[]};groups.set(key,found)}
    return found
  }
  for (const sample of samples) {
    const metric = sample.type==='Workout' ? 'workout_count' : RECORD_METRICS[sample.type]
    if (!metric || !selectedSet.has(metric)) continue
    if (metric==='sleep_minutes' && !ASLEEP.has(sample.value??'')) continue
    const start=parseHealthDate(sample.startDate), end=parseHealthDate(sample.endDate), rawName=sample.sourceName?.trim()
    if (!start || !end || end.instant<start.instant || !rawName || rawName.length>512) {skipped++;continue}
    let value=0
    if (metric==='workout_count') value=1
    else if (metric==='sleep_minutes') {
      if(end.instant===start.instant || end.instant-start.instant>DAY*2){skipped++;continue}
    } else {
      if(sample.value===null || !sample.value.trim()){skipped++;continue}
      value=Number(sample.value)
      if(!Number.isFinite(value)||value<0){skipped++;continue}
      if(metric==='steps' && sample.unit!=='count'){skipped++;continue}
      if(HEART_METRICS.has(metric) && (sample.unit!=='count/min'||value<=0)){skipped++;continue}
      if(metric==='exercise_minutes' && sample.unit!=='min'){skipped++;continue}
      if(metric==='active_energy_kcal') {
        if(sample.unit==='kJ') value/=4.184
        else if(sample.unit!=='kcal'){skipped++;continue}
      }
    }
    let sourcePromise=sources.get(rawName)
    if(!sourcePromise){sourcePromise=aliasFor(rawName);sources.set(rawName,sourcePromise)}
    const source=await sourcePromise
    const key=JSON.stringify([source,metric,start.instant,end.instant,metric==='sleep_minutes'?sample.value:metric==='workout_count'?sample.workoutActivityType:value,start.offset,end.offset])
    if(seen.has(key))continue
    seen.add(key)
    if(metric==='sleep_minutes') {
      // Split by midnight in the sample's recorded start time zone. Union all asleep stages later.
      if(start.offset!==end.offset)warnings.add('Las sesiones de sueño que cambian de huso horario se dividen según el huso de inicio; la duración real se conserva.')
      let t=start.instant
      while(t<end.instant){
        const local=t+start.offset*MINUTE, day=new Date(local).toISOString().slice(0,10), next=(Math.floor(local/DAY)+1)*DAY-start.offset*MINUTE
        const stop=Math.min(end.instant,next); group(day,source,metric).intervals.push([t,stop]);t=stop
      }
    }else{
      const g=group(start.day,source,metric);g.sum+=value;g.count++
      if(SUM_METRICS.has(metric)){
        if(end.day!==start.day) warnings.add('Los registros acumulativos que cruzan medianoche se asignan al día de inicio; no se inventa un reparto diario.')
        if(end.instant>start.instant)g.intervals.push([start.instant,end.instant])
      }
    }
  }
  const rows:HealthRow[]=[]
  for(const g of groups.values()){
    let value=g.sum
    if(g.intervals.length){
      const spans=g.intervals.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let start=spans[0][0],end=spans[0][1],union=0,overlap=false
      for(const [a,b] of spans.slice(1)){
        if(a<end)overlap=true
        if(a<=end)end=Math.max(end,b)
        else{union+=end-start;start=a;end=b}
      }
      union+=end-start
      if(g.metric==='sleep_minutes')value=union/MINUTE
      else if(overlap){warnings.add('Hay cantidades acumulativas solapadas en una misma fuente. Se excluyeron los días y métricas afectados para evitar duplicar cantidades.');continue}
    }
    if(HEART_METRICS.has(g.metric)) value=g.sum/g.count
    value=Math.round(value*1000)/1000
    if(Number.isFinite(value)&&value>=0)rows.push({day:g.day,source:g.source,metric:g.metric,value})
  }
  if(skipped)warnings.add('Se omitieron registros seleccionados con fecha, unidad, fuente o valor no válido.')
  if(rows.length===0)warnings.add('No se encontraron datos importables para las métricas seleccionadas.')
  return {rows:rows.sort((a,b)=>a.day.localeCompare(b.day)||a.metric.localeCompare(b.metric)||a.source.localeCompare(b.source)),warnings:[...warnings],skipped}
}
export async function parseAppleHealthXml(xml:string, selected: readonly HealthMetric[]): Promise<HealthImport>{
  if(!selected.some(metric=>HEALTH_METRICS.includes(metric)))throw new Error('Selecciona al menos una métrica.')
  if(typeof xml!=='string'||!xml.trim())throw new Error('El archivo XML está vacío.')
  // Standard Apple exports contain an inline DTD. Remove exactly that declaration rather than interpreting it.
  if(/<!ENTITY\b/i.test(xml)||/<!DOCTYPE\s+HealthData\s+(?:SYSTEM|PUBLIC)\b/i.test(xml))throw new Error('El XML contiene declaraciones no admitidas.')
  const cleaned=xml.replace(/<!DOCTYPE\s+HealthData\s*(?:\[[\s\S]*?\]\s*)?>/i,'')
  if(/<!DOCTYPE\b/i.test(cleaned))throw new Error('El XML contiene declaraciones no admitidas.')
  const doc=new DOMParser().parseFromString(cleaned,'application/xml')
  if(doc.documentElement?.localName!=='HealthData'||doc.getElementsByTagName('parsererror').length)throw new Error('El archivo no es un XML válido de Apple Salud.')
  function *samples():Iterable<HealthSample>{
    // Ignore all other records, clinical records, routes, metadata, device data, and attachments.
    for(const node of Array.from(doc.documentElement.children)){
      if(node.localName!=='Record'&&node.localName!=='Workout')continue
      const type=node.localName==='Workout'?'Workout':node.getAttribute('type')||''
      const metric=type==='Workout'?'workout_count':RECORD_METRICS[type]
      if(!metric||!selected.includes(metric))continue
      yield {type,sourceName:node.getAttribute('sourceName'),startDate:node.getAttribute('startDate'),endDate:node.getAttribute('endDate'),unit:node.getAttribute('unit'),value:node.getAttribute('value'),workoutActivityType:node.getAttribute('workoutActivityType')}
    }
  }
  return aggregateHealthRecords(samples(),selected)
}
export const parseHealthXml = parseAppleHealthXml
