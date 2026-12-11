const equivalent = /^(?:elevacion lateral(?: en)? polea(?: baja)?|extension (?:de )?triceps (?:en )?polea alta \(una mano\)|curl concentrado con mancuerna|sentadilla bulgara|zancada estatica|split squat|subida a escalon(?: bajo)?(?: con apoyo)?|aduccion de cadera en polea|abduccion de cadera(?: de pie)? en polea|(?:flexion|extension) de muneca (?:(?:en )?polea baja|(?:con )?mancuerna(?: sentad[oa])?|de pie con mancuerna))$/

/** A set needs two blocks only if the exercise is performed one side at a time,
 * not simply because the load is per hand or reps alternate within one set. */
export function sideChangeSeconds(name: string): number | null {
  const clean = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g,' ')
  if (/\bunilateral\b|\b(?:a|con|de) un(?:a)? (?:mano|brazo|pierna)\b|^pallof press\b|^plancha lateral\b/.test(clean) || equivalent.test(clean)) return 15
  return null
}
