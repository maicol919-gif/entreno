import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type PendingSession = { id: string; date: string; name: string; count: number }
type Props = {
  mount: HTMLElement
  sessions: PendingSession[]
  onFinish: (id: string) => Promise<string | null>
}

const shortDate = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const displayDate = (date: string, format: Intl.DateTimeFormat) => format.format(new Date(date + 'T12:00:00Z'))

export default function WorkoutNotifications({ mount, sessions, onFinish }: Props) {
  const panel = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const saving = useRef(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const panelId = useId()
  const titleId = useId()
  const selected = sessions.find((session) => session.id === selectedId)
  const label = sessions.length === 0 ? 'Notificaciones'
    : 'Notificaciones: ' + sessions.length + (sessions.length === 1 ? ' pendiente' : ' pendientes')

  function select(id: string | null) {
    setSelectedId(id)
    setConfirm(false)
    setError('')
    requestAnimationFrame(() => { if (panel.current?.open) title.current?.focus() })
  }

  async function finish() {
    if (!selected || !confirm || saving.current) return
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

  return createPortal(<>
    <button className="notification-bell" type="button" aria-label={label} aria-haspopup="dialog" aria-controls={panelId}
      onClick={() => { select(null); panel.current?.showModal() }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9m-8 12a2 2 0 0 0 4 0" />
      </svg>
      {sessions.length > 0 && <span className="notification-count" aria-hidden="true">{sessions.length}</span>}
    </button>
    <dialog id={panelId} ref={panel} className="notification-sheet" aria-labelledby={titleId}
      onCancel={(event) => { if (saving.current) event.preventDefault() }}>
      <div className="notification-handle" aria-hidden="true" />
      <div className="notification-heading">
        {selected ? <button className="notification-back" type="button" disabled={busy} onClick={() => select(null)}>‹ Notificaciones</button> : <h2 id={titleId} ref={title} tabIndex={-1}>Notificaciones</h2>}
        <button className="notification-dismiss" aria-label="Cerrar notificaciones" type="button"
          disabled={busy} onClick={() => panel.current?.close()}>×</button>
      </div>
      {selected ? <>
        <h2 id={titleId} ref={title} tabIndex={-1}>Entrenamiento sin cerrar</h2>
        <p className="notification-date">{displayDate(selected.date, longDate)}</p>
        <p className="muted">{selected.name}</p>
        <div className="notification-saved">
          <strong>{selected.count} {selected.count === 1 ? 'serie guardada' : 'series guardadas'}</strong>
          <p className="muted">No tienes que repetir el entreno.</p>
        </div>
        <div className="notification-actions">
          {error && <p className="err" role="alert">{error}</p>}
          {confirm ? <>
            <p>¿Confirmas que entrenaste? Tus pesos, repeticiones y notas se conservan.</p>
            <button type="button" className="primary" disabled={busy} onClick={() => void finish()}>{busy ? 'Cerrando…' : 'Confirmar que entrené'}</button>
            <button type="button" className="link" disabled={busy} onClick={() => { setConfirm(false); setError('') }}>Cancelar</button>
          </> : <>
            <button type="button" className="primary" onClick={() => setConfirm(true)}>Cerrar esta sesión</button>
            <p className="muted">Te pedirá confirmar antes de cerrar.</p>
          </>}
        </div>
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
      </> : <p className="muted notification-empty">No tienes notificaciones pendientes.</p>}
    </dialog>
  </>, mount)
}
