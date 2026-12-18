import { useState } from 'react'
import { parseTreadmillAdjustment } from '../lib/liveTreadmill'

export default function TreadmillAdjustmentForm({speed,incline,onSave,onCancel}:{
  speed:number; incline:number; onSave:(values:{speed:number;incline:number})=>string|null; onCancel:()=>void
}) {
  const [kmh,setKmh] = useState(String(speed).replace('.',','))
  const [pct,setPct] = useState(String(incline).replace('.',','))
  const [error,setError] = useState('')
  return <form className="history-cardio-form" onSubmit={event => {
    event.preventDefault()
    const values = parseTreadmillAdjustment(kmh,pct)
    setError(values ? onSave(values) ?? '' : 'Revisa la velocidad y la inclinación anotadas.')
  }}>
    <p>Hazlo con la cinta parada o cuando sea seguro. Esto solo anota lo que marca la cinta; no la controla.</p>
    <label>Velocidad real (km/h)<input inputMode="decimal" value={kmh} onChange={e=>setKmh(e.target.value)} /></label>
    <label>Inclinación real (%)<input inputMode="decimal" value={pct} onChange={e=>setPct(e.target.value)} /></label>
    {error && <p role="alert">{error}</p>}
    <button type="submit" className="ghost">Guardar ajuste desde ahora</button>
    <button type="button" className="link" onClick={onCancel}>Cancelar ajuste</button>
  </form>
}
