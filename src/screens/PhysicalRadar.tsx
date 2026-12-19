import { useState, type FormEvent } from 'react'
import { emptyRadar, isRadarReminderWeeks, parseRadar, RADAR_AREAS, RADAR_REMINDER_WEEKS, RADAR_UNITS, radarComparison, radarDateAfter, reminderDue, updateRadarReminder, validMark, type Area, type RadarState } from '../lib/physicalRadar'
import './PhysicalRadar.css'
const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
const pct = new Intl.NumberFormat('es-ES', { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 })
const dateText = (date: string) => date.split('-').reverse().join('/')
function point(i: number, radius: number) {
  const angle = i * Math.PI / 3 - Math.PI / 2
  return [120 + radius * Math.cos(angle), 106 + radius * Math.sin(angle)].join(',')
}
export default function PhysicalRadar({ account, onExit }: { account: string; onExit: () => void }) {
  const key = 'entreno.physical-radar.v1:' + account
  const [initial] = useState(() => {
    try { return { state: parseRadar(localStorage.getItem(key)), error: false } }
    catch { return { state: emptyRadar(), error: true } }
  })
  const [state, setState] = useState(initial.state)
  const [status, setStatus] = useState('')
  const [error, setError] = useState(false)
  const [editing, setEditing] = useState<Area | null>(null)
  const today = radarDateAfter(new Date(), 0)
  const marks = RADAR_AREAS.map(([area]) => radarComparison(state.marks, area))
  const due = reminderDue(state.remind, today)
  function save(next: RadarState, message: string) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setState(next)
      setStatus(message)
      setError(false)
      return true
    } catch { setError(true); setStatus('No se pudo guardar en este navegador.'); return false }
  }
  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    const item = { area: editing, test: String(f.get('test')).trim(), value: Number(String(f.get('value')).trim().replace(',', '.')), unit: f.get('unit'), direction: f.get('direction'), date: f.get('date'), id: crypto.randomUUID() }
    if (!validMark(item) || item.date > today) { setError(true); setStatus('Comprueba la fecha y escribe una marca mayor que cero.'); return }
    let previous: RadarState
    try { previous = parseRadar(localStorage.getItem(key)) } catch { setError(true); setStatus('No se pudo leer el radar. No se sobrescribió nada.'); return }
    if (save({ ...previous, marks: [...previous.marks, item] }, 'Marca guardada.')) setEditing(null)
  }
  function setIntervalWeeks(value: string) {
    const intervalWeeks = Number(value)
    if (!isRadarReminderWeeks(intervalWeeks)) return
    try {
      const previous = parseRadar(localStorage.getItem(key))
      save({ ...previous, intervalWeeks }, 'Frecuencia guardada.')
    } catch { setError(true); setStatus('No se pudo leer el radar. No se sobrescribió nada.') }
  }
  function schedule(action: 'regular' | 'snooze' | 'remove', message: string) {
    try {
      const current = parseRadar(localStorage.getItem(key))
      save(updateRadarReminder(current, new Date(), action), message)
    } catch { setError(true); setStatus('No se pudo leer el radar. No se sobrescribió nada.') }
  }

  return <section className="screen physical-radar" aria-labelledby="radar-title">
    <button className="ghost" type="button" onClick={onExit}>‹ Progreso</button>
    <h2 id="radar-title">Radar personal</h2>
    <p>Compara tus marcas, no tu nivel con el de otras personas. Registra solo lo que quieras seguir, sin cambiar tu rutina.</p>
    <p className="muted">Las marcas y los avisos se guardan en este navegador. Los avisos aparecen dentro de Entreno, no como notificaciones del móvil.</p>
    {initial.error ? <p role="alert">No se pudo abrir el radar. No se modificaron las marcas guardadas.</p> : <>
      {marks.some(m => m?.change != null) && <figure className="card radar-chart">
        <svg viewBox="0 0 240 214" aria-hidden="true">
          {[27, 51, 75].map(r => <polygon key={r} points={RADAR_AREAS.map((_, i) => point(i, r)).join(' ')} className={r === 51 ? 'radar-zero' : 'radar-grid'} />)}
          {RADAR_AREAS.map(([area, label], i) => {
            const [x, y] = point(i, 93).split(',')
            const change = marks[i]?.change
            return <g key={area}><line x1="120" y1="106" x2={point(i, 75).split(',')[0]} y2={point(i, 75).split(',')[1]} className="radar-grid" />
              <text x={x} y={Number(y) + 4} textAnchor="middle">{label}</text>
              {change != null && <circle cx={point(i, 51 + Math.max(-1, Math.min(1, 4 * change)) * 24).split(',')[0]} cy={point(i, 51 + Math.max(-1, Math.min(1, 4 * change)) * 24).split(',')[1]} r="4" className="radar-dot" />}
            </g>
          })}
        </svg>
        <figcaption className="muted">Línea central: marca anterior. Fuera: mejora. Dentro: retroceso. Sin dato comparable, no hay punto. Escala visual hasta ±25 %; abajo está el cambio exacto.</figcaption>
      </figure>}
      <section className="card radar-reminder" aria-label="Aviso del radar">
        <h3>Aviso en Entreno</h3>
        <p>{due ? 'Ya puedes revisar tus marcas o posponer el aviso.' : state.remind ? 'Próximo aviso: ' + dateText(state.remind) : 'Sin aviso activo.'}</p>
        <label className="radar-frequency">Frecuencia del aviso
          <select value={state.intervalWeeks} onChange={(event) => setIntervalWeeks(event.target.value)}>
            {RADAR_REMINDER_WEEKS.map(weeks => <option value={weeks} key={weeks}>Cada {weeks} semanas</option>)}
          </select>
        </label>
        {state.remind && <p className="muted">Cambiar la frecuencia no mueve la fecha de este aviso. Se aplica al marcar la revisión como hecha.</p>}
        <div className="radar-actions">
          {due ? <>
            <button type="button" onClick={() => schedule('regular', 'Revisión hecha. Próximo aviso programado.')}>Revisión hecha</button>
            <button type="button" onClick={() => schedule('snooze', 'Aviso pospuesto 7 días.')}>Posponer 7 días</button>
          </> : !state.remind && <button type="button" onClick={() => schedule('regular', 'Aviso guardado en la app.')}>Avisar en {state.intervalWeeks} semanas</button>}
          {state.remind && <button type="button" onClick={() => schedule('remove', 'Aviso desactivado.')}>Quitar aviso</button>}
        </div>
      </section>
      {status && <p role={error ? 'alert' : 'status'}>{status}</p>}
      <div className="radar-areas">
        {RADAR_AREAS.map(([id, label], i) => {
          const info = marks[i]
          return <section className="card radar-area" key={id} aria-label={label}>
            <h3>{label}</h3>
            {info ? <>
              <p>{info.latest.test}: <strong>{fmt.format(info.latest.value)} {info.latest.unit}</strong> · {dateText(info.latest.date)}</p>
              {info.previous && info.change !== null ? <p>Anterior: {fmt.format(info.previous.value)} {info.previous.unit} · {dateText(info.previous.date)}. Cambio: <strong>{pct.format(info.change)}</strong></p> : <p className="muted">Sin una marca anterior comparable.</p>}
              {info.history.length > 1 && <details><summary>Historial de {label.toLowerCase()}</summary><ul>{info.history.map(m => <li key={m.id}>{dateText(m.date)} · {m.test}: {fmt.format(m.value)} {m.unit}</li>)}</ul></details>}
            </> : <p className="muted">Sin marcas todavía.</p>}
            {editing === id ? <form key={id} className="radar-form" onSubmit={record}>
              <label>Prueba o ejercicio<input name="test" defaultValue={info?.latest.test} maxLength={70} required autoFocus /></label>
              <label>Marca<input name="value" inputMode="decimal" placeholder="Ej. 25,5" required /></label>
              <label>Unidad<select name="unit" defaultValue={info?.latest.unit ?? 'kg'}>{RADAR_UNITS.map(u => <option key={u}>{u}</option>)}</select></label>
              <label>Qué mejora<select name="direction" defaultValue={info?.latest.direction ?? 'more'}><option value="more">Una marca mayor</option><option value="less">Una marca menor</option></select></label>
              <label>Fecha<input name="date" type="date" max={today} defaultValue={today} required /></label>
              <div className="radar-actions"><button type="submit">Guardar marca</button><button type="button" onClick={() => setEditing(null)}>Cancelar</button></div>
            </form> : <button type="button" onClick={() => {setEditing(id); setStatus('')}}>Añadir marca</button>}
          </section>
        })}
      </div>
    </>}
  </section>
}
