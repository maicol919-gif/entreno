import type { Exercise } from '../types'

type Context = Pick<Exercise, 'name' | 'equipment'>
type Option = { value: string; label: string }
export type AdjustmentField = { id: string; label: string; options: Option[] }
export type EquipmentAdjustments = Record<string, string>

const options = (values: string[]): Option[] => values.map(value => ({ value, label: value }))
const levels = Array.from({ length: 41 }, (_, i) => String(i))
const unavailable = { value: 'no-adjustment', label: 'No tiene ajuste' }
const field = (id: string, label: string, values = options(levels)): AdjustmentField => ({
  id, label, options: [...values, unavailable],
})
const seat = field('seat', 'Asiento')
const back = field('back', 'Respaldo')
const start = field('start', 'Posición inicial')
const pad = field('pad', 'Almohadilla')
const thigh = field('thigh', 'Sujeción de muslos')
const roller = field('roller', 'Rodillo de piernas')
const pulley = field('pulley', 'Altura de polea', [
  ...options(['Baja', 'Media', 'Alta']), ...options(levels),
])
const handle = field('handle', 'Accesorio', options(['Asa individual', 'Dos asas', 'Cuerda', 'Barra recta', 'Barra Z', 'Barra larga', 'Agarre en V', 'Tobillera', 'Sin accesorio']))
const incline = field('incline', 'Inclinación del banco', [
  ...options(['Plano', '15°', '30°', '45°', '60°', '75°', '90°']), ...options(levels),
])
const bar = field('bar', 'Altura inicial de barra')
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Registrar la posición real de los mandos, no recomendar un número universal.
// Primero el tipo de aparato: una polea convencional no tiene asiento ni respaldo.
export function adjustmentFields(exercise: Context): AdjustmentField[] {
  const name = normalize(exercise.name)
  const equipment = normalize(exercise.equipment ?? '')
  const cable = /polea|cable/.test(equipment) || /polea|cable/.test(name)
  const machine = /maquina|prensa|palanca/.test(equipment) || /maquina/.test(name)
  const smith = /smith|multipower|rack/.test(equipment) || /smith|multipower/.test(name)
  const bench = /banco|banca/.test(equipment) || /banco|banca/.test(name)

  if (cable) {
    if (/jalon al pecho|jalon sentado/.test(name) && /maquina/.test(equipment)) return [thigh, handle]
    // Mixed cable/bodyweight equipment: only cable controls, both optional.
    return bench && /inclinado|inclinada/.test(name) ? [pulley, handle, incline] : [pulley, handle]
  }
  if (smith) {
    if (/hip thrust/.test(name)) return [bar]
    if (/press/.test(name)) return [bar, incline]
    return [bar, field('safety', 'Tope de seguridad')]
  }
  if (machine) {
    if (/prensa de pierna|prensa horizontal|prensa inclinada|leg press/.test(name + ' ' + equipment)) return [seat, back, start]
    if (/extension.*cuadriceps|extension.*pierna|leg extension/.test(name)) return [seat, back, roller, start]
    if (/curl femoral|curl de pierna|leg curl/.test(name)) return /sentad/.test(name) ? [seat, back, thigh, roller, start] : [roller, start]
    if (/aductor|abductor/.test(name + ' ' + equipment)) return [start, back]
    if (/gemelo|pantorrilla/.test(name)) return /sentad/.test(name) ? [seat, thigh] : [pad, start]
    if (/remo/.test(name)) return [seat, field('chest-pad', 'Apoyo de pecho')]
    if (/crunch|abdominal/.test(name + ' ' + equipment)) return [seat, start]
    if (/predicador|curl concentrado|curl.*biceps/.test(name)) return [seat, pad]
    if (/apertura|pec deck|posterior|lateral/.test(name)) return [seat, start]
    if (/press/.test(name)) return [seat, back, start]
    if (/glute trainer|hip thrust|gluteo/.test(name + ' ' + equipment)) return [pad, start]
    if (/perfect squat|hack|sentadilla/.test(name + ' ' + equipment)) return [pad, start]
    return [start]
  }
  if (/fondos asistidos|dominadas asistidas/.test(equipment + ' ' + name)) return []
  if (bench) {
    if (/predicador/.test(name + ' ' + equipment)) return [seat]
    if (/bulgara|sentadilla a banco|sin banco|plano|elevacion.*piernas/.test(name)) return []
    if (/press|remo|curl sentado|curl de biceps sentado|curl martillo sentado|elevacion posterior/.test(name)) return [incline]
  }
  return []
}

export const adjustmentKey = (id: string) => 'entreno.equipment.v3.' + id

export function validAdjustments(fields: AdjustmentField[], value: unknown): EquipmentAdjustments {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(fields.flatMap(f => {
    const v = (value as Record<string, unknown>)[f.id]
    return typeof v === 'string' && f.options.some(o => o.value === v) ? [[f.id, v]] : []
  }))
}

export function readAdjustments(fields: AdjustmentField[], raw: string | null): EquipmentAdjustments {
  try { return validAdjustments(fields, raw ? JSON.parse(raw) : null) } catch { return {} }
}
