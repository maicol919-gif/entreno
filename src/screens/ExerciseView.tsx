import { useEffect, useRef, useState } from 'react'
import { useRest } from '../rest'
import { supabase } from '../lib/supabase'
import { fmtDate, fmtSets, loadPast } from '../lib/history'
import { suggest, type Suggestion } from '../lib/progression'
import type { Prescription } from '../lib/plan'
import GuidePanel from './GuidePanel'
import { getAnimatedGuide } from '../data/animatedGuides'
import { isometricCore } from '../lib/sessionDesign'
import { useData } from '../store'
import { canDefer, comparableCandidates, startingLoad } from '../lib/workoutFlow'
import { knownVariantCandidates } from '../lib/fullRotation'
import type { Exercise, PastSession, SetRow } from '../types'

const LOAD_LABEL: Record<Exercise['load_type'], string> = {
  total: 'kg',
  per_side: 'kg por lado',
  per_hand: 'kg por mano',
  plates_per_side_plus_bar: 'kg de discos por lado',
  assistance: 'kg de AYUDA',
  bodyweight: 'peso corporal',
}

const inflight = new Map<string, Promise<SetRow[]>>()

/** Series que no se pudieron guardar (sin señal). Se reintenta fuera de cualquier pantalla: sigue aunque cambies de ejercicio. */
const unsaved = new Map<string, SetRow>()

async function saveRow(row: SetRow): Promise<void> {
  const { error } = await supabase.from('sets').update({ reps: row.reps, load_kg: row.load_kg, rir: row.rir, done: row.done }).eq('id', row.id)
  if (error) unsaved.set(row.id, row)
  else unsaved.delete(row.id)
}

function flushUnsaved() {
  for (const row of [...unsaved.values()]) void saveRow(row)
}

if (typeof window !== 'undefined') {
  window.setInterval(flushUnsaved, 5000)
  window.addEventListener('online', flushUnsaved)
}

interface Props {
  exercise: Exercise
  sessionId: string
  rx: Prescription
  restSeconds: number
  /** series de aproximación sugeridas antes de la primera serie de trabajo (no se registran) */
  warmup?: number
  onBack: () => void
  onDefer?: () => void
  plannedExerciseIds?: string[]
  postponed?: {name:string; onResume:()=>void}
  remainingMinutes?: number | null
  /** nombre del siguiente ejercicio del día (null si es el último) */
  nextName: string | null
  onNext: () => void
  /** el ejercicio incomodó la última vez que se hizo */
  flag: { reason: string | null; date: string } | null
  /** reemplazos sugeridos (mismo músculo, disponibles) */
  getAlternatives: (discomfort: boolean, performed: number) => Exercise[]
  onReplace: (exerciseId: string | null, performed: number) => Promise<boolean>
}


export default function ExerciseView({ exercise, sessionId, rx, restSeconds, warmup = 0, onBack, nextName, onNext, flag, getAlternatives, onReplace, onDefer, postponed, remainingMinutes, plannedExerciseIds }: Props) {
  const [sets, setSets] = useState<SetRow[] | null>(null)
  const [loadDrafts, setLoadDrafts] = useState<Record<string, string>>({})
  const [past, setPast] = useState<PastSession[]>([])
  const [sugg, setSugg] = useState<Suggestion | null>(null)
  const [note, setNote] = useState('')
  const [noteType, setNoteType] = useState('otra')
  const [noteTypeAvailable, setNoteTypeAvailable] = useState<boolean | null>(null)
  const { start: startTimer } = useRest()
  const [needRir, setNeedRir] = useState<string | null>(null)
  const setsRef = useRef<SetRow[] | null>(null)
  const [pending, setPending] = useState(0)
  const [showGuide, setShowGuide] = useState(false)
  const [action, setAction] = useState<'menu'|'discomfort'|'change'|'discomfort-change'|null>(null)
  const [chosenAlt,setChosenAlt]=useState<string|null>(null)
  const [preview, setPreview] = useState<Exercise|null>(null)
  const [changing, setChanging]=useState(false)
  const [changeError,setChangeError]=useState('')
  const [showAnimation, setShowAnimation] = useState(false)
  const { exercises: allExercises } = useData()
  const [ref, setRef] = useState<ReturnType<typeof startingLoad>>(null)
  const [referenceReady,setReferenceReady] = useState(false)
  const [knownVariant,setKnownVariant] = useState<Exercise | null>(null)
  const excludedKey=(plannedExerciseIds??[]).join(',')
  const hasInteractiveDemo = exercise.name === 'Jalón al pecho agarre neutro' && !getAnimatedGuide(exercise.name)
  useEffect(() => {
    setsRef.current = sets
  }, [sets])

  const startRest = () => startTimer(restSeconds)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const p = await loadPast(exercise.id, sessionId)
      const s = suggest({
        last: p[0] ?? null,
        sets: rx.sets,
        repMin: rx.repMin,
        repMax: rx.repMax,
        rirTarget: rx.rirTarget,
        loadType: exercise.load_type,
        increment: exercise.min_increment_kg,
      })
      const cur = await supabase.from('sets').select('*').eq('session_id', sessionId).eq('exercise_id', exercise.id).order('set_number')
      const nt = await supabase.from('session_exercise_notes').select('note,note_type,uncomfortable,discomfort_reason,rating').eq('session_id', sessionId).eq('exercise_id', exercise.id).maybeSingle()
      let noteData = nt.data as { note?: string | null; note_type?: string | null; rating?: number | null } | null
      let canClassifyNotes = !nt.error
      if (nt.error?.code === '42703') {
        const legacy = await supabase.from('session_exercise_notes').select('note,uncomfortable,discomfort_reason,rating').eq('session_id', sessionId).eq('exercise_id', exercise.id).maybeSingle()
        noteData = legacy.data
        canClassifyNotes = false
      }
      let rows = ((cur.data ?? []) as SetRow[]).filter(r=>r.done || r.set_number<=rx.sets)
      if (rows.length === 0) {
        const key = `${sessionId}:${exercise.id}`
        let pending = inflight.get(key)
        if (!pending) {
          pending = (async () => {
            const ins = await supabase
              .from('sets')
              .insert(s.targets.map((t, i) => ({ session_id: sessionId, exercise_id: exercise.id, set_number: i + 1, reps: t.reps, load_kg: t.load_kg })))
              .select('*')
            return ((ins.data ?? []) as SetRow[]).sort((a, b) => a.set_number - b.set_number)
          })()
          inflight.set(key, pending)
        }
        rows = await pending
        inflight.delete(key)
      }
      if (cancelled) return
      setPast(p)
      setSugg(s)
      setSets(rows)
      setNote(noteData?.note ?? '')
      setNoteType(noteData?.note_type ?? 'otra')
      setNoteTypeAvailable(canClassifyNotes)
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id, sessionId, rx.sets, rx.repMin, rx.repMax, rx.rirTarget])

  async function save(row: SetRow) {
    await saveRow(row)
    setPending(unsaved.size)
  }

  // indicador de lo pendiente (el reintento en sí vive fuera del componente)
  useEffect(() => {
    const t = window.setInterval(() => setPending(unsaved.size), 1000)
    return () => window.clearInterval(t)
  }, [])

  function patch(id: string, p: Partial<SetRow>, persist = false) {
    const cur = setsRef.current
    if (!cur) return
    const next = cur.map((r) => (r.id === id ? { ...r, ...p } : r))
    setsRef.current = next // síncrono: dos toques seguidos ven siempre el estado más reciente
    setSets(next)
    // se guarda aquí y no dentro de setSets: así un cambio de pantalla inmediato no lo cancela
    if (persist) void save(next.find((r) => r.id === id)!)
  }

  function parsedLoad(value: string): number | null | undefined {
    const normalized = value.trim().replace(',', '.')
    if (normalized === '') return null
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return undefined
    const parsed = Number(normalized)
    return Number.isFinite(parsed) ? parsed : undefined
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

  function toggleDone(row: SetRow) {
    if (!row.done && isometricCore(exercise.name)) { patch(row.id, {done:true}, true); startRest(); return }
    if (!row.done && row.rir == null) {
      setNeedRir(row.id)
      return
    }
    setNeedRir(null)
    patch(row.id, { done: !row.done }, true)
    if (!row.done) startRest()
  }

  async function addSet() {
    const last = sets?.[sets.length - 1]
    const { data } = await supabase
      .from('sets')
      .insert({ session_id: sessionId, exercise_id: exercise.id, set_number: (last?.set_number ?? 0) + 1, reps: last?.reps ?? rx.repMin, load_kg: last?.load_kg ?? null })
      .select('*')
      .single()
    if (data) setSets((cur) => [...(cur ?? []), data as SetRow])
  }

  async function removeSet(row: SetRow) {
    await supabase.from('sets').delete().eq('id', row.id)
    setSets((cur) => (cur ?? []).filter((r) => r.id !== row.id))
  }

  async function saveNote() {
    await saveExerciseNote()
  }

  async function saveExerciseNote(extra: Record<string, unknown> = {}) {
    const base = { session_id: sessionId, exercise_id: exercise.id, note, ...extra }
    const payload = noteTypeAvailable ? { ...base, note_type: noteType } : base
    const { error } = await supabase.from('session_exercise_notes').upsert(payload as never)
    if (error?.code === '42703' && noteTypeAvailable) {
      setNoteTypeAvailable(false)
      await supabase.from('session_exercise_notes').upsert(base as never)
    }
  }

  // puntuación media de este ejercicio y, si es nuevo, referencia de un ejercicio parecido
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const history = await Promise.all(comparableCandidates(exercise,allExercises).map(async source=>({source, last:(await loadPast(source.id).catch(()=>[]))[0]})))
      const estimate=startingLoad(exercise,history.filter(h=>!!h.last),rx.repMin)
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
  }, [exercise.id, allExercises, rx.repMin, excludedKey])

  function useReference() {
    if (!ref || !sets) return
    setLoadDrafts({})
    for (const row of sets) if (!row.done) patch(row.id,{load_kg:ref.kg},true)
  }

  function useSuggestion() {
    if (!sugg || !sets) return
    setLoadDrafts({})
    sets.forEach((r, i) => {
      const t = sugg.targets[Math.min(i, sugg.targets.length - 1)]
      if (!r.done) patch(r.id, { reps: t.reps, load_kg: t.load_kg }, true)
    })
  }
  const last = past[0]
  async function doReplace(id:string|null,discomfort:boolean){
    if (!setsRef.current || changing || pending) return
    setChanging(true);setChangeError('')
    try {
      const n=setsRef.current.filter(x=>x.done).length
      if(discomfort)await saveExerciseNote({uncomfortable:true,discomfort_reason:'dolor'})
      if(!await onReplace(id,n))setChangeError('No se pudo cambiar. Comprueba que las series estén guardadas.')
    }finally{setChanging(false)}
  }
  const allDone = !!sets && sets.length > 0 && sets.every((r) => r.done)
  const replacementOptions = sets && (action === 'change' || action === 'discomfort-change')
    ? getAlternatives(action === 'discomfort-change', sets.filter(r => r.done).length)
    : []
  const selectedReplacement = replacementOptions.find(ex => ex.id === chosenAlt)

  if (showAnimation && hasInteractiveDemo) return (
    <div className="screen exercise-demo-screen">
      <button className="link back" onClick={() => setShowAnimation(false)}>← Volver al ejercicio</button>
      <span className="eyebrow">GUÍA VISUAL · AGARRE NEUTRO</span>
      <iframe
        className="exercise-demo-frame"
        src={`${import.meta.env.BASE_URL}demos/jalon-al-pecho/index.html?embedded=1`}
        title="Animación interactiva del jalón al pecho con agarre neutro"
        loading="eager"
        allow="fullscreen"
      />
    </div>
  )

  return (
    <div className="screen">
      <button className="link back" onClick={onBack}>← Sesión</button>
      {remainingMinutes != null && <span className="workout-time-left">{remainingMinutes} min restantes</span>}
      <div className="exercise-title-actions"><h2>{exercise.name}</h2>
        <button type="button" className="exercise-icon" aria-label="Cómo hacerlo" title="Cómo hacerlo" aria-expanded={showGuide} onClick={()=>hasInteractiveDemo ? setShowAnimation(true) : setShowGuide(v=>!v)}>▷</button>
        <button type="button" className="exercise-icon" aria-label="Opciones del ejercicio" title="Opciones" aria-expanded={!!action} onClick={()=>{setAction('menu');setChangeError('');setChosenAlt(null);setPreview(null)}}>···</button>
      </div>
      <p className="muted">{exercise.muscle_primary} · {rx.sets} × {rx.repMin}–{rx.repMax}{isometricCore(exercise.name) ? ' s' : ` · RIR ${rx.rirTarget}`}</p>
      {pending > 0 && <p className="err">Sin conexión: {pending} serie(s) pendientes de guardar.</p>}
      {exercise.fixed_note && <p className="fixed">{exercise.fixed_note}</p>}
      {flag && <p className="muted">Este ejercicio te incomodó antes.</p>}
      {showGuide && <GuidePanel key={exercise.id} exercise={exercise}/>}
      {changeError && !action && <p className="err" role="alert">{changeError}</p>}
      {action && <div className="exercise-sheet-backdrop" onClick={()=>{if(!changing) setAction(null)}}>
        <section className="card exercise-action-sheet" role="dialog" aria-modal="true" aria-label={action==='discomfort'?'Me molesta':'Opciones del ejercicio'} onClick={e=>e.stopPropagation()}>
          <button type="button" className="exercise-icon sheet-close" onClick={()=>setAction(null)} disabled={changing} aria-label="Cerrar">×</button>
          {action==='menu' ? <button className="link" onClick={()=>setAction('discomfort')}>⚠ Me molesta</button> : action==='discomfort' ? <>
            <h3>¿Te molesta?</h3><p className="muted">Lo que ya hiciste queda guardado.</p>
            <button type="button" className="primary" onClick={()=>setAction('discomfort-change')}>Ver alternativas</button>
          </> : <>
            <h3>{action==='change'?'Cambiar ejercicio':'Alternativas'}</h3>
            {!replacementOptions.length&&<p className="muted">No hay una alternativa disponible que no repita el plan.</p>}
            {replacementOptions.map(a=><div className="choice-row" key={a.id}><button className="choice" disabled={changing} aria-pressed={chosenAlt===a.id} onClick={()=>setChosenAlt(a.id)}><strong>{a.name}</strong> <span className="muted">{a.equipment}</span></button><button type="button" className="exercise-icon" aria-label={'Guía de '+a.name} title="Cómo hacerlo" onClick={()=>setPreview(preview?.id===a.id?null:a)}>▷</button>{preview?.id===a.id&&<GuidePanel key={a.id} exercise={a}/>}</div>)}
            {selectedReplacement&&<button type="button" className="primary" disabled={changing} onClick={()=>void doReplace(selectedReplacement.id,action==='discomfort-change')}>Usar {selectedReplacement.name}</button>}
            {action==='discomfort-change'&&<button className="link" disabled={changing} onClick={()=>void doReplace(null,true)}>Omitir lo que falta</button>}
            {changeError&&<p className="err" role="alert">{changeError}</p>}
          </>}
        </section>
      </div>}
      <section className="card exercise-context-card history-context">
        <span className="context-tag">TU REGISTRO ANTERIOR</span>
        <h3>Última vez</h3>
        {last ? (
          <>
            <p className="muted">{fmtDate(last.date)}</p>
            <div className="previous-set-list">{last.sets.map((set, index) => <span className="previous-set-pill" key={`${set.set_number}-${index}`}><b>S{index + 1}</b><strong>{set.reps ?? '–'} reps</strong><span>{set.load_kg ?? '–'} kg{set.rir != null ? ` · RIR ${set.rir >= 3 ? '3+' : set.rir}` : ''}</span></span>)}</div>
            {last.note && <p className="note">“{last.note}”</p>}
          </>
        ) : (
          <p className="muted">Primera vez con este ejercicio.</p>
        )}
      </section>

      {warmup > 0 && !isometricCore(exercise.name) && (
        <section className="card warmup-context">
          <div className="warmup-heading"><span aria-hidden="true">↗</span><div><span className="context-tag">PREPARA EL MOVIMIENTO</span><h3>Aproximación</h3></div></div>
          <p className="warmup-lead">{warmup} serie{warmup === 1 ? '' : 's'} ligera{warmup === 1 ? '' : 's'} antes del trabajo efectivo.</p>
          <details>
            <summary>Ver propuesta de cargas</summary>
            <p>
            {(() => {
              const w = sugg?.targets?.[0]?.load_kg
              const inc = exercise.min_increment_kg || 2.5
              const r = (f: number) => (w ? String(Math.max(inc, Math.round((w * f) / inc) * inc)) : null)
              const parts = warmup >= 2 ? [['8', r(0.5)], ['5', r(0.75)]] : [['6', r(0.6)]]
              return 'Antes de la serie 1: ' + parts.map(([reps, kg]) => '1 × ' + reps + (kg ? ' con ' + kg + ' kg' : ' ligera')).join(' y ') + ', lejos del fallo. No se registran.'
            })()}
            </p>
          </details>
        </section>
      )}

      {sugg && !isometricCore(exercise.name) && (
        <section className={`card sugg exercise-goal-card ${sugg.kind}`}>
          <span className="context-tag">TU PLAN DE TRABAJO</span>
          <h3>Objetivo de hoy</h3>
          <p>{sugg.message}</p>
          {sugg.kind !== 'new' && (
            <div className="target-chips" aria-label="Series objetivo">{sugg.targets.map((t, i) => <span className="target-chip" key={i}><small>S{i + 1}</small><strong>{t.reps} <small>reps</small></strong><b>{t.load_kg ?? '–'} <small>kg</small></b></span>)}</div>
          )}
          {sugg.kind !== 'new' && <button className="goal-apply" onClick={useSuggestion}>Aplicar a series sin marcar</button>}

          {sugg.kind === 'new' && ref && <>
            <div className="workout-reference">
              <small>Peso inicial orientativo</small><strong>{ref.kg} {LOAD_LABEL[exercise.load_type]}</strong>
              <span>{ref.source} · {ref.sample.load_kg} {LOAD_LABEL[exercise.load_type]} × {ref.sample.reps} · {fmtDate(ref.date)}</span>
            </div>
            <button type="button" className="goal-apply" disabled={!sets?.some(r=>!r.done)} onClick={useReference}>Usar {ref.kg} {LOAD_LABEL[exercise.load_type]}</button>
          </>}
          {sugg.kind === 'new' && !ref && referenceReady && exercise.load_type !== 'bodyweight' && <><p className="muted">Sin un peso comparable en tu historial.</p>{knownVariant && sets && sets.every(r=>!r.done) && <button className="goal-apply" onClick={()=>void doReplace(knownVariant.id,false)}>Elegir {knownVariant.name}</button>}</>}

        </section>
      )}

      <section className="card">
        <h3>Registro <span className="muted">({LOAD_LABEL[exercise.load_type]})</span></h3>
        <div className="set head"><span>#</span><span>{isometricCore(exercise.name)?'Seg':'Reps'}</span><span>Carga</span><span>RIR</span><span /></div>
        {(sets ?? []).map((r) => (
          <div className={`set ${r.done ? 'done' : ''}`} key={r.id}>
            <span>{r.set_number}</span>
            <input inputMode="numeric" value={r.reps ?? ''} onChange={(e) => patch(r.id, { reps: e.target.value === '' ? null : Number(e.target.value) })} onBlur={() => save(setsRef.current!.find((x) => x.id === r.id)!)} />
            <input disabled={isometricCore(exercise.name)} aria-label={`Carga de la serie ${r.set_number}`} type="text" inputMode="decimal" value={loadDrafts[r.id] ?? (r.load_kg == null ? '' : String(r.load_kg))} onChange={(e) => { const raw = e.target.value; setLoadDrafts((cur) => ({ ...cur, [r.id]: raw })); const value = parsedLoad(raw); if (value !== undefined) patch(r.id, { load_kg: value }) }} onBlur={() => commitLoad(r.id)} />
            <select disabled={isometricCore(exercise.name)} className={needRir === r.id ? 'bad' : ''} value={r.rir == null ? '' : Math.min(r.rir, 3)} onChange={(e) => patch(r.id, { rir: e.target.value === '' ? null : Number(e.target.value) }, true)}>
              <option value="">RIR</option>
              {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n === 3 ? '3+' : n}</option>)}
            </select>
            <button className={r.done ? 'check on' : 'check'} onClick={() => toggleDone(r)} aria-label="Serie hecha">✓</button>
          </div>
        ))}
        {needRir && <p className="err">Indica el RIR (repeticiones que te quedaban) antes de marcar la serie.</p>}
        <div className="row">
          <button onClick={addSet}>+ Serie</button>
          {sets && sets.length > 0 && !sets[sets.length - 1].done && sets.length > 1 && (
            <button className="link" onClick={() => removeSet(sets[sets.length - 1])}>Quitar última</button>
          )}
        </div>
        {sets?.length !== undefined && !sets.some(r=>r.done) && <button type="button" className="link workout-secondary" onClick={()=>{setChangeError('');setPreview(null);setChosenAlt(null);setAction('change')}}>Cambiar</button>}
        {onDefer && canDefer(sets != null,sets?.filter(r=>r.done).length ?? 0,true) && <button type="button" className="link workout-secondary" onClick={onDefer}>◷ Más tarde</button>}
      </section>

      {allDone && postponed && <div className="card workout-postponed"><span><small>Pendiente · Serie 1</small><strong>{postponed.name}</strong></span><button type="button" className="workout-resume" onClick={postponed.onResume}>Retomar</button></div>}
      <button
        className={allDone && postponed ? 'link workout-secondary' : allDone ? 'primary next' : 'next'}
        onClick={() => (nextName ? onNext() : onBack())}
      >
        {allDone && postponed ? 'Continuar ›' : nextName ? 'Siguiente: ' + nextName + ' →' : 'Volver a la sesión ✓'}
      </button>
      {!allDone && sets && sets.length > 0 && <p className="muted center-text">Aún tienes series sin marcar.</p>}

      <section className="card exercise-note-card">
        <h3>Nota de hoy</h3>
        <p className="muted">Un recordatorio breve para la próxima vez; se guarda automáticamente al salir del campo.</p>
        <textarea rows={3} placeholder="Ej.: asiento 3, agarre neutro o cómo se sintió el hombro…" value={note} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} />
      </section>

      {past.length > 1 && (
        <section className="card">
          <h3>Sesiones anteriores</h3>
          {past.slice(1, 5).map((p) => (
            <div key={p.session_id} className="pastrow">
              <p className="muted">{fmtDate(p.date)}</p>
              <p>{fmtSets(p.sets)}</p>
              {p.note && <p className="note">“{p.note}”</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
