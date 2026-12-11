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
export async function ensureGoblet() {
  const { data, error } = await supabase.from('exercises').upsert({
    name: goblet.name, muscle_primary: goblet.primary, muscles_secondary: goblet.secondary,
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

/** Siembra catálogo y rutina la primera vez. Devuelve true si sembró. */
export async function seedIfEmpty(): Promise<boolean> {
  const { count, error } = await supabase.from('exercises').select('id', { count: 'exact', head: true })
  if (error) throw error
  if ((count ?? 0) > 0) return false

  const { data: ex, error: e1 } = await supabase
    .from('exercises')
    .insert(
      EX.map((e) => ({
        name: e.name,
        muscle_primary: e.primary,
        muscles_secondary: e.secondary,
        equipment: e.equipment,
        load_type: e.load,
        bar_kg: e.bar ?? 0,
        min_increment_kg: e.incr,
        rep_min: e.reps[0],
        rep_max: e.reps[1],
        fixed_note: e.note ?? null,
      })),
    )
    .select('id,name')
  if (e1) throw e1
  const idByName = new Map(ex!.map((r) => [r.name as string, r.id as string]))
  const idByKey = new Map(EX.map((e) => [e.key, idByName.get(e.name)!]))

  const { data: days, error: e2 } = await supabase
    .from('routine_days')
    .insert(ROUTINE.map((d) => ({ weekday: d.weekday, calendar_weekday: d.calendarWeekday, is_active: true, name: d.name })))
    .select('id,weekday')
  if (e2) throw e2
  const dayByWeekday = new Map(days!.map((d) => [d.weekday as number, d.id as string]))

  const items = ROUTINE.flatMap((d) =>
    d.items.map(([key, sets, repMin, repMax, rir, startWeek], i) => ({
      day_id: dayByWeekday.get(d.weekday)!,
      exercise_id: idByKey.get(key)!,
      position: i + 1,
      sets,
      rep_min: repMin,
      rep_max: repMax,
      rir_target: rir,
      start_week: startWeek ?? 1,
    })),
  )
  const { error: e3 } = await supabase.from('routine_items').insert(items)
  if (e3) throw e3

  const { error: e4 } = await supabase.from('settings').upsert({ mesocycle_start: '2026-09-28', rest_seconds: 120 })
  if (e4) throw e4
  return true
}
