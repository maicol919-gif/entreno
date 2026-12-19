import { useRef, useState, type FormEvent } from 'react'
import { OUTDOOR_ACTIVITIES, outdoorCardioLog } from '../lib/outdoorCardio'
import { toISODate } from '../lib/plan'
import { supabase } from '../lib/supabase'

export default function OutdoorCardio({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const today = toISODate(new Date())
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const retry = useRef<{ signature: string; id: string } | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const form = new FormData(event.currentTarget)
    const signature = JSON.stringify([...form])
    const id = retry.current?.signature === signature ? retry.current.id : crypto.randomUUID()
    try {
      const row = outdoorCardioLog(form, today, id)
      pending.current = true
      setSaving(true)
      setError('')
      retry.current = { signature, id }
      const { error: saveError } = await supabase.from('cardio_logs').insert(row)
      // Same id on retry avoids a duplicate after a network interruption.
      if (saveError && saveError.code !== '23505') throw saveError
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.')
    } finally { pending.current = false; setSaving(false) }
  }
  return <form className="card outdoor-form" aria-label="Registrar actividad al aire libre" onSubmit={submit}>
    <h4>Registra la actividad que ya hiciste</h4>
    <p className="muted">Cuenta para tu cardio sin iniciar otra sesión ni cambiar tu plan de cinta.</p>
    <label>Actividad<select name="activity" required defaultValue=""><option value="" disabled>Elige una actividad</option>{OUTDOOR_ACTIVITIES.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Fecha<input type="date" name="date" defaultValue={today} max={today} required /></label>
    <label>Minutos<input name="minutes" inputMode="numeric" type="number" min={1} max={360} step={1} required /></label>
    <label>Distancia (km, opcional)<input name="distance" inputMode="decimal" /></label>
    <label>Nota (opcional)<textarea name="note" maxLength={240} rows={2} /></label>
    {error && <p className="err" role="alert">{error}</p>}
    <div className="outdoor-actions"><button type="submit" className="primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar actividad'}</button><button type="button" disabled={saving} onClick={onCancel}>Cancelar</button></div>
  </form>
}
