/**
 * Cardio en cinta (capacidad respiratoria + gasto energético). Tres niveles que se eligen según cómo estén las piernas:
 *
 * - DURA  (frescas)  : intervalos a 9,5-10 km/h, RPE 8-9. Crece 20 -> 25 -> 30 min alargando los bloques, no la velocidad.
 * - MEDIA (normales) : bloques continuos a ~8,5 km/h, RPE 6-7 (frases cortas). 25 -> 28 -> 30 min.
 * - SUAVE (cargadas) : caminata continua en cuesta, RPE 3-4 (frases completas). 30 -> 35 -> 40 min.
 *
 * Fases por ciclo de 7 semanas: semanas 1-2 = fase 0, 3-4 = fase 1, 5-6 = fase 2, 7 = descarga (vuelve a la duración de la fase 0).
 * Se cambia UNA sola variable por sesión. Test de habla al final.
 */
import { CYCLE_LENGTH } from './plan'

export type SegKind = 'warm' | 'fast' | 'rec' | 'cool'
export type Level = 'dura' | 'media' | 'suave'
export type Phase = 0 | 1 | 2

export interface Segment {
  label: string
  sec: number
  speed: number
  incline: number
  kind: SegKind
}

/** Junta solo recuperaciones vecinas idénticas. Conserva fases y señales de los intervalos. */
export function mergeSteadySegments(segments: Segment[]): Segment[] {
  const result: Segment[] = []
  for (const segment of segments) {
    const previous = result.at(-1)
    if (previous?.kind === 'rec' && segment.kind === 'rec' &&
        !previous.label.toLowerCase().includes('test de habla') && !segment.label.toLowerCase().includes('test de habla') &&
        previous.speed === segment.speed && previous.incline === segment.incline) {
      result[result.length - 1] = { ...previous, label: previous.label === segment.label ? previous.label : 'Ritmo constante', sec: previous.sec + segment.sec }
    } else result.push(segment)
  }
  return result
}

export interface IntervalConfig {
  /** segundos de cada recuperación (60 por defecto; baja 15 s cuando el test de habla sale "entera") */
  recoverySec: number
  /** velocidad del último bloque duro (10,0 por defecto; baja 0,5 si el test de habla no pasa de la mitad) */
  lastBlockSpeed: number
  /** velocidad de los bloques del nivel media (8,5 por defecto; se ajusta 0,5 según el test de habla) */
  mediumSpeed: number
}

export const DEFAULT_CONFIG: IntervalConfig = { recoverySec: 60, lastBlockSpeed: 10.0, mediumSpeed: 8.5 }
export const MIN_RECOVERY_SEC = 30
/** velocidad máxima del último bloque duro (km/h) */
export const MAX_LAST_BLOCK = 11.0
/** sesiones estables (sin molestia, recuperación mínima, misma velocidad) antes de subir el último bloque */
export const STABLE_SESSIONS = 3
export const MEDIUM_SPEED_RANGE: [number, number] = [7.5, 9.5]

/** Legacy/imported JSON cannot provide an unbounded incline, speed or recovery setting. */
export function validIntervalConfig(input?: Partial<IntervalConfig>|null):IntervalConfig {
  const valid=(n:unknown,min:number,max:number,fallback:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max?n:fallback
  return {recoverySec:Math.round(valid(input?.recoverySec,MIN_RECOVERY_SEC,120,DEFAULT_CONFIG.recoverySec)),
    lastBlockSpeed:valid(input?.lastBlockSpeed,9,MAX_LAST_BLOCK,DEFAULT_CONFIG.lastBlockSpeed),
    mediumSpeed:valid(input?.mediumSpeed,MEDIUM_SPEED_RANGE[0],MEDIUM_SPEED_RANGE[1],DEFAULT_CONFIG.mediumSpeed)}
}

export const SPEECH_PHRASE = 'Puedo decir esta frase sin forzar la respiración.'

const REC_SPEED = 5.5

export const LEVEL_MINUTES: Record<Level, [number, number, number]> = {
  dura: [20, 25, 30],
  media: [25, 28, 30],
  suave: [30, 35, 40],
}

export const LEVEL_LABEL: Record<Level, string> = { dura: 'Dura', media: 'Media', suave: 'Suave' }

const ORDER: Level[] = ['suave', 'media', 'dura']

/** Fase del cardio según la semana del ciclo (la descarga vuelve a la duración de la fase 0). */
export function cardioPhase(week: number): { phase: Phase; deload: boolean } {
  const cw = ((week - 1) % CYCLE_LENGTH) + 1
  if (cw === CYCLE_LENGTH) return { phase: 0, deload: true }
  return { phase: Math.min(2, Math.floor((cw - 1) / 2)) as Phase, deload: false }
}

export function levelMinutes(level: Level, phase: Phase): number {
  return LEVEL_MINUTES[level][phase]
}

export type LegsFeel = 'frescas' | 'normales' | 'cargadas'

/** Nivel según cómo sientes las piernas: frescas -> dura, normales -> media, cargadas -> suave. */
export function levelFor(feel: LegsFeel): Level {
  return feel === 'frescas' ? 'dura' : feel === 'normales' ? 'media' : 'suave'
}

/** Limita un nivel al tope del día (p. ej. en días de pierna nunca "dura"). */
export function capLevel(level: Level, cap: Level): Level {
  return ORDER[Math.min(ORDER.indexOf(level), ORDER.indexOf(cap))]
}

/** Tipo que se guarda en la base de datos. */
export function kindOf(level: Level): 'intervalos' | 'media' | 'recuperacion' {
  return level === 'dura' ? 'intervalos' : level === 'media' ? 'media' : 'recuperacion'
}

const seg = (label: string, sec: number, speed: number, incline: number, kind: SegKind): Segment => ({ label, sec, speed, incline, kind })

function cooldown(): Segment {
  return seg('Enfriamiento', 60, 4.5, 0, 'cool')
}

/**
 * DURA. Fases 0 y 1: calentamiento 5->9, recuperación, bloques (2/2/2/3 o 3/3/3/5 min) con recuperación entre ellos,
 * última recuperación (test de habla) y enfriamiento. Fase 2: 4 bloques de 4 min con recuperación de 2 min.
 */
export function hardSession(cfg: IntervalConfig, phase: Phase): Segment[] {
  const out: Segment[] = []
  const speeds = [9.5, 9.5, 10.0, cfg.lastBlockSpeed]
  if (phase === 2) {
    // calentamiento 5-6-7-8 y recuperación antes del primer bloque (misma duración total que antes)
    for (const speed of [5, 6, 7, 8]) out.push(seg('Calentamiento', 60, speed, 1, 'warm'))
    out.push(seg('Recuperación antes del bloque 1', 60, REC_SPEED, 1, 'rec'))
    speeds.forEach((v, i) => {
      out.push(seg(`Bloque ${i + 1}`, 240, v, 1, 'fast'))
      out.push(seg(i === 3 ? 'Última recuperación (test de habla)' : `Recuperación ${i + 1}`, 120, REC_SPEED, 1, 'rec'))
    })
  } else {
    for (const speed of [5, 6, 7, 8, 9]) out.push(seg('Calentamiento', 60, speed, 1, 'warm'))
    const blocks = phase === 0 ? [120, 120, 120, 180] : [180, 180, 180, 300]
    blocks.forEach((sec, i) => {
      out.push(seg(i === 0 ? 'Recuperación antes del bloque 1' : `Recuperación ${i}`, cfg.recoverySec, REC_SPEED, 1, 'rec'))
      out.push(seg(`Bloque ${i + 1}`, sec, speeds[i], 1, 'fast'))
    })
    out.push(seg('Última recuperación (test de habla)', cfg.recoverySec, REC_SPEED, 1, 'rec'))
  }
  out.push(cooldown())
  return out
}

/**
 * MEDIA. Calentamiento 5-6-7-8 km/h, 1 min de recuperación a 5,5 antes del primer bloque (así el calentamiento no termina
 * a la misma velocidad que el bloque), 3 bloques continuos con 2 min de recuperación y enfriamiento.
 */
export function mediumSession(cfg: IntervalConfig, phase: Phase): Segment[] {
  const out: Segment[] = []
  const v = cfg.mediumSpeed
  for (const speed of [5, 6, 7, 8]) out.push(seg('Calentamiento', 60, speed, 1, 'warm'))
  out.push(seg('Recuperación antes del bloque 1', 60, REC_SPEED, 1, 'rec'))
  const blocks = phase === 0 ? [300, 300, 300] : phase === 1 ? [360, 360, 360] : [420, 420, 360]
  blocks.forEach((sec, i) => {
    out.push(seg(i === blocks.length - 1 ? `Bloque ${i + 1} (test de habla en el último minuto)` : `Bloque ${i + 1}`, sec, v, 1, 'fast'))
    if (i < blocks.length - 1) out.push(seg(`Recuperación ${i + 1}`, 120, REC_SPEED, 1, 'rec'))
  })
  out.push(cooldown())
  return out
}

/**
 * SUAVE. Caminata continua en cuesta: 1 min 4,5/1 %, 2 min 5,0/2 %, tramo estable 5,5 km/h al 3 %, 3 min 5,0/2 %, 3 min 4,5/1 %.
 * Con piernas cargadas: inclinación máx. 2 % y velocidad máx. 5,0 km/h.
 */
export function easyWalk(minutes: number, reduced: boolean): Segment[] {
  const s = (sec: number, speed: number, incline: number): Segment => {
    const inc = reduced ? Math.min(incline, 2) : incline
    return seg(`Cuesta ${inc} %`, sec, reduced ? Math.min(speed, 5.0) : speed, inc, 'rec')
  }
  const steady = Math.max(60, minutes * 60 - 540)
  return [s(60, 4.5, 1), s(120, 5.0, 2), s(steady, 5.5, 3), s(180, 5.0, 2), s(180, 4.5, 1)]
}

/** Tiempo mínimo de cardio que se ofrece (min). */
export const MIN_CARDIO_MIN = 10

const round15 = (sec: number) => Math.floor(sec / 15) * 15

/**
 * Versión corta del nivel dura para `minutes` minutos: mismo calentamiento progresivo (mínimo 3-4 min) y mismo enfriamiento,
 * recuperaciones cortas (30-45 s) y bloques de 90-300 s. Con poco tiempo caben menos bloques, así que los que quedan van
 * a las velocidades más altas (9,5-10 km/h). Nunca supera la velocidad del último bloque configurada (10-11 km/h). El total es exactamente `minutes`.
 */
export function compactHard(cfg: IntervalConfig, minutes: number): Segment[] {
  const total = Math.round(minutes * 60)
  const warmSpeeds = minutes >= 12 ? [5, 6, 7, 8] : [5, 6, 7]
  const rec = Math.min(45, Math.max(30, cfg.recoverySec))
  const speeds = [9.5, 9.5, 10.0, cfg.lastBlockSpeed]
  let n = 4
  let d = 0
  for (; n >= 2; n--) {
    d = round15((total - warmSpeeds.length * 60 - 60 - rec * (n + 1)) / n)
    if (d >= 90) break
  }
  n = Math.max(2, n)
  d = Math.min(300, Math.max(90, round15((total - warmSpeeds.length * 60 - 60 - rec * (n + 1)) / n)))
  const out: Segment[] = []
  for (const sp of warmSpeeds) out.push(seg('Calentamiento', 60, sp, 1, 'warm'))
  const use = speeds.slice(4 - n)
  use.forEach((v, i) => {
    out.push(seg(i === 0 ? 'Recuperación antes del bloque 1' : `Recuperación ${i}`, rec, REC_SPEED, 1, 'rec'))
    out.push(seg(`Bloque ${i + 1}`, d, v, 1, 'fast'))
  })
  out.push(seg('Última recuperación (test de habla)', rec, REC_SPEED, 1, 'rec'))
  const used = out.reduce((a, s) => a + s.sec, 0)
  out.push(seg('Enfriamiento', Math.max(60, total - used), 4.5, 0, 'cool'))
  return out
}

/** Versión corta del nivel media: calentamiento 5-6-7-8, 1-3 bloques continuos a la velocidad media y enfriamiento. */
export function compactMedium(cfg: IntervalConfig, minutes: number): Segment[] {
  const total = Math.round(minutes * 60)
  const v = cfg.mediumSpeed
  const fixed = 4 * 60 + 60 + 60 // calentamiento + recuperación previa + enfriamiento
  let n = 3
  for (; n > 1; n--) {
    if ((total - fixed - 90 * (n - 1)) / n >= 180) break
  }
  const d = Math.min(420, Math.max(120, round15((total - fixed - 90 * (n - 1)) / n)))
  const out: Segment[] = []
  for (const sp of [5, 6, 7, 8]) out.push(seg('Calentamiento', 60, sp, 1, 'warm'))
  out.push(seg('Recuperación antes del bloque 1', 60, REC_SPEED, 1, 'rec'))
  for (let i = 0; i < n; i++) {
    out.push(seg(i === n - 1 ? `Bloque ${i + 1} (test de habla en el último minuto)` : `Bloque ${i + 1}`, d, v, 1, 'fast'))
    if (i < n - 1) out.push(seg(`Recuperación ${i + 1}`, 90, REC_SPEED, 1, 'rec'))
  }
  const used = out.reduce((a, s) => a + s.sec, 0)
  out.push(seg('Enfriamiento', Math.max(60, total - used), 4.5, 0, 'cool'))
  return out
}

/**
 * Sesión completa del nivel, o su versión corta si `minutes` es menor que la duración completa (mínimo 10 min).
 */
export function buildSession(level: Level, phase: Phase, cfg: IntervalConfig, reduced: boolean, minutes: number | null = null): Segment[] {
  cfg=validIntervalConfig(cfg)
  const full = level === 'dura' ? hardSession(cfg, phase) : level === 'media' ? mediumSession(cfg, phase) : easyWalk(levelMinutes('suave', phase), reduced)
  if (minutes == null || minutes * 60 >= totalSeconds(full)) return full
  const m = Math.max(MIN_CARDIO_MIN, minutes)
  if (level === 'dura') return compactHard(cfg, m)
  if (level === 'media') return compactMedium(cfg, m)
  return easyWalk(m, reduced)
}

export function totalSeconds(segs: Segment[]): number {
  return segs.reduce((a, s) => a + s.sec, 0)
}

/** Segmento activo y segundos restantes en él a partir del tiempo transcurrido. */
export function locate(segs: Segment[], elapsed: number): { index: number; left: number } | null {
  let acc = 0
  for (let i = 0; i < segs.length; i++) {
    if (elapsed < acc + segs[i].sec) return { index: i, left: acc + segs[i].sec - elapsed }
    acc += segs[i].sec
  }
  return null
}

/**
 * Ventana en la que hay que decir la frase del test de habla (segundos desde el inicio del cardio).
 * Intervalos: últimos 15 s de la última recuperación (nunca antes de los 10 s de haber empezado a caminar).
 * Media: último minuto del último bloque. Suave: no hay test.
 */
export function speechWindow(segs: Segment[]): { from: number; to: number } | null {
  let acc = 0
  let found: { from: number; to: number } | null = null
  for (const s of segs) {
    if (s.label.includes('test de habla')) {
      const len = s.kind === 'rec' ? 15 : 60
      const startOffset = Math.max(s.kind === 'rec' ? 10 : 0, s.sec - len)
      found = { from: acc + startOffset, to: acc + s.sec }
    }
    acc += s.sec
  }
  return found
}

export type SpeechTest = 'entera' | 'dos' | 'mitad'

export interface LastInterval {
  protocol: Partial<IntervalConfig> | null
  speech_test: SpeechTest | null
  discomfort: boolean
}

export interface NextInterval {
  config: IntervalConfig
  message: string
  /** true si conviene cambiar a un nivel suave (molestia en la última sesión) */
  suggestSoft: boolean
}

/** Configuración de la próxima sesión DURA. Una sola variable por sesión. */
/**
 * Sesiones duras completas más recientes (la más nueva primero) que cumplen las condiciones para subir el último bloque:
 * recuperación en el mínimo, misma velocidad del último bloque que la actual y sin molestia.
 */
function stableCount(recent: LastInterval[], speed: number): number {
  let n = 0
  for (const r of recent) {
    const p = validIntervalConfig(r.protocol)
    if (r.protocol?.recoverySec!==p.recoverySec || r.protocol?.lastBlockSpeed!==p.lastBlockSpeed || r.discomfort || (r.speech_test !== 'entera' && r.speech_test !== 'dos') || p.recoverySec > MIN_RECOVERY_SEC || p.lastBlockSpeed !== speed) break
    n += 1
  }
  return n
}

export function nextInterval(last: LastInterval | null, recent: LastInterval[] = []): NextInterval {
  if (!last) {
    return {
      config: DEFAULT_CONFIG,
      message: 'Intervalos duros: calentamiento 5→9 km/h, bloques a 9,5-10 km/h y recuperaciones a 5,5 km/h. En la última recuperación aparece una comprobación opcional.',
      suggestSoft: false,
    }
  }
  const prev: IntervalConfig = validIntervalConfig(last.protocol)
  if (last.speech_test === 'mitad') {
    const v = Math.max(9.0, Math.round((prev.lastBlockSpeed - 0.5) * 10) / 10)
    return {
      config: { ...prev, lastBlockSpeed: v },
      message: `Test de habla: no pasaste de la mitad. Baja el último bloque a ${v.toFixed(1)} km/h; el resto igual.`,
      suggestSoft: false,
    }
  }
  if (last.discomfort) return { config: prev, suggestSoft: false, message: 'Registraste una molestia: no aumentes velocidad ni recortes el descanso. Si sigue presente, elige recuperación o descanso.' }
  if ((last.speech_test === 'entera' || last.speech_test === 'dos') && prev.recoverySec <= MIN_RECOVERY_SEC && prev.lastBlockSpeed < MAX_LAST_BLOCK) {
    const stable = stableCount(recent, prev.lastBlockSpeed)
    if (stable >= STABLE_SESSIONS) {
      const v = Math.min(MAX_LAST_BLOCK, Math.round((prev.lastBlockSpeed + 0.5) * 10) / 10)
      return {
        config: { ...prev, lastBlockSpeed: v },
        message: `Llevas ${STABLE_SESSIONS} sesiones estables sin molestia con recuperación de ${prev.recoverySec} s: sube SOLO el último bloque a ${v.toFixed(1)} km/h. El resto igual.`,
        suggestSoft: false,
      }
    }
    return {
      config: prev,
      message: `Recuperación en el mínimo (${prev.recoverySec} s). Para subir el último bloque a ${(prev.lastBlockSpeed + 0.5).toFixed(1)} km/h faltan sesiones estables sin molestia: llevas ${stable} de ${STABLE_SESSIONS}. Repite la sesión.`,
      suggestSoft: false,
    }
  }
  if (last.speech_test === 'entera' && prev.recoverySec > MIN_RECOVERY_SEC && last.protocol?.recoverySec===prev.recoverySec) {
    const r = Math.max(MIN_RECOVERY_SEC, prev.recoverySec - 15)
    return {
      config: { ...prev, recoverySec: r },
      message: `Frase entera de un tirón: recorta la recuperación a ${r} s. Mismas velocidades; NO subas velocidad a la vez.`,
      suggestSoft: false,
    }
  }
  if (last.speech_test === 'entera') {
    return {
      config: prev,
      message: `Frase entera con recuperación de ${prev.recoverySec} s: repite la sesión. Más adelante decidimos la siguiente variable (una sola).`,
      suggestSoft: false,
    }
  }
  return {
    config: prev,
    message: last.speech_test === 'dos' ? 'Frase partida en dos: nivel correcto, repite.' : 'Sin comprobación registrada: mantén el mismo plan.',
    suggestSoft: false,
  }
}

export interface NextMedium {
  mediumSpeed: number
  message: string
  suggestSoft: boolean
}

/**
 * Velocidad de la próxima sesión MEDIA según el test de habla del último bloque:
 * entera = demasiado fácil (+0,5 km/h), en dos = correcto (igual), no pasa de la mitad = demasiado duro (-0,5 km/h).
 */
export function nextMedium(last: LastInterval | null): NextMedium {
  const base = DEFAULT_CONFIG.mediumSpeed
  if (!last) {
    return { mediumSpeed: base, message: `Bloques continuos a ${base.toFixed(1)} km/h (esfuerzo 6-7: frases cortas). Test de habla en el último bloque.`, suggestSoft: false }
  }
  const prev = validIntervalConfig(last.protocol).mediumSpeed
  const [lo, hi] = MEDIUM_SPEED_RANGE
  if (last.discomfort && last.speech_test !== 'mitad') return { mediumSpeed: prev, suggestSoft: false, message: 'Registraste una molestia: no aumentes la velocidad. Si sigue presente, elige recuperación o descanso.' }
  if (last.speech_test === 'entera' && last.protocol?.mediumSpeed===prev) {
    const v = Math.min(hi, prev + 0.5)
    return { mediumSpeed: v, message: `Frase entera: estaba fácil. Sube a ${v.toFixed(1)} km/h.`, suggestSoft: false }
  }
  if (last.speech_test === 'mitad') {
    const v = Math.max(lo, prev - 0.5)
    return { mediumSpeed: v, message: `No pasaste de la mitad: estaba duro. Baja a ${v.toFixed(1)} km/h.`, suggestSoft: false }
  }
  return {
    mediumSpeed: prev,
    message: last.speech_test === 'dos' ? `Frase partida en dos: correcto. Repite a ${prev.toFixed(1)} km/h.` : `Repite a ${prev.toFixed(1)} km/h y haz el test de habla en el último bloque.`,
    suggestSoft: false,
  }
}

export type MatchSoon = 'no' | 'hoy' | 'manana'

export const MATCH_LABEL: Record<MatchSoon, string> = { no: 'Sin partido cerca', hoy: 'Partido hoy', manana: 'Partido mañana' }

/** Tope de nivel por partido: hoy o mañana -> solo suave; sin partido cerca -> sin tope. */
export function matchCap(m: MatchSoon): Level {
  return m === 'no' ? 'dura' : 'suave'
}

export type Severity = 'leve' | 'moderada' | 'fuerte'

export const SEVERITY_LABEL: Record<Severity, string> = { leve: 'Leve, pasajera', moderada: 'Moderada', fuerte: 'Fuerte' }

export interface HoldLog {
  date: string
  discomfort: boolean
  severity?: Severity | null
  /** el usuario confirmó que la molestia ya no está */
  resolved?: boolean
  protocol: { phase?: number } | null
}

export interface Hold {
  active: boolean
  /** fase máxima mientras dura la pausa (la de la sesión que dejó molestia) */
  phase: Phase
  since: string | null
  /** sesiones consecutivas sin molestia desde la última molestia */
  painFree: number
  /** sesiones sin molestia que hacen falta para levantar la pausa */
  need: number
  severity: Severity | null
  /** se puede preguntar "¿sigue la molestia?" (solo molestias leves aún sin confirmar) */
  canResolve: boolean
}

/** Sesiones sin molestia necesarias: fuerte 2; moderada (o sin dato) 1; leve se levanta al confirmar que ya no está, o tras 1 sesión. */
export const painFreeNeeded = (sev: Severity | null | undefined): number => (sev === 'fuerte' ? 2 : 1)

/**
 * Pausa por molestia: tras registrar una molestia no se ofrece el nivel dura y la duración no sube de fase
 * hasta cumplir lo que pide su gravedad (ver painFreeNeeded). logsDesc va de la más reciente a la más antigua.
 */
export function discomfortHold(logsDesc: HoldLog[]): Hold {
  const idx = logsDesc.findIndex((l) => l.discomfort)
  if (idx < 0) return { active: false, phase: 0, since: null, painFree: 0, need: 0, severity: null, canResolve: false }
  const l = logsDesc[idx]
  const severity: Severity = l.severity ?? 'moderada'
  const need = painFreeNeeded(severity)
  const phase = Math.min(2, Math.max(0, Number(l.protocol?.phase ?? 0))) as Phase
  const resolvedMild = severity === 'leve' && !!l.resolved
  const active = !resolvedMild && idx < need
  return { active, phase, since: l.date, painFree: idx, need, severity, canResolve: active && severity === 'leve' }
}

export interface PastCardio {
  date: string
  kind: string
}

function addDays(iso: string, delta: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + delta)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Advertencias de las reglas de descanso para el nivel DURO: un día entre sesiones y no más de 3 en 7 días. */
export function intervalWarnings(logs: PastCardio[], today: string, sinceISO: string): string[] {
  const out: string[] = []
  const intervals = logs.filter((l) => ['intervalos','hiit'].includes(l.kind)).map((l) => l.date)
  if (intervals.includes(today)) {
    out.push('Ya registraste intervalos intensos hoy. Conviene recuperación o descanso antes de otra sesión intensa.')
  } else if (intervals.includes(addDays(today, -1))) {
    out.push('Ayer hiciste intervalos duros. Deja al menos un día entre sesiones intensas: hoy conviene un nivel suave o descanso.')
  }
  if (intervals.filter((d) => d >= sinceISO && d <= today).length >= 3) {
    out.push('Ya llevas 3 sesiones duras en los últimos 7 días: hoy un nivel suave o descanso.')
  }
  return out
}

export interface LegContext {
  /** ayer hubo sesión de pierna */
  yesterday: boolean
  /** agujetas (0-10) de la última sesión de pierna de los últimos 3 días, si las registraste */
  soreness: number | null
}

/** Datos informativos para ayudarte a responder "¿cómo sientes las piernas hoy?" (no deciden nada solos). */
export function legHints(ctx: LegContext): string[] {
  const out: string[] = []
  if (ctx.yesterday) out.push('Ayer entrenaste pierna.')
  if (ctx.soreness != null) out.push(`Anotaste agujetas de ${ctx.soreness}/10 en tu última sesión de pierna (hace menos de 3 días).`)
  return out
}

/** Etiquetas de esfuerzo con el valor que se guarda (escala 1-10 de esfuerzo percibido). */
export const EFFORT_LEVELS: { label: string; hint: string; value: number }[] = [
  { label: 'Muy fácil', hint: 'casi no lo noté', value: 2 },
  { label: 'Fácil', hint: 'podía hablar sin problema', value: 3 },
  { label: 'Moderado', hint: 'respiración alta pero controlada', value: 5 },
  { label: 'Duro', hint: 'frases cortas, me costó', value: 7 },
  { label: 'Máximo', hint: 'al límite', value: 9 },
]

/** One immutable list drives preview, elapsed time and saved duration. Extend only the easy cooldown. */
export function guidedSegments(level: Level, phase: Phase, cfg: IntervalConfig, reduced: boolean, requested?: number | null): Segment[] {
  const minutes = requested ?? levelMinutes(level, phase)
  if (!Number.isFinite(minutes) || minutes < MIN_CARDIO_MIN) return []
  const total = Math.floor(minutes) * 60
  if (level === 'suave') {
    const edge = Math.min(4, Math.floor(minutes / 3)) * 60
    return [
      seg('Entrada suave', edge, 4.5, 1, 'warm'),
      seg('Ritmo suave', total - 2*edge, reduced ? 5 : 5.5, reduced ? 2 : 3, 'rec'),
      seg('Vuelta a la calma', edge, 4.5, 1, 'cool'),
    ]
  }
  const known = buildSession(level, phase, cfg, reduced, minutes)
  const delta = total - totalSeconds(known)
  const tail = known.at(-1)
  if (!tail || tail.sec + delta < 45) return []
  const beforeCooldown = known.slice(0, -1)
  if (delta <= 0) return [...beforeCooldown, { ...tail, sec: tail.sec + delta }]
  // Durations longer than the base protocol extend easy work, not the intervals
  // or the cooldown. Keep the final speaking-test segment intact.
  return [...beforeCooldown, seg('Caminata suave extra', delta, 4.5, 1, 'rec'), tail]
}


type GuidedLog = LastInterval & {kind:string; machine?:string|null; protocol: (Partial<IntervalConfig> & {short?:boolean;protocol_id?:string;type?:string}) | null}
export function isGuidedRunningLog(log:GuidedLog,kind:'intervalos'|'media') {
  if(log.kind!==kind || log.protocol?.protocol_id || log.protocol?.type==='protocolo_personalizado')return false
  const explicitTreadmill = /trotadora|cinta/i.test(log.machine??'')
  // Old records may omit machine: a running configuration is required rather than
  // unintentionally treating bike, rowing or manual activity history as running data.
  const knownConfig = kind==='intervalos' ? typeof log.protocol?.lastBlockSpeed==='number' && typeof log.protocol?.recoverySec==='number' : typeof log.protocol?.mediumSpeed==='number'
  return explicitTreadmill || (!log.machine && knownConfig)
}
export function lastGuidedRunningLog<T extends GuidedLog>(logs:readonly T[],kind:'intervalos'|'media'):T|null {
  const same = logs.filter(log=>isGuidedRunningLog(log,kind))
  const first = same[0]
  if (!first) return null
  return first.protocol?.short && first.speech_test!=='mitad' && !first.discomfort ? same.find(log=>!log.protocol?.short)??null : first
}
