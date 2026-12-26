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

  return <section className="equipment-settings equipment-inline" aria-labelledby={headingId}>
    <div className="exercise-equipment-header">
      <div className="equipment-line-summary">
        <h3 id={headingId}>Ajustes del equipo</h3>
        {!draft && <span className="equipment-summary-values">{savedFields.length ? savedFields.map(f => <span key={f.id}>{f.label} <strong>{f.options.find(o => o.value === values[f.id])?.label}</strong></span>) : fields.length ? <span>Sin ajustes guardados</span> : <span>Ajustes anteriores disponibles</span>}</span>}
      </div>
      {!draft && fields.length>0 && <button type="button" className="link equipment-edit-button" aria-label={savedFields.length?'Editar ajustes del equipo':'Configurar ajustes del equipo'} aria-expanded={false} onClick={() => {setDraft({...values});setNotice('')}}>{savedFields.length?'Editar':'Configurar'}</button>}
    </div>
    {draft && <form onSubmit={save} aria-label="Editar ajustes del ejercicio">
      <small className="muted">Selecciona solo los ajustes que utilizas. Puedes dejar los demás sin registrar.</small>
      <div className="equipment-grid">{fields.map(f => <label key={f.id}>{f.label}
        <select aria-label={f.label} value={draft[f.id] ?? ''} onChange={e => { setDraft({...draft, [f.id]: e.target.value}); setError('') }}>
          <option value="">Sin registrar</option>
          {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>)}</div>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row"><button type="submit" className="primary">Guardar ajustes</button><button type="button" className="link" onClick={() => { setDraft(null); setError('') }}>Cancelar</button></div>
      <small className="muted">{practice ? 'Modo prueba: no se guarda.' : 'Se guarda para este ejercicio en este dispositivo.'}</small>
    </form>}
    {(previous.length > 0 || legacy) && <details><summary>Ajustes anteriores (conservados)</summary>
      <ul className="equipment-presets">{previous.map(preset => <li key={stationKey(preset.station)}><div><strong>{preset.station}</strong><p>{preset.adjustment}</p></div></li>)}</ul>
      {legacy && <p>{legacy}</p>}
    </details>}
    {notice && <small role="status">{notice}</small>}
  </section>
}
