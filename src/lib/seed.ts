import { CANONICAL_NEW_ACCOUNT_VARIANTS } from './seedCatalogueAdditions'
import { GOBLET_SQUAT_NAME } from './exerciseNames'
import { supabase } from './supabase'
import type { LoadType } from '../types'

interface ExDef {
  key: string
  name: string
  primary: string
  secondary: string[]
  equipment: string
  load: LoadType
  incr: number
  reps: [number, number]
  bar?: number
  note?: string
}

const goblet = {
  key: 'goblet', name: GOBLET_SQUAT_NAME, primary: 'Cuádriceps',
  secondary: ['Glúteos'], equipment: 'Una mancuerna', load: 'total', incr: 2, reps: [8, 12],
  note: 'Anota el peso total de la única mancuerna. Baja solo hasta donde controles el movimiento.',
} satisfies ExDef

/** Add the optional variant to an existing account without overwriting its preferences. */
export async function ensureGoblet(account: string) {
  await ensureSeedAccount(account)
  const { data, error } = await supabase.from('exercises').upsert({
    user_id: account, name: goblet.name, muscle_primary: goblet.primary, muscles_secondary: goblet.secondary,
    equipment: goblet.equipment, load_type: goblet.load, min_increment_kg: goblet.incr,
    rep_min: goblet.reps[0], rep_max: goblet.reps[1], fixed_note: goblet.note,
  }, { onConflict: 'user_id,name', ignoreDuplicates: true }).select('*').maybeSingle()
  if (error) console.warn('No se pudo añadir la variante de sentadilla al catálogo.', error)
  return data
}

const EX: ExDef[] = [
  goblet,
  { key: 'squatBench', name: 'Sentadilla a banco con mancuerna', primary: 'Cuádriceps', secondary: ['Glúteos'], equipment: 'Mancuerna y banco', load: 'total', incr: 2, reps: [8, 12] },
  { key: 'pressPecho', name: 'Press de pecho máquina horizontal', primary: 'Pecho', secondary: ['Tríceps', 'Hombros'], equipment: 'Máquina', load: 'total', incr: 2.5, reps: [6, 10] },
  { key: 'pressIncMancuernas', name: 'Press banca inclinado mancuernas', primary: 'Pecho', secondary: ['Hombros', 'Tríceps'], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [8, 12], note: 'Anota la inclinación del banco (ej. 2 o 3).' },
  { key: 'pressIncSmith', name: 'Press inclinado Smith', primary: 'Pecho', secondary: ['Hombros', 'Tríceps'], equipment: 'Smith', load: 'plates_per_side_plus_bar', incr: 2.5, reps: [6, 10], note: 'Registra discos por lado. Anota la inclinación.' },
  { key: 'fondos', name: 'Fondos libres', primary: 'Pecho', secondary: ['Tríceps'], equipment: 'Fondos asistidos', load: 'assistance', incr: 6.8, reps: [8, 12], note: 'Carga = AYUDA en kg. Menos ayuda es mejor; meta 0 kg.' },
  { key: 'remoMaq', name: 'Remo unilateral máquina', primary: 'Espalda', secondary: ['Bíceps'], equipment: 'Máquina', load: 'total', incr: 4.5, reps: [8, 12], note: 'Anota la posición de la almohadilla.' },
  { key: 'remoPolea', name: 'Remo unilateral banco en polea', primary: 'Espalda', secondary: ['Bíceps'], equipment: 'Polea', load: 'total', incr: 5, reps: [10, 12] },
  { key: 'remoMancuernas', name: 'Remo pecho en banco mancuernas', primary: 'Espalda', secondary: ['Bíceps', 'Hombros'], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [10, 12] },
  { key: 'jalon', name: 'Jalón al pecho', primary: 'Espalda', secondary: ['Bíceps'], equipment: 'Polea / máquina', load: 'total', incr: 5, reps: [8, 12], note: 'Nuevo en tu rutina: tirón vertical.' },
  { key: 'posteriorSentado', name: 'Elevación posterior sentado', primary: 'Hombros', secondary: ['Espalda'], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [12, 15] },
  { key: 'posteriorPolea', name: 'Elevación posterior cruzada polea baja', primary: 'Hombros', secondary: ['Espalda'], equipment: 'Polea', load: 'total', incr: 1.1, reps: [12, 15] },
  { key: 'lateralPolea', name: 'Elevación lateral polea baja', primary: 'Hombros', secondary: [], equipment: 'Polea', load: 'total', incr: 1.1, reps: [12, 20] },
  { key: 'isometrica', name: 'Elevación unilateral isométrica', primary: 'Hombros', secondary: [], equipment: 'Mancuernas', load: 'per_hand', incr: 2.5, reps: [12, 15] },
  { key: 'pressMilitarMan', name: 'Press militar mancuernas', primary: 'Hombros', secondary: ['Tríceps'], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [8, 12] },
  { key: 'pressMilitarSmith', name: 'Press militar Smith', primary: 'Hombros', secondary: ['Tríceps'], equipment: 'Smith', load: 'plates_per_side_plus_bar', incr: 2.5, reps: [10, 15] },
  { key: 'mentón', name: 'Elevación a mentón (trapecio)', primary: 'Trapecio', secondary: ['Hombros'], equipment: 'Barra / polea', load: 'total', incr: 2.5, reps: [12, 15], note: 'Omítelo si te molesta el hombro.' },
  { key: 'encogimiento', name: 'Encogimiento de hombros mancuernas', primary: 'Trapecio', secondary: [], equipment: 'Mancuernas', load: 'per_hand', incr: 2.5, reps: [12, 15] },
  { key: 'martillo', name: 'Curl martillo', primary: 'Bíceps', secondary: [], equipment: 'Mancuernas', load: 'per_hand', incr: 2.5, reps: [8, 12] },
  { key: 'martilloAlt', name: 'Curl martillo alterno de pie', primary: 'Bíceps', secondary: [], equipment: 'Mancuernas', load: 'per_hand', incr: 2.5, reps: [8, 12] },
  { key: 'curlPolea1', name: 'Curl a una mano polea baja', primary: 'Bíceps', secondary: [], equipment: 'Polea', load: 'total', incr: 2.3, reps: [12, 15] },
  { key: 'curlPolea2', name: 'Curl de pie polea a dos manos', primary: 'Bíceps', secondary: [], equipment: 'Polea', load: 'total', incr: 2.3, reps: [12, 15] },
  { key: 'curlSentado', name: 'Curl de bíceps sentado mancuernas', primary: 'Bíceps', secondary: [], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [10, 15] },
  { key: 'curlConcentrado', name: 'Curl concentrado en máquina', primary: 'Bíceps', secondary: [], equipment: 'Máquina', load: 'total', incr: 5, reps: [10, 15] },
  { key: 'francesZ', name: 'Press francés barra Z', primary: 'Tríceps', secondary: [], equipment: 'Barra Z y banco', load: 'total', incr: 2.5, reps: [8, 12] },
  { key: 'extTriceps', name: 'Extensión tríceps polea alta (una mano)', primary: 'Tríceps', secondary: [], equipment: 'Polea', load: 'total', incr: 5, reps: [10, 15] },
  { key: 'prensa', name: 'Prensa de piernas', primary: 'Cuádriceps', secondary: ['Glúteos'], equipment: 'Máquina', load: 'total', incr: 5, reps: [8, 12], note: 'Pies a media altura, baja en 2 s, sin llegar al fallo (RIR 3).' },
  { key: 'sentadillaSmith', name: 'Sentadilla Smith', primary: 'Cuádriceps', secondary: ['Glúteos'], equipment: 'Smith', load: 'plates_per_side_plus_bar', incr: 2.5, reps: [8, 12], note: 'Registra discos por lado. Define el peso de la barra del Smith en Ajustes.' },
  { key: 'sentadillaAbierta', name: 'Sentadilla abierta Smith', primary: 'Cuádriceps', secondary: ['Isquiotibiales', 'Glúteos'], equipment: 'Smith', load: 'plates_per_side_plus_bar', incr: 2.5, reps: [8, 12] },
  { key: 'bulgara', name: 'Sentadilla búlgara', primary: 'Cuádriceps', secondary: ['Glúteos'], equipment: 'Mancuernas y banco', load: 'per_hand', incr: 2.5, reps: [8, 12], note: 'Entra desde la semana 8: es la que más agujetas da.' },
  { key: 'extCuad', name: 'Extensión de cuádriceps', primary: 'Cuádriceps', secondary: [], equipment: 'Máquina', load: 'total', incr: 5, reps: [10, 15] },
  { key: 'curlFemoral', name: 'Curl femoral sentado', primary: 'Isquiotibiales', secondary: [], equipment: 'Máquina', load: 'total', incr: 5, reps: [10, 12] },
  { key: 'hipThrust', name: 'Hip thrust', primary: 'Glúteos', secondary: ['Isquiotibiales'], equipment: 'Smith / máquina de glúteo', load: 'total', incr: 5, reps: [8, 12] },
  { key: 'pmr', name: 'Peso muerto rumano barra', primary: 'Isquiotibiales', secondary: ['Glúteos'], equipment: 'Barra', load: 'plates_per_side_plus_bar', incr: 2.5, reps: [8, 12], bar: 20, note: 'Entra desde la semana 8: 1-2 series al inicio.' },
  { key: 'aductor', name: 'Encogimiento aductor', primary: 'Aductores', secondary: [], equipment: 'Máquina', load: 'total', incr: 3.5, reps: [12, 15] },
  { key: 'gemelo', name: 'Elevación gemelo máquina', primary: 'Gemelos', secondary: [], equipment: 'Máquina', load: 'total', incr: 5, reps: [10, 15], note: 'Registra el peso TOTAL (no por lado) para poder compararlo.' },
  { key: 'crunch', name: 'Crunch', primary: 'Abdomen', secondary: [], equipment: 'Peso corporal', load: 'total', incr: 2.5, reps: [12, 15] },
  { key: 'crunchMachine', name: 'Crunch abdominal máquina', primary: 'Abdomen', secondary: [], equipment: 'Máquina abdominal', load: 'total', incr: 2.5, reps: [10, 15] },
  { key: 'bicicleta', name: 'Abdominales estilo bicicleta', primary: 'Abdomen', secondary: [], equipment: 'Peso corporal', load: 'total', incr: 2.5, reps: [12, 15] },
  { key: 'deadBug', name: 'Dead bug (toques de talón)', primary: 'Abdomen', secondary: ['Flexores de cadera'], equipment: 'Peso corporal y colchoneta', load: 'total', incr: 2.5, reps: [6, 8], note: 'Repeticiones por lado. Mantén rodillas flexionadas y reduce el recorrido si aparece el traqueteo de ingle/cadera; detén el ejercicio si molesta.' },
  { key: 'planchaFrontal', name: 'Plancha frontal', primary: 'Abdomen', secondary: [], equipment: 'Peso corporal', load: 'total', incr: 1, reps: [25, 35] },
  { key: 'planchaInclinada', name: 'Plancha frontal inclinada', primary: 'Abdomen', secondary: [], equipment: 'Peso corporal y banco', load: 'total', incr: 1, reps: [25, 35] },
  { key: 'pallof', name: 'Pallof press de pie', primary: 'Abdomen', secondary: ['Oblicuos'], equipment: 'Polea o banda', load: 'total', incr: 1, reps: [8, 10], note: 'Repeticiones por lado. Empieza muy ligero, con brazos dentro de un rango cómodo para tus hombros; detén el ejercicio si aparece molestia.' },
  { key: 'abductor', name: 'Abductor máquina', primary: 'Glúteos', secondary: ['Abductores de cadera'], equipment: 'Máquina abductora', load: 'total', incr: 2.5, reps: [12, 20] },
  { key: 'perfectSquat', name: 'Sentadilla Perfect Squat', primary: 'Cuádriceps', secondary: ['Glúteos'], equipment: 'Perfect Squat (palanca con discos)', load: 'total', incr: 5, reps: [8, 12], note: 'Máquina guiada con hombreras. Anota siempre igual la carga (total o discos por lado) para poder comparar.' },
  { key: 'gluteTrainer', name: 'Glute Trainer', primary: 'Glúteos', secondary: ['Isquiotibiales'], equipment: 'Máquina Glute Trainer', load: 'total', incr: 5, reps: [10, 15], note: 'Máquina de glúteo: empuja con el talón, sin arquear la espalda baja.' },
  { key: 'predicadorZ', name: 'Curl predicador con barra Z', primary: 'Bíceps', secondary: [], equipment: 'Banco predicador + barra Z precargada', load: 'total', incr: 5, reps: [8, 12], note: 'Barras Z precargadas de 10, 15, 20, 25 y 30 kg.' },
]

type ItemDef = [key: string, sets: number, repMin: number, repMax: number, rir: number, startWeek?: number]

const ROUTINE: { weekday: number; calendarWeekday: number; name: string; items: ItemDef[] }[] = [
  {
    weekday: 1,
    calendarWeekday: 1,
    name: 'Pierna A · cuádriceps y glúteos',
    items: [
      ['prensa', 3, 8, 12, 2],
      ['sentadillaSmith', 2, 8, 12, 2],
      ['extCuad', 3, 10, 15, 1],
      ['bulgara', 2, 8, 12, 2, 8],
      ['gemelo', 3, 10, 15, 1],
    ],
  },
  {
    weekday: 2,
    calendarWeekday: 2,
    name: 'Espalda, bíceps y core',
    items: [
      ['jalon', 3, 8, 12, 2],
      ['remoMaq', 3, 8, 12, 2],
      ['remoPolea', 2, 10, 12, 2],
      ['martillo', 3, 8, 12, 2],
      ['curlPolea1', 2, 12, 15, 2],
      ['crunchMachine', 2, 10, 15, 3],
      ['deadBug', 2, 6, 8, 3],
      ['pallof', 2, 8, 10, 3],
    ],
  },
  {
    weekday: 3,
    calendarWeekday: 3,
    name: 'Pecho, hombros y tríceps',
    items: [
      ['pressPecho', 3, 6, 10, 2],
      ['pressIncMancuernas', 3, 8, 12, 2],
      ['pressMilitarMan', 3, 8, 12, 2],
      ['lateralPolea', 3, 12, 20, 1],
      ['posteriorPolea', 2, 12, 15, 1],
      ['extTriceps', 3, 10, 15, 2],
    ],
  },
  {
    weekday: 4,
    calendarWeekday: 5,
    name: 'Pierna B (femoral y glúteo)',
    items: [
      ['curlFemoral', 3, 10, 12, 2],
      ['hipThrust', 3, 8, 12, 2],
      ['pmr', 2, 8, 12, 2, 8],
      ['aductor', 2, 12, 15, 2],
      ['gemelo', 3, 12, 15, 1],
      ['abductor', 3, 12, 20, 2],
    ],
  },
  {
    weekday: 5,
    calendarWeekday: 6,
    name: 'Torso completo, brazos y core',
    items: [
      ['jalon', 3, 8, 12, 2],
      ['pressIncSmith', 3, 6, 10, 2],
      ['remoMancuernas', 3, 10, 12, 2],
      ['pressPecho', 2, 8, 12, 2],
      ['curlSentado', 2, 10, 15, 1],
      ['extTriceps', 2, 10, 15, 2],
      ['crunchMachine', 2, 10, 15, 3],
      ['deadBug', 2, 6, 8, 3],
      ['pallof', 2, 8, 10, 3],
    ],
  },
]

/** Stable initial IDs make replays safe when the first response is lost, including across devices. */
export async function bootstrapId(account: string, key: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('entreno-bootstrap-v1:' + account + ':' + key))).slice(0, 16)
  bytes[6] = (bytes[6] & 15) | 0x80 // custom UUID version 8
  bytes[8] = (bytes[8] & 63) | 0x80
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return hex.slice(0,8) + '-' + hex.slice(8,12) + '-' + hex.slice(12,16) + '-' + hex.slice(16,20) + '-' + hex.slice(20)
}

export function bootstrapDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
}

export async function initialTemplate(account: string) {
  const initialExercises: ExDef[] = [...EX, ...CANONICAL_NEW_ACCOUNT_VARIANTS]
  const exercises = await Promise.all(initialExercises.map(async (e) => ({
    id: await bootstrapId(account, 'exercise:' + e.key), user_id: account,
    name: e.name, muscle_primary: e.primary, muscles_secondary: e.secondary,
    equipment: e.equipment, load_type: e.load, bar_kg: e.bar ?? 0,
    min_increment_kg: e.incr, rep_min: e.reps[0], rep_max: e.reps[1], fixed_note: e.note ?? null,
  })))
  const idByKey = new Map(initialExercises.map((e, i) => [e.key, exercises[i].id]))
  const days = await Promise.all(ROUTINE.map(async d => ({
    id: await bootstrapId(account, 'day:' + d.weekday), user_id: account, weekday: d.weekday,
    calendar_weekday: d.calendarWeekday, is_active: true, name: d.name,
  })))
  const items = await Promise.all(ROUTINE.flatMap((d, index) => d.items.map(async ([key, sets, repMin, repMax, rir, startWeek], i) => ({
    id: await bootstrapId(account, 'item:' + d.weekday + ':' + (i+1)), user_id: account,
    day_id: days[index].id, exercise_id: idByKey.get(key)!, position: i+1, sets,
    rep_min: repMin, rep_max: repMax, rir_target: rir, start_week: startWeek ?? 1,
  }))))
  return { exercises, days, items }
}

// Only exact records produced by this bootstrap qualify for automatic completion.
// An edited or legacy catalogue is never overwritten or interpreted as unfinished onboarding.
export function isUnchangedBootstrap<T extends { id: string }>(actual: T[], expected: T[], keys: readonly (keyof T)[]): boolean {
  const byId = new Map(expected.map(row => [row.id, row]))
  return actual.every(row => {
    const original = byId.get(row.id)
    return !!original && keys.every(key => JSON.stringify(row[key]) === JSON.stringify(original[key]))
  })
}

async function ensureSeedAccount(account: string) {
  const { data, error } = await supabase.auth.getSession()
  if (error || data.session?.user.id !== account) throw new Error('La cuenta cambió. Vuelve a abrir Entreno.')
}

const initializations = new Map<string, Promise<boolean>>()
export function seedIfEmpty(account: string): Promise<boolean> {
  const pending = initializations.get(account)
  if (pending) return pending
  const next = initialize(account).finally(() => {
    if (initializations.get(account) === next) initializations.delete(account)
  })
  initializations.set(account, next)
  return next
}

async function initialize(account: string): Promise<boolean> {
  await ensureSeedAccount(account)
  const [present, settings] = await Promise.all([
    supabase.from('exercises').select('id', { count:'exact', head:true }).eq('user_id', account),
    supabase.from('settings').select('user_id').eq('user_id', account).maybeSingle(),
  ])
  if (present.error || settings.error || present.count == null) throw new Error('No se pudo comprobar el catálogo inicial.')
  // Legacy/custom catalogs are never automatically expanded. For a seeded
  // account the final deterministic item proves initialization completed even
  // when a sister app created the settings row before Entreno's first launch.
  if (present.count > 0) {
    const firstId = await bootstrapId(account, 'exercise:' + EX[0].key)
    const marker = await supabase.from('exercises').select('id').eq('user_id', account).eq('id', firstId).maybeSingle()
    if (marker.error) throw marker.error
    if (!marker.data) return false
    if (settings.data) {
      const finalDay = ROUTINE[ROUTINE.length-1]
      const lastId = await bootstrapId(account, 'item:' + finalDay.weekday + ':' + finalDay.items.length)
      const completed = await supabase.from('routine_items').select('id').eq('user_id', account).eq('id', lastId).maybeSingle()
      if (completed.error) throw completed.error
      if (completed.data) return false
    }
  }
  const { exercises, days, items } = await initialTemplate(account)
  const [existingEx, existingDays, existingItems, past] = await Promise.all([
    supabase.from('exercises').select('*').eq('user_id', account),
    supabase.from('routine_days').select('*').eq('user_id', account),
    supabase.from('routine_items').select('*').eq('user_id', account),
    supabase.from('sessions').select('id', { count:'exact', head:true }).eq('user_id', account),
  ])
  if ([existingEx, existingDays, existingItems, past].some(result => result.error) || past.count == null) {
    throw new Error('No se pudo comprobar el estado inicial de tu rutina.')
  }
  if (past.count !== 0 ||
    !isUnchangedBootstrap(existingEx.data ?? [], exercises, ['user_id','name','muscle_primary','muscles_secondary','equipment','load_type','bar_kg','min_increment_kg','rep_min','rep_max','fixed_note']) ||
    !isUnchangedBootstrap(existingDays.data ?? [], days, ['user_id','weekday','calendar_weekday','is_active','name']) ||
    !isUnchangedBootstrap(existingItems.data ?? [], items, ['user_id','day_id','exercise_id','position','sets','rep_min','rep_max','rir_target','start_week'])) {
    return false // Protect any existing records/preferences/routine or history; require no guessing.
  }
  // Each bulk stage is a single write. When settings existed before Entreno,
  // an exact completed exercise stage followed by an empty items stage is a
  // recoverable bootstrap fingerprint; refuse arbitrary partial edited stages.
  if (settings.data && present.count > 0 &&
    ((existingEx.data?.length ?? 0) !== exercises.length ||
      ![0,days.length].includes(existingDays.data?.length ?? 0) ||
      (existingItems.data?.length ?? 0) !== 0)) return false
  // Existing IDs are immutable; repeated/concurrent writes ignore conflicts rather than update user data.
  for (const [table, rows] of [['exercises', exercises], ['routine_days', days], ['routine_items', items]] as const) {
    await ensureSeedAccount(account)
    const upload: Array<{id:string;user_id:string}&Record<string,unknown>> = rows
    const result = await supabase.from(table).upsert(upload, { onConflict:'id', ignoreDuplicates:true })
    if (result.error) throw new Error('No se pudo completar el catálogo inicial. Pulsa Reintentar para continuar sin duplicados.')
    // Ensure the expected rows are durable before inserting dependent rows or marking this account ready.
    const check = await supabase.from(table).select('id').eq('user_id', account).in('id', rows.map(row=>row.id))
    const found = new Set((check.data ?? []).map(row => row.id))
    if (check.error || rows.some(row=>!found.has(row.id))) throw new Error('No se pudo confirmar el catálogo inicial. Pulsa Reintentar.')
  }
  if (!settings.data) {
    await ensureSeedAccount(account)
    const result = await supabase.from('settings').upsert({ user_id:account, mesocycle_start:bootstrapDate(), rest_seconds:120 }, { onConflict:'user_id', ignoreDuplicates:true })
    if (result.error) throw new Error('No se pudo completar la configuración inicial. Pulsa Reintentar.')
  }
  return true
}
