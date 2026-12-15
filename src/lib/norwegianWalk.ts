import { preferredCardioOption } from './cardioDuration'
import type { LegsFeel, Level, MatchSoon, Segment } from './treadmill'

export type NorwegianWalk = 'short10' | 'short15' | 'short20' | 'intro' | 'full'
export const NORWEGIAN_WALK_ID = 'cinta_4x4'
export const NORWEGIAN_WALK_NAME = 'Intervalos 4×4 en cinta'
export const SHORT_WALK_INTERVAL_ID = 'cinta_intervalos_breves'

export const WALK_INTERVAL_OPTIONS = [
  { value:'short10', minutes:10, label:'10 min · 2×2', protocolId:SHORT_WALK_INTERVAL_ID, title:'Intervalos breves en cinta · 2×2' },
  { value:'short15', minutes:15, label:'15 min · 3×2', protocolId:SHORT_WALK_INTERVAL_ID, title:'Intervalos breves en cinta · 3×2' },
  { value:'short20', minutes:20, label:'20 min · 3×3', protocolId:SHORT_WALK_INTERVAL_ID, title:'Intervalos breves en cinta · 3×3' },
  { value:'intro', minutes:30, label:'4×2 Inicio · 30 min', protocolId:NORWEGIAN_WALK_ID, title:'Intervalos en cinta · 4×2 de inicio' },
  { value:'full', minutes:38, label:'4×4 Completo · 38 min', protocolId:NORWEGIAN_WALK_ID, title:NORWEGIAN_WALK_NAME },
] as const satisfies readonly {value:NorwegianWalk; minutes:number; label:string; protocolId:string; title:string}[]

export function availableWalkVariant(choice: NorwegianWalk, effort: Level, budget: number | null): NorwegianWalk {
  if (choice !== 'full' || effort === 'dura') return choice
  return preferredCardioOption(WALK_INTERVAL_OPTIONS.filter(option => option.value !== 'full'), 'short20', budget)
}

export function isWalkingIntervalProtocol(id?: string): boolean {
  return id === NORWEGIAN_WALK_ID || id === SHORT_WALK_INTERVAL_ID
}

const SHORT_INTERVALS = {
  short10: { warm:180, count:2, work:120, rest:60, cool:120 },
  short15: { warm:240, count:3, work:120, rest:60, cool:180 },
  short20: { warm:300, count:3, work:180, rest:90, cool:180 },
} as const

/** Walking adaptation: no speed progression and never shortens recovery to fit. */
export function norwegianWalk(variant: NorwegianWalk): Segment[] {
  if (variant !== 'intro' && variant !== 'full') {
    const {warm, count, work, rest, cool} = SHORT_INTERVALS[variant]
    const segments: Segment[] = [
      {label:'Calentamiento suave', sec:warm-60, speed:3.5, incline:0, kind:'warm'},
      {label:'Entrada progresiva', sec:60, speed:4, incline:2, kind:'warm'},
    ]
    for (let i=1;i<=count;i++) {
      segments.push({label:`Caminata exigente ${i} de ${count}`, sec:work, speed:4.5, incline:5, kind:'fast'})
      if (i<count) segments.push({label:`Recuperación ${i}`, sec:rest, speed:3.5, incline:1, kind:'rec'})
    }
    segments.push({label:'Vuelta a la calma', sec:cool, speed:3.5, incline:0, kind:'cool'})
    return segments
  }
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
