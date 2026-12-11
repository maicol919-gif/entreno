import { useState, type FormEvent } from 'react'
import { equipmentKey } from '../lib/exerciseRecord'
import { adjustmentLimit, equipmentPresetsKey, putEquipmentPreset, readEquipmentPresets, stationKey, stationLimit } from '../lib/equipmentPresets'

function readSaved(key: string, practice: boolean) {
  if (practice) return null
  try { return localStorage.getItem(key) } catch { return null }
}

export default function EquipmentSettings({ exerciseId, practice }: { exerciseId: string; practice: boolean }) {
  const storageKey = equipmentPresetsKey(exerciseId)
  const [presets, setPresets] = useState(() => readEquipmentPresets(readSaved(storageKey, practice)))
  const [selected, select] = useState(() => presets.length === 1 ? stationKey(presets[0].station) : '')
  const [legacy] = useState(() => readSaved(equipmentKey(exerciseId), practice)?.trim() ?? '')
  const [mode, setMode] = useState<'new' | 'edit' | null>(null)
  const [station, setStation] = useState('')
  const [adjustment, setAdjustment] = useState('')
  const [error, setError] = useState('')
  const current = presets.find(p => stationKey(p.station) === selected)

  function open(nextMode: 'new' | 'edit', adjustmentFromOld = '') {
    setStation(nextMode === 'edit' ? current?.station ?? '' : '')
    setAdjustment(nextMode === 'edit' ? current?.adjustment ?? '' : adjustmentFromOld.slice(0, adjustmentLimit))
    setError('')
    setMode(nextMode)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const key = stationKey(station)
    if (!key || !adjustment.trim()) {
      setError('Indica la máquina y el ajuste.')
      return
    }
    if (mode === 'new' && presets.some(p => stationKey(p.station) === key)) {
      setError('Ese equipo ya existe. Selecciónalo y toca Editar para cambiar su ajuste.')
      return
    }
    const next = putEquipmentPreset(presets, station, adjustment)
    try {
      if (!practice) localStorage.setItem(storageKey, JSON.stringify(next))
      setPresets(next)
      select(key)
      setMode(null)
      setError('')
    } catch {
      setError('No se pudo guardar el ajuste en este dispositivo.')
    }
  }

  return <section className="card exercise-note-card equipment-settings" aria-label="Ajustes del equipo">
    <div className="exercise-equipment-header">
      <h3>Ajustes del equipo</h3>
      {!mode && <button type="button" className="link" onClick={() => open('new')}>Añadir equipo</button>}
    </div>
    {mode ? <form onSubmit={save}>
      {mode === 'new' ? <label>Nombre de la máquina
        <input maxLength={stationLimit} value={station} onChange={e => setStation(e.target.value)} placeholder="Ej.: prensa Matrix" required />
      </label> : <p><strong>{current?.station}</strong></p>}
      <label>Posición o ajuste
        <input maxLength={adjustmentLimit} value={adjustment} onChange={e => setAdjustment(e.target.value)} placeholder="Ej.: asiento 4, respaldo 2" required />
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row"><button type="submit">Guardar ajuste</button><button type="button" className="link" onClick={() => setMode(null)}>Cancelar</button></div>
    </form> : <>
      {presets.length > 1 ? <label>Equipo que estás usando
        <select value={selected} onChange={e => select(e.target.value)}>
          <option value="">Elige el equipo</option>
          {presets.map(p => <option key={stationKey(p.station)} value={stationKey(p.station)}>{p.station}</option>)}
        </select>
      </label> : current ? <p className="muted">{current.station}</p> : <p className="muted">Guarda la posición del banco, asiento o polea.</p>}
      {current && <div className="exercise-equipment-header"><p><strong>{current.adjustment}</strong></p><button type="button" className="link" onClick={() => open('edit')}>Editar ajuste</button></div>}
      {legacy && <details><summary>Ajuste anterior sin equipo asignado</summary><p>{legacy}</p><button type="button" className="link" onClick={() => open('new', legacy)}>Copiar a un equipo</button></details>}
    </>}
    <small className="muted">{practice ? 'Modo prueba: no se guarda.' : 'Se guarda en este dispositivo.'}</small>
  </section>
}
