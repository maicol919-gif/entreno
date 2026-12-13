import { useId, useState, type FormEvent } from 'react'
import { equipmentKey } from '../lib/exerciseRecord'
import { adjustmentLimit, equipmentPresetsKey, readEquipmentPresets, saveEquipmentPreset, stationKey, stationLimit, type EquipmentPreset } from '../lib/equipmentPresets'

import { identifyStation, readComparisonValue, stationForSession, writeComparisonValue } from '../lib/comparableProgress'

function readSaved(key: string, practice: boolean) {
  if (practice) return null
  try { return localStorage.getItem(key) } catch { return null }
}

export default function EquipmentSettings({ exerciseId, practice, sessionId }: { exerciseId: string; practice: boolean; sessionId?: string }) {
  const headingId = useId()
  const storageKey = equipmentPresetsKey(exerciseId)
  const [presets, setPresets] = useState(() => readEquipmentPresets(readSaved(storageKey, practice)))
  const [legacy] = useState(() => readSaved(equipmentKey(exerciseId), practice)?.trim() ?? '')
  const [editing, setEditing] = useState<{ original: string | null; station: string; adjustment: string } | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selectionKey = sessionId && !practice ? stationForSession(sessionId, exerciseId) : ''
  const [selected, setSelected] = useState(() => selectionKey ? readComparisonValue(selectionKey) : '')
  const confirmed = presets.some(p => identifyStation(p) === selected) ? selected : ''
  function choose(value: string) {
    if (!selectionKey) return
    if (!writeComparisonValue(selectionKey,value)) {setError('No se pudo guardar la máquina para la comparación.'); return}
    setSelected(value)
    setError('')
  }

  function open(preset?: EquipmentPreset, oldAdjustment = '') {
    setEditing({ original: preset ? stationKey(preset.station) : null, station: preset?.station ?? '', adjustment: preset?.adjustment ?? oldAdjustment.slice(0, adjustmentLimit) })
    setError('')
    setNotice('')
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    const next = saveEquipmentPreset(presets, editing.original, editing.station, editing.adjustment)
    if ('error' in next) {
      setError(next.error)
      return
    }
    try {
      if (!practice) localStorage.setItem(storageKey, JSON.stringify(next.presets))
      setPresets(next.presets)
      if (selectionKey && !next.presets.some(p => identifyStation(p) === selected)) choose('')
      setEditing(null)
      setError('')
      setNotice(practice ? 'Ajuste actualizado en modo prueba.' : 'Ajuste guardado.')
    } catch {
      setError('No se pudo guardar el ajuste en este dispositivo.')
    }
  }

  return <section className="card exercise-note-card equipment-settings" aria-labelledby={headingId}>
    <div className="exercise-equipment-header">
      <h3 id={headingId}>Ajustes de máquina</h3>
      {!editing && presets.length > 0 && <button type="button" className="link" onClick={() => open()}>+ Otra máquina</button>}
    </div>
    {editing ? <form onSubmit={save} aria-label={editing.original === null ? 'Nueva máquina' : 'Editar máquina'}>
      <label>Nombre de la máquina
        <input maxLength={stationLimit} value={editing.station} onChange={e => { setEditing({ ...editing, station: e.target.value }); setError('') }} placeholder="Ej.: Prensa Matrix (Darko)" required />
      </label>
      <label>Tu ajuste
        <input maxLength={adjustmentLimit} value={editing.adjustment} onChange={e => { setEditing({ ...editing, adjustment: e.target.value }); setError('') }} placeholder="Ej.: Asiento 4, respaldo 2" required />
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row"><button type="submit">Guardar</button><button type="button" className="link" onClick={() => { setEditing(null); setError('') }}>Cancelar</button></div>
    </form> : <>
      {presets.length ? <ul className="equipment-presets">
        {presets.map(preset => <li key={stationKey(preset.station)}>
          <div><strong>{preset.station}</strong><p>{preset.adjustment}</p></div>
          <button type="button" className="link" aria-label={`Editar ${preset.station}`} onClick={() => open(preset)}>Editar</button>
        </li>)}
      </ul> : <>
        <p className="muted">Guarda cómo dejas el asiento, el respaldo o la polea.</p>
        <button type="button" onClick={() => open()}>Guardar mi primer ajuste</button>
      </>}
      {selectionKey && presets.length > 0 && <label className="comparison-station">Máquina de esta sesión
        <select value={confirmed} onChange={event=>choose(event.target.value)}>
          <option value="">Sin identificar</option>
          {presets.map(preset=><option key={stationKey(preset.station)} value={identifyStation(preset)}>{preset.station}</option>)}
        </select>
        <small className="muted">Elígela antes de registrar series. Pon gimnasio y máquina en el nombre si tienes varias.</small>
        {error && <small className="err" role="alert">{error}</small>}
      </label>}
      {legacy && <details><summary>Ajuste anterior sin máquina</summary><p>{legacy}</p><button type="button" className="link" onClick={() => open(undefined, legacy)}>Usar en una máquina nueva</button></details>}
    </>}
    {notice && <small role="status">{notice}</small>}
    <small className="muted">{practice ? 'Modo prueba: no se guarda.' : 'Guardado solo en este dispositivo.'}</small>
  </section>
}
