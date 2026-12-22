import { capLevel, type LegsFeel, type Level, type MatchSoon, type Segment } from './treadmill'

export const WALK_EFFORT_LABEL: Record<Level,string> = { suave:'Baja', media:'Media', dura:'Alta' }
export const WALK_EFFORT_CUE: Record<Level,string> = {
  suave:'Esfuerzo 3–4/10: puedes hablar con comodidad.',
  media:'Esfuerzo 5–6/10: respiras más fuerte, pero todavía puedes conversar.',
  dura:'Esfuerzo 7–8/10 al final del tramo: solo unas pocas palabras, sin llegar al máximo.',
}
export const LEG_LOAD_CUE: Record<LegsFeel,string> = {
  frescas:'Más pendiente en la parte de trabajo, sin subir el ritmo de golpe.',
  normales:'Un punto de partida más suave para las piernas.',
  cargadas:'Caminata de descarga: baja pendiente y ritmo cómodo.',
}

export function walkingCap(feel: LegsFeel | null, recoveryOnly: boolean, noHard: boolean): Level {
  return feel === 'cargadas' || recoveryOnly ? 'suave' : noHard ? 'media' : 'dura'
}

export function walkingContext({ feel, cap, optional, hold, match, recentHard }: {
  feel: LegsFeel | null
  cap: Level
  optional: boolean
  hold: boolean
  match: MatchSoon
  recentHard: boolean
}): { cap: Level; reason: string | null } {
  const recoveryOnly = hold || match !== 'no' || cap === 'suave'
  const noHard = optional || cap === 'media' || recentHard
  const reason = hold ? 'Hay una molestia registrada anteriormente. Si sigue presente, evita forzar la articulación y elige recuperación o descanso; si ya pasó, decide según cómo estás hoy.'
    : match !== 'no' ? `Si tienes partido ${match === 'hoy' ? 'hoy' : 'mañana'}, conviene una carga suave.`
    : cap === 'suave' ? 'Tu plan sugiere Baja para recuperar.'
    : feel === 'cargadas' ? 'Con las piernas cargadas, elige una caminata suave.'
    : optional ? 'Día de pierna: recomendamos Baja o Media para recuperar.'
    : recentHard ? 'Hiciste intervalos intensos recientemente: recomendamos Baja o Media.'
    : cap === 'media' ? 'El plan de hoy recomienda Baja o Media.'
    : null
  return { cap: walkingCap(feel, recoveryOnly, noHard), reason }
}

/** A deload sets the default for the continuous walk, not a medical restriction. */
export function personalWalkingContext(input: Parameters<typeof walkingContext>[0], deload: boolean, choice: Level | null) {
  const recoveryWeek = deload && input.cap === 'suave'
  const context = walkingContext(recoveryWeek ? {...input, cap: input.optional ? 'media' : 'dura'} : input)
  const suggested = recoveryWeek ? 'suave' : input.feel === 'frescas' ? 'dura' : input.feel === 'cargadas' ? 'suave' : 'media'
  const message = recoveryWeek && context.cap !== 'suave'
    ? 'Descarga: Baja es la recomendación. Puedes elegir otro nivel si te sientes bien.'
    : null
  return {...context, effort:choice ?? capLevel(suggested, context.cap), message}
}

export function runningCap(feel: LegsFeel | null, cap: Level, recentHard: boolean): Level {
  return capLevel(cap, feel === 'cargadas' ? 'suave' : feel === 'normales' || recentHard ? 'media' : 'dura')
}

/** Las cifras orientan el inicio; el objetivo es el esfuerzo relativo, no completar una pendiente fija. */
export function walkingLoad(effort: Level, feel: LegsFeel | null) {
  const legs = feel ?? 'normales'
  if (effort === 'suave') return { speed: legs === 'frescas' ? 4.5 : legs === 'normales' ? 4.2 : 3.8, incline: legs === 'cargadas' ? 1 : 2 }
  if (effort === 'media') return { speed: 4.5, incline: legs === 'frescas' ? 5 : 4 }
  return { speed: 4.5, incline: legs === 'frescas' ? 10 : 8 }
}

/** Comparte las reglas de la caminata continua y los intervalos, pero conserva sus duraciones. */
export function adaptWalk(segments: Segment[], effort: Level, feel: LegsFeel | null, interval: boolean): Segment[] {
  const target = walkingLoad(effort, feel)
  const adaptive = segments.map((step, index): Segment => {
    if (step.kind === 'cool') return { ...step, speed: 3.5, incline: 0 }
    if (step.kind === 'warm') {
      return { ...step, speed: index === 0 ? 3.5 : Math.min(4, target.speed),
        incline: index === 0 ? 0 : Math.min(2, target.incline) }
    }
    if (step.kind === 'rec') {
      return { ...step, speed: Math.min(interval ? 3.8 : 4, target.speed),
        incline: Math.min(1, target.incline - 1) }
    }
    return {
      ...step, ...target,
      label: interval
        ? step.label.replace('Caminata exigente', effort === 'suave' ? 'Tramo suave' : effort === 'media' ? 'Tramo moderado' : 'Tramo fuerte')
        : effort === 'suave' ? 'Caminata cómoda' : effort === 'media' ? 'Caminata sostenida' : 'Caminata fuerte en cuesta',
      kind: effort === 'suave' ? 'rec' : 'fast',
    }
  })
  // Los tramos de trabajo de una caminata continua larga pueden compartir objetivo.
  // Se conserva su duración agrupándolos, en vez de pedir cambios que no existen.
  return interval ? adaptive : adaptive.reduce<Segment[]>((out, step) => {
    const prev = out.at(-1)
    if (prev && prev.label === step.label && prev.kind === step.kind && prev.speed === step.speed && prev.incline === step.incline) {
      out[out.length-1] = { ...prev, sec: prev.sec + step.sec }
    } else out.push(step)
    return out
  }, [])
}

export function adaptGuidedContext(segments: Segment[], level: Level, feel: LegsFeel): Segment[] {
  if (level === 'suave') {
    const load = walkingLoad('suave', feel)
    return segments.map(s => s.kind === 'rec'
      ? { ...s, ...load }
      : { ...s, speed: Math.min(s.speed, 3.8, load.speed), incline: s.kind === 'warm' ? 1 : 0 })
  }
  if (level === 'media' && feel === 'normales') {
    return segments.map(s => s.kind === 'fast' || s.kind === 'warm'
      ? { ...s, speed: Math.max(4.5, s.speed - .3) } : s)
  }
  return segments
}

export function intervalNextStep(rpe: number | null, completed: boolean, discomfort: boolean) {
  if (discomfort) return 'Si hubo dolor o inestabilidad, no aumentes la carga.'
  if (!completed || rpe == null) return null
  if (rpe <= 3) return 'Si elegiste carga alta y los cuatro tramos fueron fáciles, la próxima vez sube solo un punto de inclinación y comprueba el esfuerzo. No cambies también la velocidad.'
  if (rpe >= 9) return 'La próxima vez baja un poco la inclinación o el ritmo. No hace falta llegar al límite.'
  return 'Si el esfuerzo encajó con tu objetivo, repite el ritmo antes de aumentar la carga.'
}
