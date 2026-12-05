import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { alternatives } from './alternatives'

export type CorePattern = 'flexion' | 'antirotation' | 'stability'
export const isometricCore = (name: string) => /plancha/i.test(name)
export function corePattern(ex: Exercise): CorePattern | null {
  if (ex.muscle_primary !== 'Abdomen') return null
  return /pallof/i.test(ex.name) ? 'antirotation' : /plancha|dead bug|bird dog/i.test(ex.name) ? 'stability' : /crunch|bicicleta/i.test(ex.name) ? 'flexion' : null
}
export function coreLabel(ex: Exercise) {
  const p = corePattern(ex); return p ? ({ flexion:'Flexión', antirotation:'Resistir el giro', stability:'Estabilidad' })[p] : undefined
}
const preferenceRank = (ex: Exercise) => ex.preference ?? 0

export function variedCore(rows: RoutineItem[], eligible: RoutineItem[], catalog: Exercise[], variant: 'A' | 'B') {
  const available = catalog.filter(x => x.available && !x.avoid_in_plans)
  const byId = new Map(catalog.map(x => [x.id,x]))
  const base = (eligible[0] ?? rows[0])
  if (!base) return []
  const strength = rows.filter(r => byId.get(r.exercise_id)?.muscle_primary !== 'Abdomen' && !byId.get(r.exercise_id)?.avoid_in_plans)
  const order: Record<CorePattern,string[]> = {
    flexion: variant === 'A' ? ['Crunch abdominal máquina','Crunch en polea con cuerda','Crunch'] : ['Crunch en polea con cuerda','Crunch','Crunch abdominal máquina'],
    antirotation: variant === 'A' ? ['Pallof press de pie','Pallof press con pausa'] : ['Pallof press con pausa','Pallof press de pie'],
    stability: variant === 'A' ? ['Plancha frontal','Plancha frontal inclinada','Plancha'] : ['Plancha frontal inclinada','Plancha frontal','Plancha'],
  }
  for (const [i,p] of (['flexion','antirotation','stability'] as const).entries()) {
    const found = available.filter(x => order[p].includes(x.name))
      .sort((a,b) => preferenceRank(b)-preferenceRank(a) || order[p].indexOf(a.name)-order[p].indexOf(b.name))[0]
    if (found) strength.push({ ...base,id:base.day_id+'-core-'+p,exercise_id:found.id,position:150+i,sets:2,rep_min:found.rep_min,rep_max:found.rep_max,rir_target:3,start_week:1,block:null,note:null })
  }
  return strength
}

export function sessionOptions(ex: Exercise, all: Exercise[], items: RoutineItem[], discomfort = false) {
  const pattern = corePattern(ex)
  return alternatives(ex, all.filter(e => !e.avoid_in_plans && (!pattern || corePattern(e)===pattern) && (pattern!=='stability' || isometricCore(e.name))), items.map(i=>i.exercise_id), discomfort ? 'dolor' : null, 8)
    .sort((a,b)=>preferenceRank(b)-preferenceRank(a)).slice(0,3)
}

/** A substitution modifies only this plan. A completed portion retains its original row and identity. */
export function amendWorkout(plan: SavedWorkout, itemId: string, alternative: Exercise | null, performed: number) {
  const item=plan.items.find(x=>x.id===itemId)
  if (!item || performed<0 || performed>=item.sets || (alternative && (!alternative.available || alternative.avoid_in_plans || plan.items.some(x=>x.exercise_id===alternative.id)))) return null
  const rest=item.sets-performed
  const after = alternative ? [{...item,id:item.id+(performed?'-replacement':''),exercise_id:alternative.id,sets:rest,rep_min:alternative.rep_min,rep_max:alternative.rep_max}] : []
  return {...plan, items:plan.items.flatMap(x=>x.id!==itemId?[x]:[...(performed?[{...x,sets:performed}]:[]),...after])}
}
