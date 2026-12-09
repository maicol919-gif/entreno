import type { LegsFeel, Level, Segment } from './treadmill'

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

export function norwegianWalkBlock(feel: LegsFeel | null, cap: Level, optional: boolean, warnings: string[]): string | null {
  if (optional || cap !== 'dura') return 'Mejor otro día: evita estos intervalos si entrenaste pierna hoy, tienes partido cerca o hay una pausa por molestia.'
  if (warnings.length) return 'Ya hiciste intervalos intensos recientemente. Hoy, mejor cardio suave o descanso.'
  if (feel === 'cargadas') return 'Con las piernas cargadas, elige una caminata suave.'
  return null
}
