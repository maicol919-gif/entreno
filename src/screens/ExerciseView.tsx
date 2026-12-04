import { useEffect, useRef, useState } from 'react'
import { useRest } from '../rest'
import { supabase } from '../lib/supabase'
import { fmtDate, fmtSets, loadPast } from '../lib/history'
import { suggest, type Suggestion } from '../lib/progression'
import type { Prescription } from '../lib/plan'
import { GUIDES, VIDEOS, videoSearchUrl } from '../data/guides'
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
  alts: Exercise[]
  onReplace: (exerciseId: string) => void
  /** "No hay esta máquina": marca el ejercicio como no disponible y devuelve reemplazos */
  onMissing: () => Promise<Exercise[]>
}

const STAR_TEXT = ['No me gustó nada', 'Casi no me gustó', 'Normal', 'Me gustó', 'Me encantó']

export default function ExerciseView({ exercise, sessionId, rx, restSeconds, warmup = 0, onBack, nextName, onNext, flag, alts, onReplace, onMissing, onDefer, postponed, remainingMinutes, plannedExerciseIds }: Props) {
  const [missingAlts, setMissingAlts] = useState<Exercise[] | null>(null)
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
  const [showVideo, setShowVideo] = useState(false)
  const [showAnimation, setShowAnimation] = useState(false)
  const [fb, setFb] = useState<'idle' | 'ask' | 'sent'>('idle')
  const [fbNote, setFbNote] = useState('')
  const { exercises: allExercises } = useData()
  const [rating, setRating] = useState<number | null>(null)
  const [avg, setAvg] = useState<{ avg: number; n: number } | null>(null)
  const [ref, setRef] = useState<ReturnType<typeof startingLoad>>(null)
  const [referenceReady,setReferenceReady] = useState(false)
  const [knownVariant,setKnownVariant] = useState<Exercise | null>(null)
  const excludedKey=(plannedExerciseIds??[]).join(',')
  const videoId = VIDEOS[exercise.name]
  const guide = GUIDES[exercise.name]
  const hasInteractiveDemo = exercise.name === 'Jalón al pecho'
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
      let rows = (cur.data ?? []) as SetRow[]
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
      setRating(noteData?.rating ?? null)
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
      const { data } = await supabase.from('session_exercise_notes').select('rating').eq('exercise_id', exercise.id).not('rating', 'is', null)
      const rs = (data ?? []).map((r) => Number(r.rating))
      if (!cancelled) setAvg(rs.length ? { avg: rs.reduce((a, b) => a + b, 0) / rs.length, n: rs.length } : null)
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

  async function saveRating(n: number | null) {
    setRating(n)
    // 1-2 estrellas = no te gustó: la próxima vez se proponen reemplazos
    const low = n != null && n <= 2
    await saveExerciseNote({ rating: n, uncomfortable: low, discomfort_reason: null })
  }

  async function sendVideoFeedback() {
    setFb('sent')
    await supabase.from('exercise_feedback').insert({ exercise_id: exercise.id, kind: 'video_no_coincide', note: fbNote || null })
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
  const allDone = !!sets && sets.length > 0 && sets.every((r) => r.done)

  if (showAnimation && hasInteractiveDemo) return (
    <div className="screen exercise-demo-screen">
      <button className="link back" onClick={() => setShowAnimation(false)}>← Volver al jalón al pecho</button>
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
      <h2>{exercise.name}</h2>
      <p className="muted">
        {exercise.muscle_primary} · {rx.sets} × {rx.repMin}-{rx.repMax} · RIR {rx.rirTarget}
        {rx.label ? ` · ${rx.label}` : ''}
        {avg ? ` · ★ ${avg.avg.toFixed(1)} (${avg.n})` : ''}
      </p>
      {pending > 0 && <p className="err">Sin conexión: {pending} serie(s) pendientes de guardar. Se reintenta solo.</p>}
      {exercise.fixed_note && <p className="fixed">📌 {exercise.fixed_note}</p>}
      {last?.note && <section className="card warn"><h3>Tu recordatorio</h3><p className="note">{last.note}</p>{last.note_type === 'tecnica' && <p className="muted"><strong>Cómo hacerlo para mí:</strong> recordatorio personal; consulta también la guía general de técnica.</p>}</section>}
      {hasInteractiveDemo && (
        <section className="card exercise-demo-entry">
          <div><span className="eyebrow">ANIMACIÓN INTERACTIVA</span><p className="muted">Recorrido completo con el mango neutro que elegiste.</p></div>
          <button className="primary" onClick={() => setShowAnimation(true)}>▶ Ver cómo hacerlo</button>
        </section>
      )}

      {flag && (
        <section className="card warn">
          <h3>La última vez no te gustó</h3>
          <p className="muted">Lo puntuaste con 1-2 estrellas ({flag.date}). Puedes reemplazarlo en tu rutina; el historial de este ejercicio se conserva.</p>
          {alts.length === 0 && <p className="muted">No encuentro reemplazos disponibles del mismo músculo. Marca más ejercicios como disponibles en Gimnasio o dime qué máquinas hay.</p>}
          {alts.map((a) => (
            <button key={a.id} className="choice" onClick={() => onReplace(a.id)}>
              Cambiar por <strong>{a.name}</strong> <span className="muted">· {a.equipment ?? ''}</span>
            </button>
          ))}
          <p className="muted">Si lo mantienes y hoy lo puntúas con 3 o más, esta alerta desaparece.</p>
        </section>
      )}

      {missingAlts && (
        <section className="card warn">
          <h3>Sin esta máquina</h3>
          <p className="muted">Quedó marcada como no disponible. Elige con qué reemplazarla en tu rutina:</p>
          {missingAlts.length === 0 && <p className="muted">No encuentro reemplazos del mismo músculo. Dímelo y lo resolvemos.</p>}
          {missingAlts.map((a) => (
            <button key={a.id} className="choice" onClick={() => onReplace(a.id)}>
              Cambiar por <strong>{a.name}</strong> <span className="muted">· {a.equipment ?? ''}</span>
            </button>
          ))}
        </section>
      )}

      <section className="card guide">
        <div className="row between">
          <h3>Cómo hacerlo</h3>
          <button className="link" onClick={() => setShowGuide((v) => !v)}>{showGuide ? 'Ocultar' : 'Ver'}</button>
        </div>
        {showGuide && guide && (
          <>
            <p><strong>Posición:</strong> {guide.setup}</p>
            <ol>{guide.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p><strong>Evita:</strong></p>
            <ul>{guide.errors.map((s) => <li key={s}>{s}</li>)}</ul>
          </>
        )}
        {showGuide && !guide && <p className="muted">Aún no hay guía escrita para este ejercicio.</p>}
        {videoId && !showVideo && <button className="primary" onClick={() => setShowVideo(true)}>▶ Ver video de la técnica</button>}
        {videoId && showVideo && (
          <div className="video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`}
              title={exercise.name}
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              loading="lazy"
            />
          </div>
        )}
        <a className="btnlink" href={videoSearchUrl(exercise.name, guide?.query)} target="_blank" rel="noreferrer">
          {videoId ? 'Buscar más videos' : '▶ Buscar videos de la técnica'}
        </a>
        {fb === 'idle' && (
          <button className="link" onClick={() => setFb('ask')}>El video o la explicación no coinciden</button>
        )}
        {fb === 'ask' && (
          <div>
            <label>¿Qué es distinto? (opcional)
              <input value={fbNote} onChange={(e) => setFbNote(e.target.value)} placeholder="Ej.: el video lo hace sentado y yo de pie" />
            </label>
            <div className="row">
              <button onClick={() => void sendVideoFeedback()}>Enviar aviso</button>
              <button className="link" onClick={() => setFb('idle')}>Cancelar</button>
            </div>
          </div>
        )}
        {fb === 'sent' && <p className="muted">Gracias: lo reviso y lo corrijo.</p>}
      </section>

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

      {warmup > 0 && (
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

      {sugg && (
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
          {sugg.kind === 'new' && !ref && referenceReady && exercise.load_type !== 'bodyweight' && <><p className="muted">Sin un peso comparable en tu historial.</p>{knownVariant && sets && sets.every(r=>!r.done) && <button className="goal-apply" onClick={()=>onReplace(knownVariant.id)}>Elegir {knownVariant.name}</button>}</>}

        </section>
      )}

      <section className="card">
        <h3>Registro <span className="muted">({LOAD_LABEL[exercise.load_type]})</span></h3>
        <div className="set head"><span>#</span><span>Reps</span><span>Carga</span><span>RIR</span><span /></div>
        {(sets ?? []).map((r) => (
          <div className={`set ${r.done ? 'done' : ''}`} key={r.id}>
            <span>{r.set_number}</span>
            <input inputMode="numeric" value={r.reps ?? ''} onChange={(e) => patch(r.id, { reps: e.target.value === '' ? null : Number(e.target.value) })} onBlur={() => save(setsRef.current!.find((x) => x.id === r.id)!)} />
            <input aria-label={`Carga de la serie ${r.set_number}`} type="text" inputMode="decimal" value={loadDrafts[r.id] ?? (r.load_kg == null ? '' : String(r.load_kg))} onChange={(e) => { const raw = e.target.value; setLoadDrafts((cur) => ({ ...cur, [r.id]: raw })); const value = parsedLoad(raw); if (value !== undefined) patch(r.id, { load_kg: value }) }} onBlur={() => commitLoad(r.id)} />
            <select className={needRir === r.id ? 'bad' : ''} value={r.rir == null ? '' : Math.min(r.rir, 3)} onChange={(e) => patch(r.id, { rir: e.target.value === '' ? null : Number(e.target.value) }, true)}>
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
        {onDefer && canDefer(sets != null,sets?.filter(r=>r.done).length ?? 0,true) && <button type="button" className="link workout-secondary" onClick={onDefer}>◷ Más tarde</button>}
      </section>

      <section className="card">
        <h3>¿Qué tal te pareció?</h3>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={rating != null && n <= rating ? 'on' : ''} onClick={() => void saveRating(rating === n ? null : n)} aria-label={`${n} estrellas`}>★</button>
          ))}
        </div>
        <p className="muted">{rating == null ? 'Opcional: 1 = no me gustó nada · 5 = me encantó. Sirve para elegir tus ejercicios preferidos.' : STAR_TEXT[rating - 1]}</p>
        <button className="link" onClick={() => { if (window.confirm('¿Marcar "' + exercise.name + '" como no disponible en tu gimnasio?')) void onMissing().then(setMissingAlts) }}>No hay esta máquina</button>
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
