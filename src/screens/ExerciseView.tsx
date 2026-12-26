import { exerciseDisplayName } from '../lib/exerciseNames'
import EffortTimer from './EffortTimer'
import { bilateralSeconds, clearEffortState, effortInProgress, effortKey, effortState, firstEffortSeconds, forgetEffortFirst, rememberEffortFirst } from '../lib/effortClock'
import { nominalMachineBase, nominalSuffix, nominalText, nominalMachineNote } from '../lib/nominalLoad'
import DiscomfortDetails from './DiscomfortDetails'
import { causeNames, discomfortLevels, discomfortMoments, discomfortReview, discomfortSides, emptyDiscomfort, encodeDiscomfort, hasDiscomfortDetail, readDiscomfort, type Discomfort } from '../lib/discomfort'
import { sideChangeSeconds } from '../lib/unilateral'
import { supersetTurn } from '../lib/supersets'
import { approachLoads, type StrengthApproach } from '../lib/strengthApproach'
import { useEffect, useRef, useState } from 'react'
import { useRest } from '../rest'
import { CURL37_EXERCISE, CURL37_REPS, curl37Eligible, curl37Pause } from '../lib/curl37'
import { recoverRestEnd, restRemaining } from '../lib/restClock'
import { supabase } from '../lib/supabase'
import { fmtDate, fmtSets, loadPast } from '../lib/history'
import { baseLoad, type Suggestion } from '../lib/progression'
import { goalAction } from '../lib/goalAction'
import { timedProgression } from '../lib/timedProgression'
import { isRecentLoad, localLoadDate, recentLoad, recentLoadCandidates } from '../lib/recentLoad'
import type { Prescription } from '../lib/plan'
import GuidePanel from './GuidePanel'
import { isometricCore } from '../lib/sessionDesign'
import { useData } from '../store'
import { canDefer, comparableCandidates, startingLoad } from '../lib/workoutFlow'
import { saveExerciseRow, beginExerciseServerRead, exerciseScopeActive, exerciseHydration as setHydration, exercisePendingCount, pendingExerciseRows, rememberServerExerciseRows, isExerciseWritePending, conflictingExerciseRows, discardConflictingExerciseWrite, hasPendingExerciseWrites, syncExerciseWritesBeforeClose } from '../lib/exerciseWrites'
export { hasPendingExerciseWrites, syncExerciseWritesBeforeClose }
import { referenceLoadChanges } from '../lib/referenceLoad'
import { previousWorkoutHeadline } from '../lib/exerciseRecord'
import EquipmentSettings from './EquipmentSettings'
import { knownVariantCandidates } from '../lib/fullRotation'
import type { Exercise, PastSession, SetRow } from '../types'

const LOAD_LABEL: Record<Exercise['load_type'], string> = {
  total: 'kg',
  per_side: 'kg por lado',
  per_hand: 'kg por mano',
  plates_per_side_plus_bar: 'kg de discos por lado',
  assistance: 'kg de ayuda',
  bodyweight: 'peso corporal',
}

const inflight = new Map<string, Promise<SetRow[]>>()

// One insert/delete at a time even when navigating between exercise cards.
const changingRows = new Set<string>()

export interface SupersetControl {
  side: 'first' | 'second'
  otherName: string
  otherSets: number
  otherDone: number
  restSeconds: number
  onPartner: () => void
  onSeparate: () => void
  blocked?: boolean
  error?: string
}

interface Props {
  practice?: boolean
  practiceRows?: Map<string, SetRow[]>
  superset?: SupersetControl
  onWorkingCount?: (count: number) => void
  exercise: Exercise
  sessionId: string
  curl37Active?: boolean
  onCurl37Started?: () => void
  rx: Prescription
  restSeconds: number
  /** series de aproximación sugeridas antes de la primera serie de trabajo (no se registran) */
  warmup?: number
  approach?: StrengthApproach
  onBack: () => void
  onDefer?: () => void
  plannedExerciseIds?: string[]
  exerciseNavigation?: {current:string; options:{id:string;name:string;done:number;sets:number}[]; onSelect:(id:string)=>void}
  postponed?: {name:string; onResume:()=>void}
  remainingMinutes?: number | null
  durationIsTarget?: boolean
  /** nombre del siguiente ejercicio del día (null si es el último) */
  nextName: string | null
  onNext: () => void
  /** el ejercicio incomodó la última vez que se hizo */
  flag: { reason: string | null; date: string } | null
  /** reemplazos sugeridos (mismo músculo, disponibles) */
  getAlternatives: (discomfort: boolean, performed: number) => Exercise[]
  onReplace: (exerciseId: string | null, performed: number) => Promise<boolean>
  allowRemoveFromSession?: boolean
}


function ExerciseNoteField({value,onChange,onBlur,disabled}:{
  value:string;onChange:(value:string)=>void;onBlur:()=>void;disabled:boolean
}) {
  return <>
    <label htmlFor="exercise-today-note">Nota de hoy</label>
    <textarea id="exercise-today-note" rows={2} disabled={disabled}
      placeholder="Sensaciones o algo que quieras recordar…"
      value={value} onChange={e=>onChange(e.target.value)} onBlur={onBlur} />
  </>
}

export default function ExerciseView({ exercise, sessionId, rx, restSeconds, warmup = 0, approach, onBack, nextName, onNext, flag, getAlternatives, onReplace, allowRemoveFromSession=false, onDefer, postponed, remainingMinutes, durationIsTarget, plannedExerciseIds, curl37Active = false, onCurl37Started, practice = false, practiceRows, superset, onWorkingCount, exerciseNavigation }: Props) {
  const viewScope=useRef(beginExerciseServerRead()).current
  const [sets, setSets] = useState<SetRow[] | null>(null)
  const [mode, setMode] = useState<'normal'|'3/7'>('normal')
  const [activating,setActivating] = useState(false)
  const activation = useRef(false)
  const [methodError,setMethodError] = useState('')
  const restKey = 'entreno:curl37:' + sessionId + ':' + exercise.id
  const [methodEnd,setMethodEnd] = useState<number|null>(() => {
    if (practice) return null
    try { return recoverRestEnd(localStorage.getItem(restKey),Date.now()) } catch { return null }
  })
  const [now,setNow] = useState(Date.now)
  useEffect(()=>{
    if (!curl37Active || !methodEnd) return
    const id=window.setInterval(()=>setNow(Date.now()),250)
    return ()=>window.clearInterval(id)
  },[curl37Active,methodEnd])
  const methodRest=restRemaining(methodEnd,now)
  const [loadDrafts, setLoadDrafts] = useState<Record<string, string>>({})
  const [past, setPast] = useState<PastSession[]>([])
  const [sugg, setSugg] = useState<Suggestion | null>(null)
  const [note, setNote] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [discomfortReason, setDiscomfortReason] = useState<string | null>(null)
  const [discomfortDraft, setDiscomfortDraft] = useState(emptyDiscomfort)
  const [feedbackSaving, setFeedbackSaving] = useState(false)
  const [feedbackError, setFeedbackError] = useState('')
  const timed = isometricCore(exercise.name)
  const canAdjustEquipment = !timed
  const [noteType, setNoteType] = useState('otra')
  const [noteTypeAvailable, setNoteTypeAvailable] = useState<boolean | null>(null)
  const { start: startTimer, clear: clearRest, kind: restKind, remaining: restRemainingSeconds } = useRest()
  const sideSeconds = !curl37Active ? sideChangeSeconds(exercise.name) : null
  const sideKey = 'entreno:side:' + sessionId + ':' + exercise.id
  const [firstSide, setFirstSide] = useState<string | null>(() => {
    try { return practice ? null : localStorage.getItem(sideKey) }
    catch { return null }
  })
  const firstSideRef = useRef(firstSide)
  function rememberFirstSide(id: string | null) {
    firstSideRef.current = id; setFirstSide(id)
    if (!practice) try {
      if (id) localStorage.setItem(sideKey, id)
      else localStorage.removeItem(sideKey)
    } catch { /* el registro de la sesión sigue disponible */ }
  }
  const [feedbackPanel, setFeedbackPanel] = useState<'rating'|'discomfort'|null>(null)
  const [needRir, setNeedRir] = useState<string | null>(null)
  const setsRef = useRef<SetRow[] | null>(null)
  const [pending, setPending] = useState(exercisePendingCount)
  const [syncRevision,setSyncRevision] = useState(0)
  const [conflicts,setConflicts] = useState<SetRow[]>([])
  const previousConflicts=useRef(new Set<string>())
  const [mutatingRows,setMutatingRows] = useState(false)
  const movementKey=sessionId+':'+exercise.id
  const [showApproach, setShowApproach] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [confirmRemove,setConfirmRemove]=useState(false)
  const [action, setAction] = useState<'change'|'discomfort-change'|null>(null)
  useEffect(() => {
    if (!action) return
    function dismiss(e: KeyboardEvent) { if (e.key === 'Escape') setAction(null) }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [action])
  const [chosenAlt,setChosenAlt]=useState<string|null>(null)
  const [preview, setPreview] = useState<Exercise|null>(null)
  const [changing, setChanging]=useState(false)
  const [changeError,setChangeError]=useState('')
  const { exercises: allExercises } = useData()
  const candidates = recentLoadCandidates(exercise, allExercises)
  const candidateKey = candidates.map(e => e.id).join(',')
  const [ref, setRef] = useState<ReturnType<typeof startingLoad>>(null)
  const [referenceReady,setReferenceReady] = useState(false)
  const [knownVariant,setKnownVariant] = useState<Exercise | null>(null)
  const excludedKey=(plannedExerciseIds??[]).join(',')
  useEffect(() => {
    setsRef.current = sets
  }, [sets])

  function turnFor(rows: SetRow[] | null) {
    if (!superset || superset.blocked || !rows) return
    const here = rows.filter(r=>r.done && !r.is_warmup).length
    return superset.side==='first' ? supersetTurn(rx.sets,superset.otherSets,here,superset.otherDone)
      : supersetTurn(superset.otherSets,rx.sets,superset.otherDone,here)
  }
  const pairedTurn = turnFor(sets)
  const partnerIsNext = !!pairedTurn && pairedTurn.side !== superset?.side
  const pairedRow = pairedTurn ? sets?.find(row=>!row.done && !row.is_warmup)?.id : undefined
  function saveWorkingSet(row: SetRow) {
    const current = setsRef.current?.find(r=>r.id===row.id)
    if (!current) return
    const turn = turnFor(setsRef.current)
    if (!current.done && turn && (turn.side !== superset?.side || setsRef.current?.find(r=>!r.done && !r.is_warmup)?.id !== current.id)) return
    patch(current.id,{done:!current.done},true)
    onWorkingCount?.(setsRef.current?.filter(r=>r.done && !r.is_warmup).length ?? 0)
    if (current.done) return
    if (superset && turn?.side === 'first') clearRest()
    else if (sideSeconds != null && !setsRef.current?.some(r=>!r.done && !r.is_warmup)) clearRest()
    else startTimer(superset && turn?.side === 'second' ? superset.restSeconds : restSeconds)
  }

  useEffect(() => {
    let cancelled = false
    let closeHydration: (() => void) | undefined
    void (async () => {
      const p = await loadPast(exercise.id, sessionId).catch(() => [])
      const today = localLoadDate()
      const comparable = !flag && p[0] && !isRecentLoad(today, p[0].date) && !timed && !curl37Active
        ? await Promise.all(candidates.map(async source => ({ source, past: await loadPast(source.id, sessionId).catch(() => []) })))
        : []
      if (cancelled) return
      const s = timed
        ? timedProgression({ past: p, sets: rx.sets, baseSeconds: rx.repMin, today, discomfort: !!flag, deload: rx.label?.startsWith('Descarga') ?? false })
        : recentLoad({
        last: p[0] ?? null,
        sets: rx.sets,
        repMin: rx.repMin,
        repMax: rx.repMax,
        rirTarget: rx.rirTarget,
        loadType: exercise.load_type,
        increment: exercise.min_increment_kg,
      }, exercise, today, comparable, !!flag, rx.label?.startsWith('Descarga') ?? false)
      if (practice) {
        const rows: SetRow[] = practiceRows?.get(exercise.id) ?? s.targets.map((t, i) => ({
          id: 'practice:' + exercise.id + ':' + i, session_id: sessionId, exercise_id: exercise.id,
          set_number: i+1, reps: t.reps, load_kg: flag || p[0]?.uncomfortable ? null : t.load_kg,
          rir: null, is_warmup: false, done: false,
        }))
        setsRef.current = rows
        setSets(rows)
        setPast(p)
        setSugg(s)
        return
      }
      if(cancelled||!exerciseScopeActive(viewScope))return
      const hydration = setHydration.begin(sessionId, exercise.id, pendingExerciseRows())
      closeHydration = hydration.close
      const readRevision=beginExerciseServerRead()
      const cur = await supabase.from('sets').select('*').eq('session_id', sessionId).eq('exercise_id', exercise.id).order('set_number')
      const nt = await supabase.from('session_exercise_notes').select('note,note_type,uncomfortable,discomfort_reason,rating').eq('session_id', sessionId).eq('exercise_id', exercise.id).maybeSingle()
      let noteData = nt.data as { note?: string | null; note_type?: string | null; rating?: number | null; uncomfortable?: boolean; discomfort_reason?: string | null } | null
      let canClassifyNotes = !nt.error
      if (nt.error?.code === '42703') {
        const legacy = await supabase.from('session_exercise_notes').select('note,uncomfortable,discomfort_reason,rating').eq('session_id', sessionId).eq('exercise_id', exercise.id).maybeSingle()
        noteData = legacy.data
        canClassifyNotes = false
      }
      if(cancelled||!exerciseScopeActive(readRevision))return
      if (cur.error) throw cur.error
      rememberServerExerciseRows((cur.data ?? []) as SetRow[],readRevision)
      let rows = hydration.merge((cur.data ?? []) as SetRow[]).filter(r=>r.done || r.set_number<=rx.sets)
      if (cancelled) return
      if ((cur.data ?? []).length === 0 && !curl37Active) {
        const key = `${sessionId}:${exercise.id}`
        let pending = inflight.get(key)
        if (!pending) {
          pending = (async () => {
            if(!exerciseScopeActive(readRevision))throw Error('Cuenta cambiada')
            const ins = await supabase
              .from('sets')
              .insert(s.targets.map((t, i) => ({ user_id:readRevision.owner,session_id: sessionId, exercise_id: exercise.id, set_number: i + 1, reps: t.reps, load_kg: flag || p[0]?.uncomfortable ? null : !timed && s.kind === 'raise' && p[0] ? baseLoad(p[0].sets, rx.repMin, exercise.load_type) : t.load_kg })))
              .select('*')
            if(ins.error)throw ins.error
            rememberServerExerciseRows((ins.data ?? []) as SetRow[],readRevision)
            return ((ins.data ?? []) as SetRow[]).sort((a, b) => a.set_number - b.set_number)
          })()
          inflight.set(key, pending)
        }
        try { rows = await pending } finally { if(inflight.get(key)===pending)inflight.delete(key) }
      }
      if (cancelled || !exerciseScopeActive(readRevision)) return
      setPast(p)
      setSugg(s)
      rows = hydration.merge(rows)
      setsRef.current = rows
      setSets(rows)
      setRating(noteData?.rating ?? null)
      const loadedReason = noteData?.uncomfortable ? noteData.discomfort_reason ?? 'otra' : null
      setDiscomfortReason(loadedReason)
      setDiscomfortDraft(readDiscomfort(loadedReason))
      setNote(noteData?.note ?? '')
      setNoteType(noteData?.note_type ?? 'otra')
      setNoteTypeAvailable(canClassifyNotes)
    })().catch(()=>{ if(!cancelled) setMethodError('No se pudo cargar el ejercicio. Revisa la conexión y vuelve a abrirlo.') }).finally(() => closeHydration?.())
    return () => { cancelled = true; closeHydration?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id, sessionId, rx.sets, rx.repMin, rx.repMax, rx.rirTarget, rx.label, timed, curl37Active, candidateKey, !!flag, practice, practiceRows, syncRevision])

  async function save(row: SetRow, debounce=false) {
    if (practice || !exerciseScopeActive(viewScope)) return
    if(!await saveExerciseRow(row,debounce)){setMethodError('No se pudo confirmar la base de esta serie. Recuperamos el último registro disponible.');setSyncRevision(x=>x+1)}
    setPending(exercisePendingCount())
  }

  // indicador de lo pendiente (el reintento en sí vive fuera del componente)
  useEffect(() => {
    if (practice) return
    const syncStatus=()=>{
      setPending(exercisePendingCount())
      const rows=conflictingExerciseRows(sessionId,exercise.id), current=new Set(rows.map(row=>row.id))
      if([...previousConflicts.current].some(id=>!current.has(id)))setSyncRevision(x=>x+1)
      previousConflicts.current=current;setConflicts(rows)
    }
    syncStatus()
    const t = window.setInterval(syncStatus, 1000)
    return () => window.clearInterval(t)
  }, [practice,sessionId,exercise.id])

  function patch(id: string, p: Partial<SetRow>, persist: boolean | 'deferred' = false) {
    const cur = setsRef.current
    if (!cur) return
    const next = cur.map((r) => (r.id === id ? { ...r, ...p } : r))
    setsRef.current = next // síncrono: dos toques seguidos ven siempre el estado más reciente
    setSets(next)
    if (practice) practiceRows?.set(exercise.id, next)
    // se guarda aquí y no dentro de setSets: así un cambio de pantalla inmediato no lo cancela
    if (persist) void save(next.find((r) => r.id === id)!,persist==='deferred')
  }

  function parsedLoad(value: string): number | null | undefined {
    const normalized = value.trim().replace(',', '.')
    if (normalized === '') return null
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(normalized)) return undefined
    const parsed = Number(normalized)
    return Number.isFinite(parsed) && parsed<=5000 ? parsed : undefined
  }

  function commitLoad(id: string) {
    const raw = loadDrafts[id]
    if (raw === undefined) return
    const value = parsedLoad(raw)
    const row = setsRef.current?.find((x) => x.id === id)
    if (value !== undefined && row) {
      patch(id, { load_kg: value })
      void save({ ...row, load_kg: value })
    }
    setLoadDrafts((cur) => { const next = { ...cur }; delete next[id]; return next })
  }

  async function activateCurl37() {
    if (practice || !onCurl37Started || activation.current || !curl37Eligible(exercise.name,remainingMinutes,!!setsRef.current?.length,!!setsRef.current?.some(r=>r.done))) return
    if (setsRef.current?.some(r=>isExerciseWritePending(r.id))) { setMethodError('Espera a que se guarden tus cambios.'); return }
    if (!exerciseScopeActive(viewScope)) return
    const scope = beginExerciseServerRead()
    if (!exerciseScopeActive(scope)) return
    activation.current=true;setActivating(true);setMethodError('')
    try {
      const {data,error}=await supabase.rpc('start_curl37',{p_session:sessionId,p_exercise:exercise.id})
      if (!exerciseScopeActive(scope)) return
      const rows=(data??[]) as SetRow[]
      if(error || rows.length!==CURL37_REPS.length) {setMethodError('No se pudo iniciar el método 3/7. Revisa la conexión y vuelve a intentarlo.');return}
      // The transactional RPC returns the actual new rows. Register their
      // server baselines before accepting any edit, even before rehydration.
      rememberServerExerciseRows(rows,scope)
      setLoadDrafts({});setsRef.current=rows;setSets(rows);onCurl37Started()
    } catch {setMethodError('No se pudo iniciar el método 3/7. Revisa la conexión y vuelve a intentarlo.')}
    finally {activation.current=false;setActivating(false)}
  }
  function toggleDone(row: SetRow, unknownRir = false) {
    if (curl37Active) {
      const current=setsRef.current?.find(x=>x.id===row.id)
      if(!current || current.done || setsRef.current?.find(x=>!x.done)?.id!==row.id) return
      if(!Number.isInteger(current.reps)||Number(current.reps)<1||current.load_kg==null||current.load_kg<0) {setMethodError('Indica las repeticiones hechas y la carga.');return}
      setMethodError('')
      patch(row.id,{done:true},true)
      const pause=curl37Pause(row.set_number), time=Date.now(), end=pause?time+pause*1000:null
      setNow(time);setMethodEnd(end)
      try {if(end) localStorage.setItem(restKey,String(end));else localStorage.removeItem(restKey)} catch { /* el descanso en pantalla sigue funcionando */ }
      if(pause) startTimer(pause, 'method')
      return
    }
    if (activating) return
    const current = setsRef.current?.find(r=>r.id===row.id)
    if(timed && current && !current.done){
      const side=sideSeconds==null?'single':firstSideRef.current===row.id?'second':'first'
      if(effortInProgress(effortState(effortKey(sessionId,exercise.id,row.id,side)))){setMethodError('Detén el cronómetro de esfuerzo antes de confirmar.');return}
    }
    if (sideSeconds != null && current && !current.done) {
      if (setsRef.current?.find(r=>!r.done && !r.is_warmup)?.id !== row.id) return
      const turn = turnFor(setsRef.current)
      if (turn && turn.side !== superset?.side) return
      if (firstSideRef.current === row.id && restKind === 'side' && restRemainingSeconds > 0) return
      if (firstSideRef.current !== row.id) {
        if (timed && (!Number.isInteger(current.reps) || Number(current.reps) <= 0)) { setMethodError('Indica los segundos que hiciste.'); return }
        setMethodError('')
        if(timed && current.reps!=null)rememberEffortFirst(effortKey(sessionId,exercise.id,row.id,'first'),current.reps)
        rememberFirstSide(row.id)
        startTimer(sideSeconds, 'side')
        return
      }
    }
    if (timed) {
      if (!row.done && (!Number.isInteger(row.reps) || Number(row.reps) <= 0)) { setMethodError('Indica los segundos que hiciste.'); return }
      setMethodError('')
      if (sideSeconds != null && firstSideRef.current === row.id) rememberFirstSide(null)
      for(const side of ['single','first','second'] as const)clearEffortState(effortKey(sessionId,exercise.id,row.id,side))
      forgetEffortFirst(effortKey(sessionId,exercise.id,row.id,'first'))
      saveWorkingSet(row)
      return
    }
    if (current && !current.done && (!Number.isSafeInteger(current.reps) || Number(current.reps)<=0)) {setMethodError('Indica las repeticiones que hiciste.');return}
    setMethodError('')
    if (!row.done && current?.rir == null && !unknownRir) {
      setNeedRir(row.id)
      return
    }
    setNeedRir(null)
    if (sideSeconds != null && firstSideRef.current === row.id) rememberFirstSide(null)
    saveWorkingSet(row)
  }

  async function addSet() {
    if (!setsRef.current || changingRows.has(movementKey))return
    const last=setsRef.current.at(-1)
    if (practice) {
      const n = (last?.set_number ?? 0) + 1
      const next = [...(setsRef.current ?? []), { id: 'practice:' + exercise.id + ':extra:' + n, session_id: sessionId, exercise_id: exercise.id, set_number:n, reps:last?.reps ?? rx.repMin, load_kg:last?.load_kg ?? null, done:false, rir:null, is_warmup:false }]
      setsRef.current = next; setSets(next); practiceRows?.set(exercise.id, next)
      return
    }
    if(!exerciseScopeActive(viewScope))return
    const scope=beginExerciseServerRead()
    if(!exerciseScopeActive(scope))return
    changingRows.add(movementKey);setMutatingRows(true);setMethodError('')
    try {
      // A lost insert response or prior unconfirmed extra is recovered, not
      // duplicated. Read the actual server sequence before choosing a number.
      const existing=await supabase.from('sets').select('*').eq('session_id',sessionId).eq('exercise_id',exercise.id).eq('user_id',scope.owner).order('set_number')
      if(!exerciseScopeActive(scope))return
      if(existing.error)throw existing.error
      const rows=(existing.data??[]) as SetRow[]
      rememberServerExerciseRows(rows,scope)
      const visible=new Set((setsRef.current??[]).map(r=>r.id))
      const recovered=rows.find(r=>!r.is_warmup&&!visible.has(r.id))
      let added: SetRow
      if(recovered)added=recovered
      else {
        const {data,error}=await supabase.from('sets').insert({ user_id:scope.owner,session_id:sessionId,exercise_id:exercise.id,set_number:Math.max(0,...rows.map(r=>r.set_number))+1,reps:last?.reps??rx.repMin,load_kg:last?.load_kg??null }).select('*').single()
        if(error||!data)throw error??Error('Respuesta incompleta')
        added=data as SetRow
        rememberServerExerciseRows([added],scope)
      }
      if(!exerciseScopeActive(scope))return
      const next=[...(setsRef.current??[]),added].sort((a,b)=>a.set_number-b.set_number)
      setsRef.current=next;setSets(next)
    } catch {setMethodError('No se pudo confirmar la nueva serie. Pulsa Añadir serie para comprobarlo e intentarlo de nuevo.')}
    finally {changingRows.delete(movementKey);setMutatingRows(false)}
  }

  async function removeSet(row: SetRow) {
    if(changingRows.has(movementKey)||row.done||setsRef.current?.at(-1)?.id!==row.id ||isExerciseWritePending(row.id))return
    if (practice) {
      const next = (setsRef.current ?? []).filter(r => r.id !== row.id)
      setsRef.current = next; setSets(next); practiceRows?.set(exercise.id, next)
      return
    }
    if(!exerciseScopeActive(viewScope))return
    const scope=beginExerciseServerRead()
    if(!exerciseScopeActive(scope))return
    changingRows.add(movementKey);setMutatingRows(true);setMethodError('')
    try {
      const {data,error}=await supabase.from('sets').delete().eq('id',row.id).eq('session_id',sessionId).eq('exercise_id',exercise.id).eq('user_id',scope.owner).eq('done',false).select('id')
      if(!exerciseScopeActive(scope))return
      // Do not hide a row when deletion failed or another device completed it.
      if(error||data?.length!==1)throw error??Error('No se confirmó el borrado')
      const next=(setsRef.current??[]).filter(r=>r.id!==row.id)
      setsRef.current=next;setSets(next)
    } catch {setMethodError('No se pudo confirmar que se quitara la serie. Tus datos permanecen visibles; vuelve a abrir el ejercicio para comprobarlos.')}
    finally {changingRows.delete(movementKey);setMutatingRows(false)}
  }

  async function saveExerciseNote(extra: Record<string, unknown> = {}) {
    if (practice) return true
    const feedbackOnly = 'uncomfortable' in extra || 'rating' in extra
    const base = { session_id: sessionId, exercise_id: exercise.id, ...(!feedbackOnly && { note }), ...extra }
    try {
      const payload = !feedbackOnly && noteTypeAvailable ? { ...base, note_type: noteType } : base
      const { error } = await supabase.from('session_exercise_notes').upsert(payload as never)
      if (error?.code === '42703' && !feedbackOnly && noteTypeAvailable) {
        setNoteTypeAvailable(false)
        return !(await supabase.from('session_exercise_notes').upsert(base as never)).error
      }
      return !error
    } catch { return false }
  }

  function persistNote() {
    void saveExerciseNote().then(ok=>{if(!ok)setMethodError('No se pudo guardar la nota. Vuelve a intentarlo.')})
  }

  async function saveFeedback(kind: 'rating' | 'discomfort', value: number | string | null) {
    if (feedbackSaving) return
    setFeedbackSaving(true); setFeedbackError('')
    const data = kind === 'rating' ? { rating: value } : { uncomfortable: value != null, discomfort_reason: value }
    const ok = await saveExerciseNote(data)
    if (ok) {
      if (kind === 'rating') setRating(value as number | null)
      else {
        setDiscomfortReason(value as string | null)
        setDiscomfortDraft(readDiscomfort(value as string | null))
        if (value != null) setFeedbackPanel(null)
      }
      if (kind === 'rating') setFeedbackPanel(null)
    } else setFeedbackError('No se pudo guardar. Inténtalo otra vez.')
    setFeedbackSaving(false)
  }

  const changeDiscomfort = (key: keyof Discomfort, value: string) => setDiscomfortDraft(d => ({...d, [key]: value}))

  // puntuación media de este ejercicio y, si es nuevo, referencia de un ejercicio parecido
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const history = await Promise.all(comparableCandidates(exercise,allExercises).map(async source=>({source, last:(await loadPast(source.id, sessionId).catch(()=>[])).find(p=>isRecentLoad(localLoadDate(),p.date))})))
      const estimate=startingLoad(exercise,history.filter((h): h is { source: Exercise; last: PastSession } => !!h.last && !h.last.uncomfortable),rx.repMin)
      if (!cancelled) setRef(estimate)
      if (!estimate && plannedExerciseIds) {
        const candidates=knownVariantCandidates(exercise,allExercises,excludedKey.split(','))
        const known=await Promise.all(candidates.map(async (candidate)=>({candidate,past:(await loadPast(candidate.id).catch(()=>[]))[0]})))
        if (!cancelled) setKnownVariant(known.sort((a,b)=>(b.past?.date??'').localeCompare(a.past?.date??'')).find(row=>row.past)?.candidate??null)
      }
      if (!cancelled) setReferenceReady(true)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id, sessionId, allExercises, rx.repMin, excludedKey])

  function useReference() {
    if (!ref || !setsRef.current) return
    // Read the latest rows, not the last render: a second tap can arrive before React redraws.
    const changed = referenceLoadChanges(setsRef.current, ref.kg)
    if (!changed.length) return
    setLoadDrafts(previous => {
      const next = { ...previous }
      for (const row of changed) delete next[row.id]
      return next
    })
    for (const row of changed) patch(row.id, { load_kg: ref.kg }, true)
  }

  const hasPendingWork = !!sets?.some(row => !row.done && !row.is_warmup)
  const canUseReference = !!(ref && sets && referenceLoadChanges(sets, ref.kg).length)
  const last = past[0]
  const previousDiscomfort = flag?.reason ?? last?.discomfort_reason ?? null
  const suggestedWeight = sugg?.targets[0]?.load_kg
  const formatWeight = (kg: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(kg) + ' ' + LOAD_LABEL[exercise.load_type] + nominalSuffix(exercise,kg)
  const firstWork = sets?.find(row => !row.is_warmup)
  const warmupReference = flag || last?.uncomfortable || discomfortReason ? null
    : firstWork?.load_kg ?? (sugg?.kind === 'new' && firstWork && !firstWork.done && loadDrafts[firstWork.id] === undefined ? ref?.kg ?? null : null)
  const warmupReps = approach?.reps ?? (warmup >= 2 ? [8, 5] : warmup === 1 ? [6] : [])
  const warmupLoads = approachLoads(warmupReference, exercise, warmupReps.length)
  const actionGoal = sugg && !timed ? goalAction(sugg, last ?? null, exercise.load_type, rx.rirTarget, formatWeight) : null

  async function doReplace(id:string|null,discomfort:boolean){
    if (!setsRef.current || changing || pending || activating || (curl37Active && !discomfort)) return
    setChanging(true);setChangeError('')
    try {
      const n=setsRef.current.filter(x=>x.done && !x.is_warmup).length
      if(discomfort && !await saveExerciseNote({uncomfortable:true,discomfort_reason:discomfortReason ?? 'otra'})) { setChangeError('No se pudo guardar la molestia. Inténtalo otra vez.'); return }
      if(!await onReplace(id,n))setChangeError(id===null?'No se pudo quitar. Comprueba que las series estén guardadas.':'No se pudo cambiar. Comprueba que las series estén guardadas.')
    }finally{setChanging(false)}
  }
  const finishedWorkingCount = sets?.filter(row=>row.done && !row.is_warmup).length ?? 0
  const canRemoveFromSession = allowRemoveFromSession && !curl37Active && !!sets && finishedWorkingCount < rx.sets
  const allDone = !!sets && sets.length > 0 && sets.every((r) => r.done)
  const replacementOptions = sets && (action === 'change' || action === 'discomfort-change')
    ? getAlternatives(action === 'discomfort-change', sets.filter(r => r.done).length)
    : []
  const selectedReplacement = replacementOptions.find(ex => ex.id === chosenAlt)

  const renderReplacement = (a: Exercise) => <div className="choice-row" key={a.id}>
    <button className="choice" disabled={changing} aria-pressed={chosenAlt===a.id} onClick={()=>setChosenAlt(a.id)}>
      <strong>{exerciseDisplayName(a)}</strong> <span className="muted">{a.equipment}</span>{chosenAlt===a.id && <small className="selected-option">✓ Seleccionado</small>}
    </button>
    <button type="button" className="exercise-icon" aria-label={'Guía de '+exerciseDisplayName(a)} title="Cómo hacerlo" onClick={()=>setPreview(preview?.id===a.id?null:a)}>▷</button>
    {preview?.id===a.id&&<GuidePanel key={a.id} exercise={a}/>}
  </div>

  return (
    <div className="screen workout-exercise-screen">
      <button className="link back workout-back" disabled={feedbackSaving} onClick={onBack}>← Volver a la sesión</button>
      {exerciseNavigation && <label className="exercise-navigation">Ir a cualquier ejercicio<select aria-label="Ir a cualquier ejercicio" value={exerciseNavigation.current} disabled={feedbackSaving || changing || activating} onChange={event=>exerciseNavigation.onSelect(event.target.value)}>{exerciseNavigation.options.map((option,i)=><option value={option.id} key={option.id}>{i+1}. {option.name} · {option.done}/{option.sets}{option.done>=option.sets?' ✓':''}</option>)}</select></label>}
      {remainingMinutes != null && <span className="workout-time-left">{durationIsTarget ? (remainingMinutes > 0 ? `${remainingMinutes} min hasta el objetivo` : 'Tiempo objetivo alcanzado') : `${remainingMinutes} min restantes`}</span>}
      <div className="exercise-title-actions"><h2>{exerciseDisplayName(exercise)}</h2>
        <button type="button" className="exercise-icon exercise-guide-btn" aria-expanded={showGuide} onClick={()=>setShowGuide(v=>!v)}><span aria-hidden="true">▷</span> Cómo hacerlo</button>

      </div>
      {canAdjustEquipment && <EquipmentSettings key={exercise.id + String(practice)} exercise={exercise} practice={practice}/> }
      <p className="muted">{exercise.muscle_primary} · {curl37Active ? 'Método 3/7' : <>{timed ? `${rx.sets} series por tiempo` : `${rx.sets} × ${rx.repMin}–${rx.repMax} · RIR objetivo ${rx.rirTarget}`}</>}</p>

      {conflicts.map(row=><section className="card" key={row.id}><p role="alert">La serie {row.set_number} tiene otro registro guardado o ya no existe. No se ha sobrescrito. Tu registro pendiente: {row.reps??'—'} {timed?'s':'reps'} · {row.load_kg??'—'} kg · RIR {row.rir??'—'}.</p><button className="ghost" onClick={()=>{if(window.confirm('¿Descartar solo este cambio pendiente y conservar el estado del servidor?')&&discardConflictingExerciseWrite(row.id)){setSyncRevision(x=>x+1);setConflicts(conflictingExerciseRows(sessionId,exercise.id));setPending(exercisePendingCount())}}}>Conservar el registro guardado</button></section>)}
      {exercise.fixed_note && !/^anota la inclinaci[oó]n del banco/i.test(exercise.fixed_note.trim()) && !timed && <p className="fixed">{exercise.fixed_note}</p>}
      {(flag || last?.uncomfortable) && <section className="card" aria-label="Molestia anterior">
        <h3>Te molestó la última vez</h3>
        <DiscomfortDetails reason={previousDiscomfort}/>
        <p className="muted">{discomfortReview(readDiscomfort(previousDiscomfort))}</p>
        {!practice && !curl37Active && <button type="button" className="link" disabled={!sets || changing} onClick={()=>{setChosenAlt(null);setPreview(null);setChangeError('');setAction('change')}}>Ver alternativas para hoy</button>}
      </section>}
      {showGuide && <GuidePanel key={exercise.id} exercise={exercise}/>}
      {changeError && !action && !confirmRemove && <p className="err" role="alert">{changeError}</p>}
      {action && <div className="exercise-sheet-backdrop" onClick={()=>{if(!changing) setAction(null)}}>
        <section className="card exercise-action-sheet" role="dialog" aria-modal="true" aria-label="Cambiar ejercicio" onClick={e=>e.stopPropagation()}>
          <button type="button" className="exercise-icon sheet-close" onClick={()=>setAction(null)} disabled={changing} aria-label="Cerrar">×</button>
            <h3>{action==='change'?'Cambiar ejercicio':'Alternativas'}</h3>
            {!replacementOptions.length&&<p className="muted">No hay una alternativa disponible que no repita el plan.</p>}
            {replacementOptions.slice(0,3).map(renderReplacement)}
            {replacementOptions.length > 3 && <details className="exercise-extra-variants">
              <summary>Más variantes de este movimiento</summary>
              {replacementOptions.slice(3).map(renderReplacement)}
            </details>}
            {selectedReplacement&&<button type="button" className="primary" disabled={changing} onClick={()=>void doReplace(selectedReplacement.id,action==='discomfort-change')}>Usar {exerciseDisplayName(selectedReplacement)}</button>}
            {action==='discomfort-change'&&<button className="link" disabled={changing} onClick={()=>void doReplace(null,true)}>Omitir lo que falta</button>}
            {changeError&&<p className="err" role="alert">{changeError}</p>}
        </section>
      </div>}
      <details className="card exercise-context-card history-context workout-fold">
        <summary>
          <span><strong>Última vez{exercise.name===CURL37_EXERCISE?' · series normales':''}</strong>
          <small>{last ? fmtDate(last.date) + ' · ' + previousWorkoutHeadline(last.sets, formatWeight, timed) : 'Primera vez con este ejercicio'}</small></span>
          <span className="workout-fold-icon" aria-hidden="true">⌄</span>
        </summary>
        {last && <div className="workout-fold-content">
          <ol className="workout-detail-list">
            {last.sets.map((row, i) => <li key={i}>
              <span>Serie {row.set_number ?? i + 1}</span>
              <strong>{[row.load_kg != null && !timed ? formatWeight(row.load_kg) : null,
                row.reps != null ? row.reps + (timed ? ' s' : ' reps') : null,
                row.rir != null && !timed ? 'RIR ' + (row.rir >= 3 ? '3+' : row.rir) : null].filter(Boolean).join(' · ') || 'Sin datos'}</strong>
            </li>)}
          </ol>
          {last.note && <p className="note">“{last.note}”</p>}
        </div>}
      </details>

      {warmupReps.length > 0 && !timed && (
        <details className="card warmup-context workout-fold" open={showApproach} onToggle={e => setShowApproach(e.currentTarget.open)}>
          <summary><span><strong>Calentamiento de este ejercicio</strong><small>{warmupReps.length} {warmupReps.length === 1 ? 'serie ligera' : 'series ligeras'} · {warmupReps.join(' + ')} reps{warmupReference != null ? ' · referencia: ' + formatWeight(warmupReference) : ''}</small></span><span className="workout-fold-icon" aria-hidden="true">⌄</span></summary>
          <div className="workout-fold-content">
            <ol className="workout-detail-list">
              {warmupReps.map((reps, i) => <li key={i}>
                <span>Serie {i + 1}</span>
                <strong>{reps} reps · {warmupLoads[i] != null ? formatWeight(warmupLoads[i]) : exercise.load_type === 'bodyweight' ? 'peso corporal' : warmupReference && exercise.load_type === 'plates_per_side_plus_bar' ? 'barra sin discos, si es ligera' : warmupReference != null && exercise.load_type === 'assistance' ? 'más ayuda que en la serie de trabajo' : 'carga ligera, lejos del fallo'}</strong>
              </li>)}
            </ol>
            {approach && <p className="muted">{warmupReps.length > 1 ? 'Descansa ' + approach.betweenSeconds / 60 + ' min entre aproximaciones y ' : 'Descansa '}{approach.beforeWorkSeconds / 60} min antes de empezar las series de trabajo.</p>}
            <small className="muted">Son orientativas y no se guardan como series de trabajo.</small>
          </div>
        </details>
      )}

      {sugg && timed && !curl37Active && (
        <section className={`card sugg exercise-goal-card ${sugg.kind}`}>
          <h3>Tiempo de hoy</h3>
          <p><strong>{sugg.kind === 'raise' ? 'Suma 5 s por serie' : sugg.referenceOnly ? 'Vuelve a un tiempo cómodo' : sugg.kind === 'new' ? 'Prueba el tiempo base' : 'Mantén tus últimos segundos registrados'}</strong></p>
          <p>{sugg.message}</p>
          <div className="target-chips" aria-label="Segundos objetivo">{sugg.targets.map((t, i) => <span className="target-chip" key={i}><small>S{i + 1}</small><strong>{t.reps} <small>s{sideSeconds != null ? '/lado' : ''}</small></strong></span>)}</div>
        </section>
      )}

      {sugg && !curl37Active && !timed && (
        <section className={`card sugg exercise-goal-card ${sugg.kind}`}>
          <h3>Objetivo de hoy</h3>
          {actionGoal && <p><strong>{actionGoal.text}</strong></p>}
          {suggestedWeight != null && exercise.load_type !== 'bodyweight' ? <>
            <div className="workout-reference load-preview">
              <strong>{formatWeight(suggestedWeight)}{sugg.referenceOnly ? ' · referencia anterior' : ' · carga sugerida'}</strong>
            </div>
          </> : null}
          {(sugg.kind === 'raise' || sugg.referenceOnly || sugg.showReason) && <p className="muted exercise-summary">{sugg.message}</p>}
          {actionGoal?.showTargets && (
            <div className="target-chips" aria-label="Series objetivo">{sugg.targets.map((t, i) => <span className="target-chip" key={i}><small>S{i + 1}</small><strong>{t.reps} <small>reps</small></strong>{exercise.load_type!=='bodyweight' && <b>{t.load_kg == null ? 'Sin carga' : <>{t.load_kg} <small>{LOAD_LABEL[exercise.load_type]}</small></>}</b>}</span>)}</div>
          )}
          {sugg.kind === 'raise' && !flag && !last?.uncomfortable && <p className="muted">Si decides subir, cambia el peso en tus series.</p>}

          {sugg.kind === 'new' && ref && !flag && <>
            <div className="workout-reference">
              <small>Peso inicial orientativo</small><strong>{ref.kg} {LOAD_LABEL[exercise.load_type]}</strong>
              <span>{ref.source} · {ref.sample.load_kg} {LOAD_LABEL[exercise.load_type]} × {ref.sample.reps} · {fmtDate(ref.date)}</span>
            </div>
            {canUseReference
              ? <button type="button" className="goal-apply" onClick={useReference}>Usar {ref.kg} {LOAD_LABEL[exercise.load_type]}</button>
              : hasPendingWork && <p className="muted" role="status">Referencia aplicada</p>}
          </>}
          {sugg.kind === 'new' && !ref && referenceReady && exercise.load_type !== 'bodyweight' && <><p className="muted">Sin un peso comparable en tu historial.</p>{knownVariant && sets && sets.every(r=>!r.done) && <button className="goal-apply" onClick={()=>void doReplace(knownVariant.id,false)}>Elegir {exerciseDisplayName(knownVariant)}</button>}</>}

        </section>
      )}

      {!superset && onCurl37Started && exercise.name===CURL37_EXERCISE && (curl37Active || curl37Eligible(exercise.name,remainingMinutes,!!sets?.length,!!sets?.some(r=>r.done))) && (
        <section className="card">
          <h3>Método de trabajo</h3>
          {!curl37Active && <div className="subtabs" aria-label="Método de trabajo">
            <button disabled={activating} aria-pressed={mode==='normal'} className={mode==='normal'?'active':''} onClick={()=>setMode('normal')}>Series normales</button>
            <button disabled={activating} aria-pressed={mode==='3/7'} className={mode==='3/7'?'active':''} onClick={()=>setMode('3/7')}>3/7</button>
          </div>}
          {(mode==='3/7'||curl37Active) && <p>2 bloques de 3 · 4 · 5 · 6 · 7 reps. Descansa 15 s entre miniseries y 2:30 entre bloques.</p>}
          {!curl37Active&&mode==='3/7'&&<button className="goal-apply" disabled={activating} onClick={()=>void activateCurl37()}>Iniciar 3/7</button>}
          {curl37Active&&<p role="status">{sets?.filter(r=>r.done).length ?? 0}/10 miniseries{methodRest>0?' · Descanso '+Math.floor(methodRest/60)+':'+String(methodRest%60).padStart(2,'0'):''}</p>}
        </section>
      )}
      {!curl37Active && exercise.muscle_primary==='Cuádriceps' && /extensi[oó]n.*(?:cu[aá]driceps|pierna)/i.test(exercise.name) && <details className="card exercise-context-card workout-fold">
        <summary><span><strong>Repertorio opcional · 3/7</strong><small>Solo para un día de prueba, no cambia el plan</small></span><span className="workout-fold-icon" aria-hidden="true">⌄</span></summary>
        <div className="workout-fold-content"><p>Si eliges probarlo en lugar de las series habituales, empieza con una sola ronda de extensión de cuádriceps, carga moderada y 3, 4, 5, 6 y 7 repeticiones, con 15 s entre miniseries. Detente si pierdes técnica, aparece dolor o no conservas margen.</p><p className="muted">No es una recomendación automática: no se añade volumen ni se cambia el principal. El registro especial 3/7 actual solo está disponible para el curl; no registres las miniseries como series normales ni como un récord comparable. La extensión es preferible a probarlo primero en hack.</p></div>
      </details>}
      <section className="card exercise-registration" aria-label="Registro de series">

        {superset && <div className="superset-option exercise-superset">
          <strong>Superserie {superset.side === 'first' ? 'A' : 'B'}{pairedTurn ? ` · Ronda ${pairedTurn.round}/${pairedTurn.rounds}` : ''}</strong>
          <small>{superset.blocked ? 'Bloque en pausa: uno de los dos ejercicios no está disponible o te incomodó.' : partnerIsNext ? `Sigue con ${superset.otherName}.` : pairedTurn ? `Alterna con ${superset.otherName}. Descanso después de B.` : 'Sin rondas emparejadas pendientes. Las series que sobren van por separado.'}</small>
          <button type="button" className="link" onClick={superset.onSeparate}>Hacer por separado</button>
          {superset.error && <p className="err" role="alert">{superset.error}</p>}
        </div>}
        <div className="registration-heading"><h3>Registro {!timed && <small className="muted">({LOAD_LABEL[exercise.load_type]})</small>}</h3>{sets && <span className="registration-count">{sets.filter(r=>r.done).length}/{sets.length} {curl37Active?'miniseries':'series'}</span>}</div>
        {!sets && !methodError && <p role="status" className="muted">Cargando series…</p>}
        {sets?.length === 0 && !methodError && <p className="muted">Todavía no hay series en este ejercicio.</p>}
        {!timed&&!curl37Active&&<p className="muted rir-explanation"><strong>RIR:</strong> repeticiones que podrías haber hecho de más.</p>}
        {nominalMachineBase(exercise)!=null && <p className="muted">{nominalMachineNote(exercise)}</p>}
        {sideSeconds != null && <p className="exercise-side-guide"><strong>Cambio de lado: {sideSeconds} s.</strong> Haz las {timed ? 'indicaciones de tiempo' : 'repeticiones indicadas'} por lado. Al completar ambos {superset && pairedTurn?.side === 'first' ? 'pasas al otro ejercicio de la superserie.' : 'termina la serie.'}</p>}
        {timed && (()=>{const row=sets?.find(r=>!r.done&&!r.is_warmup);if(!row)return null;const side=sideSeconds==null?'single':firstSide===row.id?'second':'first';const key=effortKey(sessionId,exercise.id,row.id,side);const first=firstEffortSeconds(effortKey(sessionId,exercise.id,row.id,'first'));return <>
          <EffortTimer key={key} clockKey={key} series={row.set_number} side={side} disabled={side==='second'&&restKind==='side'&&restRemainingSeconds>0 || !!pairedTurn&&partnerIsNext} onMeasured={seconds=>{const measured=side==='second'?bilateralSeconds(first??row.reps,seconds):seconds;patch(row.id,{reps:measured},'deferred');setMethodError('')}} />
          {side==='second'&&first!=null&&<p className="muted">Primer lado: {first} s. Si mides el segundo lado con el cronómetro, se usa el menor tiempo de ambos en el registro por lado.</p>}
        </>})()}
        <div className={'set head' + (timed ? ' timed' : '')}><span>N.º</span><span>{timed ? 'Segundos' : 'Reps'}{sideSeconds != null ? '/lado' : ''}</span>{!timed && <><span>Carga</span><span><abbr title="Repeticiones en reserva">RIR</abbr></span></>}<span>Hecha</span></div>
        <fieldset disabled={activating || mutatingRows || conflicts.length>0} style={{border:0,padding:0,margin:0,minWidth:0}}>
        {(sets ?? []).map((r) => (
          <div className={`set ${r.done ? 'done' : ''}${timed ? ' timed' : ''}`} key={r.id}>
            <span>{r.set_number}</span>
            <input aria-label={`${timed ? 'Segundos' : 'Repeticiones'} de la serie ${r.set_number}`} disabled={curl37Active&&r.done} inputMode="numeric" value={r.reps ?? ''} onChange={(e) => {if(timed){const side=sideSeconds==null?'single':firstSide===r.id?'second':'first';const key=effortKey(sessionId,exercise.id,r.id,side);if(effortState(key).stopped)clearEffortState(key)}const raw=e.target.value;if(raw!==''&&!/^\d+$/.test(raw))return;const reps=raw===''?null:Number(raw);if(reps!=null&&(!Number.isSafeInteger(reps)||reps>(timed?7200:999)))return;patch(r.id, {reps},'deferred')}} onBlur={() => {const current=setsRef.current?.find(x=>x.id===r.id);if(!current)return;if(current.done&&(!Number.isSafeInteger(current.reps)||Number(current.reps)<1)){setMethodError('Una serie hecha necesita repeticiones o segundos válidos. Recuperamos el último registro.');setSyncRevision(x=>x+1);return}void save(current)}} />
            {!timed && <><input disabled={isometricCore(exercise.name)||(curl37Active&&r.done)} aria-label={`Carga de la serie ${r.set_number}`} type="text" inputMode="decimal" value={loadDrafts[r.id] ?? (r.load_kg == null ? '' : String(r.load_kg))} onChange={(e) => { const raw = e.target.value; setLoadDrafts((cur) => ({ ...cur, [r.id]: raw })); const value = parsedLoad(raw); if (value !== undefined) patch(r.id, { load_kg: value },'deferred') }} onBlur={() => commitLoad(r.id)} />
            <select aria-label={`RIR de la serie ${r.set_number}`} disabled={isometricCore(exercise.name)||(curl37Active&&r.done)} className={needRir === r.id ? 'bad' : ''} value={r.rir == null ? '' : Math.min(r.rir, 3)} onChange={(e) => patch(r.id, { rir: e.target.value === '' ? null : Number(e.target.value) }, true)}>
              <option value="">RIR</option>
              {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n === 3 ? '3+' : n}</option>)}
            </select></>}
            <button className={r.done ? 'check on' : 'check'} disabled={curl37Active&&(r.done||methodRest>0||sets?.find(s=>!s.done)?.id!==r.id) || (!r.done && !!pairedTurn && (partnerIsNext || r.id!==pairedRow)) || (sideSeconds != null && !r.done && (sets?.find(x=>!x.done && !x.is_warmup)?.id!==r.id || (firstSide === r.id && restKind === 'side' && restRemainingSeconds > 0)))} onClick={() => toggleDone(r)} aria-pressed={!curl37Active && sideSeconds==null ? r.done : undefined} title={r.done?"Serie registrada":"Marcar serie como hecha"} aria-label={curl37Active?`Guardar miniserie ${r.set_number}`:sideSeconds != null && !r.done ? (firstSide===r.id ? 'Segundo lado hecho' : 'Primer lado hecho') : 'Serie hecha'}>{sideSeconds != null && !r.done ? (firstSide===r.id ? '2/2' : '1/2') : r.done ? '✓' : <span aria-hidden="true">○</span>}</button>
            {nominalMachineBase(exercise)!=null && <small className="muted" style={{gridColumn:'1 / -1',textAlign:'right'}}>{nominalText(exercise,loadDrafts[r.id]!==undefined ? parsedLoad(loadDrafts[r.id]) : r.load_kg)}</small>}
            {sideSeconds != null && !r.done && sets?.find(x=>!x.done && !x.is_warmup)?.id === r.id && <span className="exercise-side-stage">{firstSide === r.id ? 'Ahora completa el otro lado' : 'Marca cuando termines el primer lado'}</span>}
            {needRir===r.id && <div className="set-rir-hint"><p>¿Cuántas repeticiones más podrías haber hecho? Elige el RIR de esta serie.</p><button type="button" className="ghost" onClick={()=>{const row=setsRef.current?.find(r=>r.id===needRir);if(row)toggleDone(row,true)}}>No sé · guardar sin RIR</button></div>}
          </div>
        ))}
        </fieldset>
        {methodError&&<div className="registration-error"><p className="err" role="alert">{methodError}</p>{!sets&&<button className="ghost" onClick={()=>{setMethodError('');setSyncRevision(x=>x+1)}}>Reintentar</button>}</div>}
        {allDone && <p className="registration-complete" role="status">{pending > 0 ? '✓ Todas las series están marcadas. Hay cambios pendientes de sincronizar.' : '✓ Todas las series de este ejercicio están registradas.'}</p>}
        {!curl37Active && !superset && <div className="row">
          <button disabled={activating || !sets || mutatingRows || conflicts.length>0} onClick={addSet}>Añadir serie</button>
          {sets && sets.length > 0 && !sets[sets.length - 1].done && sets.length > 1 && (
            <button className="link" disabled={mutatingRows || conflicts.length>0 || isExerciseWritePending(sets[sets.length-1].id)} onClick={() => removeSet(sets[sets.length - 1])}>Quitar última serie</button>
          )}
        </div>}
      <section className="exercise-feedback-inline" aria-label="Tu opinión del ejercicio">
        <div className="exercise-feedback-buttons">
          <button type="button" disabled={!sets || feedbackSaving} aria-expanded={feedbackPanel==='rating'} onClick={()=>{setFeedbackError('');setFeedbackPanel(feedbackPanel==='rating'?null:'rating')}}>{rating == null ? '☆ Valorar' : `★ ${rating}/5`}</button>
          <button type="button" disabled={!sets || feedbackSaving} aria-expanded={feedbackPanel==='discomfort'} onClick={()=>{setFeedbackError('');setFeedbackPanel(feedbackPanel==='discomfort'?null:'discomfort')}}>{discomfortReason ? '⚑ Molestia anotada' : '⚐ Me molestó'}</button>
        </div>
        {feedbackPanel === 'rating' && <div className="exercise-feedback-detail">
          <div className="exercise-stars" role="group" aria-label="Valorar ejercicio">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n===1?'1 estrella':n+' estrellas'} aria-pressed={rating===n} disabled={feedbackSaving} onClick={()=>void saveFeedback('rating',n)}>{rating!=null && n<=rating?'★':'☆'}</button>)}</div>
          {rating != null && <button type="button" className="link" disabled={feedbackSaving} onClick={()=>void saveFeedback('rating',null)}>Quitar valoración</button>}
        </div>}
        {feedbackPanel === 'discomfort' && <div className="exercise-feedback-detail">
          <div className="exercise-note-card discomfort-fields">
            <label htmlFor="discomfort-area">¿Dónde?</label>
            <input id="discomfort-area" value={discomfortDraft.area} maxLength={70} placeholder="Ej.: hombro izquierdo" onChange={e=>changeDiscomfort('area',e.target.value)} />
            <label htmlFor="discomfort-moment">¿En qué momento?</label>
            <div className="discomfort-moments" role="group" aria-label="Momentos rápidos">
              {discomfortMoments.map(moment=><button type="button" key={moment} aria-pressed={discomfortDraft.moment===moment} onClick={()=>changeDiscomfort('moment',discomfortDraft.moment===moment?'':moment)}>{moment}</button>)}
            </div>
            <input id="discomfort-moment" value={discomfortDraft.moment} maxLength={110} placeholder="O escribe otro momento" onChange={e=>changeDiscomfort('moment',e.target.value)} />
            <details className="discomfort-optional">
              <summary>Añadir detalles (opcional)</summary>
              <div>
                <label htmlFor="discomfort-side">Lado</label>
                <select id="discomfort-side" value={discomfortDraft.side} onChange={e=>changeDiscomfort('side',e.target.value)}><option value="">Sin indicar</option>{discomfortSides.map(side=><option key={side}>{side}</option>)}</select>
                <label htmlFor="discomfort-sensation">¿Qué sentiste?</label>
                <input id="discomfort-sensation" value={discomfortDraft.sensation} maxLength={110} placeholder="Ej.: pinchazo" onChange={e=>changeDiscomfort('sensation',e.target.value)} />
                <label htmlFor="discomfort-level">Intensidad</label>
                <select id="discomfort-level" value={discomfortDraft.level} onChange={e=>changeDiscomfort('level',e.target.value)}><option value="">Sin indicar</option>{discomfortLevels.map(level=><option key={level}>{level}</option>)}</select>
                <label htmlFor="discomfort-cause">¿Con qué lo relacionas?</label>
                <select id="discomfort-cause" value={discomfortDraft.cause} onChange={e=>changeDiscomfort('cause',e.target.value)}><option value="">No lo sé</option>{Object.entries(causeNames).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select>
                <label htmlFor="discomfort-adjustment">Ajuste para la próxima vez (opcional)</label>
                <input id="discomfort-adjustment" value={discomfortDraft.adjustment} maxLength={180} placeholder="Ej.: revisar la altura del asiento" onChange={e=>changeDiscomfort('adjustment',e.target.value)} />
              </div>
            </details>
          </div>
          {practice && <small className="muted">Las molestias de prueba no se guardan.</small>}
          <button type="button" className="primary" disabled={feedbackSaving || !hasDiscomfortDetail(discomfortDraft)} onClick={()=>void saveFeedback('discomfort',encodeDiscomfort(discomfortDraft))}>{feedbackSaving ? 'Guardando…' : 'Guardar molestia'}</button>
          {discomfortReason && <button type="button" className="link" disabled={feedbackSaving} onClick={()=>void saveFeedback('discomfort',null)}>Quitar marca</button>}
          {!practice && <button type="button" className="link" disabled={feedbackSaving || (hasDiscomfortDetail(discomfortDraft) && encodeDiscomfort(discomfortDraft) !== encodeDiscomfort(readDiscomfort(discomfortReason)))} onClick={()=>{setChosenAlt(null);setPreview(null);setChangeError('');setFeedbackPanel(null);setAction('discomfort-change')}}>Ver alternativas</button>}
        </div>}
        {feedbackError && <p className="err" role="alert">{feedbackError}</p>}
      </section>
        {!curl37Active && !activating && sets?.length !== undefined && !sets.some(r=>r.done) && <button type="button" className="link workout-secondary" onClick={()=>{setChangeError('');setPreview(null);setChosenAlt(null);setAction('change')}}>Cambiar ejercicio</button>}
        {canRemoveFromSession && (!confirmRemove
          ? <button type="button" className="link workout-secondary" disabled={changing || !!pending || activating}
              onClick={()=>{setChangeError('');setConfirmRemove(true)}}>
              {finishedWorkingCount ? 'Quitar series pendientes' : 'Quitar del entreno'}
            </button>
          : <div className="card" role="group" aria-label="Confirmar quitar del entreno">
              <p>{finishedWorkingCount ? 'Solo se quitan las series pendientes. Las que ya hiciste quedan guardadas.' : 'Se quita de esta sesión, no de la biblioteca ni de otras rutinas.'}</p>
              <button type="button" className="primary" disabled={changing || !!pending || activating}
                onClick={()=>void doReplace(null,false)}>{changing?'Guardando…':'Sí, quitar'}</button>
              <button type="button" className="link" disabled={changing} onClick={()=>{setChangeError('');setConfirmRemove(false)}}>Cancelar</button>
              {changeError && <p className="err" role="alert">{changeError}</p>}
            </div>)}
        {!curl37Active && !activating && onDefer && canDefer(sets != null,sets?.filter(r=>r.done).length ?? 0,true) && <button type="button" className="link workout-secondary" onClick={onDefer}>◷ Más tarde</button>}
      </section>


      {allDone && postponed && <div className="card workout-postponed"><span><small>Pendiente · Serie 1</small><strong>{postponed.name}</strong></span><button type="button" className="workout-resume" onClick={postponed.onResume}>Retomar</button></div>}
      {partnerIsNext && superset && <button type="button" className="primary next" onClick={superset.onPartner}>Ir a {superset.otherName} →</button>}
      {!pairedTurn && <button
        className={allDone && postponed ? 'link workout-secondary' : allDone ? 'primary next' : 'next'}
        disabled={feedbackSaving}
        onClick={() => (nextName ? onNext() : onBack())}
      >
        {allDone && postponed ? 'Continuar ›' : nextName ? 'Siguiente: ' + nextName + ' →' : 'Volver a la sesión ✓'}
      </button>}
      {feedbackPanel !== 'discomfort' && <section className="card exercise-note-card exercise-today-note">
        <ExerciseNoteField value={note} onChange={setNote} onBlur={persistNote} disabled={!sets} />
      </section>}

      {past.length > 1 && (
        <section className="card">
          <h3>Sesiones anteriores</h3>
          {past.slice(1, 5).map((p) => (
            <div key={p.session_id} className="pastrow">
              <p className="muted">{fmtDate(p.date)}</p>
              <p>{fmtSets(p.sets,nominalMachineBase(exercise)!=null ? formatWeight : undefined)}</p>
              {p.note && <p className="note">“{p.note}”</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
