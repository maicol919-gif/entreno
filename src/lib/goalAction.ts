import type { LoadType, PastSession } from '../types'
import type { Suggestion } from './progression'

export function goalAction(suggestion: Suggestion, last: PastSession | null, type: LoadType, rir: number, format: (kg: number) => string) {
  const aim = suggestion.targets[0]
  if (!aim) return null
  const reserve = rir > 0 ? ` dejando ${rir} ${rir === 1 ? 'repetición' : 'repeticiones'} en reserva` : ''
  if (suggestion.referenceOnly) return { text:'No subas la carga hoy.', showTargets:false }
  if (suggestion.kind === 'new') return { text:`Encuentra tu carga inicial: empieza con ${aim.reps} reps${reserve}.`, showTargets:false }
  if (suggestion.kind === 'raise' && aim.load_kg != null) return {
    text:`${type === 'assistance' ? 'Baja la ayuda' : 'Sube el peso'} a ${format(aim.load_kg)} y vuelve a ${aim.reps} reps${reserve}.`,
    showTargets:true,
  }
  const comparable = last?.sets.filter(s=>s.load_kg===aim.load_kg && s.reps!=null) ?? []
  const atLimit = rir > 0 && comparable.some(s=>s.rir===0)
  const weight = aim.load_kg == null || type === 'bodyweight' ? '' : ` con ${format(aim.load_kg)}`
  if (atLimit) return {
    text:`Recupera margen: mantén la carga y para cuando te queden ${rir} ${rir === 1 ? 'repetición' : 'repeticiones'} en reserva. Haz menos reps si lo necesitas.`,
    showTargets:false,
  }
  const average = comparable.length ? Math.round(comparable.reduce((sum,s)=>sum+s.reps!,0)/comparable.length) : null
  return {
    text: average != null && aim.reps > average
      ? `Sube a ${aim.reps} reps${weight} solo si puedes hacerlo${reserve || ' sin perder la técnica'}.`
      : `Mantén el objetivo en ${aim.reps} reps${weight}${reserve}.`,
    showTargets:true,
  }
}
