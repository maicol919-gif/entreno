import { useEffect, useState } from 'react'
import { loadHealthExport } from '../lib/healthArchive'
import { supabase } from '../lib/supabase'
import { HEALTH_METRICS, parseAppleHealthXml, type HealthMetric, type HealthDailyMetric } from '../lib/healthImport'
import HealthDashboard from './HealthDashboard'
import HealthSync from './HealthSync'
import {healthLabels as labels,formatHealth as format} from '../lib/healthDashboard'
import './Health.css'

const dayAt = (offset: number) => {const d = new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const rowKey = (r: HealthDailyMetric) => [r.day,r.metric,r.source].join('|')
export default function Health({account}:{account:string}){
  const [selected,setSelected]=useState<HealthMetric[]>([])
  const [start,setStart]=useState(dayAt(-29)), [end,setEnd]=useState(dayAt(0))
  const [fileKey,setFileKey]=useState(0)
  const [file,setFile]=useState<File|null>(null), [preview,setPreview]=useState<HealthDailyMetric[]|null>(null)
  const [sources,setSources]=useState<string[]>([]), [warnings,setWarnings]=useState<string[]>([])
  const [saved,setSaved]=useState<HealthDailyMetric[]>([]), [busy,setBusy]=useState(false), [loading,setLoading]=useState(true)
  const [message,setMessage]=useState(''), [loadError,setLoadError]=useState(''), [confirm,setConfirm]=useState(false)
  const [viewDays,setViewDays]=useState(30)
  const [showImport,setShowImport]=useState(true), [showPrivacy,setShowPrivacy]=useState(false)
  const [deleteConfirm,setDeleteConfirm]=useState(false), [deleteMessage,setDeleteMessage]=useState('')
  const previewRows = (preview??[]).filter(r=>sources.includes(r.source)&&r.day>=start&&r.day<=end&&selected.includes(r.metric))
  const validRange=start && end && start<=end && end<=dayAt(0)
  async function read(days=viewDays) {
    setLoading(true);setLoadError('')
    try{
      const data:HealthDailyMetric[]=[]
      for(let offset=0;;offset+=500){
        const {data:page,error}=await supabase.from('health_daily_metrics').select('day,metric,source,value').eq('user_id',account).gte('day',dayAt(1-days)).order('day',{ascending:false}).order('metric').order('source').range(offset,offset+499)
        if(error) throw error
        data.push(...(page as HealthDailyMetric[]))
        if(page.length<500) break
        if(data.length>=20000) throw Error('Demasiados resultados')
      }
      setSaved(data)
    }catch{setLoadError('No se pudieron cargar las métricas. Comprueba tu conexión y pulsa Reintentar.');setSaved([])}
    finally{setLoading(false)}
  }
  useEffect(()=>{void read(viewDays)},[account,viewDays])
  function invalidate(){setPreview(null);setSources([]);setWarnings([]);setConfirm(false);setMessage('')}
  async function prepare(){
    if(!file || !selected.length || !validRange) return
    setBusy(true);invalidate()
    try{
      const result=await parseAppleHealthXml(await loadHealthExport(file),selected)
      const rows=result.rows.filter(r=>r.day>=start&&r.day<=end)
      setPreview(rows);setWarnings(result.warnings);setSources([])
      if(!rows.length)setMessage('No hay datos válidos para las métricas y fechas elegidas.')
    }catch(e){setMessage(e instanceof Error?e.message:'No se pudo leer el archivo.')}
    finally{setBusy(false)}
  }
  async function upload(){
    if(!confirm||!previewRows.length||busy||!validRange)return
    setBusy(true);setMessage('')
    try{
      const stamp=new Date().toISOString()
      for(let i=0;i<previewRows.length;i+=200){
        const batch=previewRows.slice(i,i+200).map(r=>({...r,user_id:account,updated_at:stamp}))
        const {error}=await supabase.from('health_daily_metrics').upsert(batch,{onConflict:'user_id,day,metric,source'})
        if(error)throw error
      }
      setMessage(previewRows.length+' métricas diarias guardadas. Si vuelves a importar las mismas fechas y fuentes se actualizarán sin duplicar.')
      setFile(null);setFileKey(k=>k+1);setPreview(null);setSources([]);setConfirm(false);setWarnings([]);await read()
    }catch{setMessage('La importación no terminó. Puede haberse guardado una parte. Vuelve a intentar con el mismo archivo; no se duplicarán las filas.')}
    finally{setBusy(false)}
  }
  async function remove(){
    if(!deleteConfirm||busy)return
    setBusy(true);setDeleteMessage('')
    try{
      const status=await supabase.rpc('list_health_sync_credentials')
      if(status.error||!Array.isArray(status.data))throw Error('credential status unavailable')
      if(status.data.some((c:{revoked_at:string|null;expires_at:string})=>!c.revoked_at&&Date.parse(c.expires_at)>Date.now())){setDeleteMessage('Revoca primero la credencial de sincronización activa en Atajos; así no volverán a importarse datos.');return}
      const {error}=await supabase.from('health_daily_metrics').delete().eq('user_id',account)
      if(error)throw error
      setDeleteMessage('Se eliminaron las métricas importadas de Salud. Tu historial de Entreno no cambia.');setDeleteConfirm(false);await read()
    }catch{setDeleteMessage('No se pudo confirmar la eliminación. Inténtalo de nuevo.')}
    finally{setBusy(false)}
  }
  const previewSources=[...new Set((preview??[]).map(r=>r.source))].sort()
  return <section className="screen health-screen">
    <h2>Salud</h2>
    <p className="muted">Galaxy Watch → Merge → Apple Salud → Entreno</p>
    <section className="card health-overview">
      <div className="health-overview-head"><h3>Mis datos de Salud</h3><label>Período <select value={viewDays} onChange={e=>setViewDays(Number(e.target.value))}><option value={7}>7 días</option><option value={30}>30 días</option><option value={90}>90 días</option><option value={365}>365 días</option></select></label></div>
      {loading?<p role="status">Cargando datos…</p>:loadError?<><p role="alert">{loadError}</p><button className="ghost" onClick={()=>void read()}>Reintentar</button></>:<HealthDashboard rows={saved} start={dayAt(1-viewDays)} end={dayAt(0)}/>}
    </section>
    <section className="card">
      <button type="button" className="ghost" aria-expanded={showImport} onClick={()=>setShowImport(v=>!v)}>{showImport?'Ocultar importación':'Importar / actualizar datos'}</button>
      {showImport&&<><h3>Importar Apple Salud</h3><p className="muted">Importación privada manual. El archivo se analiza en tu dispositivo; solo se guardan las métricas que confirmes. No se envía el archivo original ni se modifican tus entrenamientos.</p>
      <ol><li>En iPhone abre Salud, toca tu perfil y selecciona Exportar todos los datos de salud.</li><li>Guarda el ZIP completo en Archivos y selecciónalo aquí. No hace falta enviarlo a nadie.</li></ol>
      <fieldset disabled={busy}><legend>1. ¿Qué quieres importar?</legend>
      {HEALTH_METRICS.map(m=><label className="health-check" key={m}><input type="checkbox" checked={selected.includes(m)} onChange={e=>{invalidate();setSelected(old=>e.target.checked?[...old,m]:old.filter(k=>k!==m))}}/>{labels[m][0]}</label>)}
      <label>Desde <input type="date" value={start} max={dayAt(0)} onChange={e=>{invalidate();setStart(e.target.value)}}/></label>
      <label>Hasta <input type="date" value={end} max={dayAt(0)} onChange={e=>{invalidate();setEnd(e.target.value)}}/></label>
      <label>2. Archivo ZIP o XML<input key={fileKey} type="file" accept=".zip,.xml,application/zip,application/xml,text/xml" onChange={e=>{invalidate();setFile(e.target.files?.[0]??null)}}/></label>
      <button disabled={!file||!selected.length||!validRange||busy} onClick={()=>void prepare()}>Preparar vista previa</button>
      </fieldset>
      {preview&&preview.length>0&&<fieldset disabled={busy}><legend>3. Selecciona fuentes y confirma</legend>
        {previewSources.map(source=><label className="health-check" key={source}><input type="checkbox" checked={sources.includes(source)} onChange={e=>{setConfirm(false);setSources(old=>e.target.checked?[...old,source]:old.filter(s=>s!==source))}}/>{source}</label>)}
        {warnings.length>0&&<ul className="muted">{warnings.map(w=><li key={w}>{w}</li>)}</ul>}
        <p>{previewRows.length} métricas diarias seleccionadas.</p>
        <ul className="health-list" aria-label="Vista previa de importación">{previewRows.slice(0,40).map(r=><li key={rowKey(r)}><div><strong>{labels[r.metric][0]}</strong><small>{r.day} · {r.source}</small></div><b>{format(r)}</b></li>)}</ul>
        {previewRows.length>40&&<p className="muted">Primeras 40 de {previewRows.length} métricas seleccionadas.</p>}
        <label className="health-check"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>Autorizo guardar estas métricas en mi cuenta privada de Entreno. Las coincidencias de fecha, métrica y fuente se reemplazan por los valores de este archivo.</label>
        <button disabled={!confirm||!previewRows.length||busy} onClick={()=>void upload()}>Guardar métricas seleccionadas</button>
      </fieldset>}
      {busy&&<p role="status">Procesando…</p>}{message&&<p role="status">{message}</p>}</>}
    </section>
    <HealthSync onRefresh={()=>void read()}/>
    <section className="card"><button type="button" className="ghost" aria-expanded={showPrivacy} onClick={()=>setShowPrivacy(v=>!v)}>Privacidad y eliminación</button>{showPrivacy&&<><h3>Privacidad</h3><p>Si dejas de usar la integración, revoca primero la credencial automática para que no vuelvan a importarse datos. Puedes eliminar las métricas sin afectar tus entrenamientos.</p>
    <label className="health-check"><input type="checkbox" disabled={busy} checked={deleteConfirm} onChange={e=>setDeleteConfirm(e.target.checked)}/>Confirmo que quiero borrar todas las métricas de Salud importadas.</label>
    <button type="button" className="ghost" disabled={!deleteConfirm||busy} onClick={()=>void remove()}>Eliminar datos de Salud</button>{deleteMessage&&<p role="status">{deleteMessage}</p>}</>}
    </section>
  </section>
}
