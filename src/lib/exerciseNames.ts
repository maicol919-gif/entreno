import type { Exercise } from '../types'

export const GOBLET_SQUAT_NAME = 'Sentadilla goblet sin banco'

type NamedExercise = Pick<Exercise,'name'|'load_type'|'equipment'>

// Presentation only. Legacy names remain catalog/guide lookup keys; the ID,
// stored load units, workout plan, and all historical sets remain untouched.
export function exerciseDisplayName(exercise: NamedExercise): string {
  const {name, load_type, equipment} = exercise
  if (name === 'Fondos libres' && load_type === 'assistance' && /asist|ayuda/i.test(equipment ?? '')) {
    return 'Fondos asistidos'
  }
  if (name === 'Encogimiento aductor') return 'Aducción en máquina'
  if (name === 'Rotación de antebrazo con barra en polea baja') return 'Giro de barra con dedos y muñecas'
  return name
}

/** Both the corrected label and the original catalog name are searchable. */
export function exerciseSearchNames(exercise: NamedExercise): string {
  const label = exerciseDisplayName(exercise)
  return label === exercise.name ? label : label + ' ' + exercise.name
}
