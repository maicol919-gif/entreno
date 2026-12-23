import { isApexForearm } from './apexForearm'
import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { alternatives } from './alternatives'
import { exerciseChoiceKey } from './exerciseAliases'
import { exerciseLibraryFamily, sameLibraryVariant } from './exerciseLibrary'
import { recordedSwaps } from './swapMemory'
import { isManualExercise } from './manualExercise'
import { GOBLET_SQUAT_NAME } from './exerciseNames'

export type CorePattern = 'flexion' | 'antirotation' | 'stability'
export const isometricCore = (name: string) => /plancha/i.test(name)
// El catálogo y el historial se conservan. Este movimiento no se recomienda en sesiones nuevas.
export const excludedFromWorkout = (ex: Exercise) => !!ex.avoid_in_plans || isManualExercise(ex.name) || /\bdead[\s_-]*bug\b/i.test(ex.name)
export const availableForWorkout = (ex: Exercise) => ex.available && !excludedFromWorkout(ex)
export function corePattern(ex: Exercise): CorePattern | null {
  if (ex.muscle_primary !== 'Abdomen') return null
  return /pallof|antirrotaci[oó]n|giro ruso/i.test(ex.name) ? 'antirotation' : /plancha|dead[\s_-]*bug|bird[\s_-]+dog|rueda abdominal/i.test(ex.name) ? 'stability' : /crunch|bicicleta|elevaci[oó]n(?:es)? de piernas (?:colgad[oa]|estiradas en silla romana)/i.test(ex.name) ? 'flexion' : null
}
export function coreLabel(ex: Exercise) {
  if (/giro ruso/i.test(ex.name) && ex.muscle_primary === 'Abdomen') return 'Giro controlado'
  if (/plancha lateral/i.test(ex.name) && ex.muscle_primary === 'Abdomen') return 'Estabilidad lateral'
  const p = corePattern(ex); return p ? ({ flexion:'Flexión', antirotation:'Resistir el giro', stability:'Estabilidad' })[p] : undefined
}
// These stay in the catalog/history and can be chosen deliberately, but are not core filler.
const automaticCore = (ex: Exercise) => !/^(?:crunch(?: en suelo)?|abdominales estilo bicicleta|plancha.*inclinada)$/i.test(ex.name)
const preferenceRank = (ex: Exercise) => ex.preference ?? 0
const defaultPallof = (ex: Exercise) => /^pallof press(?: (?:de pie|con pausa))?$/i.test(ex.name.trim())
const coreStabilityChoice = (ex: Exercise) => isometricCore(ex.name) || /rueda abdominal/i.test(ex.name)

type ClosedCoreWorkout = {
  id: string
  workout_plan: unknown
  sets: readonly { exercise_id: string; is_warmup: boolean | null }[]
}

// Input newest first, with only completed sets. Ignore sessions without actual core work.
export function completedCoreHistory(rows: readonly ClosedCoreWorkout[], catalog: readonly Exercise[], excludedId?: string) {
  const ids = new Set(catalog.filter(e => e.muscle_primary === 'Abdomen').map(e => e.id))
  return rows.filter(r => r.id !== excludedId).map(r => new Set([
    ...r.sets.filter(s => !s.is_warmup).map(s => s.exercise_id),
    ...((r.workout_plan as SavedWorkout | null)?.guidedCore?.moves ?? []),
  ].filter(id => ids.has(id)))).filter(s => s.size > 0).slice(0, 3)
}

// Count labels that describe effectively the same movement as one choice.
const coreMovement = (e: Exercise) => {
  const name=e.name.trim().toLowerCase()
  if (/^plancha(?: frontal)?(?: peso corporal)?$/.test(name)) return 'plancha frontal'
  if (/^pallof press (?:de pie|con pausa)$/.test(name)) return 'pallof de pie'
  return name
}

export function variedCore(rows: RoutineItem[], eligible: RoutineItem[], catalog: Exercise[], variant: 'A' | 'B', recent: readonly ReadonlySet<string>[] = [], explicitRank: ReadonlyMap<string,number> = new Map()) {
  const available = catalog.filter(availableForWorkout)
  const byId = new Map(catalog.map(x => [x.id,x]))
  const recentExercises = recent.map(ids => [...ids].flatMap(id => {
    const e = byId.get(id)
    return e && corePattern(e) ? [e] : []
  })).filter(exercises => exercises.length > 0).slice(0, 3)
  const recentMoves = recentExercises.map(exercises => new Set(exercises.map(coreMovement)))
  // Use the catalogue's existing same-slot families only for the hard cap.
  // An alias or equipment swap can still be chosen manually, but cannot
  // disguise a fourth automatic proposal of the same movement.
  const recentSlots = recentExercises.map(exercises => new Set(exercises.map(nearDuplicateKey)))
  const reachedLimit = (ex: Exercise) => recentSlots.length === 3 && recentSlots.every(m => m.has(nearDuplicateKey(ex)))
  const repeatedTwice = (ex: Exercise) => Number(recentMoves.length >= 2 && recentMoves.slice(0, 2).every(m => m.has(coreMovement(ex))))
  const recency = (ex: Exercise) => recentMoves.reduce((rank, moves, i) => rank + (moves.has(coreMovement(ex)) ? recentMoves.length - i : 0), 0)
  const base = (eligible[0] ?? rows[0])
  if (!base) return []
  const strength = rows.filter(r => {
    const ex = byId.get(r.exercise_id)
    return !!ex && ex.muscle_primary !== 'Abdomen' && availableForWorkout(ex)
  })
  const order: Record<CorePattern,string[]> = {
    flexion: variant === 'A' ? ['Crunch abdominal máquina','Crunch en polea con cuerda'] : ['Crunch en polea con cuerda','Crunch abdominal máquina'],
    antirotation: ['Giro ruso con kettlebell','Plancha lateral'],
    stability: variant === 'A' ? ['Plancha frontal','Plancha frontal inclinada','Plancha'] : ['Plancha frontal inclinada','Plancha frontal','Plancha'],
  }
  const patterns = ['stability','antirotation','flexion'] as const
  const candidates = new Map<CorePattern, Exercise[]>()
  const preferred = new Map<CorePattern, Exercise>()
  for (const p of patterns) {
    // Variantes verificables del patrón. Las estabilidades propuestas son isométricas,
    // para no interpretar como segundos las repeticiones de ejercicios dinámicos.
    const rank = (name: string) => {
      const index = order[p].indexOf(name)
      return index < 0 ? order[p].length : index
    }
    const already = new Set([...preferred.values()].map(coreMovement))
    const list = available.filter(x => (corePattern(x) === p || (p === 'antirotation' && /^plancha lateral\b/i.test(x.name)))
      && (automaticCore(x) || explicitRank.has(x.id)) && (!defaultPallof(x) || explicitRank.has(x.id))
      && (p !== 'stability' || coreStabilityChoice(x)) && !reachedLimit(x) && !already.has(coreMovement(x)))
      .sort((a,b) => (explicitRank.get(b.id)??0)-(explicitRank.get(a.id)??0) || repeatedTwice(a)-repeatedTwice(b) || preferenceRank(b)-preferenceRank(a) || recency(a)-recency(b) || rank(a.name)-rank(b.name) || a.name.localeCompare(b.name, 'es'))
    candidates.set(p,list)
    if (list[0]) preferred.set(p,list[0])
  }
  const [last, prior] = recentMoves
  const selected = new Set([...preferred.values()].map(coreMovement))
  // Compare what was done, including shorter sessions with only part of the block.
  // Keep all other preferences and favor changing the machine crunch when possible.
  if (last?.size && prior && selected.size && [...selected].every(k => last.has(k) && prior.has(k))) {
    for (const p of ['flexion','antirotation','stability'] as const) {
      const current = preferred.get(p)
      if (!current || explicitRank.has(current.id) || !last.has(coreMovement(current))) continue
      const alternate = candidates.get(p)?.find(e => !selected.has(coreMovement(e)) && !/plancha.*inclinada/i.test(e.name))
      if (!alternate) continue
      preferred.set(p,alternate)
      break
    }
  }
  for (const [i,p] of patterns.entries()) {
    const found = preferred.get(p)
    if (found) strength.push({ ...base,id:base.day_id+'-core-'+p,exercise_id:found.id,position:150+i,sets:2,rep_min:found.rep_min,rep_max:found.rep_max,rir_target:3,start_week:1,block:null,note:null })
  }
  return strength
}

export function sessionOptions(ex: Exercise, all: Exercise[], items: RoutineItem[], discomfort = false, recordedIds: readonly string[] = [], allEligible = false, remembered: readonly string[] = [], includeVariants = false) {
  const originalPattern = corePattern(ex)
  const byId = new Map(all.map(x => [x.id, x]))
  const occupied = new Set([...items.map(i=>i.exercise_id), ...recordedIds])
  const originKey = exerciseChoiceKey(ex)
  const occupiedKeys = new Set([...occupied].flatMap(id => {
    const item = byId.get(id)
    return item && (id !== ex.id || recordedIds.includes(id)) ? [exerciseChoiceKey(item)] : []
  }))
  const otherFamilies = new Set(items.flatMap(row => {
    const other = byId.get(row.exercise_id)
    return other && other.id !== ex.id ? [nearDuplicateKey(other)] : []
  }))
  const occupiedPatterns = new Set([...occupied].flatMap(id => {
    if (id === ex.id && !recordedIds.includes(id)) return []
    const item = byId.get(id)
    return item ? [corePattern(item)] : []
  }))
  const available = all.filter(e => {
    if (!availableForWorkout(e) || (!allEligible && otherFamilies.has(nearDuplicateKey(e)))) return false
    if (occupiedKeys.has(exerciseChoiceKey(e)) || (exerciseChoiceKey(e) === originKey && !remembered.includes(e.id))) return false
    if (!remembered.includes(e.id) && /pallof/i.test(ex.name) && /pallof/i.test(e.name)) return false
    if (ex.muscle_primary !== 'Abdomen') return true
    const p = corePattern(e)
    return !!p && !occupiedPatterns.has(p) && (p !== 'stability' || coreStabilityChoice(e))
  })
  const samePatternPriority = (e: Exercise) => Number(!!originalPattern && corePattern(e) === originalPattern)
  const directVariant = (e: Exercise) => (!discomfort && (
    (ex.name === 'Sentadilla a banco con mancuerna' && e.name === GOBLET_SQUAT_NAME) ||
    (ex.name === GOBLET_SQUAT_NAME && e.name === 'Sentadilla a banco con mancuerna')
  )) ? 1 : 0
  const ranked = alternatives(ex, available, [...occupied], discomfort ? 'dolor' : null, available.length)
    .sort((a,b) => Number(remembered.includes(b.id))-Number(remembered.includes(a.id)) || directVariant(b)-directVariant(a) || samePatternPriority(b)-samePatternPriority(a) || preferenceRank(b)-preferenceRank(a))
  // Server-side revalidation of a selected ID checks eligibility, not which
  // representative wins the ranking today. Existing saved IDs stay intact.
  if (allEligible) return ranked
  const offered = new Set<string>()
  const displayed: Exercise[] = []
  const suggestions = ranked.filter(candidate=>{
    if (includeVariants && !discomfort && !remembered.includes(candidate.id) &&
      [ex,...displayed].some(other => sameLibraryVariant(other,candidate))) return false
    const key = exerciseChoiceKey(candidate)
    if (offered.has(key)) return false
    offered.add(key)
    displayed.push(candidate)
    return true
  }).slice(0,3)
  if (!includeVariants || discomfort) return suggestions
  const family = exerciseLibraryFamily(ex)
  const expanded = [...suggestions]
  for (const candidate of ranked) {
    if ((exerciseLibraryFamily(candidate) !== family && !(ex.muscle_primary === 'Antebrazo' && isApexForearm(candidate.name))) || expanded.some(e => e.id === candidate.id)) continue
    if (!remembered.includes(candidate.id) && [ex,...expanded].some(e => sameLibraryVariant(e,candidate))) continue
    expanded.push(candidate)
  }
  return expanded
}

/** A substitution modifies only this plan. A completed portion retains its original row and identity. */
export function amendWorkout(plan: SavedWorkout, itemId: string, alternative: Exercise | null, performed: number) {
  const item=plan.items.find(x=>x.id===itemId)
  if (!item || !Number.isInteger(performed) || performed<0 || performed>=item.sets || (alternative && (!availableForWorkout(alternative) || plan.items.some(x=>x.exercise_id===alternative.id)))) return null
  const rest=item.sets-performed
  const after = alternative ? [{...item,id:item.id+(performed?'-replacement':''),exercise_id:alternative.id,sets:rest,rep_min:alternative.rep_min,rep_max:alternative.rep_max}] : []
  const exerciseSwaps = alternative && !plan.special && !plan.freeStyle
    ? [...recordedSwaps(plan), {from:item.exercise_id,to:alternative.id}] : null
  return {...plan, ...(exerciseSwaps ? {exerciseSwaps} : {}), ...(plan.superset && [plan.superset.firstId, plan.superset.secondId].includes(itemId) ? {superset:null} : {}), items:plan.items.flatMap(x=>x.id!==itemId?[x]:[...(performed?[{...x,sets:performed}]:[]),...after])}
}

/** Neighboring muscles to train when the main session has time, not an unrestricted second routine. */
const accessoryGroups: Record<number, readonly string[]> = {
  1: ['Gemelos', 'Aductores', 'Glúteos', 'Isquiotibiales'],
  2: ['Trapecio', 'Hombros', 'Espalda', 'Bíceps'],
  3: ['Trapecio', 'Hombros', 'Tríceps', 'Pecho'],
  4: ['Gemelos', 'Aductores', 'Glúteos', 'Isquiotibiales'],
  5: ['Trapecio', 'Hombros', 'Espalda', 'Pecho', 'Bíceps', 'Tríceps'],
}
const upperBody = (ex: Exercise) => ['Pecho','Espalda','Hombros','Bíceps','Tríceps'].includes(ex.muscle_primary)
const directShrug = (ex: Exercise) => ex.muscle_primary === 'Trapecio' && /encogimiento/i.test(ex.name)
const strengthExercise = (ex: Exercise) => !['Abdomen','Antebrazo'].includes(ex.muscle_primary)
const movementFamily = (ex: Exercise) => {
  const name = ex.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const rule = [
    /press (de pecho|plano)|press banca plano/, /press.*inclinado/, /press militar|press sentado.*neutro/,
    /apertura|pec deck/, /remo/, /jalon.*pecho|dominada/, /curl.*martillo/,
    /curl.*femoral/, /curl.*biceps|curl.*predicador|curl.*concentrado|curl.*polea|curl.*inclinado/,
    /elevacion.*lateral/, /elevacion.*posterior|face pull/, /encogimiento.*hombro|trapecio/,
    /triceps|press frances/, /sentadilla|prensa.*pierna|perfect squat/, /extension.*cuadriceps/,
    /peso muerto|rumano/, /hip thrust|glute trainer/, /abductor|abduccion/,
    /aductor|aduccion/, /gemelo/,
  ].findIndex(re => re.test(name))
  return rule < 0 ? ex.id : `${ex.muscle_primary}:${rule}`
}

/**
 * Strong equivalences for the same session, intentionally narrower than movementFamily.
 * If the catalogue only changes posture, equipment or a minor grip variation, use
 * the exercise as an alternative, not another automatic slot. Keep distinct stimuli.
 */
const movementName = (ex: Exercise) => ex.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** A family is a single automatic slot; equipment choices are still available manually. */
const equivalentMovements: Record<string, Array<[string, RegExp]>> = {
  'Pecho': [['press-inclinado', /press.*inclinado/], ['press-plano', /press.*(?:plano|horizontal)|^press de pecho/], ['aperturas', /apertura|pec deck/]],
  'Espalda': [['remo', /\bremo\b/], ['traccion-vertical', /jalon.*pecho|^dominada/], ['pullover', /pullover|jalon.*brazos.*rectos/]],
  'Hombros': [['press-vertical', /press militar|press.*(?:hombros|sobre cabeza|sentado.*neutro)/], ['elevacion-lateral', /elevacion.*lateral|^elevacion unilateral isometrica$/], ['elevacion-posterior', /elevacion.*posterior|^pajaros\b|^pec deck inverso\b/]],
  'Bíceps': [['curl-martillo', /martillo/], ['curl-inclinado', /curl.*inclinado/], ['curl-predicador', /predicador|scott/], ['curl-concentrado', /concentrado/], ['curl-inverso', /curl.*inverso/], ['curl-estandar', /\bcurl\b/]],
  'Tríceps': [['extension-sobre-cabeza', /sobre la cabeza|sobre cabeza|por encima|tras nuca|overhead/], ['extension-tumbada', /press frances|tumbad[oa]/], ['empuje-polea', /extension.*(?:polea alta|cuerda)|pushdown|empuje abajo/], ['press-cerrado', /press.*cerrado/], ['fondos', /fondos/]],
  'Cuádriceps': [['extension', /extension.*cuadriceps/], ['goblet', /sentadilla.*(?:goblet|banco.*mancuerna)/], ['una-pierna', /bulgara|estocada|zancada|escalon/], ['prensa', /prensa.*pierna/], ['sentadilla', /sentadilla|perfect squat/]],
  'Glúteos': [['empuje-cadera', /hip thrust|glute trainer|puente.*glute/], ['abduccion', /abduccion|abductor/], ['patada', /patada.*glute|kickback/]],
  'Isquiotibiales': [['curl-femoral', /curl.*femoral/], ['bisagra', /peso muerto.*rumano|^rumano/]],
  'Gemelos': [['gemelo-sentado', /sentad[oa]/], ['gemelo-extendido', /gemelo|pantorrilla/]],
  'Aductores': [['aduccion', /aductor|aduccion/]],
  'Trapecio': [['encogimiento', /encogimiento/]],
  'Antebrazo': [['flexion-muneca', /flexion de muneca/], ['extension-muneca', /extension de muneca/], ['rotacion-antebrazo', /rotacion de antebrazo/], ['muneca-neutra', /curl de muneca neutro/]],
  'Abdomen': [['plancha-lateral', /plancha lateral/], ['plancha-frontal', /^plancha/], ['pallof', /pallof|antirrotacion/], ['crunch', /crunch(?!.*inverso)/], ['elevacion-piernas-estiradas', /elevaciones? de piernas (?:colgad[oa]|estiradas en silla romana)/]],
}
export function nearDuplicateKey(ex: Exercise): string {
  const name = movementName(ex)
  const family = equivalentMovements[ex.muscle_primary]?.find(([, pattern]) => pattern.test(name))?.[0]
  return ex.muscle_primary + '|' + (family ?? exerciseChoiceKey(ex))
}

export function uniqueExerciseVariants(rows: RoutineItem[], catalog: ReadonlyMap<string, Exercise>) {
  const selected = new Map<string, RoutineItem>()
  for (const row of rows) {
    const exercise = catalog.get(row.exercise_id)
    const key = exercise ? nearDuplicateKey(exercise) : 'missing:' + row.exercise_id
    const previous = selected.get(key)
    const other = previous ? catalog.get(previous.exercise_id) : undefined
    if (!previous || (exercise && other && preferenceRank(exercise) > preferenceRank(other))) selected.set(key,row)
  }
  // Preserve each winning row's original ID, order, prescription and settings.
  const chosen = new Set(selected.values())
  return rows.filter(row => chosen.has(row))
}

export const MIN_WRIST_MOVEMENTS = 3
const directWristFamilies = [
  'Antebrazo|flexion-muneca', 'Antebrazo|extension-muneca',
  'Antebrazo|rotacion-antebrazo', 'Antebrazo|muneca-neutra',
]
export const isDirectWrist = (ex: Exercise) => directWristFamilies.includes(nearDuplicateKey(ex))

/** Supplement only distinct direct movements, not another grip of an existing movement.
 * Candidates are already filtered by the current cycle cap in Today. Excluded and
 * future exercises are never resurrected just to meet the count. */
export function wristSupplement(rows: readonly RoutineItem[], catalog: readonly Exercise[], eligible: readonly Exercise[], variant: 'A' | 'B', futureIds: ReadonlySet<string> = new Set()) {
  const byId = new Map(catalog.map(ex => [ex.id,ex]))
  const used = new Set(rows.flatMap(row => {
    const ex = byId.get(row.exercise_id)
    return ex && isDirectWrist(ex) ? [nearDuplicateKey(ex)] : []
  }))
  const applicable = used.size > 0 || rows.some(row => {
    const ex = byId.get(row.exercise_id)
    return ex && upperBody(ex)
  })
  if (!applicable || used.size >= MIN_WRIST_MOVEMENTS) return []
  const order = variant === 'A' ? directWristFamilies : [directWristFamilies[1],directWristFamilies[0],directWristFamilies[3],directWristFamilies[2]]
  const additions: Exercise[] = []
  for (const family of order) {
    if (used.size >= MIN_WRIST_MOVEMENTS) break
    if (used.has(family)) continue
    const choice = eligible.filter(ex => availableForWorkout(ex) && !futureIds.has(ex.id) && nearDuplicateKey(ex) === family)
      .sort((a,b) => preferenceRank(b)-preferenceRank(a) ||
        Number(/mancuerna/i.test(b.name))-Number(/mancuerna/i.test(a.name)) || a.name.localeCompare(b.name,'es'))[0]
    if (choice) { additions.push(choice); used.add(family) }
  }
  return additions
}

export function completeSavedWrist(plan: SavedWorkout, catalog: readonly Exercise[], eligible: readonly Exercise[], dayId: string, futureIds: ReadonlySet<string> = new Set()) {
  if (!dayId || plan.special || plan.freeStyle) return null
  const candidates = wristSupplement(plan.items,catalog,eligible,plan.variant,futureIds)
  if (!candidates.length) return null
  const items = [...plan.items, ...candidates.map(ex => ({
    id: 'added-wrist-' + ex.id, day_id: dayId, exercise_id: ex.id, position: 0,
    sets: plan.week % 7 === 0 ? 1 : 2, rep_min: ex.rep_min, rep_max: ex.rep_max,
    rir_target: 3, start_week: 1, note: null, block: null, manuallyAdded: true,
  }))]
  return { ...plan, items }
}

/** Normal routine first; ranked catalog additions for longer targets. No fabricated exercises or rest. */
export function durationSlots(
  rows: RoutineItem[], eligible: RoutineItem[], catalog: Exercise[], weekday: number, variant: 'A' | 'B',
  futureIds: ReadonlySet<string> = new Set(),
) {
  const byId = new Map(catalog.map(ex => [ex.id, ex]))
  let base = uniqueExerciseVariants(rows, byId)
  const source = eligible[0] ?? rows[0]
  if (!source) return { base, extras: [], fallback: [], focusIds: [] }
  // Last resort only: an older catalog can lack every B variant. Do not prescribe an empty strength block.
  const fallback: string[] = []
  if (!base.some(item => { const ex = byId.get(item.exercise_id); return !!ex && strengthExercise(ex) })) {
    for (const row of eligible.filter(i => !i.block || i.block === 'A' || i.block === variant)) {
      const ex = byId.get(row.exercise_id)
      if (!ex || !strengthExercise(ex) || !availableForWorkout(ex) || base.some(i => i.exercise_id === ex.id)) continue
      base.push(row)
      fallback.push(ex.name)
    }
  }
  base = uniqueExerciseVariants(base, byId)
  const wrist = wristSupplement(base,catalog,catalog,variant,futureIds)
  for (const ex of wrist) base.push({ ...source, id:`${source.day_id}-muneca-${ex.id}`, exercise_id:ex.id,
    position:130+base.length, sets:2, rep_min:ex.rep_min, rep_max:ex.rep_max, rir_target:3, start_week:1, block:null, note:null })
  const focusIds: string[] = base.filter(row=> {
    const ex = byId.get(row.exercise_id)
    return ex && isDirectWrist(ex)
  }).map(row=>row.id)
  const hasUpper = base.some(row => {
    const ex = byId.get(row.exercise_id)
    return !!ex && upperBody(ex)
  })
  if (hasUpper) {
    // The pulling and combined upper-body routines get a direct trap slot
    // instead of relying on the opportunistic extras of a long session.
    if ([2,5].includes(weekday) && !base.some(row => byId.get(row.exercise_id)?.muscle_primary === 'Trapecio')) {
      const orderedNames = ['Encogimiento de hombros mancuernas','Encogimiento de hombros polea baja']
      if (variant === 'B') orderedNames.reverse()
      const nameRank = (name: string) => orderedNames.includes(name) ? orderedNames.indexOf(name) : orderedNames.length
      const chosen = catalog.filter(ex => directShrug(ex) && availableForWorkout(ex) && !futureIds.has(ex.id))
        .sort((a,b) => preferenceRank(b)-preferenceRank(a) ||
          nameRank(a.name)-nameRank(b.name) || a.name.localeCompare(b.name,'es'))[0]
      if (chosen) base.push({ ...source, id:`${source.day_id}-trapecio`, exercise_id:chosen.id,
        position:140, sets:2, rep_min:chosen.rep_min, rep_max:chosen.rep_max, rir_target:3, start_week:1, block:null, note:null })
    }
    const trap = base.find(row => byId.get(row.exercise_id)?.muscle_primary === 'Trapecio')
    if (trap) focusIds.push(trap.id)
  }
  const sameVariants = new Set(base.flatMap(i => { const ex = byId.get(i.exercise_id); return ex ? [nearDuplicateKey(ex)] : [] }))
  const picked = new Set(base.map(item => item.exercise_id))
  const families = new Set(base.flatMap(i => {
    const ex = byId.get(i.exercise_id)
    return ex && strengthExercise(ex) ? [movementFamily(ex)] : []
  }))
  const counts = new Map<string,number>()
  for (const i of base) {
    const ex = byId.get(i.exercise_id)
    if (ex && strengthExercise(ex)) counts.set(ex.muscle_primary, (counts.get(ex.muscle_primary) ?? 0)+1)
  }
  const groups = accessoryGroups[weekday] ?? [...counts.keys()]
  const optional = catalog.filter(ex => !isApexForearm(ex.name) && availableForWorkout(ex) && strengthExercise(ex) && !picked.has(ex.id)
    && !futureIds.has(ex.id) && groups.includes(ex.muscle_primary)
    && !families.has(movementFamily(ex)) && !sameVariants.has(nearDuplicateKey(ex)) && !/elevaci[oó]n a ment[oó]n|sentadilla b[uú]lgara|peso muerto/i.test(ex.name))
  const extras: RoutineItem[] = []
  // Rank less represented groups first; cap extensions to keep the workload reasonable.
  while (extras.length < 5) {
    const next = optional.filter(ex => !picked.has(ex.id) && !families.has(movementFamily(ex)) && !sameVariants.has(nearDuplicateKey(ex)) && (counts.get(ex.muscle_primary) ?? 0) < 3)
      .sort((a,b) => (counts.get(a.muscle_primary) ?? 0) - (counts.get(b.muscle_primary) ?? 0)
        || preferenceRank(b)-preferenceRank(a) || groups.indexOf(a.muscle_primary)-groups.indexOf(b.muscle_primary)
        || (variant === 'A' ? 1 : -1) * a.name.localeCompare(b.name, 'es'))[0]
    if (!next) break
    picked.add(next.id)
    families.add(movementFamily(next))
    sameVariants.add(nearDuplicateKey(next))
    counts.set(next.muscle_primary, (counts.get(next.muscle_primary) ?? 0) + 1)
    extras.push({ ...source, id:`${source.day_id}-extra-${next.id}`, exercise_id:next.id,
      position:100 + extras.length, sets:2, rep_min:next.rep_min, rep_max:next.rep_max, rir_target:3, start_week:1, block:null, note:null })
  }
  return { base, extras, focusIds, fallback: fallback.filter(name => base.some(row => byId.get(row.exercise_id)?.name === name)) }
}
