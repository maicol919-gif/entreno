import type {Exercise} from '../types'
import {stationKey, type EquipmentPreset} from './equipmentPresets'

export type ProgressSeries = {
  id:string; exercise_id:string; session_id:string; date:string; startedAt?:string | null;
  set_number:number; reps:number|null; load_kg:number|null; rir:number|null
}
export const stationForSession = (sessionId:string, exerciseId:string) => 'entreno.comparison.selection.' + sessionId + '.' + exerciseId
export const stationForSet = (setId:string) => 'entreno.comparison.set.' + setId
export const readComparisonValue = (key:string) => {try {return localStorage.getItem(key) ?? ''}catch{return ''}}
export function writeComparisonValue(key:string, value:string) {
  try {if(value) localStorage.setItem(key,value); else localStorage.removeItem(key); return true} catch {return false}
}
export const identifyStation = (preset:EquipmentPreset) => JSON.stringify([stationKey(preset.station),stationKey(preset.adjustment)])
export function requiresStation(ex:Exercise) {
  return ex.load_type==='assistance'||ex.load_type==='plates_per_side_plus_bar'||
    !/\b(?:mancuernas?|barra libre|barra olimpica|barra z)\b/.test(stationKey(ex.equipment??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')) ||
    /maquina|m[aá]quina|polea|smith|prensa|banco|cable|multipower|rack/i.test(ex.equipment??'')
}
type Usable = ProgressSeries & {load_kg:number; reps:number; rir:number}
const usable = (r:ProgressSeries):r is Usable => Number.isInteger(r.reps) && Number(r.reps)>0 &&
  r.load_kg!=null && Number.isFinite(r.load_kg) && r.load_kg>=0 && [0,1,2].some(x=>x===r.rir)
const when = (r:ProgressSeries) => [r.date,r.startedAt??''].join(' ')
export function compareFirstSeries(ex:Exercise, rows:readonly ProgressSeries[], station:(id:string)=>string) {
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
  const needsStation=requiresStation(ex)
  const key=needsStation?station(latest.id):''
  if(needsStation&&!key)return {reason:'station'} as const
  const previous=sessions.slice(1).flatMap(sets=>{
    const row=first(sets)
    return row && usable(row) && when(row)<when(latest) && (!needsStation||station(row.id)===key) && Math.abs(row.rir-latest.rir)<=1 ? [row] : []
  })[0]
  if(!previous) return {reason:needsStation?'match_station':'match'} as const
  const load=(latest.load_kg-previous.load_kg)*(ex.load_type==='assistance'?-1:1)
  const reps=latest.reps-previous.reps
  const harder=latest.rir<previous.rir
  const result=!harder && load>=0 && reps>=0 && (load>0 || reps>0) ? 'improved'
    : load===0 && reps===0 && latest.rir===previous.rir ? 'same'
    : load===0 && reps===0 && latest.rir>previous.rir ? 'reserve'
    : 'mixed'
  let machine=''
  if(key) try {const [name]=JSON.parse(key);if(typeof name==='string')machine=name} catch { /* malformed locations don't become labels */ }
  return {latest,previous,result,machine} as const
}
