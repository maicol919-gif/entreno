import { exerciseDisplayName } from '../lib/exerciseNames'
import { pendingExerciseRows } from '../lib/exerciseWrites'
import { nominalMachineBase, nominalSuffix } from '../lib/nominalLoad'
import { holdWorkoutUpdate, useWorkoutUpdateHold } from '../lib/updateSafety'
import ClosedWorkoutEditor from './ClosedWorkoutEditor'
import { compareClosedWorkout, latestClosedWorkoutByDay, type ClosedWorkoutRef } from '../lib/closedWorkout'
import { applySwapPreferences, swapPreferences } from '../lib/swapMemory'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../store'
import { adjustForSoreness, cardioFor, prescribe, toISODate, type Prescription, type CardioPlan } from '../lib/plan'
import { blockFor, itemsForBlock } from '../lib/rotation'
import { fullVariant } from '../lib/fullRotation'
import { calendarVariant, canDefer, nextPlanned, orderWorkout, wholeWorkout, workoutCutoff } from '../lib/workoutFlow'
import { computeCycles, nextPendingDay, routineCounts, routineOrder, type CycleSession } from '../lib/cycles'
import { readRun } from '../lib/cardioRun'
import { cardioDurationLabel, recordedCardioSeconds } from '../lib/cardioDuration'
import type { Exercise, RoutineItem, SavedWorkout, Session, SetRow } from '../types'
import { withCurl37 } from '../lib/curl37'
import ExerciseView, { syncExerciseWritesBeforeClose, type SupersetControl } from './ExerciseView'
import { pairedItems, sharedRest, suggestSuperset } from '../lib/supersets'
import WorkoutNotifications from './WorkoutNotifications'
import RoutineCycle from './RoutineCycle'
import RoutineChoices from './RoutineChoices'
import { latestRoutineDates } from '../lib/routineRecency'
import Cardio from './Cardio'
import FreeSession from './FreeSession'
import GuidedCore from './GuidedCore'
import { guidedPhases, ordinaryItems, replaceableCore, type CorePhase } from '../lib/guidedCore'
import { SMITH_DAY, isSmithEquipment, sessionDayKey, smithCatalogMissing, smithItems, smithOnlyNames, smithPreview, smithReady, smithSessionId } from '../lib/smithWorkout'
import { STYLE } from '../lib/freeWorkout'
import { amendWorkout, completeSavedWrist, completedCoreHistory, coreLabel, durationSlots, isometricCore, sessionOptions, variedCore, wristSupplement } from '../lib/sessionDesign'
import { cardioPhase, levelMinutes, type LegContext } from '../lib/treadmill'
import { suggestDuration, WORKOUT_DURATION_OPTIONS, type RecentDuration } from '../lib/suggestedDuration'
import { buildGeneralWarmup } from '../lib/generalWarmup'
import WarmupCard from './WarmupCard'
import { strengthApproach } from '../lib/strengthApproach'
import { RestBar, RestProvider, useRest, ManualRestControl } from '../rest'
import { useKeepAwake } from '../lib/keepAwake'
import { loadPast, fmtDate, fmtSets } from '../lib/history'
import { additionalExerciseOptions, addSessionExercise } from '../lib/addSessionExercise'
import { isManualExercise, manualExerciseOptions, SEATED_CALF, SEATED_CALF_SEED, LINEAR_LEG_PRESS_SEED, ROMAN_CHAIR_LEGS, ROMAN_CHAIR_LEGS_SEED, replaceUnstartedCalf } from '../lib/manualExercise'
import { cappedCycleMovements, inRotationPool, replaceCappedStrength } from '../lib/cycleRotation'
import { blockIndex, blockRows, keepPrincipalRows, legBlockPrescription, legPrescription, legRoutine, loadUnit, nextVariant, previousLegStage, principalRows, type BlockSession, type Recovery } from '../lib/trainingBlock'
import { sessionCoverage } from '../lib/sessionCompletion'

interface CycleSummary {
  sessions: number
  sets: number
  cardioMin: number
  /** sesiones repetidas (un día hecho más de una vez en el ciclo) */
  repeated: number
  days: Record<number, string>
}

interface Flag {
  reason: string | null
  date: string
}

const ACK_KEY = 'entreno.cycle.ack'

/** Agujetas de pierna con palabras: más alto = más dolor (no cómo de bien te sentiste). */
const SORENESS_LEVELS: { value: number; label: string; hint: string }[] = [
  { value: 0, label: 'Nada', hint: 'las piernas se sienten normales' },
  { value: 2, label: 'Leves', hint: 'las noto un poco al caminar o bajar escaleras' },
  { value: 4, label: 'Moderadas', hint: 'molestan, pero camino normal' },
  { value: 6, label: 'Fuertes', hint: 'me cuesta bajar escaleras o sentarme' },
  { value: 8, label: 'Muy fuertes', hint: 'camino con dificultad' },
  { value: 10, label: 'No puedo caminar', hint: 'el dolor me limita casi todo' },
]

const BUDGET_KEY = 'entreno.timeBudget'
const DEFER_KEY = 'entreno.deferred.'
const WARMUP_ROTATION_KEY = 'entreno.warmupRotation.'
function getWarmupRotation(dayId: string): number {
  try {
    const n = Number(localStorage.getItem(WARMUP_ROTATION_KEY + dayId))
    return Number.isSafeInteger(n) && n >= 0 ? n : 0
  } catch { return 0 }
}
function advanceWarmupRotation(dayId: string, lastUsed: number) {
  try {
    localStorage.setItem(WARMUP_ROTATION_KEY + dayId, String(Math.max(getWarmupRotation(dayId), lastUsed + 1)))
  } catch { /* el historial completado sigue dando rotación */ }
}
type PracticePlan = {
  name: string
  strength: { item: RoutineItem; exercise: Exercise; rx: Prescription; flag: Flag | null }[]
  preparation?: SavedWorkout['preparation']
  superset?: SavedWorkout['superset']
  cardio: CardioPlan | null
  cardioMinutes: number
  week: number
  restSeconds: number
  date: string
  legCtx: LegContext
}

function supersetControl(
  pair: SavedWorkout['superset'], current: RoutineItem, items: readonly RoutineItem[],
  catalog: ReadonlyMap<string, Exercise>, counts: Readonly<Record<string, number>>,
  rest: number, onOpen: (item: RoutineItem) => void, onSeparate: () => void,
): SupersetControl | undefined {
  const members = pairedItems(pair ?? undefined, items)
  if (!members) return
  const {first, second} = members
  if (current.id !== first.id && current.id !== second.id) return
  const side = current.id === first.id ? 'first' : 'second'
  const other = side === 'first' ? second : first
  const otherEx = catalog.get(other.exercise_id)
  if (!otherEx) return
  return {
    side, otherName: exerciseDisplayName(otherEx), otherDone: counts[other.exercise_id] ?? 0, otherSets: other.sets,
    restSeconds: sharedRest(Math.max(rest, catalog.get(current.exercise_id)?.rest_seconds ?? 0), Math.max(rest, otherEx.rest_seconds ?? 0)),
    onPartner: () => onOpen(other), onSeparate,
  }
}

function WorkoutPractice({ plan, onExit }: { plan: PracticePlan; onExit: () => void }) {
  const practiceSessionId=useRef('practice:'+Date.now()+':'+Math.random().toString(36).slice(2)).current
  const [tab, setTab] = useState<'warmup' | 'strength' | 'cardio'>('warmup')
  const [open, setOpen] = useState<number | null>(null)
  const [cardioKey, setCardioKey] = useState(0)
  const [separate, setSeparate] = useState(false)
  const rows = useRef(new Map<string, SetRow[]>())
  const { clear } = useRest()
  useKeepAwake(true)
  function show(next: typeof tab) {
    clear(); setOpen(null); setTab(next); window.scrollTo({top:0})
  }
  const current = open == null ? null : plan.strength[open]
  const practiceCounts = Object.fromEntries([...rows.current].map(([id, sets]) => [id, sets.filter(r=>r.done && !r.is_warmup).length]))
  const firstInPair = !separate && current?.item.id === plan.superset?.secondId
    ? plan.strength.find(x=>x.item.id === plan.superset?.firstId && (practiceCounts[x.exercise.id] ?? 0) < x.rx.sets) : null
  const next = firstInPair ?? (open == null ? null : plan.strength.slice(open+1).find(x=>(practiceCounts[x.exercise.id] ?? 0) < x.rx.sets))
  function openPracticeItem(item: RoutineItem) {
    const index = plan.strength.findIndex(x=>x.item.id === item.id)
    if (index >= 0) setOpen(index)
    window.scrollTo({top:0})
  }
  const pair = !separate ? plan.superset : null
  const control = current ? supersetControl(pair, current.item, plan.strength.map(x=>({...x.item,sets:x.rx.sets})),
    new Map(plan.strength.map(x=>[x.exercise.id,x.exercise])), practiceCounts,
    plan.restSeconds, openPracticeItem, () => setSeparate(true)) : undefined
  return <section className="practice-mode" aria-label="Modo prueba">
    <div className="practice-header">
      <strong>MODO PRUEBA</strong>
      <button type="button" className="link" onClick={onExit}>Salir de la prueba</button>
    </div>
    <div className="screen practice-intro">
      <span className="eyebrow">{plan.name}</span>
      <p className="muted">Nada se guarda en tu historial ni en tu constancia.</p>
      <nav className="timechips" aria-label="Fases de la prueba">
        <button type="button" className={'levelchip ' + (tab === 'warmup' ? 'on' : '')} aria-pressed={tab === 'warmup'} onClick={() => show('warmup')}>Calentamiento</button>
        <button type="button" className={'levelchip ' + (tab === 'strength' ? 'on' : '')} aria-pressed={tab === 'strength'} onClick={() => show('strength')}>Fuerza</button>
        <button type="button" className={'levelchip ' + (tab === 'cardio' ? 'on' : '')} aria-pressed={tab === 'cardio'} onClick={() => show('cardio')}>Cardio</button>
      </nav>
      {tab === 'warmup' && (plan.preparation ? <WarmupCard plan={plan.preparation.general} /> : <p>Esta rutina no tiene calentamiento asignado.</p>)}
      {tab === 'strength' && !current && <section className="card">
        <h2>Fuerza</h2>
        <p className="muted">Abre cualquier ejercicio para probar series y descansos.</p>
        {plan.strength.map(({item,exercise,rx}, idx) => <button type="button" className="choice" key={item.id} onClick={() => setOpen(idx)}>
          <strong>{exerciseDisplayName(exercise)}</strong> <span className="muted">· {rows.current.get(exercise.id)?.filter(r=>r.done).length ?? 0}/{rx.sets} series{pair?.firstId===item.id || pair?.secondId===item.id ? ' · Superserie' : ''}</span>
        </button>)}
      </section>}
    </div>
    {tab === 'strength' && current && <ExerciseView
      key={current.item.id} practice practiceRows={rows.current} sessionId={practiceSessionId}
      exercise={current.exercise} rx={current.rx} flag={current.flag}
      restSeconds={Math.max(plan.restSeconds, current.exercise.rest_seconds ?? 0)}
      approach={plan.preparation?.approach?.itemId === current.item.id ? plan.preparation.approach.plan : undefined}
      onBack={() => {clear();setOpen(null)}}
      nextName={next ? exerciseDisplayName(next.exercise) : null}
      onNext={() => {clear();if(next) openPracticeItem(next.item);else setOpen(null)}}
      superset={control}
      getAlternatives={() => []}
      onReplace={async () => false} />}
    {tab === 'cardio' && (plan.cardio ? <Cardio
      key={cardioKey} practice plan={plan.cardio} sessionId="practice" sessionDate={plan.date}
      legCtx={plan.legCtx} week={plan.week} plannedMinutes={plan.cardioMinutes}
      onBack={() => {setCardioKey(k=>k+1);show('strength')}} /> : <p className="screen muted">Esta rutina no tiene cardio asignado.</p>)}
    <RestBar />
  </section>
}

function readDeferred(id: string): string[] {
  try { const x: unknown = JSON.parse(localStorage.getItem(DEFER_KEY + id) ?? '[]'); return Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [] }
  catch { return [] }
}
function writeDeferred(id: string, value: string[]) {
  try { localStorage.setItem(DEFER_KEY + id, JSON.stringify(value)) } catch { /* estado en memoria */ }
}

/** Objetivo manual elegido hoy; sin valor se usa la sugerencia. */
function readBudget(): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(BUDGET_KEY) ?? 'null') as { date: string; minutes: number | null } | null
    return v && v.date === toISODate(new Date()) ? WORKOUT_DURATION_OPTIONS.find(m => m === v.minutes) ?? null : null
  } catch {
    return null
  }
}

function writeBudget(minutes: number | null) {
  try {
    localStorage.setItem(BUDGET_KEY, JSON.stringify({ date: toISODate(new Date()), minutes }))
  } catch {
    /* sin almacenamiento: vale solo mientras la pantalla esté abierta */
  }
}

function readAck(): string | null {
  try {
    return localStorage.getItem(ACK_KEY)
  } catch {
    return null
  }
}

export default function Today({ notificationTarget, returnRequest=0 }: { notificationTarget: HTMLDivElement | null; returnRequest?:number }) {
  const { days, items, exercises, settings, reload } = useData()
  // Los días archivados siguen disponibles para interpretar sesiones antiguas;
  // solo los activos aparecen como opciones para entrenamientos nuevos.
  const routineDays = useMemo(() => days.filter((d) => d.is_active !== false), [days])
  const { clear: clearRest } = useRest()
  const now = useMemo(() => new Date(), [])
  const today = toISODate(now)
  const [dayId, setDayId] = useState<string | null>(null)
  const dayIdRef = useRef<string | null>(null)
  dayIdRef.current = dayId
  const [completed, setCompleted] = useState(0)
  /** número de día -> series hechas ese día en el ciclo actual */
  const [cycleOrder, setCycleOrder] = useState<number[]>([])
  const [latestClosedByDay,setLatestClosedByDay]=useState<ReadonlyMap<string,ClosedWorkoutRef>>(new Map())
  const [closedEditor,setClosedEditor]=useState<ClosedWorkoutRef|null>(null)
  const [lastRoutineDates, setLastRoutineDates] = useState<ReadonlyMap<string, string> | null>(null)
  const [cycleCounts, setCycleCounts] = useState<Record<number, number>>({})
  const [completedCounts, setCompletedCounts] = useState<Record<number, number>>({})
  const [completedOrder, setCompletedOrder] = useState<number[]>([])
  const [currentCycleNumber, setCurrentCycleNumber] = useState(1)
  const [todayPanel, setTodayPanel] = useState<'routine' | 'prepare' | 'smith'>('prepare')
  const controls = useRef<HTMLDialogElement>(null)
  const [practicePlan, setPracticePlan] = useState<PracticePlan | null>(null)
  const [startingSession, setStartingSession] = useState(false)
  const [startError, setStartError] = useState('')
  const [confirmFinish, setConfirmFinish] = useState(false)
  const addDialog = useRef<HTMLDialogElement>(null)
  const adding = useRef(false)
  const [addBusy, setAddBusy] = useState(false)
  const [addQuery, setAddQuery] = useState('')
  const [addId, setAddId] = useState('')
  const [addSets, setAddSets] = useState('3')
  const [addError, setAddError] = useState('')
  const [wristError, setWristError] = useState('')
  const finalizing = useRef(false)
  const [recoveringClose, setRecoveringClose] = useState(false)
  const [closeError, setCloseError] = useState('')
  const [unclosed, setUnclosed] = useState<{ id: string; date: string; dayId: string; count: number }[]>([])
  const [completedByRoutine, setCompletedByRoutine] = useState<Record<string, number>>({})
  const [closedPlans,setClosedPlans] = useState<BlockSession[]>([])
  const [recoveryAnswer,setRecoveryAnswer] = useState<{dayId:string; previousId:string; value:Recovery} | null>(null)
  const [includeCore,setIncludeCore] = useState(false)
  const [principalPast,setPrincipalPast] = useState<Record<string,import('../types').PastSession | null>>({})
  const [savedSwapPlans,setSavedSwapPlans] = useState<(SavedWorkout | null)[]>([])
  const [recentCore, setRecentCore] = useState<ReadonlySet<string>[]>([])
  const [cycleCapped, setCycleCapped] = useState<ReadonlySet<string>>(new Set())
  const [recentSessions, setRecentSessions] = useState<(Omit<RecentDuration, 'sameRoutine'> & { day_id: string })[]>([])
  const [deferred, setDeferred] = useState<string[]>([])
  const [tick, setTick] = useState(() => Date.now())
  const [useSupersets, setUseSupersets] = useState(true)
  const [supersetError, setSupersetError] = useState('')
  const separating = useRef(false)
  const [manualDuration, setBudgetState] = useState<number | null>(() => readBudget())
  const touched = useRef(false)
  const autoOpened = useRef(false)
  const [legCtx, setLegCtx] = useState<LegContext>({ yesterday: false, soreness: null })
  /** El ciclo avanza al completar los 5 días (en cualquier orden), sin depender del calendario. */
  const week = Math.max(1, 1 + completed + (settings.week_offset ?? 0))
  const [rawSession, setSession] = useState<Session | null>(null)
  const [doneCount, setDoneCount] = useState<Record<string, number>>({})
  const [openItem, setOpenItem] = useState<RoutineItem | null>(null)
  const latestTodayRequest=useRef(returnRequest)
  useEffect(()=>{
    if(returnRequest===latestTodayRequest.current)return
    latestTodayRequest.current=returnRequest
    if(openItem){setOpenItem(null);window.requestAnimationFrame(()=>document.getElementById('training-plan')?.scrollIntoView({block:'start'}))}
    else if(!openCardio && !coreRun && !openFree && !practicePlan)window.scrollTo({top:0})
  },[returnRequest,openItem])
  const [pendingSoreness, setPendingSoreness] = useState<Session | null>(null)
  const sorenessSaving=useRef(false), reopenSaving=useRef(false)
  const [sorenessBusy,setSorenessBusy]=useState(false), [sorenessError,setSorenessError]=useState('')
  const [reopenBusy,setReopenBusy]=useState(false), [reopenError,setReopenError]=useState('')
  const [lastSoreness, setLastSoreness] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshError,setRefreshError]=useState(false)
  const refreshRevision=useRef(0)
  const [openCardio, setOpenCardio] = useState(false)
  const [coreRun,setCoreRun] = useState<{sessionId:string; phases:CorePhase[]} | null>(null)
  const [coreEligible,setCoreEligible] = useState<string | null>(null)
  const [coreSelection,setCoreSelection] = useState<{sessionId:string; mode:'manual'|'guided'} | null>(null)
  const [openFree, setOpenFree] = useState(false)
  const [latestFree, setLatestFree] = useState<Session | null>(null)
  const [cardioMin, setCardioMin] = useState(0)
  const [summary, setSummary] = useState<CycleSummary | null>(null)
  const [ack, setAck] = useState<string | null>(() => readAck())
  const [flags, setFlags] = useState<Record<string, Flag>>({})
  // la pantalla no se apaga mientras la sesión de entreno está en curso
  // la sesión de hoy solo se muestra en su propio día: otro día se ve como un día nuevo (sin cardio ni series hechas)
  const incompleteSession = rawSession?.status === 'incomplete' || rawSession?.source === 'app_incomplete'
  const session = rawSession && !rawSession.workout_plan?.freeStyle && !incompleteSession && sessionDayKey(rawSession) === dayId ? rawSession : null
  const doneTotal = Object.values(doneCount).reduce((a, n) => a + n, 0)
  useKeepAwake(rawSession?.status === 'in_progress')
  useWorkoutUpdateHold(loading || rawSession?.status === 'in_progress' || startingSession || recoveringClose ||
    !!(openItem || openCardio || coreRun || openFree || practicePlan || closedEditor))

  const day = dayId === SMITH_DAY.id ? SMITH_DAY : days.find((d) => d.id === dayId) ?? null
  const exById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])

  const regularExercises = useMemo(() => exercises.filter(e=> !smithOnlyNames.has(e.name) || items.some(i=>i.exercise_id===e.id)),[exercises,items])

  const refresh = useCallback(async () => {
    const request=++refreshRevision.current
    const latest=()=>refreshRevision.current===request
    try {
    const { data: s,error:sessionError } = await supabase.from('sessions').select('*').eq('date', today).order('started_at', { ascending: false })
    if(!latest())return
    if(sessionError)throw sessionError
    const todays = (s ?? []) as Session[]
    // puede haber varias sesiones hoy (por ejemplo dos días distintos): la en curso, si no la del día seleccionado, si no la última
    const normal = todays.filter(x=>!x.workout_plan?.freeStyle)
    const cur = todays.find((x) => x.status === 'in_progress') ?? normal.find((x) => sessionDayKey(x) === dayIdRef.current) ?? normal[0] ?? null
    const freeHistory = await supabase.from('sessions').select('*').eq('status','done').not('workout_plan->>freeStyle','is',null).order('started_at',{ascending:false}).limit(1)
    if(!latest())return
    if(!freeHistory.error)setLatestFree((freeHistory.data?.[0] ?? null) as Session | null)
    setSession(cur)

    // un cardio guiado en curso se reabre solo, aunque la página se haya recargado
    const run = readRun()
    if (cur && run && run.sessionId === cur.id && !autoOpened.current) {
      autoOpened.current = true
      setOpenCardio(true)
    }

    // ciclos: un ciclo se completa al hacer los 5 días (en cualquier orden); un día repetido no cuenta doble
    const cyclePage=200
    const readDonePage=(offset:number)=>supabase.from('sessions')
      .select('id,date,day_id,started_at,ended_at,workout_plan,sets!inner(id,exercise_id,is_warmup)')
      .eq('source','app').eq('status','done').eq('sets.done',true).not('day_id','is',null).lte('date',today)
      .order('date',{ascending:true}).order('started_at',{ascending:true}).order('id',{ascending:true})
      .range(offset,offset+cyclePage-1)
    const doneRows:Array<ClosedWorkoutRef & {workout_plan:SavedWorkout|null;sets:{id:string;exercise_id:string;is_warmup:boolean|null}[]}>=[]
    const cycleIds=new Set<string>()
    for(let offset=0;;offset+=cyclePage) {
      const page=await readDonePage(offset)
      if(!latest())return
      if(page.error||!page.data)throw page.error??Error('Respuesta incompleta')
      const countBefore=doneRows.length
      for(const row of page.data)if(!cycleIds.has(row.id)){cycleIds.add(row.id);doneRows.push(row as typeof doneRows[number])}
      if(page.data.length>=cyclePage&&countBefore===doneRows.length)throw Error('Paginación incompleta')
      if(page.data.length<cyclePage)break
    }
    const doneError=false
    const coreHistoryResult = await supabase.from('sessions')
      .select('id,workout_plan,sets(exercise_id,is_warmup)')
      .eq('status','done').eq('sets.done',true).lte('date',today)
      .order('date',{ascending:false}).order('started_at',{ascending:false}).order('id',{ascending:false}).limit(75)
    if(!latest())return
    if (!coreHistoryResult.error && coreHistoryResult.data) {
      setRecentCore(completedCoreHistory(coreHistoryResult.data, exercises))
    } else if (!doneError && doneRows) {
      setRecentCore(completedCoreHistory([...doneRows].filter(r=>r.date<=today).reverse(),exercises))
    }
    // Explicit changes remain choices even if the workout was incomplete.
    // Read them separately from cycle counting and from the joined set query.
    const extraSwapRows: Array<{id:string;date:string;started_at:string|null;workout_plan:unknown}> = []
    const swapPage = 200
    for (let offset=0;;offset+=swapPage) {
      const explicit = await supabase.from('sessions')
        .select('id,date,started_at,workout_plan').lte('date',today)
        .not('workout_plan->exerciseSwaps','is',null)
        .order('date',{ascending:true}).order('started_at',{ascending:true}).order('id',{ascending:true})
        .range(offset,offset+swapPage-1)
      if(!latest())return
      if (explicit.error || !explicit.data?.length) break
      extraSwapRows.push(...explicit.data)
      if (explicit.data.length < swapPage) break
    }
    if (!doneError || extraSwapRows.length) {
      const known = new Map([...(doneRows ?? []),...extraSwapRows].filter(r=>r.date<=today && r.id!==cur?.id).map(r=>[r.id,r]))
      setSavedSwapPlans([...known.values()].sort((a,b)=>a.date.localeCompare(b.date) ||
        (a.started_at??'').localeCompare(b.started_at??'') || a.id.localeCompare(b.id)).map(r=>r.workout_plan as SavedWorkout | null))
    }
    if (!doneError && doneRows) {
      setClosedPlans(doneRows.filter(r=>r.date<=today && r.day_id && (r.workout_plan as SavedWorkout | null)?.countsForCycle!==false).map(r=>({id:r.id,day_id:r.day_id,workout_plan:r.workout_plan as SavedWorkout | null,sets:r.sets})))
      setLastRoutineDates(latestRoutineDates(doneRows, today))
      setLatestClosedByDay(latestClosedWorkoutByDay(doneRows,today))
      const counts: Record<string,number> = {}
      for (const row of doneRows) if (row.day_id && row.date <= today) counts[row.day_id]=(counts[row.day_id] ?? 0)+1
      setCompletedByRoutine(counts)
      const earliest = new Date(now)
      earliest.setDate(earliest.getDate() - 42)
      const from = toISODate(earliest)
      setRecentSessions(doneRows.flatMap(r =>
        r.day_id && r.started_at && r.ended_at && r.date >= from
          ? [{ day_id:r.day_id, date:r.date, started_at:r.started_at, ended_at:r.ended_at }] : []
      ))
    }
    const { data: unfinished, error: unfinishedError } = await supabase.from('sessions')
      .select('id,date,day_id,sets!inner(id)')
      .eq('source', 'app').eq('status', 'in_progress').eq('sets.done', true)
      .lt('date', today).not('day_id', 'is', null)
      .order('date', { ascending: false }).limit(12)
    if(!latest())return
    if (!unfinishedError) {
      const sessionKey = (r: { date: string; day_id: string | null }) => r.date + ':' + r.day_id
      const closed = new Set((doneRows ?? []).map(sessionKey))
      const candidates = unfinished ?? []
      setUnclosed(candidates.flatMap((r) =>
        r.day_id && !closed.has(sessionKey(r)) && candidates.filter((x) => sessionKey(x) === sessionKey(r)).length === 1
          ? [{ id: r.id, date: r.date, dayId: r.day_id, count: r.sets.length }]
          : [],
      ))
    }
    const all: CycleSession[] = (doneRows ?? []).flatMap((r) => {
      if (r.date > today || (r.workout_plan as SavedWorkout | null)?.countsForCycle === false) return []
      const n = days.find((d) => d.id === r.day_id)?.weekday
      return n ? [{ id: r.id as string, date: r.date as string, startedAt: r.started_at as string, dayNumber: n }] : []
    })
    // la semana y el día que toca no cambian en mitad de una sesión: se calculan sin la sesión de hoy
    const base = computeCycles(all.filter((x) => x.id !== cur?.id))
    const incl = computeCycles(all)
    if (!doneError && doneRows) setCycleCapped(cappedCycleMovements(doneRows,incl.current.sessionIds,exercises))
    setCompleted(base.completed)
    setCycleOrder(routineOrder(incl.current, all))
    setCycleCounts(routineCounts(incl.current, all))
    setCompletedCounts(incl.last ? routineCounts(incl.last, all) : {})
    setCompletedOrder(incl.last ? routineOrder(incl.last, all) : [])
    setCurrentCycleNumber(incl.completed + 1)
    if (cur && cur.status === 'done' && incl.completed > base.completed && incl.last) {
      const ids = incl.last.sessionIds
      const { count } = await supabase.from('sets').select('id', { count: 'exact', head: true }).in('session_id', ids).eq('done', true)
      const { data: cl } = await supabase.from('cardio_logs').select('minutes,protocol').in('session_id', ids)
      if(!latest())return
      setSummary({
        sessions: ids.length,
        sets: count ?? 0,
        cardioMin: (cl ?? []).reduce((acc, r) => acc + recordedCardioSeconds(r) / 60, 0),
        repeated: ids.length - routineDays.length,
        days: incl.last.days,
      })
    } else {
      setSummary(null)
    }
    if (!cur && !touched.current) {
      const next = nextPendingDay(base.lastDay, new Set(Object.keys(base.current.days).map(Number)), routineDays.length || 5)
      setDayId(routineDays.find((d) => d.weekday === next)?.id ?? routineDays.find(d=>!(d.weekday in base.current.days))?.id ?? routineDays[0]?.id ?? null)
    }
    if (cur) {
      if (cur.status === 'in_progress' || !touched.current) setDayId((d) => sessionDayKey(cur) ?? d)
      const localBefore=pendingExerciseRows().filter(r=>r.session_id===cur.id&&!r.is_warmup)
      const { data: sets,error:setsError } = await supabase.from('sets').select('id,exercise_id').eq('session_id', cur.id).eq('done', true).eq('is_warmup', false)
      if(!latest())return
      if(!setsError&&sets) {
        const byId=new Map(sets.map(r=>[r.id,r.exercise_id]))
        for(const row of [...localBefore,...pendingExerciseRows().filter(r=>r.session_id===cur.id&&!r.is_warmup)]) {
          if(row.done)byId.set(row.id,row.exercise_id);else byId.delete(row.id)
        }
        const c:Record<string,number>={}
        for(const exerciseId of byId.values())c[exerciseId]=(c[exerciseId]??0)+1
        setDoneCount(c)
      }
      const { data: cl,error:cardioError } = await supabase.from('cardio_logs').select('minutes,protocol').eq('session_id', cur.id)
      if(!latest())return
      if(!cardioError&&cl)setCardioMin(cl.reduce((a, r) => a + Number(r.minutes), 0))
    }
    // agujetas pendientes de la última sesión de pierna terminada antes de hoy
    const legDayIds = days.filter((d) => d.name.startsWith('Pierna')).map((d) => d.id)
    if (legDayIds.length) {
      const { data: legs } = await supabase
        .from('sessions')
        .select('*,sets!inner(id)')
        .eq('status', 'done')
        .neq('source', 'app_incomplete')
        .eq('sets.done', true)
        .in('day_id', legDayIds)
        .lt('date', today)
        .order('date', { ascending: false })
        .limit(2)
      if(!latest())return
      const list = (legs ?? []) as Session[]
      const dayMs = 86400000
      const yesterdayISO = toISODate(new Date(Date.now() - dayMs))
      const threeDaysAgo = toISODate(new Date(Date.now() - 3 * dayMs))
      setLegCtx({
        yesterday: list.some((x) => x.date === yesterdayISO),
        soreness: list.find((x) => x.soreness != null && x.date >= threeDaysAgo)?.soreness ?? null,
      })
      setPendingSoreness(list.find((x) => x.soreness == null && x.status === 'done') ?? null)
      setLastSoreness(list.find((x) => x.soreness != null)?.soreness ?? null)
    }
    if(latest())setRefreshError(false)
    } catch {if(latest())setRefreshError(true)} finally {if(latest())setLoading(false)}
  }, [today, days, exercises])

  useEffect(() => {
    void refresh()
  }, [refresh, openItem, openCardio, dayId])

  const snapshot = session?.workout_plan?.version === 1 ? session.workout_plan : null
  const previous = [...closedPlans].reverse().find(p=>p.day_id===dayId)
  const variant = snapshot?.variant ?? nextVariant(previous?.workout_plan)
  const blockEpoch = closedPlans.find(p=>p.workout_plan?.trainingBlock?.epochCycle!=null)?.workout_plan?.trainingBlock?.epochCycle ?? completed
  const block = blockIndex(Math.max(0,completed-blockEpoch))
  const leg = legRoutine(day?.weekday ?? 0)
  const recoveryKey = previous?.id ?? 'first'
  const recovery = recoveryAnswer?.dayId===dayId && recoveryAnswer.previousId===recoveryKey ? recoveryAnswer.value : 'unknown'
  const legReduced = leg && (recovery==='not-good' || (recovery!=='good' && legCtx.soreness!=null && legCtx.soreness>=7))
  const legStage = previousLegStage(previous,recovery,block)
  const visibleWeek = snapshot?.week ?? week
  const eligible = items.filter(i => i.day_id === dayId && i.start_week <= visibleWeek)
  const swaps = useMemo(()=>swapPreferences([...savedSwapPlans,snapshot],regularExercises),[savedSwapPlans,snapshot,regularExercises])
  const planCatalog = useMemo(()=>regularExercises.filter(ex=>!swaps.choices.has(ex.id))
    .map(ex=>swaps.preferred.has(ex.id) ? {...ex,preference:Math.max(ex.preference??0,1)} : ex),[regularExercises,swaps])
  const sourceRows = blockRows(eligible,exercises,day?.weekday ?? 0)
  const anchorRows = principalRows(sourceRows,exercises,day?.weekday ?? 0)
  const anchorIds = new Set(anchorRows.map(r=>r.id))
  const rotationRows = keepPrincipalRows(applySwapPreferences(sourceRows,swaps,planCatalog), anchorRows,previous?.workout_plan,planCatalog,block)
  const rotated = fullVariant(rotationRows, planCatalog, variant, swaps.preferred, anchorIds, leg)
  const chosenPlan = applySwapPreferences(rotated.items,swaps,planCatalog)
  const visibleExerciseIds = new Set(eligible.map(i => i.exercise_id))
  const futureIds = new Set(items.filter(i => i.day_id === dayId && i.start_week > visibleWeek && !visibleExerciseIds.has(i.exercise_id)).map(i => i.exercise_id))
  const autoCatalog = planCatalog.filter(ex=>inRotationPool(ex,cycleCapped))
  const wristToAdd = snapshot && session?.status === 'in_progress' && !snapshot.special && !snapshot.freeStyle ? wristSupplement(snapshot.items,exercises,autoCatalog,variant,futureIds) : []
  const cappedPlan = leg ? legPrescription(chosenPlan.filter(r=>autoCatalog.some(ex=>ex.id===r.exercise_id)), sourceRows, exercises, day?.weekday ?? 0, legStage) : replaceCappedStrength(chosenPlan.filter(r=>!anchorIds.has(r.id) || autoCatalog.some(ex=>ex.id===r.exercise_id)),planCatalog,cycleCapped,futureIds)
  const withCore = variedCore(cappedPlan,rotationRows,autoCatalog,variant,recentCore,swaps.explicitRank)
  const optionalCore = includeCore ? withCore.filter(r=>exById.get(r.exercise_id)?.muscle_primary==='Abdomen').map(r=>({...r,manuallyAdded:true,optionalCore:true})) : []
  const strengthPlan = cappedPlan.filter(r=>exById.get(r.exercise_id)?.muscle_primary!=='Abdomen')
  const slots = session ? null : leg ? {base:[...strengthPlan,...optionalCore], extras:[], fallback:[], focusIds:[]} : durationSlots([...strengthPlan,...optionalCore], rotationRows.filter(r=>exById.get(r.exercise_id)?.muscle_primary!=='Abdomen'), autoCatalog, day?.weekday ?? 0, variant, futureIds)
  const dayItems = snapshot ? ordinaryItems(snapshot.items,snapshot.guidedCore) : (slots ? [...orderWorkout(slots.base, exById), ...slots.extras] : itemsForBlock(eligible, exercises, blockFor(week)).sort((a,b)=>a.position-b.position))
  const extraIds = new Set(slots?.extras.map(i => i.id))
  const focusMinimum = Object.fromEntries([...(slots?.focusIds ?? []),...(slots?.base ?? []).filter(i=>anchorIds.has(i.id)).map(i=>i.id)].map(id => [id, 1]))
  const principalKey = (snapshot ? Object.values(snapshot.trainingBlock?.anchors ?? {}).filter(id=>snapshot.items.some(r=>r.exercise_id===id && r.sets>0)) : (slots?.base ?? []).filter(r=>anchorIds.has(r.id)).map(r=>r.exercise_id)).join(',')
  useEffect(()=>{
    let live=true
    setPrincipalPast({})
    if(principalKey) void Promise.all(principalKey.split(',').map(async id=>[id,(await loadPast(id,session?.id).catch(()=>[]))[0] ?? null] as const)).then(entries=>{if(live)setPrincipalPast(Object.fromEntries(entries))})
    return ()=>{live=false}
  },[principalKey,session?.id])

  const dayExerciseKey = [...new Set([...dayItems.map(i=>i.exercise_id), ...exercises.filter(e=>e.muscle_primary==='Abdomen').map(e=>e.id)])].join(',')
  const sessionId = session?.id ?? null
  useEffect(() => {
    setDeferred(sessionId ? readDeferred(sessionId) : [])
    if (!sessionId) return
    setTick(Date.now())
    const timer = window.setInterval(() => setTick(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [sessionId])
  function updateDeferred(id: string, value: string[]) { setDeferred(value); writeDeferred(id, value) }

  // ejercicios que incomodaron la última vez que se hicieron (y no se han vuelto a hacer sin marca)
  useEffect(() => {
    let live = true
    setCoreEligible(null)
    const ids = dayExerciseKey ? dayExerciseKey.split(',') : []
    if (ids.length === 0) {
      setFlags({})
      return
    }
    void (async () => {
      const [notes, sets] = await Promise.all([
        supabase.from('session_exercise_notes').select('exercise_id,session_id,uncomfortable,discomfort_reason,sessions!inner(date)').in('exercise_id', ids),
        supabase.from('sets').select('exercise_id,session_id,sessions!inner(date)').in('exercise_id', ids).eq('done', true),
      ])
      if(!live || notes.error || sets.error) return
      const dateOf = (r: { sessions: unknown }) => {
        const s = r.sessions as { date: string } | { date: string }[]
        return Array.isArray(s) ? s[0].date : s.date
      }
      const lastTrained = new Map<string, string>()
      for (const r of (sets.data ?? []) as unknown as { exercise_id: string; session_id: string; sessions: unknown }[]) {
        if (r.session_id === sessionId) continue
        const d = dateOf(r)
        if (d > (lastTrained.get(r.exercise_id) ?? '')) lastTrained.set(r.exercise_id, d)
      }
      const out: Record<string, Flag> = {}
      for (const r of (notes.data ?? []) as unknown as { exercise_id: string; session_id: string; uncomfortable: boolean; discomfort_reason: string | null; sessions: unknown }[]) {
        if (!r.uncomfortable || r.session_id === sessionId) continue
        const d = dateOf(r)
        if (d >= (lastTrained.get(r.exercise_id) ?? '') && d >= (out[r.exercise_id]?.date ?? '')) out[r.exercise_id] = { reason: r.discomfort_reason, date: d }
      }
      setFlags(out)
      setCoreEligible(sessionId)
    })()
    return ()=>{live=false}
  }, [dayExerciseKey, sessionId, openItem])

  function chooseRoutine(id: string | null) {
    if (rawSession?.status === 'in_progress') return
    touched.current = true
    setDayId(id)
    controls.current?.close()
  }

  function showPanel(panel: 'routine' | 'prepare') {
    setStartError('')
    setTodayPanel(panel)
    controls.current?.showModal()
  }

  const starting = useRef(false)
  async function startSmith() {
    if (refreshError || starting.current || rawSession?.status === 'in_progress') return
    const releaseUpdate = holdWorkoutUpdate()
    starting.current=true
    setStartingSession(true)
    setStartError('')
    try {
      const current=await supabase.from('sessions').select('id').eq('date',today).eq('status','in_progress').limit(1)
      if(current.error) throw current.error
      if(current.data?.length) { await refresh(); controls.current?.close(); return }
      const {data:auth,error:authError}=await supabase.auth.getSession()
      if(authError || !auth.session) throw new Error('No hay sesión iniciada')
      const id=await smithSessionId(auth.session.user.id,today)
      const prior=await supabase.from('sessions').select('id,status').eq('id',id).maybeSingle()
      if(prior.error) throw prior.error
      if(prior.data) { setStartError('Hoy ya tienes una sesión Solo Smith guardada.'); return }
      const missing=smithCatalogMissing(exercises)
      if(missing.length) {
        const created=await supabase.from('exercises').upsert(missing,{onConflict:'user_id,name',ignoreDuplicates:true})
        if(created.error) throw created.error
      }
      const {data:catalog,error:catalogError}=await supabase.from('exercises').select('*').in('name',smithPreview.map(x=>x.name))
      if(catalogError) throw catalogError
      const planItems=smithItems(catalog as Exercise[])
      if(!smithReady(planItems)) { setStartError('Falta una variante principal de Smith o la tienes excluida. No se inició la sesión.'); return }
      const workout_plan:SavedWorkout={version:1,special:'smith',variant:calendarVariant(today),items:planItems,
        maxMinutes:null,targetMinutes:50,countsForCycle:false,cardioMinutes:0,cardioOptional:true,restSeconds:120,week}
      const {data,error}=await supabase.from('sessions').insert({id,date:today,workout_plan}).select('*').single()
      if(error?.code==='23505') { await reload(); await refresh(); controls.current?.close(); return }
      if(error||!data) throw error ?? new Error('No se guardó')
      await reload()
      touched.current=true
      setDayId(SMITH_DAY.id)
      setDoneCount({})
      setCardioMin(0)
      setSession(data as Session)
      controls.current?.close()
    } catch { setStartError('No se pudo iniciar Solo Smith. Inténtalo otra vez.') }
    finally { starting.current=false;setStartingSession(false);releaseUpdate() }
  }

  async function start() {
    if (today!==toISODate(new Date())) return
    if (refreshError || !dayId || rawSession?.status==='in_progress' || starting.current || !readyStrength) return
    const releaseUpdate = holdWorkoutUpdate()
    starting.current = true
    setStartingSession(true)
    setStartError('')
    try {
      const workout_plan: SavedWorkout = { version: 1, variant, trainingBlock:{index:block,epochCycle:blockEpoch,anchors:Object.fromEntries(rotationRows.filter(i=>anchorIds.has(i.id)).map(i=>[i.id,i.exercise_id])),...(leg ? {legStage,recovery} : {})}, items: activeItems.map(i => {
        const rx = rxFor(i, exById.get(i.exercise_id)!)
        return { ...i, sets:rx.sets, rep_min:rx.repMin, rep_max:rx.repMax, rir_target:rx.rirTarget }
      }), maxMinutes:null, targetMinutes:budget, cardioMinutes:timePlan.cardio, cardioOptional:cardio?.optional ?? true, restSeconds:settings.rest_seconds, week, preparation, guidedCoreEnabled:true, ...(plannedPair ? { superset:plannedPair } : {}) }
      const { data, error } = await supabase.from('sessions').insert({ date: today, day_id: dayId, workout_plan }).select('*').single()
      if (error?.code === '23505') {
        await refresh()
        controls.current?.close()
      } else if (data) {
        if (preparation) advanceWarmupRotation(dayId, preparation.rotationIndex)
        setRecoveryAnswer(null)
        setIncludeCore(false)
        setDoneCount({})
        setCardioMin(0)
        setSession(data as Session)
        controls.current?.close()
      } else setStartError('No se pudo iniciar la sesión. Inténtalo otra vez.')
    } catch {
      setStartError('No se pudo iniciar la sesión. Inténtalo otra vez.')
    } finally {
      starting.current = false
      setStartingSession(false)
      releaseUpdate()
    }
  }

  async function finish() {
    if (!session || recoveringClose || finalizing.current) return
    finalizing.current = true
    const releaseUpdate = holdWorkoutUpdate()
    setCloseError('')
    setRecoveringClose(true)
    try {
      if (!await syncExerciseWritesBeforeClose(session.id)) {
        setCloseError('Aún hay series por guardar. Revisa la conexión y vuelve a intentar el cierre.')
        setConfirmFinish(true)
        return
      }
      const confirmed = await supabase.from('sets').select('exercise_id').eq('session_id', session.id).eq('done', true).eq('is_warmup', false)
      if (confirmed.error) {
        setCloseError('No se pudieron comprobar las series guardadas. Inténtalo otra vez.')
        setConfirmFinish(true)
        return
      }
      const completed: Record<string, number> = {}
      for (const row of confirmed.data ?? []) completed[row.exercise_id] = (completed[row.exercise_id] ?? 0) + 1
      setDoneCount(completed)
      const plan = session.workout_plan
      const hasWork = (confirmed.data?.length ?? 0) > 0
      const qualifies = sessionCoverage(ordinaryItems(plan?.items ?? [],plan?.guidedCore), completed).qualifies
      const patch = {
        status: hasWork || !plan ? 'done' : 'incomplete',
        ended_at: new Date().toISOString(),
        ...(plan ? { workout_plan: { ...plan, countsForCycle: plan.special !== 'smith' && qualifies } } : {}),
      }
      let result = await supabase.from('sessions').update(patch).eq('id', session.id).eq('status', 'in_progress').select('id')
      if (!hasWork && result.error?.code === '23514') {
        result = await supabase.from('sessions').update({ ...patch, status: 'done', source: 'app_incomplete' })
          .eq('id', session.id).eq('status', 'in_progress').select('id')
      }
      if (result.error || result.data?.length !== 1) {
        setCloseError('No se pudo cerrar el entreno. Inténtalo otra vez.')
        setConfirmFinish(true)
        return
      }
      setConfirmFinish(false)
      clearRest()
      await refresh()
    } catch {
      setCloseError('No se pudo cerrar el entreno. Inténtalo otra vez.')
      setConfirmFinish(true)
    } finally { finalizing.current = false; setRecoveringClose(false); releaseUpdate() }
  }

  async function recoverIncomplete() {
    const target = rawSession
    const plan = target?.workout_plan
    if (!target || !target.day_id || !plan || plan.freeStyle || !incompleteSession || !savedCoverage.qualifies || recoveringClose) return
    setCloseError('')
    setRecoveringClose(true)
    try {
      const existing = await supabase.from('sessions').select('id').eq('date', target.date)
        .eq('day_id', target.day_id).eq('status', 'done').eq('source', 'app').neq('id', target.id).limit(1)
      if (existing.error || (existing.data ?? []).length > 0) {
        setCloseError('No se pudo verificar que no haya otra sesión cerrada. No se modificó el historial.')
        return
      }
      const result = await supabase.from('sessions').update({
        status: 'done', source: 'app', workout_plan: { ...plan, countsForCycle: true },
      }).eq('id', target.id).eq('date', target.date).eq('day_id', target.day_id)
        .eq('status', target.status).eq('source', target.source).select('id')
      if (result.error || result.data?.length !== 1) {
        setCloseError('No se pudo recuperar el entreno. No se añadieron datos.')
        return
      }
      await refresh()
    } finally { setRecoveringClose(false) }
  }

  async function finishPast(id: string): Promise<string | null> {
    const target = unclosed.find((s) => s.id === id)
    if (!target) return 'Esta sesión ya no aparece como pendiente.'
    const existing = await supabase.from('sessions').select('id')
      .eq('date', target.date).eq('day_id', target.dayId).eq('source', 'app').eq('status', 'done').limit(1)
    if (existing.error || (existing.data ?? []).length > 0) {
      return 'No se pudo confirmar que siga pendiente. No se cambió la sesión.'
    }
    const result = await supabase.from('sessions').update({ status: 'done', ended_at: new Date().toISOString() })
      .eq('id', target.id).eq('date', target.date).eq('day_id', target.dayId)
      .eq('source', 'app').eq('status', 'in_progress').select('id')
    if (result.error || result.data?.length !== 1) return 'No se pudo cerrar la sesión. Inténtalo otra vez.'
    setUnclosed((previous) => previous.filter((s) => s.id !== target.id))
    void refresh()
    return null
  }

  async function reopen() {
    if (!session || rawSession?.status === 'in_progress' || reopenSaving.current) return
    reopenSaving.current=true;setReopenBusy(true);setReopenError('')
    const releaseUpdate = holdWorkoutUpdate()
    try {
      if(session.workout_plan?.special==='smith') {
        const existing=await supabase.from('sessions').select('id').eq('date',today).eq('status','in_progress').limit(1)
        if(existing.error || existing.data?.length) { setReopenError('No se pudo reabrir la sesión. Termina primero cualquier otra sesión activa y vuelve a intentarlo.');return }
      }
      const result=await supabase.from('sessions').update({ status: 'in_progress', ended_at: null }).eq('id', session.id).eq('status','done').select('id').maybeSingle()
      if(result.error||!result.data){setReopenError('No se pudo confirmar la reapertura. Comprueba la conexión e inténtalo de nuevo.');return}
      await refresh()
    } catch {setReopenError('No se pudo confirmar la reapertura. Comprueba la conexión e inténtalo de nuevo.')} finally { releaseUpdate();reopenSaving.current=false;setReopenBusy(false) }
  }

  async function saveSoreness(v: number) {
    if (!pendingSoreness || sorenessSaving.current) return
    sorenessSaving.current=true;setSorenessBusy(true);setSorenessError('')
    try {
      const target=pendingSoreness.id
      const result=await supabase.from('sessions').update({ soreness: v }).eq('id', target).eq('status','done').select('id').maybeSingle()
      if(result.error||!result.data){setSorenessError('No se pudo guardar tu respuesta. Vuelve a elegirla cuando tengas conexión.');return}
      setLastSoreness(v)
      setPendingSoreness(current=>current?.id===target?null:current)
    } catch {setSorenessError('No se pudo guardar tu respuesta. Vuelve a elegirla cuando tengas conexión.')} finally {sorenessSaving.current=false;setSorenessBusy(false)}
  }

  function dismissSummary() {
    if (!session) return
    try {
      localStorage.setItem(ACK_KEY, session.id)
    } catch {
      /* sin almacenamiento: reaparecerá al recargar */
    }
    setAck(session.id)
  }

  async function completeWristToday() {
    if (!session || session.status !== 'in_progress' || !snapshot || !dayId || adding.current) return
    adding.current=true
    setAddBusy(true)
    setWristError('')
    try {
      const current = await supabase.from('sessions').select('workout_plan').eq('id',session.id)
        .eq('status','in_progress').maybeSingle()
      if (current.error || current.data?.workout_plan?.version !== 1) throw new Error('Sesión no disponible')
      const plan = current.data.workout_plan as SavedWorkout
      const amended = completeSavedWrist(plan,exercises,autoCatalog,dayId,futureIds)
      if (!amended) { await refresh(); return }
      const result = await supabase.from('sessions').update({workout_plan:amended})
        .eq('id',session.id).eq('status','in_progress').eq('workout_plan',JSON.stringify(plan)).select('id')
      if (result.error || result.data?.length !== 1) throw new Error('No se guardó')
      setSession(previous=>previous?.id===session.id ? {...previous,workout_plan:amended} : previous)
    } catch { setWristError('No se completó el bloque. Vuelve a Hoy e inténtalo de nuevo.') }
    finally { adding.current=false; setAddBusy(false) }
  }

  async function saveAdditionalExercise() {
    if (!session || session.status !== 'in_progress' || !snapshot || adding.current) return
    const sets = Number(addSets)
    if (!dayId || !Number.isInteger(sets) || sets < 1 || sets > 10) return
    const existing = exById.get(addId)
    if (!existing && !manualExerciseOptions(snapshot,exercises,addQuery).some(option => option.key === addId)) return
    adding.current=true
    setAddBusy(true)
    setAddError('')
    try {
      // Read the latest state so refreshes or edits on another device are not lost.
      const current = await supabase.from('sessions').select('workout_plan').eq('id',session.id)
        .eq('status','in_progress').maybeSingle()
      if (current.error || current.data?.workout_plan?.version !== 1) {
        setAddError('La sesión ya no está disponible para añadir ejercicios.')
        return
      }
      const plan = current.data.workout_plan as SavedWorkout
      const manual = manualExerciseOptions(plan,exercises,addQuery).find(option => option.key === addId)
      let exercise = manual?.exercise ?? existing
      if (!exercise && manual) {
        const created = await supabase.from('exercises').upsert(manual.seed,{
          onConflict:'user_id,name',ignoreDuplicates:true,
        }).select('*').maybeSingle()
        if (created.error) throw created.error
        if (created.data) exercise = created.data as Exercise
        else {
          const picked = await supabase.from('exercises').select('*').eq('name',manual.seed.name).maybeSingle()
          if (picked.error) throw picked.error
          if (picked.data) exercise = picked.data as Exercise
        }
      }
      const amended = exercise && addSessionExercise(plan,exercise,dayId,sets)
      if (!amended) {
        setAddError('No se pudo añadir: comprueba las series y que el ejercicio no esté ya en la sesión.')
        return
      }
      const result = await supabase.from('sessions').update({workout_plan:amended})
        .eq('id',session.id).eq('status','in_progress')
        .eq('workout_plan', JSON.stringify(plan)).select('id')
      if (result.error || result.data?.length !== 1) {
        setAddError('No se guardó. Si cambiaste la sesión en otro dispositivo, vuelve a Hoy e inténtalo otra vez.')
        return
      }
      const added = amended.items.at(-1)!
      setSession(previous=>previous?.id===session.id ? {...previous,workout_plan:amended} : previous)
      if (!exById.has(added.exercise_id)) await reload()
      addDialog.current?.close()
      setOpenItem(added)
      window.scrollTo({top:0})
    } catch {
      setAddError('No se guardó. Comprueba la conexión e inténtalo otra vez.')
    } finally { adding.current=false;setAddBusy(false) }
  }

  async function swapSeatedCalf(item:RoutineItem, seed:Omit<Exercise,'id'>=SEATED_CALF_SEED) {
    if(!session || session.status!=='in_progress' || !snapshot || adding.current || exById.get(item.exercise_id)?.muscle_primary!==seed.muscle_primary)return
    adding.current=true;setAddBusy(true);setAddError('')
    try {
      const current=await supabase.from('sessions').select('workout_plan').eq('id',session.id).eq('status','in_progress').maybeSingle()
      const plan=current.data?.workout_plan as SavedWorkout|undefined
      if(current.error || !plan || plan.version!==1 || !plan.items.some(i=>i.id===item.id&&i.exercise_id===item.exercise_id))throw Error('Sesión modificada')
      const count=await supabase.from('sets').select('id',{head:true,count:'exact'}).eq('session_id',session.id).eq('exercise_id',item.exercise_id).eq('done',true)
      if(count.error || count.count!==0)throw Error('Hay series registradas')
      let alternative=exercises.find(e=>e.name===seed.name)
      if(!alternative){
        const created=await supabase.from('exercises').upsert(seed,{onConflict:'user_id,name',ignoreDuplicates:true}).select('*').maybeSingle()
        if(created.error)throw created.error
        alternative=created.data as Exercise|undefined
        if(!alternative){const picked=await supabase.from('exercises').select('*').eq('name',seed.name).maybeSingle();if(picked.error)throw picked.error;alternative=picked.data as Exercise|undefined}
      }
      if(!alternative || alternative.muscle_primary!==seed.muscle_primary || alternative.load_type!==seed.load_type)throw Error('Sin variante')
      const amended=seed.name===ROMAN_CHAIR_LEGS ? amendWorkout(plan,item.id,alternative,0) : replaceUnstartedCalf(plan,item.id,alternative,0)
      if(amended && seed.name===ROMAN_CHAIR_LEGS){const original=plan.items.find(i=>i.id===item.id)!;amended.items=amended.items.map(i=>i.id===item.id?{...i,rep_min:original.rep_min,rep_max:original.rep_max}:i)}
      if(!amended)throw Error('No disponible')
      const result=await supabase.from('sessions').update({workout_plan:amended}).eq('id',session.id).eq('status','in_progress').eq('workout_plan',JSON.stringify(plan)).select('id')
      if(result.error||result.data?.length!==1)throw Error('Cambio simultáneo')
      if(!exById.has(alternative.id))await reload()
      setSession(previous=>previous?.id===session.id?{...previous,workout_plan:amended}:previous)
      await refresh()
    } catch {setAddError('No se pudo sustituir. Verifica que no haya series guardadas y vuelve a intentar.')}
    finally{adding.current=false;setAddBusy(false)}
  }

  async function replaceExercise(item: RoutineItem, replacementId: string | null, performed: number): Promise<boolean>{
    if(!session || session.status!=='in_progress')return false
    const data = await supabase.from('sets').select('id',{head:true,count:'exact'}).eq('session_id',session.id).eq('exercise_id',item.exercise_id).eq('done',true).eq('is_warmup',false)
    if(data.error || data.count!==performed)return false
    const base= snapshot ?? {version:1 as const,variant,items:activeItems.map(i=>{const rx=rxFor(i,exById.get(i.exercise_id)!);return {...i,sets:rx.sets,rep_min:rx.repMin,rep_max:rx.repMax,rir_target:rx.rirTarget}}),maxMinutes:budget,cardioMinutes:plannedCardio,cardioOptional:cardio?.optional??true,restSeconds:settings.rest_seconds,week}
    const alt=replacementId ? exById.get(replacementId) : null
    if(replacementId&&!alt)return false
    if (alt) {
      if (base.special === 'smith' && !isSmithEquipment(alt)) return false
      const original = exById.get(item.exercise_id)
      const saved = new Set(Object.keys(doneCount))
      if (performed > 0) saved.add(item.exercise_id)
      if (!original || !sessionOptions(original, exercises, base.items, false, [...saved], true, swaps.alternativesFor(original.id)).some(e => e.id === alt.id)) return false
    }
    const amended=amendWorkout(base,item.id,alt??null,performed)
    if(!amended)return false
    if(exById.get(item.exercise_id)?.muscle_primary==='Abdomen') amended.guidedCoreEnabled=false
    if(!replacementId) amended.skipped=(base.skipped??0)+1
    const update = supabase.from('sessions').update({workout_plan:amended}).eq('id',session.id).eq('status','in_progress')
    const result=await (snapshot ? update.eq('workout_plan',JSON.stringify(snapshot)) : update.is('workout_plan',null)).select('id')
    if(result.error||!result.data?.length)return false
    setSession({...session,workout_plan:amended});setOpenItem(null)
    return true
  }

  const cardioBase = day && day.id !== SMITH_DAY.id ? cardioFor(day.weekday, visibleWeek) : null
  const cardio = cardioBase && snapshot ? {...cardioBase, optional:snapshot.cardioOptional} : cardioBase
  const startedAt = session?.started_at ? Date.parse(session.started_at) : NaN
  const workoutDeadline = workoutCutoff(snapshot?.maxMinutes, snapshot?.targetMinutes, startedAt)
  const remainingMs = workoutDeadline == null ? null : Math.max(0, workoutDeadline - tick)
  const targetLeft = snapshot?.targetMinutes != null && Number.isFinite(startedAt)
    ? Math.max(0, Math.ceil((startedAt + snapshot.targetMinutes * 60000 - tick) / 60000)) : null
  const remaining = remainingMs == null ? targetLeft : Math.ceil(remainingMs / 60000)

  function baseRx(item: RoutineItem, ex: Exercise): Prescription {
    if(leg && ex.muscle_primary !== 'Abdomen') return legBlockPrescription(item,recovery,legCtx.soreness)
    const p = prescribe(item, ex.muscle_primary, week)
    if (['Cuádriceps', 'Isquiotibiales', 'Glúteos'].includes(ex.muscle_primary)) p.sets = adjustForSoreness(p.sets, lastSoreness)
    return p
  }


  const plannedCardio = snapshot?.cardioMinutes ?? (cardio ? levelMinutes(cardio.optional ? 'suave' : 'media', cardioPhase(visibleWeek).phase) : 0)
  const timeItems = dayItems.flatMap(item => {
    const ex = exById.get(item.exercise_id)
    if (!ex) return []
    const group = (ex.muscle_primary === 'Abdomen' ? 'core' : 'strength') as 'core' | 'strength'
    return [{ id:item.id, sets:snapshot ? item.sets : baseRx(item,ex).sets, group, extra:extraIds.has(item.id), restSeconds: ex.rest_seconds ?? undefined }]
  })
  const restSeconds = snapshot?.restSeconds ?? settings.rest_seconds
  const primer = dayItems.find(i => {
    const muscle = exById.get(i.exercise_id)?.muscle_primary
    return !!muscle && !['Abdomen','Antebrazo'].includes(muscle) && !extraIds.has(i.id)
  })
  const primerExercise = primer ? exById.get(primer.exercise_id) : undefined
  const warmupTurn = dayId ? Math.max(getWarmupRotation(dayId), completedByRoutine[dayId] ?? 0) : 0
  const routineGroups = dayItems.flatMap(i => {
    const muscle = exById.get(i.exercise_id)?.muscle_primary
    return muscle && !['Abdomen','Antebrazo'].includes(muscle) && !extraIds.has(i.id) ? [muscle] : []
  })
  function prepare(target: number | null): NonNullable<SavedWorkout['preparation']> {
    return {
      rotationIndex: warmupTurn,
      general: buildGeneralWarmup({targetMinutes:target, legDay:day?.name.startsWith('Pierna'), shoulderDay:/hombro|deltoide/i.test(day?.name ?? '') || /hombro|deltoide/i.test(primerExercise?.muscle_primary ?? ''), firstExerciseName:primerExercise?.name, firstMuscle:primerExercise?.muscle_primary, routineGroups, rotationIndex:warmupTurn}),
      approach: primer && primerExercise ? {itemId:primer.id, plan:strengthApproach(primerExercise, baseRx(primer,primerExercise).repMin)} : undefined,
    }
  }
  function calculateTime(target: number | null, prep: SavedWorkout['preparation'], pair?: SavedWorkout['superset'], minimumSets?: Readonly<Record<string, number>>) {
    return wholeWorkout(timeItems,target,plannedCardio,restSeconds,prep && {
      warmup:prep.general.minutes, superset:pair ?? undefined, minimumSets:{...focusMinimum,...minimumSets,...(leg && !session ? Object.fromEntries(timeItems.filter(i=>i.group==='strength').map(i=>[i.id,i.sets])) : {})},
      approach:prep.approach ? {itemId:prep.approach.itemId,seconds:prep.approach.plan.estimatedSeconds} : undefined,
    })
  }
  const basePlan = calculateTime(null, session ? snapshot?.preparation : prepare(null), snapshot?.superset)
  const durationPlans = session ? [] : WORKOUT_DURATION_OPTIONS.map(target => {
    const preparation = prepare(target)
    return { target, preparation, ...calculateTime(target,preparation) }
  })
  const suggested = suggestDuration(durationPlans, recentSessions.map(r => ({ ...r, sameRoutine:r.day_id === dayId })), basePlan.totalMin)
  const budget = manualDuration ?? suggested
  const selectedPlan = durationPlans.find(p => p.target === budget)
  const regularPlan = selectedPlan ?? basePlan
  const preparation = selectedPlan?.preparation
  const excludedPairs = new Set(Object.keys(flags))
  const orderedBase = orderWorkout(dayItems.filter(i=>!extraIds.has(i.id) && basePlan.sets[i.id] > 0),exById)
  const pairProposal = !session && (!primer || !primerExercise || baseRx(primer,primerExercise).label !== 'Descarga')
    ? suggestSuperset(orderedBase, exById, basePlan.sets, budget, excludedPairs) : undefined
  const pairedPlan = pairProposal && calculateTime(budget,preparation,pairProposal,
    Object.fromEntries(orderedBase.slice(0,3).map(i=>[i.id,regularPlan.sets[i.id] ?? 0])))
  const pairedOrder = pairedPlan ? orderWorkout(dayItems.filter(i=>pairedPlan.sets[i.id] > 0),exById) : []
  const checkedPair = pairedPlan && suggestSuperset(pairedOrder,exById,pairedPlan.sets,budget,excludedPairs)
  const candidatePair = checkedPair && checkedPair.firstId === pairProposal?.firstId && checkedPair.secondId === pairProposal?.secondId
    && pairedPlan.totalMin <= Math.max(regularPlan.totalMin,(budget??0)+2)
    && orderedBase.slice(0,3).every(i=>(pairedPlan.sets[i.id] ?? 0) >= (regularPlan.sets[i.id] ?? 0)) ? checkedPair : undefined
  const plannedPair = useSupersets ? candidatePair : undefined
  const timePlan = plannedPair && pairedPlan ? pairedPlan : regularPlan
  const livePair = session?.status === 'in_progress' ? snapshot?.superset : null
  const timeMargin = budget == null ? 0 : budget - timePlan.totalMin
  function rxFor(item: RoutineItem, ex: Exercise): Prescription {
    if (snapshot) return { sets:item.sets, repMin:item.rep_min, repMax:item.rep_max, rirTarget:item.rir_target, label:null }
    return { ...baseRx(item, ex), sets: timePlan.sets[item.id] ?? item.sets }
  }
  const includedItems = snapshot?.special==='smith' ? dayItems.filter(i=>exById.has(i.exercise_id)) : dayItems.filter(i => (timePlan.sets[i.id] ?? 0) > 0)
  const activeItems = session ? [
    ...includedItems.filter(i=>!i.manuallyAdded || exById.get(i.exercise_id)?.muscle_primary==='Abdomen'),
  ] : orderWorkout(includedItems, exById)
  if (session) {
    const addedStrength=includedItems.filter(i=>i.manuallyAdded && exById.get(i.exercise_id)?.muscle_primary!=='Abdomen')
    const coreStart=activeItems.findIndex(i=>exById.get(i.exercise_id)?.muscle_primary==='Abdomen')
    activeItems.splice(coreStart<0 ? activeItems.length : coreStart,0,...addedStrength)
  }
  const readyStrength = timeItems.some(i => i.group === 'strength' && (timePlan.sets[i.id] ?? 0) > 0)
  const skippedItems = dayItems.filter(i => !extraIds.has(i.id) && (timePlan.sets[i.id] ?? 0) === 0 )
  const totalSets = activeItems.filter(i=>exById.get(i.exercise_id)?.muscle_primary!=='Abdomen').reduce((sum,i) => sum+(timePlan.sets[i.id]??0),0)
  const coreSets = activeItems.filter(i=>exById.get(i.exercise_id)?.muscle_primary==='Abdomen').reduce((sum,i)=>sum+(timePlan.sets[i.id]??0),0)
  const completeIds = new Set(activeItems.filter(i=>(doneCount[i.exercise_id]??0)>=rxFor(i,exById.get(i.exercise_id)!).sets).map(i=>i.id))
  const deferredSet = new Set(deferred)
  const postponed = activeItems.filter(i=>deferredSet.has(i.id) && !completeIds.has(i.id))
  const firstCore = activeItems.find(i=>exById.get(i.exercise_id)?.muscle_primary==='Abdomen')?.id
  function openWorkoutItem(i: RoutineItem) {
    if ((!i.manuallyAdded || i.optionalCore) && showCoreChoice && coreMode !== 'manual' && exById.get(i.exercise_id)?.muscle_primary === 'Abdomen') {
      setOpenItem(null)
      window.requestAnimationFrame(() => document.getElementById('session-core')?.scrollIntoView({block:'start'}))
      return
    }
    if (sessionId && deferredSet.has(i.id)) updateDeferred(sessionId, deferred.filter(id=>id!==i.id))
    window.scrollTo({top:0})
    setOpenItem(i)
  }
  function setBudget(m: number | null) {
    writeBudget(m)
    setBudgetState(m)
  }

  const liveFree = rawSession?.status==='in_progress' ? rawSession.workout_plan?.freeStyle : null
  const dateLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const routineNames = Object.fromEntries([...days, ...routineDays].map((d) => [d.weekday, d.name]))

  const coverage = sessionCoverage(snapshot ? ordinaryItems(snapshot.items,snapshot.guidedCore) : activeItems.map(i => ({
    exercise_id: i.exercise_id, sets: rxFor(i, exById.get(i.exercise_id)!).sets, manuallyAdded:i.manuallyAdded,
  })), doneCount)
  const savedPlan = rawSession?.workout_plan
  const savedCoverage = sessionCoverage(ordinaryItems(savedPlan?.items ?? [],savedPlan?.guidedCore), doneCount)
  const cardioMissing = !!cardio && plannedCardio > 0 && cardioMin === 0
  const askFinish = () => {
    if (!coverage.qualifies || cardioMissing) { setCloseError(''); setConfirmFinish(true) }
    else void finish()
  }

  function openPractice() {
    if (!day || !readyStrength || starting.current || rawSession?.status === 'in_progress') return
    const strength = activeItems.flatMap(item => {
      const exercise = exById.get(item.exercise_id)
      return exercise ? [{ item, exercise, rx: rxFor(item, exercise), flag: flags[exercise.id] ?? null }] : []
    })
    setPracticePlan({name:day.name,strength,preparation,superset:plannedPair,cardio,cardioMinutes:timePlan.cardio,week:visibleWeek,restSeconds:settings.rest_seconds,date:today,legCtx})
    controls.current?.close()
    window.scrollTo({top:0})
  }

  async function separateSuperset() {
    if (!session || session.status!=='in_progress' || !snapshot?.superset || separating.current) return
    separating.current = true
    setSupersetError('')
    const amended = {...snapshot,superset:null}
    try {
      const result = await supabase.from('sessions').update({workout_plan:amended}).eq('id',session.id).eq('status','in_progress').select('id')
      if (result.error || result.data?.length !== 1) throw new Error('not saved')
      setSession(previous=>previous?.id===session.id ? {...previous,workout_plan:amended} : previous)
    } catch { setSupersetError('No se pudo separar el bloque. Inténtalo otra vez.') }
    finally { separating.current = false }
  }

  const replaceable = snapshot ? replaceableCore(snapshot,exById,doneCount) : []
  const guided = coreEligible && coreEligible===sessionId && replaceable.length && cardioMin===0
    ? guidedPhases(autoCatalog.filter(ex=>!/\bpallof\b/i.test(ex.name)),new Set(Object.keys(flags)),recentCore) : []
  const canChooseCore = replaceable.length > 0 && cardioMin === 0 && session?.status === 'in_progress' && readRun()?.sessionId !== sessionId
  const canGuide = canChooseCore && guided.length > 0
  const coreMode = coreSelection?.sessionId === sessionId ? (coreSelection?.mode ?? 'manual') : 'manual'
  // A selected mode is only a preview. Re-checking eligibility must not flash the manual rows.
  const showCoreChoice = canGuide || (canChooseCore && coreMode === 'guided' && coreEligible !== sessionId)
  const showManualCore = !showCoreChoice || coreMode === 'manual'
  function chooseCoreMode(mode: 'manual'|'guided') {
    if (!sessionId || (mode === 'guided' && !canGuide)) return
    setCoreSelection({sessionId,mode})
    setCoreRun(null)
  }

  async function saveGuided():Promise<boolean> {
    if(!canGuide || !session || !snapshot || !coreRun || coreRun.sessionId!==session.id || readRun()?.sessionId===session.id)return false
    const relevant=replaceable.map(i=>i.exercise_id)
    if(!relevant.length)return false
    const checks=await supabase.from('sets').select('id',{head:true,count:'exact'}).eq('session_id',session.id).in('exercise_id',relevant).eq('done',true)
    if(checks.error || checks.count!==0)return false
    const next={...snapshot,guidedCore:{seconds:coreRun.phases.reduce((sum,p)=>sum+p.seconds,0),moves:[...new Set(coreRun.phases.flatMap(p=>p.move?[p.move.id]:[]))],replacedItemIds:replaceable.map(i=>i.id)}}
    const result=await supabase.from('sessions').update({workout_plan:next}).eq('id',session.id)
      .eq('status','in_progress').eq('workout_plan->>guidedCoreEnabled','true').is('workout_plan->>guidedCore',null).select('id')
    if(result.error||result.data?.length!==1)return false
    setSession(previous=>previous?.id===session.id?{...previous,workout_plan:next}:previous)
    setCoreRun(null)
    return true
  }

  if(coreRun && coreRun.sessionId===sessionId && session?.status==='in_progress' && !openCardio)
    return <GuidedCore key={coreRun.sessionId} phases={coreRun.phases} onBack={()=>setCoreRun(null)} onSave={saveGuided} />

  if (practicePlan) return <RestProvider practice><WorkoutPractice plan={practicePlan} onExit={() => {setPracticePlan(null);window.scrollTo({top:0})}} /></RestProvider>

  if (openFree) return <FreeSession key={rawSession?.workout_plan?.freeStyle && rawSession.status==='in_progress' ? rawSession.id : 'prepare'} active={rawSession?.workout_plan?.freeStyle && rawSession.status==='in_progress' ? rawSession : null} date={today} week={week} onBack={()=>{setOpenFree(false);void refresh()}} onStarted={setSession} />

  if (openItem && session) {
    const ex = exById.get(openItem.exercise_id)
    if (!ex) return null
    const nextItem = nextPlanned(activeItems, completeIds, deferredSet, openItem)
    const waiting = postponed.find(i=>i.id!==openItem.id)
    const canMove = !!nextItem && canDefer(session.status === 'in_progress', doneCount[ex.id] ?? 0, true)
    const nextEx = nextItem ? exById.get(nextItem.exercise_id) : null
    const flag = flags[ex.id] ?? null
    const blockedPair = livePair && snapshot?.items.some(i=> (i.id===livePair.firstId || i.id===livePair.secondId)
      && (flags[i.exercise_id] || exById.get(i.exercise_id)?.available !== true))
    const control = supersetControl(livePair, openItem, activeItems, exById, doneCount, restSeconds,
      openWorkoutItem, () => void separateSuperset())
    return (
      <ExerciseView
        key={openItem.id + ex.id}
        exercise={ex}
        sessionId={session.id}
        rx={rxFor(snapshot?.items.find(i=>i.id===openItem.id) ?? openItem, ex)}
        curl37Active={snapshot?.curl37ExerciseId===ex.id}
        onCurl37Started={snapshot ? () => setSession({...session,workout_plan:withCurl37(snapshot,ex.id)}) : undefined}
        restSeconds={Math.max(restSeconds, ex.rest_seconds ?? 0)}
        superset={control && {...control, blocked:!!blockedPair, error:supersetError}}
        onWorkingCount={count => setDoneCount(previous => ({...previous,[ex.id]:count}))}
        remainingMinutes={remaining}
        durationIsTarget={snapshot?.targetMinutes != null}
        onDefer={canMove && !control ? () => { if (!nextItem) return; updateDeferred(session.id, [...new Set([...deferred,openItem.id])]); openWorkoutItem(nextItem) } : undefined}
        plannedExerciseIds={activeItems.map(i=>i.exercise_id)}
        exerciseNavigation={{current:openItem.id,options:activeItems.flatMap(i=>{const target=exById.get(i.exercise_id);return target?[{id:i.id,name:exerciseDisplayName(target),done:doneCount[target.id]??0,sets:rxFor(i,target).sets}]:[]}),onSelect:id=>{const target=activeItems.find(i=>i.id===id);if(!target)return;if(exById.get(target.exercise_id)?.muscle_primary==='Abdomen' && sessionId)setCoreSelection({sessionId,mode:'manual'});setOpenItem(target);window.scrollTo({top:0})}}}
        postponed={waiting ? { name:exById.has(waiting.exercise_id) ? exerciseDisplayName(exById.get(waiting.exercise_id)!) : '', onResume:()=>openWorkoutItem(waiting) } : undefined}
        warmup={!snapshot?.preparation && openItem.id===activeItems[0]?.id ? 1 : 0}
        approach={snapshot?.preparation?.approach?.itemId === openItem.id ? snapshot.preparation.approach.plan : undefined}
        onBack={() => setOpenItem(null)}
        nextName={(!nextItem?.manuallyAdded || nextItem.optionalCore) && showCoreChoice && coreMode !== 'manual' && nextEx?.muscle_primary === 'Abdomen' ? 'Core' : (nextEx ? exerciseDisplayName(nextEx) : (!waiting && cardio && cardioMin === 0 ? 'Cardio en cinta' : null))}
        onNext={() => {
          window.scrollTo({ top: 0 })
          if (nextItem) openWorkoutItem(nextItem)
          else {
            setOpenItem(null)
            if (!waiting && cardio && cardioMin === 0) setOpenCardio(true)
          }
        }}
        flag={flag}
        getAlternatives={(discomfort, performed) => {
          const recorded = new Set(Object.keys(doneCount))
          if (performed > 0) recorded.add(ex.id)
          return sessionOptions(ex, snapshot?.special==='smith' ? exercises.filter(isSmithEquipment) : regularExercises, activeItems, discomfort, [...recorded], false, swaps.alternativesFor(ex.id), true)
        }}
        allowRemoveFromSession={session.status==='in_progress'}
        onReplace={(id,performed)=>replaceExercise(openItem,id,performed)}
      />
    )
  }

  if (closedEditor) return <ClosedWorkoutEditor key={closedEditor.id} session={closedEditor}
    name={days.find(day=>day.id===closedEditor.day_id)?.name ?? 'Entrenamiento'} onBack={()=>{setClosedEditor(null);void refresh()}} />

  if (openCardio && session && cardio) {
    return <Cardio plan={cardio} sessionId={session.id} sessionDate={session.date} legCtx={legCtx} week={visibleWeek} maxMinutes={remainingMs == null ? null : Math.floor(remainingMs / 60000)} remainingPlannedMinutes={targetLeft} plannedMinutes={plannedCardio} recordedMinutes={cardioMin} workoutDeadline={workoutDeadline} workoutStarted={Number.isFinite(startedAt) ? startedAt : null} onBack={() => setOpenCardio(false)} />
  }

  if (loading) return <div className="screen"><p>Cargando…</p></div>
  if(refreshError&&!rawSession)return <div className="screen"><section className="card"><p role="alert">No se pudo verificar tu historial y sesión. No inicies otra rutina hasta recuperar la conexión.</p><button className="primary" onClick={()=>void refresh()}>Reintentar</button></section></div>

  const showSummary = !!summary && !!session && ack !== session.id
  const latestClosed=[...latestClosedByDay.values()].sort((a,b)=>compareClosedWorkout(b,a))[0]
  function showClosedWorkout(id:string | null | undefined) {
    const row=id?latestClosedByDay.get(id):undefined
    if(!row)return
    setClosedEditor(row)
    window.scrollTo({top:0})
  }


  const strengthItems = activeItems.filter(i=>exById.get(i.exercise_id)?.muscle_primary!=='Abdomen')
  const completedStrength = strengthItems.filter(i=>completeIds.has(i.id)).length
  const routineOverview = <>
      {!session && day && !liveFree && <p className="muted">Objetivo: 3 sesiones por semana. Completa las 5 rutinas a tu ritmo, en unas dos semanas. Sábado opcional.</p>}
      {principalKey && day && !liveFree && <section className="card"><h3>Principales · última vez</h3><p className="muted">Mismo ejercicio y primera serie de trabajo. Progresa solo con técnica y reserva suficientes.</p>{principalKey.split(',').map(id=>{const ex=exById.get(id),past=principalPast[id],set=past?.sets[0];return ex ? <p key={id}><strong>{exerciseDisplayName(ex)}</strong><br/>{set ? `${fmtDate(past!.date)} · ${set.load_kg==null ? 'Carga sin registro' : `${set.load_kg} ${loadUnit[ex.load_type]}${nominalSuffix(ex,set.load_kg)}`} · ${set.reps??'—'} reps${set.rir==null?' · RIR sin registrar':` · RIR ${set.rir>=3?'3+':set.rir}`}${past?.uncomfortable?' · ⚠ molestia previa':''}` : 'Sin registro comparable'}</p> : null})}</section>}
      <RoutineCycle cycle={showSummary ? week : Math.max(1, currentCycleNumber + (settings.week_offset ?? 0))}
        order={showSummary ? completedOrder : cycleOrder} counts={showSummary ? completedCounts : cycleCounts} names={routineNames} onOpen={number=>{
          const day=days.find(d=>d.weekday===number && d.is_active!==false) ?? days.find(d=>d.weekday===number)
          showClosedWorkout(day?.id)
        }} free={latestFree?.workout_plan?.freeStyle ? {style:latestFree.workout_plan.freeStyle,minutes:Math.round((latestFree.workout_plan.freeEndedElapsed??0)/60),date:latestFree.date} : undefined} />

      {latestClosed && <button className="link" type="button" onClick={()=>showClosedWorkout(latestClosed.day_id)}>
        Editar último entreno · {days.find(d=>d.id===latestClosed.day_id)?.name ?? 'Ver sesión'}
      </button>}

  </>

  return (
    <div className="screen today-screen">
      {refreshError&&<section className="card"><p role="alert">No se pudieron verificar todos los datos. Conservamos la última información disponible.</p><button className="ghost" onClick={()=>void refresh()}>Reintentar</button></section>}
      <section className={'today-hero ' + (session?.status === 'in_progress' || liveFree ? 'is-live' : '')}>
        <div className="hero-copy hoy-hero-copy">
          <span className="eyebrow"><i /> {session?.status === 'done' ? 'Entreno completado' : session ? 'Sesión en marcha' : touched.current && day ? 'Rutina elegida' : day ? 'Sugerencia de hoy' : 'Descanso'} · {dateLabel}</span>
          <h1>{liveFree ? STYLE[liveFree].name : day?.name ?? 'Día de recuperación'}</h1>
          {day && dayId!==SMITH_DAY.id && !session && !liveFree && <>
            <p className="hoy-metrics"><strong>{totalSets} series de fuerza{coreSets>0 ? ` + ${coreSets} opcionales de abdomen` : ''}</strong><strong>≈ {timePlan.totalMin} min en total</strong></p>
            {legReduced && <p className="muted">Descarga por recuperación: volumen reducido por fatiga o molestia actual.</p>}
            <p className="hoy-cardio-note">Variante {variant} (accesorios){cardio ? ` · Cardio${cardio.optional ? ' opcional' : ''}` : ''}</p>
          </>}
          {session?.status === 'in_progress' && strengthItems.length>0 && <div className="active-workout-progress">
            <div><strong>{completedStrength} de {strengthItems.length} ejercicios de fuerza</strong><span>completados</span></div>
            <progress aria-label="Ejercicios de fuerza completados" value={completedStrength} max={strengthItems.length}/>
          </div>}
          {!day && !liveFree && <p>Descansa o elige una rutina si te apetece entrenar.</p>}
          <div className="hoy-hero-actions">
            {day && dayId!==SMITH_DAY.id && !session && !liveFree && <button className="primary" onClick={() => showPanel('prepare')}>Preparar entrenamiento</button>}
            {session && <button className="primary" onClick={() => document.getElementById(session.status === 'done' ? 'completed-session' : 'training-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              {session.status === 'done' ? 'Ver resumen' : 'Continuar sesión'}
            </button>}
            {liveFree ? <button className="primary" onClick={()=>setOpenFree(true)}>Continuar sesión libre</button> : session?.status !== 'in_progress' && <button className="link" onClick={() => showPanel('routine')}>{day ? 'Elegir otra rutina' : 'Elegir una rutina'}</button>}
          </div>
        </div>
      </section>

      {!session || session.status !== 'in_progress' ? routineOverview : null}

      <dialog ref={controls} className="notification-sheet hoy-controls" aria-labelledby="hoy-panel-title"
        onCancel={(event) => { if (starting.current) event.preventDefault() }}>
        <div className="notification-handle" aria-hidden="true" />
        <div className="notification-heading">
          <h2 id="hoy-panel-title">{todayPanel === 'routine' ? '¿Qué quieres entrenar?' : todayPanel==='smith' ? 'Solo Smith' : '¿Cuánto tiempo tienes?'}</h2>
          <button type="button" className="notification-dismiss" aria-label="Cerrar panel" disabled={startingSession} onClick={() => controls.current?.close()}>×</button>
        </div>
        {todayPanel === 'routine' ? <>
          <RoutineChoices routines={routineDays} selected={dayId} lastDates={lastRoutineDates} today={today} onChoose={chooseRoutine} />
          <button type="button" className="choice" onClick={()=>{setStartError('');setTodayPanel('smith')}}><strong>Solo Smith</strong> <span className="muted">· Cuerpo completo</span></button>
          <button type="button" className="link" onClick={()=>{controls.current?.close();setOpenFree(true)}}>Sesión libre</button>
          <button type="button" className="link hoy-rest-choice" onClick={() => chooseRoutine(null)}>Elegir descanso</button>
        </> : todayPanel==='smith' ? <>
          <p>45–55 min aprox. · En lugar de tu rutina de hoy. Queda en el historial sin avanzar el ciclo habitual.</p>
          <ul>{smithPreview.map(x=><li key={x.name}>{x.name} · {x.sets}×{x.min}–{x.max}</li>)}</ul>
          <p className="muted">Calienta y prueba primero con la barra sin discos. Ajusta los topes y deja unas 3 repeticiones en reserva. Los accesorios que tengas excluidos no se añaden.</p>
          {startError && <p className="err" role="alert">{startError}</p>}
          <button className="primary" disabled={startingSession} onClick={()=>void startSmith()}>{startingSession?'Iniciando…':'Empezar Solo Smith'}</button>
          <button className="link" disabled={startingSession} onClick={()=>setTodayPanel('routine')}>Volver a rutinas</button>
        </> : <>

          {leg && <fieldset><legend>{previous ? `¿Te recuperaste bien de tu última ${day?.name}?` : '¿Cómo están tus piernas hoy?'}</legend>{([['good','Sí, recuperado y sin molestias'],['not-good','No, hay molestias o fatiga'],['unknown','No estoy seguro, mantener el volumen']] as const).map(([v,label])=><button type="button" className={'levelchip '+(recovery===v?'on':'')} aria-pressed={recovery===v} key={v} onClick={()=>dayId && setRecoveryAnswer({dayId,previousId:recoveryKey,value:v})}>{label}</button>)}</fieldset>}
          {leg && <p className={legReduced?'warn':'muted'}><strong>{totalSets} series de fuerza.</strong> {legReduced ? 'Descarga por recuperación: se reduce el volumen por molestias o fatiga. Si hay dolor agudo, no fuerces.' : 'La duración no recorta el bloque de pierna; si falta tiempo, prioriza la fuerza y reduce lo opcional.'}</p>}
          <label><input type="checkbox" checked={includeCore} onChange={e=>setIncludeCore(e.target.checked)} /> Añadir abdomen opcional al final</label>
          <p className="muted">Duración objetivo de la sesión</p>
          <div className="timechips" aria-label="Duración objetivo">
            <button type="button" className={'levelchip ' + (manualDuration == null ? 'on' : '')} aria-pressed={manualDuration == null} disabled={startingSession || suggested == null} onClick={() => setBudget(null)}>Sugerido{suggested != null ? ` · ${suggested} min` : ''}</button>
            {WORKOUT_DURATION_OPTIONS.map((m) => <button key={m} type="button" className={'levelchip ' + (manualDuration === m ? 'on' : '')} aria-pressed={manualDuration === m} disabled={startingSession} onClick={() => setBudget(m)}>{m} min</button>)}
          </div>
          {candidatePair && <div className="superset-option">
            <label><input type="checkbox" checked={useSupersets} disabled={startingSession} onChange={event=>setUseSupersets(event.target.checked)} /> Ahorrar tiempo con una superserie</label>
            <small>{[candidatePair.firstId,candidatePair.secondId].map(id=>{const ex=exById.get(dayItems.find(i=>i.id===id)!.exercise_id);return ex?exerciseDisplayName(ex):''}).join(' + ')} · Descansa después de los dos.</small>
          </div>}
          <div className="notification-actions" aria-live="polite">
            <dl className="whole-time"><dt>Calentamiento</dt><dd>{timePlan.warmup} min</dd><dt>Fuerza · con descansos</dt><dd>{timePlan.strength} min</dd>{timePlan.core > 0 && <><dt>Core</dt><dd>{timePlan.core} min</dd></>}{cardio && <><dt>Cardio · al final</dt><dd>{timePlan.cardio} min</dd><dt>Cambio a cardio</dt><dd>{timePlan.transition} min</dd></>}<dt><strong>Total estimado</strong></dt><dd><strong>{timePlan.totalMin} min</strong></dd></dl>
            {preparation?.approach && <p className="muted">Las series de calentamiento específicas y sus descansos ya están incluidos en fuerza.</p>}
            {timeMargin > 4 && <p className="muted">El plan queda {timeMargin} min por debajo del objetivo con los ejercicios y el cardio disponibles.</p>}
            {timePlan.overBudget && timeMargin < -4 && <p className="muted">El plan mínimo supera el objetivo en {-timeMargin} min. {leg ? 'No se han quitado series de pierna ni acortado descansos.' : ''}</p>}
            {!readyStrength && <p className="muted">{cycleCapped.size ? 'No hay una combinación de fuerza disponible sin repetir movimientos más de tres veces en este ciclo.' : 'No hay ejercicios de fuerza disponibles para esta rutina.'}</p>}
            {!!slots?.fallback.length && <p className="muted">Sin variantes de fuerza disponibles: se conserva la rutina base.</p>}
            {!slots?.fallback.length && rotated.unavailable.length > 0 && <p className="muted">Sin variante disponible: {rotated.unavailable.join(', ')}.</p>}
            {skippedItems.length > 0 && <p className="muted">Se omite por tiempo: {skippedItems.flatMap(item=>{const ex=exById.get(item.exercise_id);return ex?[exerciseDisplayName(ex)]:[]}).join(', ')}.</p>}
            {startError && <p className="err" role="alert">{startError}</p>}
            <button type="button" className="primary" disabled={!day || !readyStrength || startingSession} onClick={() => void start()}>
              {startingSession ? 'Iniciando…' : day && cycleOrder.includes(day.weekday) ? 'Repetir rutina' : 'Empezar sesión'}
            </button>
            <button type="button" className="link practice-entry" disabled={!day || !readyStrength || startingSession || rawSession?.status === 'in_progress'} onClick={openPractice}>▷ Probar sin guardar</button>
          </div>
        </>}
      </dialog>

      {notificationTarget && <WorkoutNotifications mount={notificationTarget}
        sessions={unclosed.map((s) => ({ ...s, name: days.find((d) => d.id === s.dayId)?.name ?? 'Entrenamiento' }))}
        exercises={exercises}
        onFinish={finishPast}
      />}

      {showSummary && summary && (
        <section className="card last">
          <h3>🎉 Ciclo {week} completado</h3>
          <p>{summary.sessions} sesiones · {summary.sets} series · {cardioDurationLabel(summary.cardioMin * 60)} de cardio</p>
          {summary.repeated > 0 && <p className="muted">{summary.repeated} {summary.repeated===1?"sesión repetida":"sesiones repetidas"} de una rutina ya completada.</p>}
          <p className="muted">
            La próxima vez que entrenes empezarás el ciclo {week + 1}.
          </p>
          <button className="primary" onClick={dismissSummary}>Entendido, empezar ciclo nuevo</button>
        </section>
      )}

      {incompleteSession && (
        <section className="card warn">
          <h3>Sesión incompleta guardada</h3>
          <p>{doneTotal} {doneTotal === 1 ? 'serie guardada' : 'series guardadas'}. Aún no cuenta para Constancia.</p>
          {savedPlan?.special!=='smith' && savedCoverage.qualifies && <button className="primary" disabled={recoveringClose} onClick={() => void recoverIncomplete()}>
            {cardioMin > 0 ? 'Contar esta sesión' : 'Contar sin cardio'}
          </button>}
          {closeError && <p role="alert">{closeError}</p>}
        </section>
      )}

      {session?.status === 'done' && (
        <section className="card workout-complete" id="completed-session" role="status" aria-live="polite">
          <div className="workout-complete-mark" aria-hidden="true">✓</div>
          <div className="workout-complete-copy">
            <h3>Resumen de la sesión</h3>
            {snapshot?.guidedCore&&<p>Core guiado · {cardioDurationLabel(snapshot.guidedCore.seconds)}</p>}
            <WorkoutReview sessionId={session.id} sessionDate={session.date} exercises={exercises} exerciseOrder={activeItems.map((item) => item.exercise_id)} cardioMin={cardioMin} />
            <p className="muted">Tu entrenamiento está guardado. Reabre la sesión solo si quieres revisar o editar los ejercicios.</p>
            {reopenError&&<p role="alert" className="err">{reopenError}</p>}<button className="primary" disabled={reopenBusy} onClick={reopen}>{reopenBusy?"Reabriendo…":"Reabrir entrenamiento"}</button>
          </div>
        </section>
      )}

      {pendingSoreness && !!day?.name.startsWith('Pierna') && (
        <section className="card warn">
          <h3>¿Cuánto te duelen las piernas?</h3>
          <p className="muted">Después de la sesión del {fmtDate(pendingSoreness.date)}. Valora las agujetas, no tu rendimiento.</p>{sorenessBusy&&<p role="status">Guardando respuesta…</p>}{sorenessError&&<p role="alert" className="err">{sorenessError}</p>}
          {SORENESS_LEVELS.map((l) => (
            <button key={l.value} className="choice" disabled={sorenessBusy} onClick={() => saveSoreness(l.value)}>
              <strong>{l.label}</strong> <span className="muted">· {l.hint}</span>
            </button>
          ))}
        </section>
      )}

      {day && session?.status === 'in_progress' && (
        <section id="training-plan" className="hoy-active-session" aria-label="Ejercicios en curso">
          <div className="active-session-heading"><h2>Tu entrenamiento</h2><span className="muted">Toca un ejercicio para registrar tus series.</span></div>
          <ManualRestControl seconds={restSeconds} />
          {snapshot?.preparation && <WarmupCard plan={snapshot.preparation.general} />}
          {snapshot?.guidedCore&&<p className="card" role="status">✓ Core guiado · {cardioDurationLabel(snapshot.guidedCore.seconds)}</p>}
          {activeItems.map((item) => {
            const ex = exById.get(item.exercise_id)
            if (!ex) return null
            const rx = rxFor(item, ex)
            const done = doneCount[ex.id] ?? 0
            return (
              <Fragment key={item.id}>
                {item.id === firstCore && <div id="session-core">
                  <div className="new-core-heading"><h3>Core</h3>{showManualCore && <span>{timePlan.core} min estimados</span>}</div>
                  {showCoreChoice && <>
                    <button type="button" className="ghost" disabled={coreMode === 'manual' && !canGuide}
                      onClick={() => chooseCoreMode(coreMode === 'guided' ? 'manual' : 'guided')}>
                      {coreMode === 'guided' ? 'Volver a las series' : 'Cambiar a core guiado'}
                    </button>
                    {coreMode === 'guided' && <button type="button" className="exrow guided-core-entry" disabled={!canGuide} onClick={() => {setCoreRun({sessionId:session.id,phases:guided});window.scrollTo({top:0})}}>
                      <span><strong>Ver bloque guiado</strong><small>{canGuide ? cardioDurationLabel(guided.reduce((sum, phase) => sum + phase.seconds, 0)) : 'Comprobando disponibilidad…'} · Temporizador y música opcional</small></span><span className="count">›</span>
                    </button>}
                  </>}
                </div>}
                {((item.manuallyAdded && !item.optionalCore) || ex.muscle_primary !== 'Abdomen' || showManualCore) && <button className={`exrow ${done >= rx.sets ? 'finished' : ''}`} onClick={() => openWorkoutItem(item)}>
                <span>
                  <strong>{exerciseDisplayName(ex)}</strong>
                  <small>
                    {snapshot?.curl37ExerciseId===ex.id ? '3/7 · 10 miniseries' : <>{isometricCore(ex.name) ? `${rx.sets} series · tiempo según historial` : `${rx.sets} × ${rx.repMin}-${rx.repMax} · RIR ${rx.rirTarget}`}</>}{coreLabel(ex) ? ` · ${coreLabel(ex)}` : ''}
                    {item.manuallyAdded ? ' · Añadido hoy' : ''}{rx.label ? ` · ${rx.label}` : ''}{livePair?.firstId===item.id ? ' · Superserie A' : livePair?.secondId===item.id ? ' · Superserie B' : ''}
                    {!ex.available ? ' · no disponible' : ''}
                    {flags[ex.id] ? ' · Molestia previa' : ''}{deferredSet.has(item.id) ? ' · Pendiente' : ''}
                  </small>
                </span>
                <span className={"exercise-progress-count"+(done>=rx.sets?" completed":"")}><strong>{done}/{rx.sets}</strong><small>{done>=rx.sets?"Hecho":"series"}</small></span>
              </button>}{snapshot && ex.muscle_primary==='Gemelos' && ex.name!==SEATED_CALF && done===0 && <><button type="button" className="ghost" disabled={addBusy} onClick={()=>void swapSeatedCalf(item)}>Cambiar a gemelo sentado en máquina de discos</button>{addError&&<p role="alert">{addError}</p>}</>}{snapshot && ex.name==='Prensa de piernas' && done===0 && <><button type="button" className="ghost" disabled={addBusy} onClick={()=>void swapSeatedCalf(item,LINEAR_LEG_PRESS_SEED)}>Cambiar a prensa lineal inclinada de discos</button>{addError&&<p role="alert">{addError}</p>}</>}{snapshot && /^Elevaciones de piernas colgad[oa]/i.test(ex.name) && done===0 && <><button type="button" className="ghost" disabled={addBusy} onClick={()=>void swapSeatedCalf(item,ROMAN_CHAIR_LEGS_SEED)}>Cambiar a elevaciones en silla romana · piernas estiradas</button>{addError&&<p role="alert">{addError}</p>}</>}</Fragment>
            )
          })}
          {snapshot && !confirmFinish && wristToAdd.length > 0 && <section className="card">
            <h3>Completar bloque de muñeca</h3>
            <p className="muted">{wristToAdd.map(exerciseDisplayName).join(' · ')}. {snapshot.week % 7 === 0 ? '1 serie' : '2 series'} por ejercicio, RIR 3. Conserva todas tus series anteriores.</p>
            <button type="button" className="ghost" disabled={addBusy} onClick={()=>void completeWristToday()}>{addBusy ? 'Guardando…' : 'Completar muñeca'}</button>
            {wristError && <p role="alert">{wristError}</p>}
          </section>}
          {snapshot && !confirmFinish && <>
            <button type="button" className="ghost" onClick={()=>{
              setAddQuery('');setAddId('');setAddSets('3');setAddError('')
              addDialog.current?.showModal()
            }}>+ Añadir ejercicio / abdomen opcional</button>
            <dialog ref={addDialog} className="notification-sheet hoy-controls hoy-add-exercise" aria-labelledby="add-exercise-title"
              onCancel={event=>{ if (adding.current) event.preventDefault() }}>
              <div className="notification-heading">
                <h2 id="add-exercise-title">Añadir ejercicio</h2>
                <button type="button" className="notification-dismiss" aria-label="Cerrar" disabled={addBusy}
                  onClick={()=>addDialog.current?.close()}>×</button>
              </div>
              <p className="muted">Solo cambia esta sesión. Las series que ya hiciste se conservan.</p>
              <label>Buscar ejercicio <input type="search" value={addQuery} disabled={addBusy}
                onChange={event=>{setAddQuery(event.target.value);setAddId('')}} /></label>
              <label>Ejercicio <select value={addId} disabled={addBusy} onChange={event=>setAddId(event.target.value)}>
                <option value="">Elige un ejercicio</option>
                {additionalExerciseOptions(snapshot,exercises,addQuery).filter(ex=>!isManualExercise(ex.name)).map(ex=><option key={ex.id} value={ex.id}>{exerciseDisplayName(ex)}</option>)}
                {manualExerciseOptions(snapshot,exercises,addQuery).length > 0 && <optgroup label="Solo si tú los eliges">
                  {manualExerciseOptions(snapshot,exercises,addQuery).map(option=><option key={option.key} value={option.key}>{option.seed.name}</option>)}
                </optgroup>}
              </select></label>
              <label>Series <input type="number" min={1} max={10} step={1} value={addSets} disabled={addBusy}
                onChange={event=>setAddSets(event.target.value)} /></label>
              {addError && <p role="alert">{addError}</p>}
              <button type="button" className="primary" disabled={!addId || addBusy || !/^([1-9]|10)$/.test(addSets)}
                onClick={()=>void saveAdditionalExercise()}>{addBusy ? 'Guardando…' : 'Añadir a esta sesión'}</button>
            </dialog>
          </>}
          {cardio && (
            <button className={`exrow ${cardioMin > 0 ? 'finished' : ''}`} onClick={() => setOpenCardio(true)}>
              <span>
                <strong>Cardio en cinta</strong>
                <small>{plannedCardio} min previstos · elige la intensidad al abrirlo{cardio.optional ? ' · opcional' : ''}</small>
              </span>
              <span className="count">{cardioMin > 0 ? `${cardioDurationLabel(cardioMin * 60)} ✓` : '›'}</span>
            </button>
          )}
          {session.status === 'in_progress' && !confirmFinish && (
            <button className="primary" disabled={recoveringClose} onClick={askFinish}>Terminar sesión</button>
          )}
          {session.status === 'in_progress' && confirmFinish && (
            <section className="card warn">
              <h3>{coverage.qualifies ? 'Confirmar finalización' : 'Aún no cuenta para Constancia'}</h3>
              {!coverage.qualifies && <p>Has completado menos del 75 % de las series previstas. Lo que hiciste se guardará en el historial, pero no contará para Constancia.</p>}
              {cardioMissing && <p>El cardio quedará sin registrar.</p>}
              {closeError && <p role="alert">{closeError}</p>}
              <button className="primary" disabled={recoveringClose} onClick={() => void finish()}>
                {recoveringClose ? 'Guardando…' : coverage.qualifies && cardioMissing ? 'Terminar sin cardio' : 'Guardar sesión'}
              </button>
              <button onClick={() => setConfirmFinish(false)}>Seguir entrenando</button>
            </section>
          )}
        </section>
      )}
      {session?.status === 'in_progress' && <div className="workout-overview"><h2>Tu planificación</h2>{routineOverview}</div>}
    </div>
  )
}

interface WorkoutSetSummary {
  exerciseId: string
  name: string
  sets: { reps: number | null; load_kg: number | null; rir: number | null; is_warmup: boolean }[]
  loadType: Exercise['load_type']
  timed:boolean
  currentTop: number | null
  previousTop: number | null
  currentBestReps: { reps: number; load: number | null } | null
  previousBestReps: { reps: number; load: number | null } | null
  previousDate: string | null
  averageRir: number | null
  highlight: string | null
  historyUnavailable: boolean
}

function WorkoutReview({ sessionId, sessionDate, exercises, exerciseOrder, cardioMin }: { sessionId: string; sessionDate: string; exercises: Exercise[]; exerciseOrder: string[]; cardioMin: number }) {
  const [rows, setRows] = useState<WorkoutSetSummary[] | null>(null)
  const [reviewError,setReviewError]=useState(false)
  const [reviewAttempt,setReviewAttempt]=useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [metric, setMetric] = useState<'load' | 'reps'>('load')
  const orderKey = exerciseOrder.join(',')
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const { data, error } = await supabase.from('sets').select('exercise_id,reps,load_kg,rir,is_warmup').eq('session_id', sessionId).eq('done', true).order('set_number')
      if (error || !data) { if (!cancelled) setReviewError(true); return }
      const grouped = new Map<string, WorkoutSetSummary['sets']>()
      for (const set of data) grouped.set(set.exercise_id, [...(grouped.get(set.exercise_id) ?? []), { reps: set.reps, load_kg: set.load_kg, rir: set.rir, is_warmup: !!set.is_warmup }])
      const result = await Promise.all([...grouped].map(async ([exerciseId, sets]): Promise<WorkoutSetSummary | null> => {
        const ex = exercises.find((item) => item.id === exerciseId)
        if (!ex) return null
        const work = sets.filter((set) => !set.is_warmup)
        const loadedPrior = await loadPast(exerciseId, sessionId).catch(() => null)
        const prior = loadedPrior ?? []
        const previous = prior[0] ?? null
        const loadOf = (set: { load_kg: number | null }) => set.load_kg
        const bestLoad = (items: { load_kg: number | null }[]) => {
          const loads = items.map(loadOf).filter((n): n is number => n != null)
          return loads.length ? (ex.load_type === 'assistance' ? Math.min(...loads) : Math.max(...loads)) : null
        }
        const bestReps = (items: { reps: number | null; load_kg: number | null }[]) => {
          const candidates = items.filter((set): set is { reps: number; load_kg: number | null } => set.reps != null)
          return candidates.length ? candidates.reduce((best, set) => set.reps > best.reps ? set : best) : null
        }
        const rirValues = work.map((set) => set.rir).filter((n): n is number => n != null)
        const currentTop = bestLoad(work)
        const previousTop = bestLoad(previous?.sets ?? [])
        const currentBestReps = bestReps(work)
        const previousBestReps = bestReps(previous?.sets ?? [])
        let highlight: string | null = null
        if (work.length && loadedPrior !== null && prior.length === 0) highlight = 'Primer registro guardado de este ejercicio.'
        else if (work.length && prior.length > 0) {
          const normalizedLoad = (set: { load_kg: number | null }) => set.load_kg // same exact variant; use the stored unit
          const currentLoads = work.map(normalizedLoad).filter((n): n is number => n != null)
          const oldLoads = prior.flatMap((session) => session.sets.map(normalizedLoad)).filter((n): n is number => n != null)
          if (currentLoads.length && oldLoads.length) {
            const currentTop = ex.load_type === 'assistance' ? Math.min(...currentLoads) : Math.max(...currentLoads)
            const oldTop = ex.load_type === 'assistance' ? Math.min(...oldLoads) : Math.max(...oldLoads)
            const improved = ex.load_type === 'assistance' ? currentTop < oldTop : currentTop > oldTop
            if (improved) highlight = `Nueva mejor marca de carga: ${currentTop} ${loadUnit[ex.load_type]}.`
            else {
              const sameTop = (a: number, b: number) => Math.abs(a - b) < 0.001
              const currentNormalizedTop = ex.load_type === 'assistance' ? Math.min(...currentLoads) : Math.max(...currentLoads)
              const currentReps = Math.max(...work.filter((s) => normalizedLoad(s) != null && sameTop(normalizedLoad(s)!, currentNormalizedTop)).map((s) => s.reps ?? 0))
              const oldReps = Math.max(...prior.flatMap((s) => s.sets.filter((set) => normalizedLoad(set) != null && sameTop(normalizedLoad(set)!, currentNormalizedTop)).map((set) => set.reps ?? 0)), 0)
              if (currentReps > oldReps && oldReps > 0) highlight = `Más repeticiones con ${currentNormalizedTop} ${loadUnit[ex.load_type]}: ${currentReps} (antes ${oldReps}).`
            }
          }
        }
        return {
          exerciseId, name: exerciseDisplayName(ex), sets, loadType: ex.load_type, timed:isometricCore(ex.name), currentTop, previousTop,
          currentBestReps: currentBestReps ? { reps: currentBestReps.reps, load: currentBestReps.load_kg } : null,
          previousBestReps: previousBestReps ? { reps: previousBestReps.reps, load: previousBestReps.load_kg } : null,
          previousDate: previous ? previous.date : null,
          averageRir: rirValues.length ? Math.round(rirValues.reduce((a, b) => a + b, 0) / rirValues.length * 10) / 10 : null,
          highlight, historyUnavailable:loadedPrior===null,
        }
      }))
      const order = new Map(orderKey.split(',').filter(Boolean).map((id, index) => [id, index]))
      const ordered = result.filter((x): x is WorkoutSetSummary => x != null).sort((a, b) => (order.get(a.exerciseId) ?? 999) - (order.get(b.exerciseId) ?? 999))
      if (!cancelled) {
        setRows(ordered)
        setSelectedId((current) => current && ordered.some((row) => row.exerciseId === current) ? current : ordered[0]?.exerciseId ?? null)
      }
    })().catch(()=>{if(!cancelled)setReviewError(true)})
    return () => { cancelled = true }
  }, [sessionId, exercises, orderKey, reviewAttempt])

  if (reviewError) return <div className="review-load-state"><p role="alert">No se pudo cargar el resumen. Tu sesión sigue guardada.</p><button className="ghost" onClick={()=>{setReviewError(false);setRows(null);setReviewAttempt(v=>v+1)}}>Reintentar</button></div>
  if (rows === null) return <p className="muted" role="status">Cargando tus series…</p>
  if (!rows.length) return <p className="muted">No hay series de trabajo registradas en esta sesión.</p>
  const selected = rows.find((row) => row.exerciseId === selectedId) ?? rows[0]
  const effectiveSets = rows.reduce((n, row) => n + row.sets.filter((set) => !set.is_warmup).length, 0)
  const records = rows.filter((row) => row.highlight?.startsWith('Nueva mejor marca') || row.highlight?.startsWith('Más repeticiones'))
  const selectedMetric=selected.timed?'reps':metric
  const chartValues = selectedMetric === 'load' ? [selected.previousTop, selected.currentTop] : [selected.previousBestReps?.reps ?? null, selected.currentBestReps?.reps ?? null]
  const currentDateLabel = fmtDate(sessionDate)
  const previousDateLabel = selected.previousDate ? fmtDate(selected.previousDate) : 'Primera referencia'
  const delta = chartValues[0] != null && chartValues[1] != null ? Math.round((chartValues[1] - chartValues[0]) * 10) / 10 : null
  const positiveChange = delta != null && (selectedMetric === 'load' && selected.loadType === 'assistance' ? delta < 0 : delta > 0)
  const loadLabel = selected.loadType === 'per_side' ? 'kg/lado' : selected.loadType === 'per_hand' ? 'kg/mano' : selected.loadType === 'assistance' ? 'kg ayuda' : selected.loadType === 'plates_per_side_plus_bar' ? 'kg/lado' : 'kg'
  const story = selected.historyUnavailable ? 'No pudimos consultar los entrenamientos anteriores. No se puede comparar la marca todavía.' : selected.previousDate
    ? selectedMetric === 'load' && delta != null
      ? delta === 0 ? 'Repetiste la carga principal de la sesión anterior.' : selected.loadType === 'assistance' ? delta < 0 ? `Hoy necesitaste ${Math.abs(delta)} kg menos de ayuda.` : `Hoy usaste ${delta} kg más de ayuda.` : delta > 0 ? `Hoy moviste ${delta} ${loadLabel} más que la última vez.` : `Hoy registraste ${Math.abs(delta)} ${loadLabel} menos que la última vez.`
      : selectedMetric === 'reps' && delta != null
        ? selected.timed ? (delta===0?'Igualaste el mejor tiempo de la última sesión.':delta>0?`Sumaste ${delta} segundos en tu mejor serie.`:`Tu mejor serie duró ${Math.abs(delta)} segundos menos.`) : delta === 0 ? 'Igualaste las repeticiones máximas de la última sesión.' : delta > 0 ? `Sumaste ${delta} repeticiones en tu mejor serie.` : `Tu mejor serie tuvo ${Math.abs(delta)} repeticiones menos que la anterior.`
        : 'Aún no hay registros suficientes para comparar esta métrica.'
    : 'Primera referencia de este ejercicio: ya tienes un punto de comparación para la próxima vez.'
  const ringColors = ['#c7ff72', '#70dfb0', '#65b8ff', '#ffb86a', '#c19aff', '#ff7f91', '#70dedb', '#f2e66f']
  const ringRows = rows.filter((row) => row.sets.some((set) => !set.is_warmup))
  const ringTotal = ringRows.reduce((sum, row) => sum + row.sets.filter((set) => !set.is_warmup).length, 0)
  const ringLength = 2 * Math.PI * 46
  let ringOffset = 0
  const ringSegments = ringRows.map((row, index) => {
    const count = row.sets.filter((set) => !set.is_warmup).length
    const segment = ringTotal ? ringLength * count / ringTotal : 0
    const visible = Math.max(0, segment - 2.5)
    const offset = ringOffset
    ringOffset += segment
    return { row, count, color: ringColors[index % ringColors.length], dash: `${visible} ${ringLength - visible}`, offset: -offset }
  })
  return <div className="workout-review">
    <section className="workout-simple-summary">
      <div className="workout-simple-head"><span className="eyebrow">ENTRENO COMPLETADO · {currentDateLabel}</span><h4>{records.length ? 'Hoy superaste tu referencia' : 'Así se repartieron tus series'}</h4></div>
      <div className="workout-ring-layout">
        <div className="workout-ring" role="img" aria-label={`${effectiveSets} series efectivas distribuidas en ${ringRows.length} ejercicios`}>
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="workout-ring-track" cx="60" cy="60" r="46"/><g transform="rotate(-90 60 60)">{ringSegments.map((segment) => <circle key={segment.row.exerciseId} className={`workout-ring-segment ${segment.row.exerciseId === selected.exerciseId ? 'active' : ''}`} cx="60" cy="60" r="46" fill="none" stroke={segment.color} strokeWidth={segment.row.exerciseId === selected.exerciseId ? 13 : 10} strokeDasharray={segment.dash} strokeDashoffset={segment.offset} strokeLinecap="round" onClick={() => setSelectedId(segment.row.exerciseId)} />)}</g></svg>
          <div className="workout-ring-center"><strong>{effectiveSets}</strong><span>series</span></div>
        </div>
        <div className="workout-ring-legend">{ringSegments.slice(0, 4).map((segment) => <button key={segment.row.exerciseId} className={segment.row.exerciseId === selected.exerciseId ? 'active' : ''} onClick={() => setSelectedId(segment.row.exerciseId)}><i style={{ background: segment.color }}/><span>{segment.row.name}</span><b>{segment.count}</b><em style={{ width: `${segment.count / Math.max(ringTotal, 1) * 100}%`, background: segment.color }}/></button>)}{ringSegments.length > 4 && <details className="workout-ring-more"><summary>+{ringSegments.length - 4} más</summary>{ringSegments.slice(4).map((segment) => <button key={segment.row.exerciseId} className={segment.row.exerciseId === selected.exerciseId ? 'active' : ''} onClick={() => setSelectedId(segment.row.exerciseId)}><i style={{ background: segment.color }}/><span>{segment.row.name}</span><b>{segment.count}</b><em style={{ width: `${segment.count / Math.max(ringTotal, 1) * 100}%`, background: segment.color }}/></button>)}</details>}</div>
      </div>
      <div className="workout-simple-foot"><span>{rows.length} ejercicios</span>{cardioMin > 0 && <span>{cardioDurationLabel(cardioMin * 60)} de cardio</span>}{records.length > 0 && <span className="workout-record-badge">✦ {records.length} marca{records.length === 1 ? '' : 's'}</span>}</div>
    </section>
    <section className="workout-compare-simple">
      <div className="workout-compare-head"><div><span className="eyebrow">TU PROGRESO</span><h5>{selected.name}</h5></div><div className="workout-mini-switch" aria-label="Métrica">{!selected.timed&&<button className={selectedMetric === 'load' ? 'active' : ''} onClick={() => setMetric('load')}>{loadLabel}</button>}<button className={selectedMetric === 'reps' ? 'active' : ''} onClick={() => setMetric('reps')}>{selected.timed?'segundos':'reps'}</button></div></div>
      <div className="workout-simple-values">{chartValues.map((value, i) => <div key={i} className={i === 1 ? 'today' : ''}><span>{i === 0 ? 'ANTES' : 'HOY'}</span><strong>{value == null ? '—' : value}</strong><small>{i === 0 ? previousDateLabel : currentDateLabel}</small></div>)}<b className="workout-simple-arrow" aria-hidden="true">{delta == null ? '·' : delta === 0 ? '↔' : positiveChange ? '↗' : '↘'}</b></div>
      <p className="workout-simple-story">{story}</p>
    </section>
    <details className="workout-review-details"><summary>Ver detalle de series</summary>
      {rows.map((row) => <div className="workout-review-exercise" key={row.exerciseId}><strong>{row.name}</strong><span>{row.timed?row.sets.filter(set=>!set.is_warmup).map(set=>`${set.reps??'—'} s`).join(' · '):fmtSets(row.sets.filter((set) => !set.is_warmup).map((set, i) => ({ ...set, set_number: i + 1 })),nominalMachineBase(exercises.find(e=>e.id===row.exerciseId))!=null ? kg=>`${kg} kg/lado${nominalSuffix(exercises.find(e=>e.id===row.exerciseId),kg)}` : undefined) || 'Sin series efectivas registradas'}</span>{row.highlight && <small>{row.highlight}</small>}</div>)}
    </details>
  </div>
}
