import type { Exercise } from '../types'

const clean = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g,' ').trim()
const aliases = [
  ['elevacion lateral en polea','elevacion lateral polea baja','elevacion lateral unilateral en polea','elevacion lateral unilateral en polea baja'],
  ['elevacion posterior sentado','elevacion posterior mancuernas'],
  ['remo sentado en polea baja','remo sentado a dos manos en polea baja'],
  ['extension triceps con cuerda','extension triceps cuerda empuje abajo','extension de triceps con cuerda'],
  ['curl martillo','curl martillo alterno de pie','curl martillo de pie','curl martillo sentado'],
  ['press de pecho maquina horizontal','press horizontal de pecho en maquina'],
  ['crunch abdominal maquina','crunch en maquina','crunch en maquina abdominal'],
  ['crunch en polea','crunch en polea con cuerda','crunch abdominal en polea con cuerda'],
  ['encogimiento aductor','aduccion de cadera en maquina','aductor maquina'],
  ['flexion de muneca mancuerna sentado','flexion de muneca con mancuerna sentado','flexion de muneca de pie con mancuerna'],
  ['extension de muneca mancuerna sentado','extension de muneca con mancuerna sentado','extension de muneca de pie con mancuerna'],
  ['elevacion gemelo maquina','elevacion de gemelos en maquina'],
] as const
const byName = new Map<string,string>(aliases.flatMap(([key,...variants])=>[key,...variants].map(name=>[name,key] as const)))

/** Equivalent choices, not a bucket for all exercises using the same muscle.
 * Preserve differences such as grip, unilateral vs. simultaneous, and machine vs. cable. */
export function exerciseChoiceKey(ex: Exercise) {
  const name = clean(ex.name)
  const posture = name.replace(/\b(?:de pie|sentad[oa]s?)\b/g,' ').replace(/\s+/g,' ').trim()
  const key = byName.get(name) ?? byName.get(posture) ?? posture
  // Keep the guided/unsupported goblet variations, equipment and load units distinct.
  return [ex.muscle_primary, key || ex.id, ex.load_type].join('|')
}
