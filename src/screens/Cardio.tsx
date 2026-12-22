import ManualTreadmill, { ManualTreadmillDetails } from './ManualTreadmill'
import { keepCardioScreenAwake } from '../lib/cardioScreenWake'
import TreadmillAdjustmentForm from './TreadmillAdjustmentForm'
import { activeTreadmillAdjustment, recordedTreadmillSteps, type TreadmillAdjustment } from '../lib/liveTreadmill'
import OtherMachine from './OtherMachine'
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmtDate } from '../lib/history'
import { TREADMILL_DURATION_OPTIONS, cardioDurationLabel, guidedMinutes, preferredCardioOption } from '../lib/cardioDuration'
import { toISODate, type CardioPlan } from '../lib/plan'
import { canRecordCardioSpeech, cardioElapsedSeconds, cardioStartBudget, readRun, writeRun, type Run } from '../lib/cardioRun'
import {
  EFFORT_LEVELS,
  LEVEL_LABEL,
  MATCH_LABEL,
  SEVERITY_LABEL,
  SPEECH_PHRASE,
  buildSession,
  capLevel,
  cardioPhase,
  discomfortHold,
  intervalWarnings,
  kindOf,
  speechWindow,
  buildSession as buildSessionFull,
  totalSeconds as totalSecondsFull,
  MIN_CARDIO_MIN,
  legHints,
  levelFor,
  guidedSegments,
  locate,
  matchCap,
  mergeSteadySegments,
  nextInterval,
  nextMedium,
  totalSeconds,
  type IntervalConfig,
  type LastInterval,
  type LegContext,
  type LegsFeel,
  type Level,
  type MatchSoon,
  type Severity,
  type PastCardio,
  type Segment,
  type SpeechTest,
} from '../lib/treadmill'
import { adaptGuidedContext, adaptWalk, intervalNextStep, personalWalkingContext, runningCap, WALK_EFFORT_CUE, WALK_EFFORT_LABEL, walkingContext } from '../lib/treadmillContext'
import { beep, useRest } from '../rest'
import { PERSONAL_DURATION_OPTIONS, personalProtocolFor, twoHillsProtocolFor, recommendedWalkMinutes } from '../lib/personalWalk'
import { NORWEGIAN_WALK_NAME, WALK_INTERVAL_OPTIONS, availableWalkVariant, isWalkingIntervalProtocol, norwegianWalk, type NorwegianWalk } from '../lib/norwegianWalk'

interface LogRow extends PastCardio {
  session_id?:string | null
  id: string
  discomfort_severity: Severity | null
  resolved_at: string | null
  minutes: number
  rpe: number | null
  speech_test: SpeechTest | null
  discomfort: boolean
  protocol: (Partial<IntervalConfig> & { phase?: number; elapsed_seconds?: number; protocol_id?: string; walk_effort?: Level; walk_variant?: string; walk_complete?: boolean }) | null
}

function sevenDaysAgo(): string {
  return toISODate(new Date(Date.now() - 6 * 86400000))
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

const FEEL_OPTIONS: { value: LegsFeel; label: string; hint: string }[] = [
  { value: 'frescas', label: 'Frescas', hint: 'sin molestia, con ganas · nivel DURA' },
  { value: 'normales', label: 'Normales', hint: 'algo de cansancio, nada raro · nivel MEDIA' },
  { value: 'cargadas', label: 'Cargadas', hint: 'agujetas o pesadez · nivel SUAVE' },
]

const LEVEL_HINT: Record<Level, string> = {
  dura: 'Intervalos de carrera; usa el ritmo de la vista previa como orientación',
  media: 'Bloques de carrera a ritmo sostenido',
  suave: 'Caminata cómoda, sin picos (esfuerzo 3–4/10)',
}

function WalkEffortChips({ value, cap, onChange }: { value: Level; cap: Level; onChange: (level: Level) => void }) {
  return <div className="levels" aria-label="Carga de la cinta">
    {(['suave','media','dura'] as const).map(level =>
      <button key={level} type="button" className={`levelchip ${value === level ? 'on' : ''}`}
        disabled={capLevel(level, cap) !== level} aria-pressed={value === level} onClick={() => onChange(level)}>
        <strong>{WALK_EFFORT_LABEL[level]}</strong>
      </button>)}
  </div>
}

function MatchChips({ value, onChange }: { value: MatchSoon; onChange: (m: MatchSoon) => void }) {
  return (
    <div className="levels">
      {(['no', 'hoy', 'manana'] as MatchSoon[]).map((m) => (
        <button key={m} className={`levelchip ${value === m ? 'on' : ''}`} onClick={() => onChange(m)}>
          <strong>{MATCH_LABEL[m]}</strong>
        </button>
      ))}
    </div>
  )
}

interface Props {
  practice?: boolean
  /** minutos de caminata suave extra que sugiere el plan de tiempo de hoy */
  extraMin?: number
  plan: CardioPlan
  sessionId: string
  sessionDate: string
  legCtx: LegContext
  week: number
  maxMinutes?: number | null
  recordedMinutes?: number
  plannedMinutes?: number
  remainingPlannedMinutes?: number | null
  workoutDeadline?: number | null
  workoutStarted?: number | null
  onBack: () => void
}

export default function Cardio({ plan, sessionId, sessionDate, legCtx, week, extraMin = 0, maxMinutes = null, recordedMinutes = 0, plannedMinutes, remainingPlannedMinutes = null, workoutDeadline = null, workoutStarted = null, onBack, practice = false }: Props) {
  const { clear: clearRest } = useRest()
  function persistRun(value: Run | null) { if (!practice) writeRun(value) }
  const saved = useRef((() => { const r = practice ? null : readRun(); if (!r || r.sessionId !== sessionId) return null; if (!r.saveId) { r.saveId = crypto.randomUUID(); persistRun(r) }; return r })())
  const [logs, setLogs] = useState<LogRow[] | null>(null)
  const [other, setOther] = useState(false)
  const [manualPast, setManualPast] = useState(false)
  const [another,setAnother] = useState(false)
  const [route, setRoute] = useState<'choose' | 'guided' | 'custom' | 'norwegian'>(() => isWalkingIntervalProtocol(saved.current?.protocolId) ? 'norwegian' : 'custom')
  const [walkVariantChoice, setWalkVariant] = useState<NorwegianWalk>(() => preferredCardioOption(WALK_INTERVAL_OPTIONS, 'intro', maxMinutes))
  const [personalChoiceMinutes, setPersonalMinutes] = useState<number | null>(null)
  const [walkChoice, setWalkChoice] = useState<Level | null>(null)
  const [showAdjustments,setShowAdjustments] = useState(false)
  const [personalChoice, setPersonalChoice] = useState<Level | null>(null)
  const [personalPattern, setPersonalPattern] = useState<'continuous' | 'hills'>('continuous')
  const [useExtra, setUseExtra] = useState(true)
  /** minutos de cardio que tienes hoy (null = el cardio completo de tu nivel) */
  const [minutesAvail, setMinutesAvail] = useState<number | null>(saved.current?.minutes ?? null)
  const [feel, setFeel] = useState<LegsFeel | null>(saved.current?.feel ?? null)
  const [levelChoice, setLevelChoice] = useState<Level | null>(null)
  const [match, setMatch] = useState<MatchSoon>(saved.current?.match === 'hoy' || saved.current?.match === 'manana' ? saved.current.match : 'no')
  const [run, setRun] = useState<Run | null>(saved.current)
  const [now, setNow] = useState(() => Date.now())
  const [phase, setPhase] = useState<'plan' | 'form'>(saved.current?.endedAt != null ? 'form' : 'plan')
  const [previewLimit, setPreviewLimit] = useState<number | null>(null)
  const [previewChanged, setPreviewChanged] = useState(false)
  const [effort, setEffort] = useState<number | null>(null)
  const [discomfort, setDiscomfort] = useState(false)
  const [severity, setSeverity] = useState<Severity | null>(null)
  const [note, setNote] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [adjustSegment, setAdjustSegment] = useState<number | null>(null)
  const [flash, setFlash] = useState<{ key: number; kind: Segment['kind'] } | null>(null)
  const lastIndex = useRef(-1)
  const savingRef = useRef(false)

  const today = toISODate(new Date())
  const cp = cardioPhase(week)

  useEffect(() => {
    void supabase
      .from('cardio_logs')
      .select('id,session_id,date,kind,minutes,rpe,speech_test,discomfort,protocol,created_at,discomfort_severity,resolved_at')
      .gte('date', toISODate(new Date(Date.now() - 60 * 86400000)))
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .then(({ data }) => setLogs((data ?? []) as LogRow[]))
  }, [])

  // una sesión corta solo puede bajar la exigencia (si el habla no pasó de la mitad); para subirla cuenta la última sesión completa
  const isShortLog = (l: LogRow) => !!(l.protocol as { short?: boolean } | null)?.short
  const lastOf = (kind: string): LastInterval | null => {
    const same = (logs ?? []).filter((x) => x.kind === kind)
    const first = same[0]
    if (!first) return null
    const l = isShortLog(first) && first.speech_test !== 'mitad' ? same.find((x) => !isShortLog(x)) : first
    return l ? { protocol: l.protocol ?? null, speech_test: l.speech_test, discomfort: l.discomfort } : null
  }
  const recentHard = (): LastInterval[] =>
    (logs ?? [])
      .filter((x) => x.kind === 'intervalos' && !isShortLog(x))
      .slice(0, 3)
      .map((l) => ({ protocol: l.protocol ?? null, speech_test: l.speech_test, discomfort: l.discomfort }))
  const nextHard = useMemo(() => nextInterval(lastOf('intervalos'), recentHard()), [logs]) // eslint-disable-line react-hooks/exhaustive-deps
  const nextMed = useMemo(() => nextMedium(lastOf('media')), [logs]) // eslint-disable-line react-hooks/exhaustive-deps
  const warnings = useMemo(() => intervalWarnings((logs ?? []).map(l => (isWalkingIntervalProtocol(l.protocol?.protocol_id) || l.protocol?.protocol_id === 'recommended_walk') && (!l.protocol?.walk_effort || l.protocol.walk_effort === 'dura') ? {...l, kind: 'intervalos'} : l), today, sevenDaysAgo()), [logs, today])
  const hints = useMemo(() => legHints(legCtx), [legCtx])
  const hold = useMemo(() => discomfortHold((logs ?? []).filter((l) => l.kind !== 'otra' || l.discomfort).map((l) => ({ date: l.date, discomfort: l.discomfort, severity: l.discomfort_severity, resolved: !!l.resolved_at, protocol: l.protocol }))), [logs])

  // tope efectivo: el del día, el de la pausa por molestia (sin nivel dura) y el del partido
  const capEff: Level = capLevel(capLevel(plan.cap, hold.active ? 'media' : 'dura'), matchCap(match))
  // mientras haya pausa por molestia la duración no sube de la fase en que ocurrió
  const phaseEff = hold.active ? (Math.min(cp.phase, hold.phase) as typeof cp.phase) : cp.phase
  // nivel recomendado: según las piernas, con el tope y las reglas de descanso para el nivel duro
  const hardBlocked = feel === 'frescas' && capEff === 'dura' && warnings.length > 0
  const runCap = runningCap(feel, capEff, warnings.length > 0)
  const recommended: Level | null = feel ? (hardBlocked ? 'suave' : capLevel(levelFor(feel), runCap)) : null
  const level: Level | null = run?.level ?? (levelChoice ? capLevel(levelChoice, runCap) : recommended)
  const walkInputs = { feel, cap: plan.cap, optional: plan.optional, hold: hold.active, match, recentHard: warnings.length > 0 }
  const { cap: walkCap, reason: walkLimitReason } = walkingContext(walkInputs)
  const personal = personalWalkingContext(walkInputs, cp.deload, personalChoice)
  const personalEffort = personal.effort
  const intervalEffort = capLevel(walkChoice ?? 'dura', walkCap)

  const reduced = run?.reduced ?? (feel === 'cargadas' && level === 'suave')
  const cfg: IntervalConfig = run?.cfg ?? { ...nextHard.config, mediumSpeed: nextMed.mediumSpeed }
  const ph = run?.phase ?? phaseEff
  const shownLimit = previewLimit == null ? maxMinutes : Math.min(previewLimit, maxMinutes ?? Infinity)
  const minutesEff = run ? (run.minutes ?? null) : minutesAvail ?? guidedMinutes(null, plannedMinutes, shownLimit)
  const extraEff = run ? run.extraMin ?? 0 : useExtra && plannedMinutes == null && maxMinutes == null && minutesAvail == null && extraMin >= 5 ? extraMin : 0
  const fullSec = useMemo(() => (level ? totalSecondsFull(buildSessionFull(level, ph, cfg, reduced, null)) : 0), [level, ph, cfg, reduced])
  const isShort = minutesEff != null && minutesEff * 60 < fullSec
  const segs: Segment[] = useMemo(() => {
    if (run?.mode === 'custom') return run.customSegments ?? []
    if (run?.guided) return run.guided
    if (!level) return []
    const base = run ? buildSession(level, ph, cfg, reduced, minutesEff) : mergeSteadySegments(adaptGuidedContext(guidedSegments(level, ph, cfg, reduced, minutesEff), level, feel ?? 'normales'))
    if (!base.length || extraEff <= 0 || level === 'suave') return base
    // la caminata extra va antes del enfriamiento, después de la última recuperación (test de habla)
    const walk: Segment = { label: 'Caminata suave extra', sec: extraEff * 60, speed: 5.0, incline: 2, kind: 'rec' }
    return mergeSteadySegments([...base.slice(0, -1), walk, base[base.length - 1]])
  }, [run, level, ph, cfg, reduced, minutesEff, extraEff, feel])
  const total = totalSeconds(segs)
  const remainingNow = cardioStartBudget(0, now, workoutDeadline, maxMinutes).remainingWholeMinutes
  const personalWindow = recommendedWalkMinutes(plannedMinutes, remainingNow, personalChoiceMinutes)
  const personalMinutes = personalWindow.selected
  const personalSegments = (personalPattern === 'hills' ? twoHillsProtocolFor : personalProtocolFor)(personalMinutes, personalEffort, feel)
  const personalTitle = `${personalPattern === 'hills' ? 'Dos cuestas' : 'Caminata inclinada'} · ${personalMinutes} min`
  const personalPeak = Math.max(0, ...personalSegments.map(s => s.incline))
  const fitsPersonalDeadline = cardioStartBudget(personalMinutes * 60, now, workoutDeadline, maxMinutes).fits
  const timeLeftInPlan = remainingPlannedMinutes ?? plannedMinutes
  const exceedsPlan = timeLeftInPlan != null && personalMinutes > timeLeftInPlan
  const personalTotal = totalSeconds(personalSegments)

  const elapsed = run ? cardioElapsedSeconds(run, now, workoutDeadline) : 0
  const pos = run ? locate(segs, elapsed) : null
  const finished = run != null && pos == null
  const sw = useMemo(() => speechWindow(segs), [segs])
  const speech = run?.speechResult
  const guidedSpeech = run != null && run.mode !== 'custom' && run.level !== 'suave'
  const speechNow = phase === 'plan' && canRecordCardioSpeech(run, elapsed, sw)
  const speechSoon = guidedSpeech && phase === 'plan' && run?.pausedAt == null && sw != null && elapsed >= sw.from - 10 && elapsed < sw.from

  function recordSpeech(result: SpeechTest) {
    if (!run || phase !== 'plan' || !canRecordCardioSpeech(run, cardioElapsedSeconds(run, Date.now(), workoutDeadline), sw)) return
    const updated = { ...run, speechResult: result }
    setRun(updated)
    persistRun(updated)
  }

  useEffect(() => {
    if ((!run && route !== 'custom') || finished || run?.endedAt != null) return
    const t = window.setInterval(() => setNow(Date.now()), run ? 250 : 1000)
    return () => window.clearInterval(t)
  }, [run, finished, route])

  // aviso al cambiar de tramo: parpadeo de color + pitido (+ vibración donde el navegador la permita)
  useEffect(() => {
    if (!run) return
    const idx = pos ? pos.index : segs.length
    if (idx !== lastIndex.current) {
      if (lastIndex.current !== -1) {
        if (!practice) navigator.vibrate?.(idx >= segs.length ? [300, 150, 300, 150, 300] : segs[idx].kind === 'fast' ? [200, 100, 200] : [200])
        if (!practice) beep()
        setFlash({ key: Date.now(), kind: idx >= segs.length ? 'cool' : segs[idx].kind })
      }
      lastIndex.current = idx
    }
  }, [run, pos, segs, practice])

  // aviso fuerte cuando llega el momento de decir la frase del test de habla
  useEffect(() => {
    if (!speechNow || practice) return
    navigator.vibrate?.([400, 150, 400, 150, 400])
    beep()
    const timer = window.setTimeout(beep, 350)
    return () => window.clearTimeout(timer)
  }, [speechNow, practice])

  // el tramo actual siempre queda visible en la lista
  useEffect(() => {
    if (!run || !pos) return
    document.getElementById(`seg-${pos.index}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [run, pos?.index]) // eslint-disable-line react-hooks/exhaustive-deps

  // Mantener la pantalla encendida solo mientras corre el cardio.
  const screenAwake = run != null && !finished && run.pausedAt == null && run.endedAt == null && phase === 'plan'
  useEffect(() => {
    if (!screenAwake || !navigator.wakeLock) return
    return keepCardioScreenAwake(document, () => navigator.wakeLock.request('screen'))
  }, [screenAwake])

  // el cardio termina cuando el reloj lo dice, esté o no abierta la pantalla
  useEffect(() => {
    if (finished || (run && workoutDeadline != null && now >= workoutDeadline)) setPhase('form')
  }, [finished, run, workoutDeadline, now])

  /** Molestia leve que ya pasó: se levanta la pausa sin esperar otra sesión. */
  async function resolveHold() {
    if (practice) { setLogs(cur => (cur ?? []).map(l => ({...l, resolved_at: new Date().toISOString()}))); return }
    const target = (logs ?? []).find((l) => l.discomfort)
    if (!target) return
    const when = new Date().toISOString()
    const { error } = await supabase.from('cardio_logs').update({ resolved_at: when }).eq('id', target.id)
    if (!error) setLogs((cur) => (cur ?? []).map((l) => (l.id === target.id ? { ...l, resolved_at: when } : l)))
  }

  function begin() {
    if (run || !feel || !level || !total) return
    const start = Date.now()
    const fit = cardioStartBudget(total, start, workoutDeadline, maxMinutes)
    if (!fit.fits) {
      setPreviewLimit(fit.remainingWholeMinutes)
      setPreviewChanged(true)
      return
    }
    clearRest()
    lastIndex.current = -1
    const r: Run = { start, saveId: crypto.randomUUID(), sessionId, sessionDate, level, phase: phaseEff, cfg, reduced, feel, match, minutes: total/60, guided:segs, reducedFromPlan:isShort, extraMin: extraEff }
    setNow(r.start)
    setRun(r)
    persistRun(r)
  }

  function beginPersonalProtocol() {
    if (run || !feel || personalMinutes == null || !personalTotal || logs === null) return
    const start = Date.now()
    const fit = cardioStartBudget(personalTotal, start, workoutDeadline, maxMinutes)
    if (!fit.fits) {
      setNow(start)
      setPreviewChanged(true)
      return
    }
    clearRest()
    lastIndex.current = -1
    const r: Run = {
      start, saveId: crypto.randomUUID(), mode: 'custom', protocolId: 'recommended_walk', protocolTitle: personalTitle,
      customSegments: personalSegments, walkEffort: personalEffort, sessionDate, level: 'suave', phase: 0, cfg, reduced: personalEffort === 'suave',
      sessionId, feel, match,
    }
    setNow(r.start)
    setRun(r)
    persistRun(r)
  }

  const walkVariant = feel ? availableWalkVariant(walkVariantChoice, intervalEffort, shownLimit) : walkVariantChoice
  // No reactivar sin aviso el 4×4 descartado si vuelve a subir la carga.
  useEffect(() => {
    if (route === 'norwegian' && !run && feel && walkVariant !== walkVariantChoice) setWalkVariant(walkVariant)
  }, [route, run, feel, walkVariant, walkVariantChoice])
  const walkOption = WALK_INTERVAL_OPTIONS.find(option => option.value === walkVariant)!
  const walkSegments = adaptWalk(norwegianWalk(walkVariant), intervalEffort, feel, true)
  const walkTotal = totalSeconds(walkSegments)
  const comparableWalk = (logs ?? []).find(l => l.protocol?.walk_variant === walkVariant &&
    l.protocol?.walk_effort === intervalEffort && l.protocol?.walk_complete === true)
  const walkBlock = !feel ? 'Indica cómo sientes las piernas para empezar.' : null
  const walkFits = cardioStartBudget(walkTotal, Date.now(), workoutDeadline, maxMinutes).fits
  function beginNorwegianWalk() {
    if (run || !feel || walkBlock) return
    const start = Date.now()
    const fit = cardioStartBudget(walkTotal, start, workoutDeadline, maxMinutes)
    if (!fit.fits) {
      setPreviewLimit(fit.remainingWholeMinutes)
      setPreviewChanged(true)
      return
    }
    clearRest()
    lastIndex.current = -1
    const r: Run = {
      start, saveId: crypto.randomUUID(), mode: 'custom', protocolId: walkOption.protocolId,
      protocolTitle: intervalEffort === 'dura' ? walkOption.title
        : `Caminata por tramos · ${walkOption.minutes} min · carga ${WALK_EFFORT_LABEL[intervalEffort].toLowerCase()}`,
      walkEffort: intervalEffort, walkVariant,
      customSegments: walkSegments, sessionDate, level: 'suave', phase: 0, cfg, reduced: false,
      sessionId, feel, match,
    }
    setNow(start)
    setRun(r)
    persistRun(r)
  }

  function stop() {
    if (!run) return
    const at = Date.now()
    const ended = { ...run, endedAt: run.pausedAt ?? at }
    setRun(ended)
    setNow(at)
    persistRun(ended)
    setPhase('form')
  }

  function discard() {
    persistRun(null)
    setRun(null)
    setPreviewLimit(maxMinutes)
    setPreviewChanged(false)
    setPhase('plan')
  }

  function showRunningOptions() {
    setPreviewLimit(maxMinutes); setPreviewChanged(false); setRoute('guided')
  }

  function registerAdjustment(segment: number, values: Pick<TreadmillAdjustment, 'speed' | 'incline'>) {
    if (!run || run.endedAt != null || phase !== 'plan') return 'Este cardio ya terminó.'
    const at = Date.now(), elapsedNow = cardioElapsedSeconds(run, at, workoutDeadline)
    if (locate(segs, elapsedNow)?.index !== segment || (workoutDeadline != null && at >= workoutDeadline))
      return 'El tramo cambió. Abre el ajuste del tramo actual.'
    const previous = run.treadmillAdjustments ?? []
    if (previous.length >= 100) return 'Ya llegaste al máximo de ajustes de esta sesión.'
    const next = { ...run, treadmillAdjustments: [...previous, { segment, at: elapsedNow, ...values }] }
    setNow(at); setRun(next); persistRun(next); setAdjustSegment(null)
    return null
  }

  const workedSec = Math.min(total, elapsed)
  const completed = run != null && (finished || workedSec >= total)

  async function save() {
    if (!run || savingRef.current || done) return
    if (practice) { discard(); onBack(); return }
    if (workedSec<1) {setErr('Inicia el cardio antes de registrar tiempo.');return}
    if (discomfort && !severity) {
      setErr('Indica qué tan fuerte fue la molestia.')
      return
    }
    savingRef.current = true
    setSaving(true)
    setErr(null)
    const actualSteps = recordedTreadmillSteps(segs, run.treadmillAdjustments ?? [], workedSec)
    const adjustedPlan = (run.treadmillAdjustments ?? []).some(a => a.at < workedSec && (a.speed !== segs[a.segment]?.speed || a.incline !== segs[a.segment]?.incline))
    const protocol = run.mode === 'custom'
      ? {
          type: 'protocolo_personalizado',
          ...(run.protocolId ? {protocol_id: run.protocolId} : {}),
          ...(run.walkEffort ? {walk_effort:run.walkEffort} : {}),
          ...(run.walkVariant ? {walk_variant:run.walkVariant, walk_complete:completed && !adjustedPlan} : {}),
          title: run.protocolTitle ?? 'Protocolo personalizado',
          steps: (run.customSegments ?? []).map((s) => ({ label: s.label, minutes: s.sec / 60, speed_kmh: s.speed, incline_pct: s.incline })),
        }
      : run.level === 'dura'
        ? { ...run.cfg, phase: run.phase }
        : run.level === 'media'
          ? { mediumSpeed: run.cfg.mediumSpeed, phase: run.phase }
          : { phase: run.phase }
    if (run.mode !== 'custom' && (!completed || adjustedPlan || run.minutes != null)) {
      Object.assign(protocol, { short: !completed || adjustedPlan || (run.minutes != null && (run.reducedFromPlan ?? true)), ...(run.minutes != null ? { minutes: run.minutes } : {}) })
    }
    const saveId = run.saveId ?? crypto.randomUUID()
    if (!run.saveId) { run.saveId=saveId; persistRun(run) }
    Object.assign(protocol, {save_id:saveId, elapsed_seconds:workedSec, ...(actualSteps.length ? { actual_steps: actualSteps } : {})})
    const { error } = await supabase.from('cardio_logs').insert({
      id:saveId, session_id: run.sessionId,
      date: run.sessionDate ?? sessionDate,
      kind: run.mode === 'custom' ? 'otra' : kindOf(run.level),
      machine: 'Trotadora',
      minutes: Math.max(0.1, Math.round((workedSec / 60) * 10) / 10),
      rpe: effort,
      speech_test: guidedSpeech ? speech ?? null : null,
      discomfort,
      discomfort_severity: discomfort ? severity : null,
      protocol,
      legs_feel: run.feel,
      match_soon: run.match ?? 'no',
      note: note || null,
    })
    setSaving(false)
    // 23505 = ya estaba guardado (doble toque): se trata como guardado
    if (error && error.code !== '23505') {
      savingRef.current = false
      setErr(error.message)
      return
    }
    persistRun(null)
    setDone(true)
    window.setTimeout(onBack, 700)
  }

  if (manualPast && !practice && !run) return <div className="screen"><ManualTreadmill sessionId={sessionId} onCancel={()=>setManualPast(false)} onSaved={onBack} /></div>
  if (!run && recordedMinutes > 0 && !another) return <div className="screen"><button className="link back" onClick={onBack}>← Sesión</button><section className="card"><h2>Cardio registrado</h2><p>{cardioDurationLabel(recordedMinutes * 60)} · Ya cuenta para tu objetivo.</p>{(logs??[]).filter(l=>l.session_id===sessionId).map(l=><ManualTreadmillDetails key={l.id} protocol={l.protocol} />)}{(maxMinutes == null || maxMinutes>=MIN_CARDIO_MIN) && <button className="link" onClick={()=>setAnother(true)}>Registrar otro</button>}</section></div>
  if (!run && maxMinutes != null && maxMinutes < MIN_CARDIO_MIN) return <div className="screen"><button className="link back" onClick={onBack}>← Sesión</button><h2>Cardio</h2><p>No quedan {MIN_CARDIO_MIN} min para iniciar cardio dentro del límite elegido.</p></div>

  // ───────── ejecución guiada ─────────
  if (run && phase === 'plan' && pos) {
    const seg = segs[pos.index]
    const adjustment = activeTreadmillAdjustment(run.treadmillAdjustments ?? [], pos.index, elapsed)
    const shown = adjustment ?? seg
    const remaining = Math.max(0, total - elapsed)
    let acc = 0
    const starts = segs.map((s) => {
      const from = acc
      acc += s.sec
      return from
    })
    // marcas de cada bloque duro sobre la barra de progreso
    const marks = segs.map((s, i) => ({ i, s })).filter((x) => x.s.kind === 'fast').map((x) => (starts[x.i] / total) * 100)
    return (
      <div className="screen">
        {flash && <div key={flash.key} className={`flash ${flash.kind}`} aria-hidden="true" />}
        {(speechNow || speechSoon) && sw && (
          <div className={`speechbanner ${speechNow ? 'now' : 'soon'}`} role="alert">
            {speechNow ? (
              <>
                <strong>Ahora, si te resulta cómodo</strong>
                <p className="speech-prompt">“{SPEECH_PHRASE}”</p>
                <small>{run.level === 'dura' ? 'Comprueba cómo te recuperaste.' : 'Comprueba si el ritmo te deja hablar.'} No fuerces la respiración.</small>
                <div className="speech-responses" aria-label="Resultado opcional">
                  {([['entera', 'Cómodo'], ['dos', 'Con pausas'], ['mitad', 'No pude']] as [SpeechTest, string][]).map(([k, label]) => (
                    <button type="button" key={k} aria-pressed={speech === k} onClick={() => recordSpeech(k)}>{label}</button>
                  ))}
                </div>
                <small role="status">{speech ? 'Registrado para ajustar la próxima sesión.' : 'Si lo saltas, puedes guardar igual.'}</small>
              </>
            ) : (
              <strong>Comprobación opcional en {Math.max(1, Math.ceil(sw.from - elapsed))} s</strong>
            )}
          </div>
        )}
        <div className={`runcard ${seg.kind}`}>
          <p className="runlabel">{seg.label}</p>
          <div className="runpanels">
            <div>
              <small>INCLINACIÓN</small>
              <strong>{shown.incline}<span>%</span></strong>
            </div>
            <div>
              <small>VELOCIDAD</small>
              <strong>{shown.speed.toLocaleString('es-ES', { maximumFractionDigits: 2 })}<span>km/h</span></strong>
            </div>
          </div>
          <p className="runleft">{fmt(pos.left)}</p>
          <small>Tiempo de este tramo</small>
          <p className="muted">{adjustment ? 'Valores anotados por ti' : 'Valores sugeridos'}</p>
          {adjustSegment === pos.index ? <TreadmillAdjustmentForm key={pos.index} speed={shown.speed} incline={shown.incline}
            onSave={values => registerAdjustment(pos.index, values)} onCancel={()=>setAdjustSegment(null)} />
            : <button type="button" className="ghost" onClick={()=>setAdjustSegment(pos.index)}>Ajustar tramo</button>}
          {run.walkEffort && <p className="muted">{seg.kind === 'fast' ? WALK_EFFORT_CUE[run.walkEffort] : 'Camina a un ritmo que te deje hablar con comodidad.'}
            {run.walkEffort === 'dura' && seg.kind === 'fast' && isWalkingIntervalProtocol(run.protocolId) ? ' Si tras 2 min aún es fácil, sube un punto la inclinación sin cambiar la velocidad. Si no controlas la marcha, baja.' : ''}
          </p>}
        </div>

        <div className="progress marks">
          <div style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} />
          {marks.map((m, k) => <i key={k} style={{ left: `${m}%` }} />)}
        </div>
        <p className="muted center-text">Cardio total: quedan {fmt(remaining)} de {fmt(total)}</p>
        {workoutStarted!=null&&workoutDeadline!=null&&<p className="muted center-text">Sesión {Math.min(Math.floor((workoutDeadline-workoutStarted)/60000),Math.max(0,Math.floor((now-workoutStarted)/60000)))} / {Math.round((workoutDeadline-workoutStarted)/60000)} min</p>}

        <ol className="seglist">
          {segs.map((s, i) => {
            const cls = i < pos.index ? 'done' : i === pos.index ? 'current' : 'next'
            return (
              <li id={`seg-${i}`} key={i} className={`${cls} ${s.kind}`}>
                <span className="when">{fmt(starts[i])}</span>
                <span className="inc">{s.incline} %</span>
                <span className="spd">{s.speed.toFixed(1)} km/h</span>
                <span className="lbl">{s.label}</span>
                <span className="dur">{fmt(s.sec)}</span>
              </li>
            )
          })}
        </ol>

        {run.level === 'dura' && <p className="muted center-text">No te agarres de la barra. No recortes el enfriamiento.</p>}
        <button className="primary" onClick={()=>{
          const at=Date.now()
          const next = run.pausedAt ? {...run,start:run.start+at-run.pausedAt,pausedAt:undefined} : {...run,pausedAt:at}
          setNow(at); setRun(next); persistRun(next)
        }}>{run.pausedAt ? 'Reanudar' : 'Pausar'}</button>
        {practice && <button className="link" onClick={() => {
          const at = Date.now()
          const target = starts[pos.index+1] ?? total
          setNow(at); setRun({...run, start:at-target*1000, pausedAt:undefined})
        }}>Saltar tramo</button>}
        <button className="link" onClick={stop}>Terminar antes</button>
      </div>
    )
  }

  // ───────── formulario final ─────────
  if (run && phase === 'form') {
    return (
      <div className="screen">
        <h2>{completed ? 'Cardio completo' : 'Cardio parcial'} · {run.mode === 'custom' ? run.protocolTitle : LEVEL_LABEL[run.level]}</h2>
        <p className="muted">Tiempo: {fmt(workedSec)}</p>
        <ManualTreadmillDetails protocol={{ actual_steps: recordedTreadmillSteps(segs, run.treadmillAdjustments ?? [], workedSec) }} />

        <section className="card">
          <h3>{run.walkVariant === 'full' ? '¿Cómo se sintieron los tramos fuertes?' : '¿Cómo se sintió el cardio?'}</h3>
          <p className="muted">{run.walkVariant === 'full' ? 'Opcional. Valora los tramos fuertes, no las recuperaciones.' : 'Opcional. Valora el esfuerzo general; registra aparte si algo te molestó.'}</p>
          {run.walkVariant === 'full' && intervalNextStep(effort, completed, discomfort) && <p className="muted" role="status">{intervalNextStep(effort, completed, discomfort)}</p>}
          {EFFORT_LEVELS.map((e) => (
            <button key={e.value} className={`choice ${effort === e.value ? 'on' : ''}`} aria-pressed={effort === e.value} onClick={() => setEffort(e.value)}>
              <strong>{e.label}</strong> <span className="muted">· {e.hint}</span>
            </button>
          ))}
        </section>

        <section className="card">
          <label className="check-row">
            <input type="checkbox" checked={discomfort} onChange={(e) => setDiscomfort(e.target.checked)} />
            <span>Molestia en tobillo / tendón / articulaciones</span>
          </label>
          {discomfort && (
            <>
              <p className="muted">¿Qué tan fuerte fue?</p>
              <div className="levels">
                {(['leve', 'moderada', 'fuerte'] as Severity[]).map((sv) => (
                  <button key={sv} className={`levelchip ${severity === sv ? 'on' : ''}`} onClick={() => setSeverity(sv)}>
                    <strong>{SEVERITY_LABEL[sv]}</strong>
                  </button>
                ))}
              </div>
            </>
          )}
          <details><summary>Añadir nota (opcional)</summary><label>Nota<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label></details>
          {err && <p className="err">{err}</p>}
          <button className="primary" onClick={save} disabled={saving || done}>{done ? 'Guardado ✓' : saving ? 'Guardando…' : practice ? 'Volver a la prueba' : 'Guardar cardio'}</button>
          <button className="link" onClick={discard} disabled={saving || done}>Descartar</button>
        </section>
      </div>
    )
  }

  if (other && !practice) return <OtherMachine sessionId={sessionId} sessionDate={sessionDate} onBack={() => setOther(false)} onSaved={onBack} maxMinutes={maxMinutes} />

  if (route === 'choose') return (
    <div className="screen cardio-hub">
      <button className="link back" onClick={() => setRoute('custom')}>← Cardio recomendado</button>
      <span className="eyebrow">ALTERNATIVAS</span>
      <h2>Cambiar de cardio</h2>
      <section className="card cardio-route-list">
        <button className="cardio-route" onClick={showRunningOptions}>
          <span className="route-icon recommended">↗</span>
          <span><strong>Correr en cinta</strong><small>Bloques de carrera o caminata según tus piernas, tu recuperación y si hay partido cerca.</small></span>
          <b aria-hidden="true">›</b>
        </button>
        <button className="cardio-route" onClick={() => { setPreviewLimit(null); setWalkVariant(preferredCardioOption(WALK_INTERVAL_OPTIONS, 'intro', maxMinutes)); setPreviewChanged(false); setRoute('norwegian') }}>
          <span className="route-icon personal">4×4</span>
          <span><strong>{NORWEGIAN_WALK_NAME}</strong><small>Caminata por tramos de 10, 15 o 20 min, o 4×2 y 4×4 completo.</small></span>
          <b aria-hidden="true">›</b>
        </button>
        {!practice && <button className="cardio-route" onClick={() => setOther(true)}>
          <span className="route-icon machine">＋</span>
          <span><strong>Otra máquina o actividad</strong><small>Registra el cardio que sí hiciste sin cambiar la progresión de la cinta.</small></span>
          <b aria-hidden="true">›</b>
        </button>}
      </section>
      <p className="muted cardio-separation">Puedes parar o bajar el esfuerzo si aparece dolor o inestabilidad. El cardio después de pierna es opcional.</p>
    </div>
  )

  if (route === 'norwegian') {
    let walkTime = 0
    return <div className="screen">
      <button className="link back" onClick={() => setRoute('choose')}>← Opciones de cardio</button>
      <span className="eyebrow">PROTOCOLO OPCIONAL</span>
      <h2>{NORWEGIAN_WALK_NAME}</h2>
      <p className="muted">Sin correr. Elige carga baja para caminar cómodo o alta para hacer intervalos de verdad. Solo la versión completa tiene cuatro tramos de cuatro minutos.</p>
      <section className="card">
        <h3>¿Cómo están tus piernas?</h3>
        <div className="levels">{FEEL_OPTIONS.map(o => <button key={o.value} className={`levelchip ${feel===o.value?'on':''}`} aria-pressed={feel===o.value} onClick={() => {setFeel(o.value); setPreviewChanged(false)}}>{o.label}</button>)}</div>
        <h3>¿Tienes partido cerca?</h3>
        <MatchChips value={match} onChange={setMatch} />
        {feel && <>
          <h3>Carga de la cinta</h3>
          <WalkEffortChips value={intervalEffort} cap={walkCap} onChange={setWalkChoice} />
          <p className="muted">{WALK_EFFORT_CUE[intervalEffort]}</p>
          {walkLimitReason && <p className="fixed" role="status">{walkLimitReason}</p>}
        </>}
      </section>
      <section className="card">
        <h3>Cardio de hoy · {fmt(walkTotal)}</h3>
        <div className="timechips cardio-duration-options">
          {WALK_INTERVAL_OPTIONS.map(option => <button key={option.value} className={`levelchip ${walkVariant === option.value ? 'on' : ''}`}
            disabled={(shownLimit != null && option.minutes > shownLimit) || (option.value === 'full' && (!feel || intervalEffort !== 'dura'))} aria-pressed={walkVariant === option.value}
            onClick={() => {setWalkVariant(option.value); setPreviewChanged(false)}}>{option.label}</button>)}
        </div>
        {feel && intervalEffort !== 'dura' && <p className="muted">El 4×4 completo requiere carga Alta. Con {WALK_EFFORT_LABEL[intervalEffort]} puedes hacer la caminata por tramos.</p>}
        <p className="muted">Las cifras son un punto de partida, no una obligación. Ajusta la inclinación o la velocidad, no ambas a la vez. Para si aparece dolor o inestabilidad.</p>
        {walkVariant === 'full' && intervalEffort === 'dura' && comparableWalk && <p className="muted">
          En tu último 4×4 completo{comparableWalk.rpe != null ? ` marcaste esfuerzo ${comparableWalk.rpe}/10` : ' no registraste el esfuerzo'}.
          {' '}{intervalNextStep(comparableWalk.rpe, true, comparableWalk.discomfort)}
        </p>}
        {practice && <p className="muted">Solo estás probando el reloj. No se guarda ni se recomienda hacer el protocolo hoy.</p>}
        {walkBlock && <p className="fixed" role="status">{walkBlock}</p>}
        {(previewChanged || !walkFits) && <p role="status">No quedan {walkTotal / 60} min dentro del límite de esta sesión. Elige un cardio más corto, sin recortar el calentamiento ni las recuperaciones.</p>}
        <button className="primary" onClick={beginNorwegianWalk} disabled={!!walkBlock || !walkFits}>{intervalEffort === 'dura' ? 'Empezar intervalos' : 'Empezar caminata por tramos'}</button>
        <ol className="seglist">{walkSegments.map((s,i) => {
          const start = walkTime
          walkTime += s.sec
          return <li key={i} className={`next ${s.kind}`}>
            <span className="when">{fmt(start)}</span><span className="inc">{s.incline} %</span>
            <span className="spd">{s.speed.toFixed(1)} km/h</span><span className="lbl">{s.label}</span><span className="dur">{fmt(s.sec)}</span>
          </li>
        })}</ol>
        <p className="muted"><a href="https://pubmed.ncbi.nlm.nih.gov/17414804/" target="_blank" rel="noreferrer">Estudio original (realizado corriendo)</a> · <a href="https://www.ntnu.edu/cerg/regimen" target="_blank" rel="noreferrer">Guía de intensidad de NTNU</a></p>
      </section>
    </div>
  }

  if (route === 'custom') {
    let elapsedPlan = 0
    return (
      <div className="screen cardio-hub">
        <button className="link back" onClick={onBack}>← Sesión</button>
        <span className="eyebrow">CIERRE DE LA SESIÓN</span>
        <h2>Cardio de hoy</h2>
        <button type="button" className="ghost" onClick={showRunningOptions}>Correr en cinta</button>
        {!practice && !run && <button className="link" onClick={()=>setManualPast(true)}>Registrar cinta ya realizada</button>}
        {!feel ? (
          <section className="card">
            <h3>¿Cómo sientes las piernas hoy?</h3>
            {hints.map((h) => <p key={h} className="muted">{h}</p>)}
            {FEEL_OPTIONS.map((o) => (
              <button key={o.value} className="choice" onClick={() => {setFeel(o.value); setNow(Date.now())}}>
                <strong>{o.label}</strong> <span className="muted">· {o.hint.split('·')[0].trim()}</span>
              </button>
            ))}
            <h3>¿Tienes partido pronto?</h3>
            <MatchChips value={match} onChange={setMatch} />
          </section>
        ) : (
          <section className="card">
            <span className="eyebrow">CINTA · CAMINATA SIN CORRER</span>
            <h3>{personalTitle}</h3>
            <p className="muted">Piernas {feel}. {WALK_EFFORT_CUE[personalEffort]}</p>
            {personal.message && <p className="muted">{personal.message}</p>}
            {personal.reason && <p className="muted">{personal.reason.split(' La carga Alta')[0]}</p>}
            <h4>Duración · {personalWindow.recommended} min sugeridos</h4>
            <div className="timechips cardio-duration-options" role="group" aria-label="Duración de la caminata">
              {PERSONAL_DURATION_OPTIONS.map(minutes => <button type="button" key={minutes}
                className={`levelchip ${minutes === personalMinutes ? 'on' : ''}`} aria-pressed={minutes === personalMinutes}
                onClick={() => { setPersonalMinutes(minutes); setPreviewChanged(false) }}>{minutes} min</button>)}
            </div>
            <h4>Intensidad</h4>
            <WalkEffortChips value={personalEffort} cap={personal.cap} onChange={setPersonalChoice} />
            <h4>Tu sesión antes de empezar · pendiente máxima {personalPeak} %</h4>
            <ol className="seglist">{personalSegments.map((s,i)=>{
              const start=elapsedPlan
              elapsedPlan+=s.sec
              return <li key={i} className={`next ${s.kind}`}>
                <span className="when">{fmt(start)}–{fmt(elapsedPlan)}</span><span className="inc">{s.incline} %</span>
                <span className="spd">{s.speed.toFixed(1)} km/h</span><span className="lbl">{s.label}</span>
                <span className="dur">{fmt(s.sec)}</span>
              </li>
            })}</ol>
            {!fitsPersonalDeadline || previewChanged
              ? <p role="status">No caben {personalMinutes} min en el límite de esta sesión. Elige una duración menor.</p>
              : exceedsPlan && <p role="status">{timeLeftInPlan === 0 ? 'Ya agotaste el tiempo previsto, pero puedes iniciar esta caminata.' : `Supera los ${timeLeftInPlan} min previstos. Puedes iniciar igual.`}</p>}
            <button type="button" className="primary" onClick={beginPersonalProtocol} disabled={logs===null || !fitsPersonalDeadline}>Iniciar cardio</button>
            <button type="button" className="link" aria-expanded={showAdjustments} onClick={()=>setShowAdjustments(v=>!v)}>Cambiar</button>
            {showAdjustments && <div>
              <h4>Tipo de caminata</h4>
              <div className="timechips" role="group" aria-label="Tipo de caminata">
                <button type="button" className={`levelchip ${personalPattern === 'continuous' ? 'on' : ''}`} aria-pressed={personalPattern === 'continuous'} onClick={()=>setPersonalPattern('continuous')}>Continua</button>
                <button type="button" className={`levelchip ${personalPattern === 'hills' ? 'on' : ''}`} aria-pressed={personalPattern === 'hills'} onClick={()=>setPersonalPattern('hills')}>Dos cuestas</button>
              </div>
              {personalPattern === 'hills' && <p className="muted">Dos subidas con recuperación entre ellas; conserva tu duración e intensidad.</p>}
              <button type="button" className="link" onClick={()=>{setFeel(null);setPersonalChoice(null)}}>Cambiar piernas o partido</button>
              <button type="button" className="link" onClick={()=>setRoute('choose')}>Ver otros protocolos o máquinas</button>
            </div>}
          </section>
        )}
      </div>
    )
  }

  // ───────── plan del día ─────────
  const lastSame = level ? logs?.find((l) => l.kind === kindOf(level)) : null
  let t = 0
  return (
    <div className="screen">
      <button className="link back" onClick={() => setRoute('choose')}>← Opciones de cardio</button>
      <h2>Correr en cinta</h2>
      {!practice && !run && <button className="link" onClick={()=>setManualPast(true)}>Registrar cinta ya realizada</button>}
      {!practice && <button className="link" onClick={() => setOther(true)}>¿Cinta ocupada? Registrar otra máquina (bicicleta, elíptica…)</button>}

      {!feel && (
        <section className="card">
          <h3>¿Cómo sientes las piernas hoy?</h3>
          {hints.map((h) => <p key={h} className="muted">{h}</p>)}
          {FEEL_OPTIONS.map((o) => (
            <button key={o.value} className="choice" onClick={() => { setPreviewLimit(maxMinutes); setPreviewChanged(false); setFeel(o.value) }}>
              <strong>{o.label}</strong> <span className="muted">· {o.hint}</span>
            </button>
          ))}
          <h3>¿Tienes partido pronto?</h3>
          <MatchChips value={match} onChange={setMatch} />
          {plan.cap !== 'dura' && <p className="muted">Hoy el tope es nivel {LEVEL_LABEL[plan.cap].toUpperCase()}{plan.optional ? ' y el cardio es opcional' : ''}.</p>}
        </section>
      )}

      {feel && level && (
        <>
          <p className="muted">
            Piernas {feel}. <button className="link" onClick={() => { setFeel(null); setLevelChoice(null) }}>Cambiar</button>
          </p>

          <section className="card">
            <h3>Contexto de hoy</h3>
            <p className="muted">Piernas {feel.toLowerCase()}. Partido: {MATCH_LABEL[match]}. Tope permitido: {LEVEL_LABEL[runCap].toUpperCase()}.</p>
            <button className="link" onClick={() => { setFeel(null); setLevelChoice(null) }}>Revisar contexto</button>
          </section>
          {hold.active && (
            <div className="fixed">
              <p>
                Molestia {hold.severity} registrada el {hold.since}: sin nivel DURA y sin subir de fase hasta {hold.need} sesión(es) sin molestia (llevas {hold.painFree} de {hold.need}).
                {hold.severity === 'fuerte' ? ' Si sigue o empeora, consulta a un fisioterapeuta.' : ''}
              </p>
              {hold.canResolve && (
                <div>
                  <p>¿Sigue la molestia?</p>
                  <div className="row">
                    <button onClick={() => void resolveHold()}>Ya no hay molestia</button>
                    <button className="link">Sigue</button>
                  </div>
                </div>
              )}
            </div>
          )}

          <section className="card">
            <h3>Duración del protocolo</h3>
            <div className="timechips">
              {TREADMILL_DURATION_OPTIONS.map((m) => (
                <button key={m} className={`levelchip ${minutesAvail === m ? 'on' : ''}`} aria-pressed={minutesAvail === m} disabled={shownLimit != null && m > shownLimit} onClick={() => { setMinutesAvail(m); setPreviewChanged(false) }}>
                  <strong>{m} min</strong>
                </button>
              ))}
              <button className={`levelchip ${minutesAvail == null && extraEff === 0 ? 'on' : ''}`} onClick={() => { setMinutesAvail(null); setUseExtra(false); setPreviewChanged(false) }}>
                <strong>{plannedMinutes == null ? `Completo · ${fmt(fullSec)}` : `Del plan · ${plannedMinutes} min`}</strong>
              </button>
              {shownLimit == null && extraMin >= 5 && plannedMinutes == null && level !== 'suave' && (
                <button className={`levelchip ${extraEff > 0 ? 'on' : ''}`} onClick={() => { setMinutesAvail(null); setUseExtra(true) }}>
                  <strong>Completo + {extraMin} min suaves</strong>
                </button>
              )}
            </div>
            {shownLimit != null && <p className="muted">Quedan hasta {shownLimit} min dentro del límite del entreno.</p>}
            {isShort && <p className="muted">Versión corta: mantiene una entrada progresiva y una vuelta a la calma. Cuenta como cardio hecho; para subir la exigencia se usa tu última sesión completa.</p>}
          </section>

          <div className="levels">
            {(['dura', 'media', 'suave'] as Level[]).map((l) => (
              <button key={l} disabled={capLevel(l, runCap) !== l} className={`levelchip ${level === l ? 'on' : ''}`} onClick={() => { setPreviewChanged(false); setLevelChoice(l) }}>
                <strong>{LEVEL_LABEL[l]}</strong>
                {recommended === l && <small>recomendado</small>}
              </button>
            ))}
          </div>
          <p className="muted">
            {LEVEL_HINT[level]}.{' '}
            {cp.deload ? 'Semana de descarga: duraciones de la fase 1.' : `Fase ${phaseEff + 1} de 3 del ciclo${hold.active && phaseEff < cp.phase ? ' (en pausa por la molestia)' : ''}.`}
          </p>

          {logs === null && <p className="muted">Cargando…</p>}
          {(level === 'dura' || hardBlocked) && warnings.map((w) => <p key={w} className="fixed">⚠ {w}</p>)}
          {level === 'dura' && <p className="fixed">📌 {nextHard.message}</p>}
          {level === 'media' && <p className="fixed">📌 {nextMed.message}</p>}
          {level === 'suave' && reduced && <p className="muted">Con piernas cargadas, la caminata baja el ritmo y la inclinación.</p>}
          {plan.optional && <p className="muted">Hoy el cardio es opcional (día de pierna).</p>}

          <section className="card last">
            <h3>Última vez ({LEVEL_LABEL[level]})</h3>
            {lastSame ? (
              <p>
                {fmtDate(lastSame.date)}: {lastSame.protocol?.elapsed_seconds != null ? fmt(lastSame.protocol.elapsed_seconds) : `${lastSame.minutes} min`}
                {lastSame.speech_test ? ` · habla: ${lastSame.speech_test === 'entera' ? 'entera' : lastSame.speech_test === 'dos' ? 'en dos' : 'no pasó de la mitad'}` : ''}
                {lastSame.discomfort ? ' · con molestia' : ''}
              </p>
            ) : (
              <p className="muted">Primera vez registrada en este nivel.</p>
            )}
          </section>

          <section className="card">
            <h3>Cardio de hoy · {fmt(total)}</h3>
            {previewChanged ? <p role="status">{total ? 'Queda menos tiempo. Selecciona una duración que quepa antes de empezar.' : `Quedan menos de ${MIN_CARDIO_MIN} min. No se inició el cardio.`}</p>
              : isShort && maxMinutes != null ? <p className="muted">Ajustado al tiempo de tu entreno.</p> : null}
            <ol className="seglist">
              {segs.map((s, i) => {
                const from = t
                t += s.sec
                return (
                  <li key={i} className={`next ${s.kind}`}>
                    <span className="when">{fmt(from)}</span>
                    <span className="inc">{s.incline} %</span>
                    <span className="spd">{s.speed.toFixed(1)} km/h</span>
                    <span className="lbl">{s.label}</span>
                    <span className="dur">{fmt(s.sec)}</span>
                  </li>
                )
              })}
            </ol>
            <button className="primary" onClick={begin} disabled={logs === null || !total || (minutesAvail != null && shownLimit != null && minutesAvail > shownLimit)}>Empezar cardio</button>
            <p className="muted center-text">Parpadea y suena en cada cambio de tramo. Mantiene la pantalla encendida. Si la página se recarga, el cardio sigue contando y se reabre solo.</p>
          </section>
        </>
      )}
    </div>
  )
}
