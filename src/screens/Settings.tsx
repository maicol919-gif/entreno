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
  const [savingCycle,setSavingCycle]=useState(false)
  const [offset, setOffset] = useState(String(settings.week_offset ?? 0))
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== 'false' } catch { return true } })
  const [exporting, setExporting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function saveCycle() {
    if(savingCycle)return
    const next = Number(offset)
    if(!/^[-+]?\d+$/.test(offset.trim())||!Number.isSafeInteger(next)){ setMsg('No se pudo guardar: escribe un número entero válido.');return }
    if(next===(settings.week_offset??0))return
    const confirmed = window.confirm(`Vista previa del cambio\n\nAjuste actual: ${settings.week_offset ?? 0}\nNuevo ajuste: ${next}\n\n¿Guardar la corrección del ciclo?`)
    if (!confirmed) return
    setSavingCycle(true);setMsg(null)
    try {
    const session = await supabase.auth.getSession()
    if (session.error || session.data.session?.user.id !== account) { setMsg('No se pudo guardar: la cuenta cambió.'); return }
    const { error } = await supabase.from('settings').upsert({ user_id:account, mesocycle_start: settings.mesocycle_start, rest_seconds: settings.rest_seconds, week_offset: next })
    if(error){setMsg('No se pudo guardar la corrección. Comprueba la conexión e inténtalo de nuevo.');return}
    setMsg('Corrección del ciclo guardada.')
    await reload()
    } catch {setMsg('No se pudo confirmar la corrección. Inténtalo de nuevo.')} finally {setSavingCycle(false)}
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
    } catch {
      setMsg('No se pudo descargar el respaldo completo. Comprueba la conexión y vuelve a intentarlo.')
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
      {msg && <p className={msg.startsWith('No se pudo') ? 'err' : 'ok'} role={msg.startsWith('No se pudo')?'alert':'status'}>{msg}</p>}
      <section className="card">
        <h3>Sonidos</h3>
        <label className="check-row"><input type="checkbox" checked={sound} onChange={(e) => toggleSound(e.target.checked)} /><span>Sonido al cambiar tramo de cardio y al terminar el descanso</span></label>
      </section>
      <details className="card equipment-and-photos" onToggle={event=>setEquipmentOpen(event.currentTarget.open)}>
        <summary>Equipo y fotos</summary>
        {equipmentOpen && <EquipmentAndPhotos />}
      </details>
      <details className="card settings-advanced">
        <summary>Corrección del ciclo <small>Solo si el número de ciclo no coincide</small></summary>
        <p className="muted">Tu ciclo avanza al completar las cinco rutinas, sin depender de una semana de calendario. Corrige el número solo si lo necesitas. Tus sesiones y pesos anteriores no cambian.</p>
        <label htmlFor="cycle-adjustment">Corrección del número de ciclo</label><div className="cycle-stepper"><button type="button" aria-label="−1 ciclo" disabled={savingCycle} onClick={()=>setOffset(String((Number.isSafeInteger(Number(offset))?Number(offset):0)-1))}>−1</button><input id="cycle-adjustment" value={offset} onChange={e=>setOffset(e.target.value)} disabled={savingCycle}/><button type="button" aria-label="+1 ciclo" disabled={savingCycle} onClick={()=>setOffset(String((Number.isSafeInteger(Number(offset))?Number(offset):0)+1))}>+1</button></div><button className="link" disabled={savingCycle||Number(offset)===0} onClick={()=>setOffset('0')}>Volver al cálculo automático</button>
        <p className="muted">0: cálculo automático. +1: adelanta un ciclo; −1: retrasa un ciclo.</p>
        <button className="primary" disabled={savingCycle||!/^[-+]?\d+$/.test(offset.trim())||!Number.isSafeInteger(Number(offset))||Number(offset)===(settings.week_offset??0)} onClick={saveCycle}>{savingCycle?'Guardando…':'Revisar y guardar'}</button>
      </details>
      <section className="card"><h3>Datos</h3><p className="muted">Exporta tus registros de entrenamiento en JSON. No incluye Salud, fotos del gimnasio ni un archivo instalable para restaurar. Guarda el respaldo de forma privada.</p><button disabled={exporting} onClick={() => void exportAll()}>{exporting ? 'Preparando respaldo…' : 'Exportar entrenamientos (JSON)'}</button></section>
      <section className="card">
        <h3>Versión de la app</h3><p>Versión <strong>{__VERSION__}</strong></p><p className="muted">Fecha de compilación: {__BUILD__}</p>
        <p className="muted"><a href={import.meta.env.BASE_URL+'third-party-notices.txt'} target="_blank" rel="noopener noreferrer">Licencias de terceros</a></p>
        <button disabled={checking} onClick={() => void forceUpdate()}>{checking ? 'Buscando…' : 'Buscar actualización'}</button>
      </section>
      <button className="link" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
    </div>
  )
}
