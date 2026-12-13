import type { Exercise, RoutineItem, Session } from '../types'

export const SMITH_DAY = {id:'solo-smith', weekday:0, name:'Solo Smith'}
const lifts = [
  ['Sentadilla Smith','Cuádriceps',['Glúteos'],3,8,10,'Coloca los topes antes de cargar. Usa un recorrido cómodo de cadera.'],
  ['Press inclinado Smith','Pecho',['Tríceps','Hombros'],3,8,12,'Banco ligeramente inclinado y topes ajustados. Evita un recorrido que moleste al hombro.'],
  ['Remo inclinado Smith','Espalda',['Bíceps'],3,8,12,'Inclina el torso desde la cadera y rema hacia la cintura sin balancearte.'],
  ['Peso muerto rumano Smith','Isquiotibiales',['Glúteos'],3,8,10,'Rodillas ligeramente flexionadas. Lleva la cadera atrás y detén la bajada antes de perder la posición.'],
  ['Encogimiento Smith','Trapecio',[],2,12,15,'Eleva los hombros y baja con control; no los gires.'],
  ['Gemelo en Smith','Gemelos',[],2,12,20,'Empieza en el suelo, sin usar una plataforma inestable. Sube y baja con control.'],
] as const

export const smithPreview = lifts.map(([name,,,sets,min,max])=>({ name, sets, min, max }))
export const isSmithEquipment = (exercise: Exercise) => exercise.equipment?.trim().toLowerCase() === 'smith'
export const smithOnlyNames = new Set(lifts.slice(2).map(([name])=>name as string))
export const sessionDayKey = (session: Session) => session.workout_plan?.special === 'smith' ? SMITH_DAY.id : session.day_id

export function smithCatalogMissing(catalog: readonly Exercise[]) {
  return lifts.filter(([name])=>!catalog.some(e=>e.name===name)).map(([name,primary,secondary,,min,max,note])=>({
    name,muscle_primary:primary,muscles_secondary:[...secondary],equipment:'Smith',
    load_type:'plates_per_side_plus_bar' as const,bar_kg:0,min_increment_kg:2.5,
    rest_seconds:120,rep_min:min,rep_max:max,fixed_note:note,
  }))
}

export function smithItems(catalog: readonly Exercise[]): RoutineItem[] {
  return lifts.flatMap(([name,,,sets,min,max,note],position)=>{
    const ex=catalog.find(e=>e.name===name && e.available && !e.avoid_in_plans && isSmithEquipment(e))
    return ex ? [{id:'smith-'+position,day_id:SMITH_DAY.id,exercise_id:ex.id,position,sets,rep_min:min,rep_max:max,rir_target:3,start_week:1,note,block:null}] : []
  })
}

export function smithReady(items: readonly RoutineItem[]) {
  const keys=new Set(items.map(item=>item.id))
  return ['smith-0','smith-1','smith-2','smith-3'].every(id=>keys.has(id))
}

export async function smithSessionId(userId: string, date: string) {
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('entreno:solo-smith:'+userId+':'+date))).slice(0,16)
  hash[6]=(hash[6]&15)|64
  hash[8]=(hash[8]&63)|128
  const s=Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
  return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')
}
