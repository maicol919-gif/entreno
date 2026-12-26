import type { LoadType, PastSession } from '../types'

export interface Target {
  reps: number
  load_kg: number | null
}

export interface Suggestion {
  kind: 'new' | 'raise' | 'repeat'
  message: string
  referenceOnly?: boolean
  showReason?: boolean
  effortLimited?: boolean
  targets: Target[]
}

interface Params {
  last: PastSession | null
  sets: number
  repMin: number
  repMax: number
  rirTarget: number
  loadType: LoadType
  increment: number
}

/**
 * Carga base a partir de la última sesión (series rectas con el mismo peso):
 * el peso más exigente que usaste en al menos 2 series (en ejercicios con ayuda, la menor ayuda).
 * Si ninguno se repitió, el más exigente con reps dentro de rango; si no, el más ligero.
 */
export function baseLoad(sets: PastSession['sets'], repMin: number, loadType: LoadType): number | null {
  const withLoad = sets.filter((s) => s.load_kg != null && Number.isFinite(s.load_kg) && s.load_kg >= 0)
  if (withLoad.length === 0) return null
  const hardFirst = loadType === 'assistance' ? (a: number, b: number) => a - b : (a: number, b: number) => b - a
  const loads = [...new Set(withLoad.map((s) => s.load_kg as number))].sort(hardFirst)
  const repeated = loads.find((l) => withLoad.filter((s) => s.load_kg === l).length >= 2)
  if (repeated != null) return repeated
  const inRange = loads.find((l) => withLoad.some((s) => s.load_kg === l && (s.reps != null && Number.isInteger(s.reps) && s.reps >= repMin)))
  return inRange ?? loads[loads.length - 1]
}

/**
 * Doble progresión con series rectas.
 * - Base: la carga calculada de la última sesión; reps objetivo = promedio de reps a esa carga + 1 (dentro del rango).
 * - Si en la última sesión TODAS las series prescritas llegaron al tope de reps con RIR suficiente:
 *   sube carga y vuelve al mínimo de reps (en ejercicios con ayuda la carga BAJA).
 */
export function suggest(p: Params): Suggestion {
  const past = p.last?.sets ?? []
  const load = p.last ? baseLoad(past, p.repMin, p.loadType) : null
  if (!p.last || past.length === 0 || (load == null && past.every((s) => s.reps == null))) {
    return {
      kind: 'new',
      message: `Sin historial: elige una carga con la que llegues a ${p.repMin}-${p.repMax} reps dejando ${p.rirTarget} en reserva.`,
      targets: Array.from({ length: p.sets }, () => ({ reps: p.repMin, load_kg: null })),
    }
  }

  const atLoad = load == null ? past : past.filter((s) => s.load_kg === load)
  const reps = atLoad.map((s) => s.reps).filter((r): r is number => r != null && Number.isInteger(r) && r > 0)
  const meanReps = reps.length ? Math.round(reps.reduce((a, b) => a + b, 0) / reps.length) : p.repMin
  const knownRir = (rir: number | null) => rir != null && Number.isInteger(rir) && rir >= 0 && rir <= 6
  const rirOk = atLoad.length > 0 && atLoad.every((s) => knownRir(s.rir) && s.rir! >= p.rirTarget)
  const lowReserve = atLoad.some((s) => s.rir != null && s.rir < p.rirTarget)
  const unknownReserve = atLoad.some((s) => !knownRir(s.rir))
  const incompleteReps = reps.length !== atLoad.length
  // No increases in effort without evidence of adequate reserve.
  // A low-RIR result can progress by repeating with more margin and better technique.
  const reserveDeficit = Math.max(0, ...atLoad.map(s => s.rir == null ? 0 : p.rirTarget - s.rir))
  const safeReps = Math.min(p.repMax, Math.max(1, meanReps - reserveDeficit))
  const allAtTop = !incompleteReps && reps.length >= p.sets && reps.every((r) => r >= p.repMax)
  const when = p.last.date

  // Una carga más exigente ya probada no es una subida «nueva» si todavía
  // quedó fuera del rango o de la reserva. En asistencia, menos kg exige más.
  const harderLoads = load == null ? [] : [...new Set(past.flatMap((s) =>
    s.load_kg != null && (p.loadType === 'assistance' ? s.load_kg < load : s.load_kg > load)
      ? [s.load_kg] : [],
  ))].sort((a, b) => p.loadType === 'assistance' ? b - a : a - b)
  const nextHarder = harderLoads[0]
  const atHarder = nextHarder == null ? [] : past.filter((s) => s.load_kg === nextHarder)
  // A known successful attempt cannot cancel a different failed or unmeasured set.
  const blockedHeavier = atHarder.some((s) =>
    s.reps == null || !Number.isInteger(s.reps) || s.reps < p.repMin || !knownRir(s.rir) || s.rir! < p.rirTarget,
  )
  if (blockedHeavier && load != null && nextHarder != null) {
    const unit = p.loadType === 'assistance' ? 'kg de ayuda'
      : p.loadType === 'per_hand' ? 'kg por mano'
      : p.loadType === 'per_side' ? 'kg por lado'
      : p.loadType === 'plates_per_side_plus_bar' ? 'kg de discos por lado' : 'kg'
    const fmt = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n)
    const series = atHarder.map((s) =>
      [s.reps == null ? null : s.reps + ' reps', s.rir == null ? null : 'RIR ' + s.rir].filter(Boolean).join(', '),
    ).join('; ')
    const hasReserve = rirOk && !incompleteReps
    const reps = hasReserve ? Math.min(p.repMax, Math.max(1, meanReps + 1)) : Math.min(p.repMax, Math.max(1, meanReps - reserveDeficit))
    return {
      kind: 'repeat',
      showReason: true,
      effortLimited: lowReserve || unknownReserve || incompleteReps,
      message: 'El ' + when + ' ya probaste ' + fmt(nextHarder) + ' ' + unit + ' (' + series
        + '), pero no consta que todas las series alcanzaran el mínimo de repeticiones con la reserva objetivo. Hoy repite '
        + fmt(load) + ' ' + unit + ': apunta a ' + reps + ' reps sin bajar de RIR ' + p.rirTarget + '.',
      targets: Array.from({ length: p.sets }, () => ({ reps, load_kg: load })),
    }
  }

  if (allAtTop && rirOk && load != null && p.loadType !== 'bodyweight' && !(p.loadType === 'assistance' && load === 0) && Number.isFinite(p.increment) && p.increment > 0) {
    const sign = p.loadType === 'assistance' ? -1 : 1
    const next = Math.max(0, round(load + sign * p.increment))
    return {
      kind: 'raise',
      message:
        p.loadType === 'assistance'
          ? `Última vez (${when}) hiciste el tope de reps con ${load} kg de ayuda: baja la ayuda.`
          : `Última vez (${when}) hiciste el tope de reps con ${load} kg y RIR suficiente: sube la carga.`,
      targets: Array.from({ length: p.sets }, () => ({ reps: p.repMin, load_kg: next })),
    }
  }

  if (lowReserve || unknownReserve || incompleteReps || !reps.length) {
    return {
      kind: 'repeat',
      showReason: true,
      effortLimited: true,
      message: lowReserve
        ? `La última vez (${when}) faltó reserva. Prioriza una técnica estable y RIR ${p.rirTarget}; haz menos repeticiones o ajusta la carga si lo necesitas.`
        : `La última vez (${when}) faltaron datos de repeticiones o RIR. Repite con técnica y reserva verificables antes de intentar progresar.`,
      targets: Array.from({ length: p.sets }, () => ({ reps: safeReps, load_kg: load })),
    }
  }
  if (allAtTop && rirOk && p.loadType === 'assistance' && load === 0) return {
    kind: 'repeat', showReason: true,
    message: 'Ya usaste cero asistencia: mantén la técnica y la reserva. No hay un escalón de ayuda inferior.',
    targets: Array.from({ length: p.sets }, () => ({ reps: p.repMax, load_kg: 0 })),
  }
  const reptarget = Math.min(p.repMax, Math.max(p.repMin, meanReps + 1))
  const sets = atLoad.length
  return {
    kind: 'repeat',
    message:
      load == null
        ? `Última vez (${when}) sin carga registrada: mantén el esfuerzo y suma una repetición.`
        : `Base: ${load} kg, tu carga más exigente de la última vez (${when}, ${sets} serie${sets === 1 ? '' : 's'}). Intenta ${reptarget} reps en todas.`,
    targets: Array.from({ length: p.sets }, () => ({ reps: reptarget, load_kg: load })),
  }
}

export function round(n: number): number {
  return Math.round(n * 100) / 100
}

/** Carga total equivalente según el tipo de carga (para comparar y calcular volumen). */
export function totalLoad(load: number | null, type: LoadType, barKg: number): number | null {
  if (load == null) return null
  switch (type) {
    case 'per_side':
      return load * 2
    case 'plates_per_side_plus_bar':
      return load * 2 + barKg
    default:
      return load
  }
}
