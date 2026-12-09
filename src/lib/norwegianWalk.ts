import type { LegsFeel, Level, MatchSoon, Segment } from './treadmill'

export type NorwegianWalk = 'intro' | 'full'
export const NORWEGIAN_WALK_ID = 'cinta_4x4'
export const NORWEGIAN_WALK_NAME = 'Intervalos 4×4 en cinta'

/** Walking adaptation: no speed progression and never shortens recovery to fit. */
export function norwegianWalk(variant: NorwegianWalk): Segment[] {
  const segments: Segment[] = [
    {label:'Calentamiento suave', sec:300, speed:3.5, incline:0, kind:'warm'},
    {label:'Entrada progresiva', sec:300, speed:4, incline:2, kind:'warm'},
  ]
  for (let i=1;i<=4;i++) {
    segments.push({label:`Caminata exigente ${i} de 4`, sec:variant==='intro'?120:240, speed:4.5, incline:5, kind:'fast'})
    if (i<4) segments.push({label:`Recuperación ${i}`, sec:180, speed:3.5, incline:1, kind:'rec'})
  }
  segments.push({label:'Vuelta a la calma', sec:180, speed:3.5, incline:0, kind:'cool'})
  return segments
}

export function norwegianWalkBlock({
  feel, cap, optional, hold, match, warnings, practice = false,
}: {
  feel: LegsFeel | null
  cap: Level
  optional: boolean
  hold: boolean
  match: MatchSoon
  warnings: string[]
  practice?: boolean
}): string | null {
  if (!practice && hold) return 'Tienes una pausa de cardio intenso por una molestia registrada.'
  if (match !== 'no') return match === 'hoy' ? 'Tienes partido hoy. Mejor cardio suave.' : 'Tienes partido mañana. Mejor cardio suave.'
  if (!practice && cap === 'suave') return 'Tu plan de descarga solo permite cardio suave.'
  if (!practice && (optional || cap === 'media')) return 'Esta rutina está configurada como día de pierna. Deja los intervalos para otro día.'
  if (!practice && warnings.length) return 'Hiciste intervalos intensos recientemente. Hoy, mejor cardio suave o descanso.'
  if (feel === 'cargadas') return 'Con las piernas cargadas, elige una caminata suave.'
  if (!feel) return 'Indica cómo sientes las piernas para empezar.'
  return null
}
