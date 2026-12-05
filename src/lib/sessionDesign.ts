import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { alternatives } from './alternatives'

export type CorePattern = 'flexion' | 'antirotation' | 'stability'
export const isometricCore = (name: string) => /plancha/i.test(name)
// El catálogo y el historial se conservan. Este movimiento no se recomienda en sesiones nuevas.
export const excludedFromWorkout = (ex: Exercise) => !!ex.avoid_in_plans || /\bdead[\s_-]*bug\b/i.test(ex.name)
export const availableForWorkout = (ex: Exercise) => ex.available && !excludedFromWorkout(ex)
export function corePattern(ex: Exercise): CorePattern | null {
  if (ex.muscle_primary !== 'Abdomen') return null
  return /pallof|antirrotaci[oó]n/i.test(ex.name) ? 'antirotation' : /plancha|dead[\s_-]*bug|bird[\s_-]+dog/i.test(ex.name) ? 'stability' : /crunch|bicicleta/i.test(ex.name) ? 'flexion' : null
}
export function coreLabel(ex: Exercise) {
  const p = corePattern(ex); return p ? ({ flexion:'Flexión', antirotation:'Resistir el giro', stability:'Estabilidad' })[p] : undefined
}
const preferenceRank = (ex: Exercise) => ex.preference ?? 0

export function variedCore(rows: RoutineItem[], eligible: RoutineItem[], catalog: Exercise[], variant: 'A' | 'B') {
  const available = catalog.filter(availableForWorkout)
  const byId = new Map(catalog.map(x => [x.id,x]))
  const base = (eligible[0] ?? rows[0])
  if (!base) return []
  const strength = rows.filter(r => {
    const ex = byId.get(r.exercise_id)
    return !!ex && ex.muscle_primary !== 'Abdomen' && availableForWorkout(ex)
  })
  const order: Record<CorePattern,string[]> = {
    flexion: variant === 'A' ? ['Crunch abdominal máquina','Crunch en polea con cuerda','Crunch'] : ['Crunch en polea con cuerda','Crunch','Crunch abdominal máquina'],
    antirotation: variant === 'A' ? ['Pallof press de pie','Pallof press con pausa'] : ['Pallof press con pausa','Pallof press de pie'],
    stability: variant === 'A' ? ['Plancha frontal','Plancha frontal inclinada','Plancha'] : ['Plancha frontal inclinada','Plancha frontal','Plancha'],
  }
  for (const [i,p] of (['flexion','antirotation','stability'] as const).entries()) {
    // Variantes verificables del patrón. Las estabilidades propuestas son isométricas,
    // para no interpretar como segundos las repeticiones de ejercicios dinámicos.
    const rank = (name: string) => {
      const index = order[p].indexOf(name)
      return index < 0 ? order[p].length : index
    }
    const found = available.filter(x => corePattern(x) === p && (p !== 'stability' || isometricCore(x.name)))
      .sort((a,b) => preferenceRank(b)-preferenceRank(a) || rank(a.name)-rank(b.name) || a.name.localeCompare(b.name, 'es'))[0]
    if (found) strength.push({ ...base,id:base.day_id+'-core-'+p,exercise_id:found.id,position:150+i,sets:2,rep_min:found.rep_min,rep_max:found.rep_max,rir_target:3,start_week:1,block:null,note:null })
  }
  return strength
}

export function sessionOptions(ex: Exercise, all: Exercise[], items: RoutineItem[], discomfort = false, recordedIds: readonly string[] = [], allEligible = false) {
  const originalPattern = corePattern(ex)
  const byId = new Map(all.map(x => [x.id, x]))
  const occupied = new Set([...items.map(i=>i.exercise_id), ...recordedIds])
  const occupiedPatterns = new Set([...occupied].flatMap(id => {
    if (id === ex.id && !recordedIds.includes(id)) return []
    const item = byId.get(id)
    return item ? [corePattern(item)] : []
  }))
  const available = all.filter(e => {
    if (!availableForWorkout(e)) return false
    if (ex.muscle_primary !== 'Abdomen') return true
    const p = corePattern(e)
    return !!p && !occupiedPatterns.has(p) && (p !== 'stability' || isometricCore(e.name))
  })
  const samePatternPriority = (e: Exercise) => Number(!!originalPattern && corePattern(e) === originalPattern)
  const ranked = alternatives(ex, available, [...occupied], discomfort ? 'dolor' : null, available.length)
    .sort((a,b) => samePatternPriority(b)-samePatternPriority(a) || preferenceRank(b)-preferenceRank(a))
  return allEligible ? ranked : ranked.slice(0,3)
}

/** A substitution modifies only this plan. A completed portion retains its original row and identity. */
export function amendWorkout(plan: SavedWorkout, itemId: string, alternative: Exercise | null, performed: number) {
  const item=plan.items.find(x=>x.id===itemId)
  if (!item || !Number.isInteger(performed) || performed<0 || performed>=item.sets || (alternative && (!availableForWorkout(alternative) || plan.items.some(x=>x.exercise_id===alternative.id)))) return null
  const rest=item.sets-performed
  const after = alternative ? [{...item,id:item.id+(performed?'-replacement':''),exercise_id:alternative.id,sets:rest,rep_min:alternative.rep_min,rep_max:alternative.rep_max}] : []
  return {...plan, items:plan.items.flatMap(x=>x.id!==itemId?[x]:[...(performed?[{...x,sets:performed}]:[]),...after])}
}
