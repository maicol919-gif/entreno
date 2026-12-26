import type { Exercise, PastSession } from '../types'
import { baseLoad, round, suggest, totalLoad } from './progression'
import { loadUnit } from './trainingBlock'
import { comparableCandidates } from './workoutFlow'

type Params = Parameters<typeof suggest>[0]
type Comparable = { source: Exercise; past: PastSession[] }
const DAY = 86_400_000
const age = (today: string, then: string) => (Date.parse(today + 'T00:00:00Z') - Date.parse(then + 'T00:00:00Z')) / DAY
export const isRecentLoad = (today: string, then: string) => age(today, then) >= 0 && age(today, then) <= 7
export const localLoadDate = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
const flagged = (s: PastSession) => s.uncomfortable || /dolor|molesti|incomod/i.test(s.note_type ?? '')

const cableRows = ['Remo sentado en polea baja', 'Remo sentado a dos manos en polea baja', 'Remo sentado polea agarre neutro']
export function recentLoadCandidates(ex: Exercise, all: Exercise[]) {
  const cable = ex.load_type === 'total' && cableRows.includes(ex.name) && /polea/i.test(ex.equipment ?? '')
  return all.filter(e => (cable && e.id !== ex.id && cableRows.includes(e.name) && /polea/i.test(e.equipment ?? '')
    && e.muscle_primary === ex.muscle_primary && e.load_type === ex.load_type) || comparableCandidates(ex, [e]).length > 0)
}

function block(s: PastSession, ex: Exercise) {
  if (s.method || flagged(s) || s.sets.length < 2) return null
  const kg = baseLoad(s.sets, ex.rep_min, ex.load_type)
  if (!kg || s.sets.some(set => set.load_kg !== kg || set.reps == null || set.reps < ex.rep_min || set.rir == null)) return null
  return { kg, reps: Math.min(...s.sets.map(set => set.reps!)), rir: Math.min(...s.sets.map(set => set.rir!)), count: s.sets.length }
}

export function recentLoad(params: Params, ex: Exercise, today: string, entries: Comparable[], discomfort = false, deload = false) {
  const last = params.last
  const standard = suggest(params)
  if (!last || !standard.targets.length) return standard
  const stale = !isRecentLoad(today, last.date)
  const kg = baseLoad(last.sets, params.repMin, params.loadType)
  if (kg == null) return standard
  if (!stale && !discomfort && !flagged(last) && !deload) {
    const next = standard.targets[0].load_kg
    // ACSM position stand (PMID 19204579): gradual increases, usually 2–10%.
    // Use the same recorded loading convention; a bigger available plate jump is not
    // automatically earned just because the user reached the rep ceiling. Assistance
    // is excluded: its % change doesn't tell us the change in net resistance.
    const effectiveLoad = (v:number) => params.loadType === 'plates_per_side_plus_bar'
      ? totalLoad(v, params.loadType, Math.max(0, ex.bar_kg || 0))! : v
    if (standard.kind === 'raise' && !['bodyweight','assistance'].includes(params.loadType)
      && effectiveLoad(kg) > 0 && next != null && effectiveLoad(next) > effectiveLoad(kg) * 1.10 + 1e-8
      && !last.sets.some(s => s.load_kg === next && (s.reps ?? 0) >= params.repMin && (s.rir ?? -1) >= params.rirTarget)) {
      const number = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n)
      const unit = loadUnit[params.loadType]
      return {
        kind: 'repeat' as const,
        showReason: true,
        message: `De ${number(kg)} a ${number(next)} ${unit} es un salto grande para este ejercicio. Mantén ${number(kg)} ${unit}; si el equipo admite un paso más pequeño, puedes anotarlo manualmente.`,
        targets: Array.from({ length: params.sets }, () => ({ reps: params.repMax, load_kg: kg })),
      }
    }
    return standard
  }
  const keep = {
    kind: 'repeat' as const,
    referenceOnly: true,
    message: discomfort || flagged(last)
      ? 'Marcaste molestia. El último peso se muestra solo como referencia; no se recomienda subir.'
      : deload ? 'En semana de descarga no se propone subir el peso.'
      : 'No hay progreso reciente comparable que justifique subir. La última carga es solo una referencia para volver con control.',
    targets: Array.from({ length: params.sets }, () => ({ reps: params.repMin, load_kg: kg })),
  }
  if (discomfort || flagged(last) || deload || !stale || !['total', 'per_hand'].includes(params.loadType)
      || kg <= 0 || !Number.isFinite(params.increment) || params.increment <= 0
      || params.increment > kg * 0.10 || last.method) return keep
  const prior = last.sets.filter(s => s.load_kg === kg)
  if (prior.length < params.sets || prior.some(s => s.reps == null || s.reps < params.repMin || s.rir == null || s.rir < params.rirTarget)
      || last.sets.some(s => (s.load_kg ?? 0) > kg && (s.reps == null || s.reps < params.repMin || s.rir == null || s.rir < params.rirTarget))) return keep
  for (const {source, past} of entries) {
    if (!recentLoadCandidates(ex, [source]).length) continue
    const sorted = [...past].sort((a,b) => b.date.localeCompare(a.date))
    const recent = sorted.find(s => isRecentLoad(today,s.date) && s.date > last.date)
    const anchor = sorted.filter(s => Math.abs(age(s.date,last.date)) <= 7 && s.date < (recent?.date ?? ''))
      .sort((a,b) => Math.abs(age(a.date,last.date)) - Math.abs(age(b.date,last.date)))[0]
    if (!recent || !anchor || sorted.some(s => s.date >= anchor.date && flagged(s))) continue
    const a = block(anchor, source), b = block(recent, source)
    if (!a || !b || b.count < a.count || b.rir < Math.max(a.rir, params.rirTarget) || b.reps < a.reps || b.kg < a.kg
      || (b.kg === a.kg && b.reps === a.reps && b.rir === a.rir)) continue
    return {
      kind: 'raise' as const,
      message: `Mejoraste en ${source.name} en los últimos 7 días con repeticiones y RIR comparables. Prueba un solo incremento; no se trasladan los kilos de esa variante.`,
      targets: Array.from({ length: params.sets }, () => ({ reps: params.repMin, load_kg: round(kg + params.increment) })),
      referenceOnly: false,
    }
  }
  return keep
}
