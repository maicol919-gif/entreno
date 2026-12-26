import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'
import { reviewCardioTime, reviewGroups, type ReviewCardio, type ReviewSet } from '../lib/savedWorkoutReview'
import type { Exercise } from '../types'

type PendingSession = { id: string; date: string; name: string; count: number }
type Props = {
  mount: HTMLElement
  sessions: PendingSession[]
  exercises: Exercise[]
  onFinish: (id: string) => Promise<string | null>
}

type Review = { status: 'loading' | 'error' } | { status: 'ready'; sets: ReviewSet[]; cardio: ReviewCardio[] }

const shortDate = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const displayDate = (date: string, format: Intl.DateTimeFormat) => format.format(new Date(date + 'T12:00:00Z'))

export default function WorkoutNotifications({ mount, sessions, exercises, onFinish }: Props) {
  const panel = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const saving = useRef(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [review, setReview] = useState<Review>({ status: 'loading' })
  const [retry, setRetry] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const panelId = useId()
  const titleId = useId()
  const selected = sessions.find((session) => session.id === selectedId)
  const label = sessions.length === 0 ? 'Sesiones pendientes'
    : 'Sesiones pendientes: ' + sessions.length

  const groups = review.status === 'ready' ? reviewGroups(review.sets, exercises) : []

  useEffect(() => {
    if (!reviewing || !selectedId) return
    const request = new AbortController()
    void (async () => {
      try {
        const [sets, cardio] = await Promise.all([
          supabase.from('sets').select('id,exercise_id,set_number,reps,load_kg,is_warmup')
            .eq('session_id', selectedId).eq('done', true).order('set_number').order('id').abortSignal(request.signal),
          supabase.from('cardio_logs').select('id,machine,minutes,protocol').eq('session_id', selectedId).order('id').abortSignal(request.signal),
        ])
        if (request.signal.aborted) return
        if (sets.error || cardio.error || !sets.data || !cardio.data) {
          setReview({ status: 'error' })
        } else {
          setReview({ status: 'ready', sets: sets.data, cardio: cardio.data })
        }
      } catch {
        if (!request.signal.aborted) setReview({ status: 'error' })
      }
    })()
    return () => request.abort()
  }, [selectedId, reviewing, retry])

  function select(id: string | null) {
    setSelectedId(id)
    setReviewing(false)
    setReview({ status: 'loading' })
    setExpanded(null)
    setError('')
    if (panel.current) panel.current.scrollTop = 0
    requestAnimationFrame(() => { if (panel.current?.open) title.current?.focus() })
  }

  async function finish() {
    if (!selected || !reviewing || review.status !== 'ready' || review.sets.length === 0 || saving.current) return
    saving.current = true
    setBusy(true)
    setError('')
    try {
      const problem = await onFinish(selected.id)
      if (problem) setError(problem)
      else select(null)
    } catch {
      setError('No se pudo comprobar el cierre. Revisa la bandeja antes de volver a intentarlo.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  if (!sessions.length && !busy) return null
  return createPortal(<>
    <button className="notification-bell" type="button" aria-label={label} aria-haspopup="dialog" aria-controls={panelId}
      onClick={() => { select(null); panel.current?.showModal() }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9m-8 12a2 2 0 0 0 4 0" />
      </svg>
      <span className="pending-session-label">Pendientes</span>{sessions.length > 0 && <span className="notification-count" aria-hidden="true">{sessions.length}</span>}
    </button>
    <dialog id={panelId} ref={panel} className="notification-sheet" aria-labelledby={titleId}
      onCancel={(event) => { if (saving.current) event.preventDefault() }}>
      <div className="notification-handle" aria-hidden="true" />
      <div className="notification-heading">
        {selected ? <button className="notification-back" type="button" disabled={busy} onClick={() => select(null)}>‹ Sesiones pendientes</button> : <h2 id={titleId} ref={title} tabIndex={-1}>Sesiones pendientes</h2>}
        <button className="notification-dismiss" aria-label="Cerrar sesiones pendientes" type="button"
          disabled={busy} onClick={() => panel.current?.close()}>×</button>
      </div>
      {selected ? <>
        <h2 id={titleId} ref={title} tabIndex={-1}>{reviewing ? 'Revisar sesión' : 'Entrenamiento sin cerrar'}</h2>
        <p className="notification-date">{displayDate(selected.date, longDate)}</p>
        <p className="muted">{selected.name}</p>
        {reviewing ? <>
          {review.status === 'loading' && <p role="status" className="notification-saved">Cargando lo que guardaste…</p>}
          {review.status === 'error' && <div className="notification-saved">
            <p role="alert">No se pudo leer lo guardado. No se cerró la sesión.</p>
            <button type="button" className="link" onClick={() => { setReview({ status: 'loading' }); setRetry((n) => n + 1) }}>Reintentar</button>
          </div>}
          {review.status === 'ready' && <>
            <div className="notification-saved notification-review-count">
              <strong>{review.sets.length} {review.sets.length === 1 ? 'serie guardada' : 'series guardadas'}</strong>
            </div>
            {groups.length === 0 && <p className="muted">No hay series para confirmar.</p>}
            {groups.length > 0 && <ul className="notification-review-list" aria-label="Ejercicios guardados">
              {groups.map((group, index) => {
                const open = expanded === group.id
                const detailsId = panelId + '-series-' + index
                const compactTime = group.timed && group.sets.length <= 2 && group.sets.every((set) => set.repsLabel)
                return <li key={group.id} className={open ? 'expanded' : undefined}>
                  <button type="button" className="notification-review-row" aria-expanded={open} aria-controls={detailsId}
                    onClick={() => setExpanded(open ? null : group.id)}>
                    <strong>{group.name}</strong>
                    <span>{compactTime ? group.sets.map((set) => set.repsLabel).join(' · ') : group.sets.length + (group.sets.length === 1 ? ' serie' : ' series')} <span aria-hidden="true">{open ? '⌃' : '⌄'}</span></span>
                  </button>
                  <ul id={detailsId} hidden={!open} className="notification-review-sets">
                    {open && group.sets.map((set) => <li key={set.id}>{set.set_number} · {set.value}{set.is_warmup && <small>Calentamiento</small>}</li>)}
                  </ul>
                </li>
              })}
            </ul>}
            <section className="notification-review-cardio" aria-label="Cardio guardado">
              {review.cardio.length === 0 ? <p><span>Cardio</span><span>Sin registro</span></p>
                : review.cardio.map((row) => <p key={row.id}><span>{row.machine || 'Cardio'}</span><span>{reviewCardioTime(row.minutes, row.protocol)}</span></p>)}
            </section>
          </>}
          <div className="notification-actions">
            {error && <p className="err" role="alert">{error}</p>}
            <button type="button" className="primary" disabled={busy || review.status !== 'ready' || !review.sets.length}
              onClick={() => void finish()}>{busy ? 'Cerrando…' : 'Confirmar cierre'}</button>
            <p className="muted">Pasa al historial sin cambiar lo guardado.</p>
          </div>
        </> : <>
          <div className="notification-saved">
            <strong>{selected.count} {selected.count === 1 ? 'serie guardada' : 'series guardadas'}</strong>
          </div>
          <div className="notification-actions">
            <button type="button" className="primary" onClick={() => {
              setReviewing(true)
              requestAnimationFrame(() => { if (panel.current?.open) title.current?.focus() })
            }}>Revisar y cerrar</button>
            <p className="muted">Verás lo guardado antes de confirmar.</p>
          </div>
        </>}
      </> : sessions.length > 0 ? <>
        <p className="notification-kicker">Pendientes</p>
        <ul className="notification-list">
          {sessions.map((session) => <li key={session.id}>
            <button type="button" onClick={() => select(session.id)} className="notification-entry">
              <span className="notification-dot" aria-hidden="true">•</span>
              <span><strong>{displayDate(session.date, shortDate)} · {session.name}</strong><small>Entrenamiento sin cerrar</small></span>
              <span className="notification-chevron" aria-hidden="true">›</span>
            </button>
          </li>)}
        </ul>
      </> : <p className="muted notification-empty">No tienes sesiones pendientes.</p>}
    </dialog>
  </>, mount)
}
