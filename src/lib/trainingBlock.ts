import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { availableForWorkout } from './sessionDesign'
import type { Prescription } from './plan'

export const legRoutine = (day: number) => day === 1 || day === 4
export type Recovery = 'good' | 'not-good' | 'unknown'
export type BlockSession = { id?: string; day_id: string | null; workout_plan: SavedWorkout | null; sets: { exercise_id: string; is_warmup: boolean | null }[] }
export const nextVariant = (previous?: SavedWorkout | null): 'A' | 'B' => previous?.variant === 'A' ? 'B' : 'A'
// Four complete five-routine cycles (~seven weeks at three sessions/week).
export const blockIndex = (completedCycles: number) => Math.floor(Math.max(0, completedCycles) / 4)
const anchorNames: Record<number, readonly string[]> = {
  1: ['Prensa de piernas','Sentadilla Smith','Sentadilla Perfect Squat','Extensión de cuádriceps'],
  2: ['Jalón al pecho','Remo unilateral máquina','Curl martillo'],
  3: ['Press de pecho máquina horizontal','Press banca inclinado mancuernas','Press militar mancuernas','Press militar Smith'],
  4: ['Curl femoral sentado','Hip thrust','Glute Trainer'],
  5: ['Jalón al pecho','Press inclinado Smith','Remo pecho en banco mancuernas'],
}
const legSlots: Record<number, Record<string,number>> = {
  1: {'Prensa de piernas':3,'Sentadilla Smith':3,'Sentadilla Perfect Squat':3,'Extensión de cuádriceps':3,'Elevación gemelo máquina':3},
  4: {'Curl femoral sentado':3,'Hip thrust':3,'Glute Trainer':3,'Encogimiento aductor':2,'Elevación gemelo máquina':2,'Abductor máquina':2},
}
export function blockRows(rows: RoutineItem[], catalog: readonly Exercise[], day: number) {
  const byId = new Map(catalog.map(e=>[e.id,e]))
  return legRoutine(day) ? rows.filter(row=>Object.hasOwn(legSlots[day],byId.get(row.exercise_id)?.name ?? '')) : rows
}
export function principalRows(rows: RoutineItem[], catalog: readonly Exercise[], day: number) {
  const byId = new Map(catalog.map(e=>[e.id,e]))
  return rows.filter(r=>(!r.block || r.block==='A') && anchorNames[day]?.includes(byId.get(r.exercise_id)?.name ?? '')).slice(0,3)
}
export function previousLegStage(previous: BlockSession | undefined, recovery: Recovery, _currentBlock:number) {
  const plan=previous?.workout_plan
  if(!plan || plan.trainingBlock?.legStage == null) return 0
  const stage = Math.max(0, Math.min(4, plan.trainingBlock.legStage))
  const required = plan.items.filter(i=>!i.manuallyAdded)
  const performed = new Map<string,number>()
  for(const set of previous?.sets ?? []) if(!set.is_warmup) performed.set(set.exercise_id,(performed.get(set.exercise_id)??0)+1)
  const full = required.reduce((s,i)=>s+i.sets,0) >= 12+stage && required.every(i=>(performed.get(i.exercise_id)??0)>=i.sets)
  return recovery==='good' && full ? Math.min(4,stage+1) : recovery==='not-good' ? Math.max(0,stage-1) : stage
}
export function legPrescription(rows: RoutineItem[], source: RoutineItem[], catalog: readonly Exercise[], day:number, stage:number) {
  if(!legRoutine(day)) return rows
  const byId = new Map(catalog.map(e=>[e.id,e]))
  const names = new Map(source.map(r=>[r.id,byId.get(r.exercise_id)?.name ?? '']))
  const anchors = principalRows(source,catalog,day).map(r=>r.id)
  return rows.flatMap(r=>{
    const name=names.get(r.id) ?? ''
    const base=legSlots[day][name]
    if(base==null) return []
    const index=anchors.indexOf(r.id)
    const increment=index>=0 ? Array.from({length:Math.max(0, Math.min(4,stage))},(_,i)=>i % anchors.length).filter(i=>i===index).length : 0
    return [{...r,sets:base+increment,rir_target:Math.max(2,r.rir_target)}]
  })
}
export function keepPrincipalRows(rows: RoutineItem[], anchors: readonly RoutineItem[], previous: SavedWorkout | null | undefined, catalog: readonly Exercise[], index: number) {
  const byId = new Map(catalog.map(e=>[e.id,e]))
  const prior = previous?.trainingBlock?.index===index ? previous.trainingBlock.anchors : undefined
  const anchorIds = new Set(anchors.map(r=>r.id))
  return rows.map(row=>{
    if(!anchorIds.has(row.id)) return row
    const fixed=prior?.[row.id]
    const ex=fixed ? byId.get(fixed) : undefined
    return ex && availableForWorkout(ex) ? {...row,exercise_id:ex.id,rep_min:ex.rep_min,rep_max:ex.rep_max} : row
  })
}
export const loadUnit: Record<Exercise['load_type'],string> = {total:'kg',per_side:'kg por lado',per_hand:'kg por mano',plates_per_side_plus_bar:'kg de discos por lado',assistance:'kg de ayuda',bodyweight:'peso corporal'}

/** New leg blocks are independent of the legacy 7-cycle deload. A reduced day must
 * be driven by explicit current recovery or recent severe soreness, never a counter. */
export function legBlockPrescription(item: RoutineItem, recovery: Recovery, recentSoreness: number | null): Prescription {
  const reduced = recovery === 'not-good' || (recovery !== 'good' && recentSoreness != null && recentSoreness >= 7)
  return {sets:reduced ? Math.max(1,Math.floor(item.sets*.8)) : item.sets,
    rirTarget:Math.max(reduced ? 3 : 2,item.rir_target), repMin:item.rep_min,repMax:item.rep_max,
    label:reduced ? 'Descarga por recuperación' : null}
}
