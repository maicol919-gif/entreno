import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { HistoryCardioLog } from '../lib/historyCardio'
import { formatTreadmillTimestamp, parseRealTreadmill, readManualTreadmill, treadmillSegmentCorrection, treadmillSegmentDraft } from '../lib/manualTreadmill'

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


export function ClosedTreadmillSegmentsEditor({row,sessionDate,onSaved,onCancel}:{
  row:HistoryCardioLog;sessionDate:string;onSaved:(patch:{minutes:number;protocol:unknown})=>void;onCancel:()=>void
}) {
  const draft=treadmillSegmentDraft(row)
  const isAdding=draft?.fixedSeconds!=null
  const [lines,setLines]=useState(()=>draft?.lines??'')
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const lock=useRef(false)
  const correction=treadmillSegmentCorrection(row,lines)
  const preview=parseRealTreadmill(lines)
  async function save(){
    const patch=correction.patch
    if(!patch || lock.current)return
    lock.current=true;setSaving(true);setError('')
    try{
      const {data:{user},error:authError}=await supabase.auth.getUser()
      if(authError || !user || user.id!==row.user_id)throw Error('No se pudo confirmar de quién es este registro.')
      const session=await supabase.from('sessions').select('id').eq('id',row.session_id).eq('user_id',user.id)
        .eq('date',sessionDate).eq('status','done').maybeSingle()
      if(session.error || !session.data)throw Error('Esta sesión ya no aparece como completada. No se modificó la cinta.')
      let same = supabase.from('cardio_logs').update(patch).eq('id',row.id).eq('session_id',row.session_id)
        .eq('user_id',user.id).eq('date',row.date).eq('minutes',row.minutes).eq('kind',row.kind)
      same = row.machine==null ? same.is('machine',null) : same.eq('machine',row.machine)
      same = row.protocol==null ? same.is('protocol',null) : same.eq('protocol',JSON.stringify(row.protocol))
      const result=await same.select('id,minutes,protocol').maybeSingle()
      if(result.error?.code==='23505')throw Error('Ya existe un registro parecido. No se cambió la cinta.')
      if(result.error)throw Error('No se pudo confirmar el cambio. Revisa la sesión antes de reintentar.')
      if(!result.data)throw Error('El registro cambió desde que lo abriste. Vuelve a abrir la sesión.')
      onSaved({minutes:result.data.minutes,protocol:result.data.protocol})
    }catch(e){setError(e instanceof Error?e.message:'No se pudo confirmar el cambio.')}
    finally{lock.current=false;setSaving(false)}
  }
  const title=isAdding ? 'Añadir tramos de cinta' : 'Editar tramos de cinta'
  return <section className="card history-cardio-form" aria-label={title}>
    <h3>{title}</h3>
    <p className="muted">{isAdding ? 'Se añaden a la cinta ya guardada, sin crear otro registro ni cambiar la duración o el cierre.' : 'Solo cambian los tramos y su duración. Las notas, las mediciones y el cierre de la sesión se conservan.'}</p>
    <label>Tramos realizados<textarea value={lines} rows={8} disabled={saving} onChange={event=>{setLines(event.target.value);setError('')}} /></label>
    <p className="muted">Una línea por tramo: inicio-fin; km/h; inclinación en %. Escribe ? cuando falte una medida.</p>
    {!!preview.seconds && <p role="status">Duración real: {formatTreadmillTimestamp(preview.seconds)}</p>}
    {lines.trim() && correction.error && <p className="err" role="alert">{correction.error}</p>}
    {error && <p className="err" role="alert">{error}</p>}
    <div className="row" onPointerDown={event=>{
      // Dismissing a phone keyboard can move the action buttons before the click.
      if(event.target instanceof HTMLButtonElement && document.activeElement instanceof HTMLTextAreaElement)event.preventDefault()
    }}>
      <button type="button" className="primary" disabled={saving || !correction.patch} onClick={()=>void save()}>{saving?'Guardando…':'Guardar cambios'}</button>
      <button type="button" className="link" disabled={saving} onClick={onCancel}>Cancelar</button>
    </div>
  </section>
}
