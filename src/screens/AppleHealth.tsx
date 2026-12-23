import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { HEALTH_METRICS, autoExportLink, formatHealthValue, healthDate, healthRowsForDay, healthDayBracket, selectedHealthPayload } from '../lib/appleHealth'
import type { HealthDaily, HealthStatus, HealthWorkout } from '../lib/appleHealth'
import './AppleHealth.css'

const when = (date: string) => new Date(date).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' })

export default function AppleHealth() {
  const [day, setDay] = useState(() => healthDate(new Date()))
  const [metrics, setMetrics] = useState<HealthDaily[]>([])
  const [workouts, setWorkouts] = useState<HealthWorkout[]>([])
  const [status, setStatus] = useState<HealthStatus | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [token, setToken] = useState('')
  const load = useCallback(async () => {
    const bracket = healthDayBracket(day)
    const [ds, ms, ws] = await Promise.all([
      supabase.rpc('health_link_status'),
      supabase.from('health_daily_metrics').select('day,metric,source,value,unit,updated_at').eq('day', day),
      supabase.from('health_imported_workouts').select('external_id,name,started_at,finished_at,duration_seconds,source,updated_at').gte('started_at', bracket.from).lt('started_at', bracket.until).order('started_at', { ascending: false }).limit(200),
    ])
    if (ds.error || ms.error || ws.error) {
      setError('Salud aún no está disponible o no se pudo conectar. Tu historial de Entreno sigue intacto.')
      setStatus(null); setMetrics([]); setWorkouts([])
      return
    }
    setError(''); setStatus(ds.data as HealthStatus); setMetrics((ms.data ?? []) as HealthDaily[]); setWorkouts((ws.data ?? []) as HealthWorkout[])
  }, [day])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const refresh = () => { if (!document.hidden) void load() }
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 60_000)
    return () => { document.removeEventListener('visibilitychange', refresh); window.clearInterval(timer) }
  }, [load])

  async function connect() {
    if (status?.linked && !window.confirm('Se invalidará el enlace anterior. ¿Generar uno nuevo?')) return
    setBusy(true); setMessage(''); setToken('')
    try {
      const r = await supabase.rpc('health_create_link')
      if (r.error || typeof r.data !== 'string') throw new Error('No se pudo generar el enlace.')
      setToken(r.data); await load()
      setMessage('Enlace privado generado. Abre y revisa las dos configuraciones en el iPhone antes de activarlas.')
    } catch { setMessage('No se pudo generar el enlace. Inténtalo de nuevo.') }
    finally { setBusy(false) }
  }
  async function disconnect() {
    if (!window.confirm('¿Desactivar nuevos envíos? Los datos importados se conservan.')) return
    setBusy(true)
    try {
      const r = await supabase.rpc('health_revoke_link')
      if (r.error) throw r.error
      setToken(''); setMessage('Enlace revocado.'); await load()
    } catch { setMessage('No se pudo revocar el enlace.') }
    finally { setBusy(false) }
  }
  async function importFile(file?: File) {
    if (!file) return
    if (file.size > 2_000_000) { setMessage('El archivo excede 2 MB. Exporta un intervalo más corto.'); return }
    setBusy(true); setMessage('')
    try {
      const payload = selectedHealthPayload(JSON.parse(await file.text()))
      const r = await supabase.rpc('health_import_export', { payload })
      if (r.error) throw r.error
      setMessage(r.data > 0 ? 'Datos importados: ' + r.data + ' registros procesados. No se modificaron sesiones de Entreno.' : 'No se encontró ningún dato compatible en el archivo.')
      await load()
    } catch {
      setMessage('No se pudo importar. Usa JSON v2 de Salud con resumen diario y unidades sin localizar.')
    } finally { setBusy(false) }
  }
  const link = (kind: 'healthMetrics' | 'workouts') => autoExportLink(kind, import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, token)
  const onDay = workouts.filter(w => healthDate(new Date(w.started_at)) === day)

  return <div className="screen health-screen">
    <div className="health-heading">
      <div><h2>Salud</h2><p className="muted">Galaxy Watch · Apple Salud</p></div>
      <button className="ghost" onClick={() => void load()}>Actualizar</button>
    </div>
    <section className="card">
      <h3>Sincronización</h3>
      {error ? <p className="muted" role="status">{error}</p> : status ? <>
        <p className={status.lastSync ? 'ok' : 'muted'}>{status.lastSync ? 'Último envío: ' + when(status.lastSync) : status.linked ? 'Enlace creado · esperando el primer envío' : 'Aún no conectado'}</p>
        <p className="muted">Los datos quedan en tu cuenta. No modifican tus sesiones, pesos ni recomendaciones de entrenamiento.</p>
      </> : <p className="muted">Comprobando conexión…</p>}
    </section>
    {!error && <><label>Fecha <input type="date" value={day} max={healthDate(new Date())} onChange={e => setDay(e.target.value || healthDate(new Date()))} /></label>
    <div className="health-grid">
      {HEALTH_METRICS.map(m => {
        const rows = healthRowsForDay(metrics, day, m.key)
        return <section className="card health-metric" key={m.key}>
          <h3>{m.name}</h3>
          {!rows.length ? <><strong>—</strong><small className="muted">Sin datos</small></> : rows.map(row => <div key={row.source} className="health-reading">
              <strong>{formatHealthValue(m.key, row.value)} {m.key === 'sleep_analysis' ? '' : m.unit}</strong>
              <small className="muted">{row.source}</small>
            </div>)}
          {rows.length > 1 && <small className="muted">Fuentes separadas, no se suman.</small>}
        </section>
      })}
    </div>
    <section className="card">
      <h3>Actividad del reloj</h3>
      {onDay.length ? onDay.map(w => <div className="health-workout" key={w.external_id}><div><strong>{w.name}</strong><small className="muted">{when(w.started_at)} · {w.source}</small></div><strong>{Math.round(w.duration_seconds/60)} min</strong></div>) : <p className="muted">No hay entrenamientos importados para esta fecha.</p>}
      <p className="muted">Las actividades de Salud se muestran aparte del historial de Entreno.</p>
    </section>
    <details className="card">
      <summary>Conectar iPhone</summary>
      <p>La app web no puede leer Apple Salud directamente. Puedes probar un puente en el iPhone, como Health Auto Export, que exporta con tu autorización. La automatización puede ser de pago y iOS puede retrasar los envíos.</p>
      <p className="muted">Selecciona solo las métricas indicadas. Desactiva la localización de unidades y las rutas de entrenamiento. No envíes otros datos de salud.</p>
      <button className="primary" disabled={busy || !status} onClick={() => void connect()}>{status?.linked ? 'Generar nuevo enlace' : 'Crear enlace privado'}</button>
      {token && <div className="health-links">
        <p>Desde el iPhone, abre cada configuración en Health Auto Export y revisa las métricas antes de activar. El enlace de configuración solo aparece aquí; si cierras esta pantalla necesitarás regenerarlo para configurar de nuevo.</p>
        <a className="health-link" href={link('healthMetrics')}>Configurar métricas</a>
        <a className="health-link" href={link('workouts')}>Configurar entrenamientos</a>
        <p className="muted">No compartas estos enlaces; permiten enviar datos a tu cuenta. Prueba «Ejecutar ahora» y comprueba la fecha de último envío.</p>
      </div>}
      {status?.linked && <button className="ghost" disabled={busy} onClick={() => void disconnect()}>Desconectar envíos</button>}
    </details>
    <details className="card">
      <summary>Importar archivo JSON</summary>
      <p className="muted">Alternativa manual: importa JSON v2 con resumen diario. Los registros existentes se actualizan por fecha, métrica y fuente o ID de actividad, sin sumar duplicados.</p>
      <label>Seleccionar archivo<input type="file" accept=".json,application/json" disabled={busy} onChange={e => { void importFile(e.target.files?.[0]); e.target.value = '' }} /></label>
    </details>
    {message && <p className="muted" role="status">{message}</p>}
    </>}
  </div>
}
