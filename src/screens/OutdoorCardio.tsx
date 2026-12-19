import { useRef, useState, type FormEvent } from 'react'
import { OUTDOOR_ACTIVITIES, outdoorCardioLog } from '../lib/outdoorCardio'
import { toISODate } from '../lib/plan'
import { supabase } from '../lib/supabase'

export interface OutdoorCardioRecord {
  id: string
  date: string
  machine?: string | null
  minutes: number
  distance_km?: number | null
  note?: string | null
}

export default function OutdoorCardio({ record, onDone, onCancel }: { record?: OutdoorCardioRecord; onDone: () => void; onCancel: () => void }) {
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
    const id = record?.id ?? (retry.current?.signature === signature ? retry.current.id : crypto.randomUUID())
    try {
      const row = outdoorCardioLog(form, today, id)
      pending.current = true
      setSaving(true)
      setError('')
      if (record) {
        const { date, machine, minutes, distance_km, note } = row
        const { data, error: saveError } = await supabase.from('cardio_logs')
          .update({ date, machine, minutes, distance_km, note })
          .eq('id', record.id).is('session_id', null).eq('kind', 'otra')
          .eq('protocol->>activity_source', 'outdoor_manual').select('id').maybeSingle()
        if (saveError || !data) throw new Error('No se pudo confirmar la corrección. Recarga el historial e intenta de nuevo.')
      } else {
        retry.current = { signature, id }
        const { error: saveError } = await supabase.from('cardio_logs').insert(row)
        // Same id on retry avoids a duplicate after a network interruption.
        if (saveError && saveError.code !== '23505') throw saveError
      }
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.')
    } finally { pending.current = false; setSaving(false) }
  }
  return <form className="card outdoor-form" aria-label={record ? 'Editar actividad al aire libre' : 'Registrar actividad al aire libre'} onSubmit={submit}>
    <h4>{record ? 'Corrige tu actividad' : 'Registra la actividad que ya hiciste'}</h4>
    <p className="muted">Cuenta para tu cardio sin iniciar otra sesión ni cambiar tu plan de cinta.</p>
    <label>Actividad<select name="activity" required defaultValue={record?.machine ?? ''}><option value="" disabled>Elige una actividad</option>{OUTDOOR_ACTIVITIES.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Fecha<input type="date" name="date" defaultValue={record?.date ?? today} max={today} required /></label>
    <label>Minutos<input name="minutes" inputMode="numeric" type="number" min={1} max={360} step={1} defaultValue={record?.minutes} required /></label>
    <label>Distancia (km, opcional)<input name="distance" inputMode="decimal" defaultValue={record?.distance_km ?? ''} /></label>
    <label>Nota (opcional)<textarea name="note" maxLength={240} rows={2} defaultValue={record?.note ?? ''} /></label>
    {error && <p className="err" role="alert">{error}</p>}
    <div className="outdoor-actions"><button type="submit" className="primary" disabled={saving}>{saving ? 'Guardando…' : record ? 'Guardar corrección' : 'Guardar actividad'}</button><button type="button" disabled={saving} onClick={onCancel}>Cancelar</button></div>
  </form>
}
