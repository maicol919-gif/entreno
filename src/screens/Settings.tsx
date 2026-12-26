import { useState } from 'react'
import { supabase } from '../lib/supabase'
import EquipmentAndPhotos from './Gym'
import { useData } from '../store'
import { collectTrainingBackup } from '../lib/trainingBackup'
import { requestUpdateCheck } from '../lib/updateRequest'

const SOUND_KEY = 'entreno.sound.enabled'

export default function SettingsTab() {
  const { settings, reload, account } = useData()
  const [equipmentOpen,setEquipmentOpen]=useState(false)
  const [offset, setOffset] = useState(String(settings.week_offset ?? 0))
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== 'false' } catch { return true } })
  const [exporting, setExporting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function saveCycle() {
    const next = Math.round(Number(offset) || 0)
    const confirmed = window.confirm(`Vista previa del cambio\n\nAjuste actual: ${settings.week_offset ?? 0}\nNuevo ajuste: ${next}\n\n¿Guardar la corrección del ciclo?`)
    if (!confirmed) return
    const session = await supabase.auth.getSession()
    if (session.error || session.data.session?.user.id !== account) { setMsg('No se pudo guardar: la cuenta cambió.'); return }
    const { error } = await supabase.from('settings').upsert({ user_id:account, mesocycle_start: settings.mesocycle_start, rest_seconds: settings.rest_seconds, week_offset: next })
    setMsg(error ? `No se pudo guardar: ${error.message}` : 'Corrección del ciclo guardada.')
    await reload()
  }

  function toggleSound(value: boolean) {
    setSound(value)
    try { localStorage.setItem(SOUND_KEY, String(value)) } catch { setMsg('No se pudo guardar la preferencia en este dispositivo.'); return }
    setMsg(value ? 'Avisos sonoros activados en este dispositivo.' : 'Avisos sonoros desactivados en este dispositivo.')
  }

  async function exportAll() {
    if (exporting) return
    setExporting(true)
    setMsg(null)
    let changed = false
    const { data: guard } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user.id !== account) changed = true
    })
    try {
      const sameAccount = async () => {
        if (changed) return false
        const session = await supabase.auth.getSession()
        return !session.error && session.data.session?.user.id === account && !changed
      }
      const out = await collectTrainingBackup(account, async (table, keys, start, end) => {
        let query = supabase.from(table).select('*', { count:'exact' }).eq('user_id', account)
        for (const key of keys) query = query.order(key, { ascending:true })
        const result = await query.range(start,end)
        return { rows:result.data, count:result.count, error:result.error }
      }, sameAccount)
      if (!await sameAccount()) throw new Error('La cuenta cambió durante el respaldo.')
      const blob = new Blob([JSON.stringify(out, null, 1)], { type:'application/json' })
      const a = document.createElement('a')
      const url = URL.createObjectURL(blob)
      try {
        a.href = url
        a.download = `entreno-respaldo-${new Date().toISOString().slice(0,10)}.json`
        document.body.append(a)
        a.click()
      } finally {
        a.remove()
        window.setTimeout(() => URL.revokeObjectURL(url),60_000)
      }
      setMsg('Respaldo de entrenamiento preparado. Guárdalo de forma privada.')
    } catch (error) {
      setMsg('No se pudo descargar el respaldo: ' + (error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.'))
    } finally { guard.subscription.unsubscribe(); setExporting(false) }
  }

  async function forceUpdate() {
    if (checking) return
    setChecking(true)
    setMsg(null)
    try {
      const result = await requestUpdateCheck()
      setMsg(result === 'available' ? 'Hay una actualización. Usa el aviso de la parte superior cuando sea seguro.'
        : result === 'current' ? 'La versión publicada está al día.'
        : 'No se pudo comprobar la actualización ahora. Revisa la conexión.')
    } finally { setChecking(false) }
  }

  return (
    <div className="screen">
      <h2>Ajustes</h2>
      {msg && <p className={msg.startsWith('No se pudo') ? 'err' : 'ok'} role="status">{msg}</p>}
      <section className="card">
        <h3>Ciclo de entrenamiento</h3>
        <p className="muted">La semana avanza al completar el Día 5. La corrección solo cambia el cálculo de la semana y no modifica sesiones ni cargas.</p>
        <label>Ajuste de semana (0 = automático; +1 adelanta, −1 retrasa)<input inputMode="numeric" value={offset} onChange={(e) => setOffset(e.target.value)} /></label>
        <p className="fixed">Vista previa: ajuste {settings.week_offset ?? 0} → {Math.round(Number(offset) || 0)}.</p>
        <button className="primary" onClick={saveCycle}>Revisar y guardar</button>
      </section>
      <section className="card">
        <h3>Avisos sonoros</h3>
        <label className="check-row"><input type="checkbox" checked={sound} onChange={(e) => toggleSound(e.target.checked)} /><span>Sonido al cambiar tramo de cardio y al terminar el descanso</span></label>
      </section>
      <details className="card equipment-and-photos" onToggle={event=>setEquipmentOpen(event.currentTarget.open)}>
        <summary>Equipo y fotos</summary>
        {equipmentOpen && <EquipmentAndPhotos />}
      </details>
      <section className="card"><h3>Datos</h3><p className="muted">Exporta tus registros de entrenamiento en JSON. No incluye Salud, fotos del gimnasio ni un archivo instalable para restaurar. Guarda el respaldo de forma privada.</p><button disabled={exporting} onClick={() => void exportAll()}>{exporting ? 'Preparando respaldo…' : 'Descargar respaldo de entrenamiento'}</button></section>
      <section className="card">
        <h3>Versión de la app</h3><p>Versión <strong>{__VERSION__}</strong></p><p className="muted">Compilada: {__BUILD__}</p>
        <p className="muted"><a href={import.meta.env.BASE_URL+'third-party-notices.txt'} target="_blank" rel="noopener noreferrer">Licencias de terceros</a></p>
        <button disabled={checking} onClick={() => void forceUpdate()}>{checking ? 'Buscando…' : 'Buscar actualización'}</button>
      </section>
      <button className="link" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
    </div>
  )
}
