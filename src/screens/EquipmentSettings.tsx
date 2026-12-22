import { useId, useState, type FormEvent } from 'react'
import type { Exercise } from '../types'
import { equipmentKey } from '../lib/exerciseRecord'
import { equipmentPresetsKey, readEquipmentPresets, stationKey } from '../lib/equipmentPresets'
import { adjustmentFields, adjustmentKey, readAdjustments, validAdjustments, type EquipmentAdjustments } from '../lib/equipmentAdjustments'

function readSaved(key: string, practice: boolean) {
  if (practice) return null
  try { return localStorage.getItem(key) } catch { return null }
}

export default function EquipmentSettings({ exercise, practice }: { exercise: Exercise; practice: boolean }) {
  const headingId = useId()
  const fields = adjustmentFields(exercise)
  const key = adjustmentKey(exercise.id)
  const [values, setValues] = useState(() => readAdjustments(fields, readSaved(key, practice)))
  const [previous] = useState(() => readEquipmentPresets(readSaved(equipmentPresetsKey(exercise.id), practice)))
  const [legacy] = useState(() => readSaved(equipmentKey(exercise.id), practice)?.trim() ?? '')
  const [draft, setDraft] = useState<EquipmentAdjustments | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const savedFields = fields.filter(f => values[f.id])

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft) return
    const next = validAdjustments(fields, draft)
    try {
      if (!practice) localStorage.setItem(key, JSON.stringify(next))
      setValues(next)
      setDraft(null)
      setNotice(practice ? 'Ajuste actualizado en modo prueba.' : 'Ajuste guardado.')
      setError('')
    } catch { setError('No se pudo guardar el ajuste en este dispositivo.') }
  }

  if (!fields.length && !previous.length && !legacy) return null

  return <section className="card exercise-note-card equipment-settings" aria-labelledby={headingId}>
    <div className="exercise-equipment-header">
      <h3 id={headingId}>Ajustes de máquina</h3>
      {!draft && savedFields.length > 0 && <button type="button" className="link" onClick={() => { setDraft({...values}); setNotice('') }}>Editar ajuste</button>}
    </div>
    {draft ? <form onSubmit={save} aria-label="Editar ajustes del ejercicio">
      <small className="muted">Selecciona la posición real de los mandos; deja sin registrar los que no utilices.</small>
      {fields.map(f => <label key={f.id}>{f.label}
        <select aria-label={f.label} value={draft[f.id] ?? ''} onChange={e => { setDraft({...draft, [f.id]: e.target.value}); setError('') }}>
          <option value="">Sin registrar</option>
          {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>)}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row"><button type="submit">Guardar</button><button type="button" className="link" onClick={() => { setDraft(null); setError('') }}>Cancelar</button></div>
    </form> : <>
      {savedFields.length > 0 ? <ul className="equipment-presets">
        {savedFields.map(f => <li key={f.id}><strong>{f.label}</strong><span>{f.options.find(o => o.value === values[f.id])?.label}</span></li>)}
      </ul> : fields.length > 0 ? <>
        <p className="muted">Recuerda tus posiciones para la próxima vez.</p>
        <button type="button" onClick={() => { setDraft({}); setNotice('') }}>Guardar mi primer ajuste</button>
      </> : null}
    </>}
    {(previous.length > 0 || legacy) && <details><summary>Ajustes anteriores (conservados)</summary>
      <ul className="equipment-presets">{previous.map(preset => <li key={stationKey(preset.station)}><div><strong>{preset.station}</strong><p>{preset.adjustment}</p></div></li>)}</ul>
      {legacy && <p>{legacy}</p>}
    </details>}
    {notice && <small role="status">{notice}</small>}
    <small className="muted">{practice ? 'Modo prueba: no se guarda.' : 'Guardado por ejercicio en este dispositivo.'}</small>
  </section>
}
