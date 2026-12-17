import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatTreadmillTimestamp, parseRealTreadmill, readManualTreadmill } from '../lib/manualTreadmill'

export function ManualTreadmillDetails({protocol}:{protocol:unknown}) {
  const rows=readManualTreadmill(protocol)
  if(!rows.length)return null
  return <details>
    <summary>Ver tramos de cinta</summary>
    <ol>{rows.map(s=><li key={s.start_seconds}>
      {formatTreadmillTimestamp(s.start_seconds)}–{formatTreadmillTimestamp(s.end_seconds)} · {s.speed_kmh==null?'Velocidad no anotada':s.speed_kmh.toLocaleString('es-ES')+' km/h'} · {s.incline_pct==null?'Inclinación no anotada':s.incline_pct.toLocaleString('es-ES')+' %'}
    </li>)}</ol>
    {!!protocol && typeof protocol==='object' && 'observation' in protocol && typeof protocol.observation==='string' && <p>{protocol.observation}</p>}
  </details>
}

export default function ManualTreadmill({sessionId,onSaved,onCancel}:{sessionId:string;onSaved:()=>void;onCancel:()=>void}) {
  const [lines,setLines]=useState('')
  const [kind,setKind]=useState<'intervalos'|'liss'|'media'>('intervalos')
  const [note,setNote]=useState('')
  const [discomfort,setDiscomfort]=useState(false)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const lock=useRef(false)
  const id=useRef<string|null>(null)
  const parsed=parseRealTreadmill(lines)
  async function save() {
    if(lock.current)return
    if(!parsed.seconds || parsed.error){setError(parsed.error??'Añade los tramos realizados.');return}
    lock.current=true;setSaving(true);setError('')
    try{
      const session=await supabase.from('sessions').select('id,date,status').eq('id',sessionId).in('status',['done','in_progress']).maybeSingle()
      if(session.error || !session.data) throw Error()
      const current=await supabase.from('cardio_logs').select('id,machine,protocol').eq('session_id',sessionId)
      if(current.error)throw Error()
      if(current.data?.some(row=>/cinta|trotadora/i.test(row.machine??'') || readManualTreadmill(row.protocol).length)) {
        setError('Esta sesión ya tiene cinta registrada. No se añadió un duplicado.');return
      }
      id.current??=crypto.randomUUID()
      const title=kind==='intervalos'?'Intervalos en cinta':kind==='media'?'Cardio moderado en cinta':'Caminata en cinta'
      const result=await supabase.from('cardio_logs').insert({
        id:id.current,session_id:sessionId,date:session.data.date,kind,machine:'Trotadora',
        minutes:Math.round(parsed.seconds/0.6)/100,discomfort,note:note.trim()||null,
        protocol:{type:'cinta_real',title,elapsed_seconds:parsed.seconds,save_id:id.current,steps:parsed.steps,observation:note.trim()||null},
      }).select('id').single()
      if(result.error || !result.data)throw Error()
      onSaved()
    }catch{setError('No se pudo confirmar el registro. Comprueba el historial antes de reintentar.')}
    finally{lock.current=false;setSaving(false)}
  }
  return <section className="card">
    <h2>Cinta ya realizada</h2>
    <p>Guarda lo que hiciste, sin iniciar un temporizador. No cambia la hora de cierre de la sesión.</p>
    <div className="history-cardio-form">
      <label>Tipo<select value={kind} disabled={saving} onChange={e=>setKind(e.target.value as typeof kind)}>
        <option value="intervalos">Intervalos en cinta</option><option value="liss">Caminata suave</option><option value="media">Cardio moderado</option>
      </select></label>
      <label>Tramos realizados<textarea value={lines} rows={8} disabled={saving} onChange={e=>setLines(e.target.value)} placeholder={'0-2; 4,5; 0\n2-4; 5; 1'} /></label>
      <p className="muted">Un tramo por línea: inicio-fin; km/h; inclinación en %. Usa 1:30 para minutos y segundos, o ? si no anotaste una medida.</p>
      {!!parsed.seconds && <p role="status">Duración real: {formatTreadmillTimestamp(parsed.seconds)}</p>}
      <label className="check-row"><input type="checkbox" checked={discomfort} disabled={saving} onChange={e=>setDiscomfort(e.target.checked)} /> Hubo molestia</label>
      <label>Observaciones<textarea value={note} rows={2} maxLength={700} disabled={saving} onChange={e=>setNote(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row"><button type="button" className="primary" onClick={()=>void save()} disabled={saving || !parsed.seconds}>{saving?'Guardando…':'Guardar cinta realizada'}</button>
      <button type="button" className="link" disabled={saving} onClick={onCancel}>Cancelar</button></div>
    </div>
  </section>
}
