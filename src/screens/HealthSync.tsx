import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { HEALTH_METRICS,type HealthMetric } from '../lib/healthImport'
import {healthLabels} from '../lib/healthDashboard'
type Credential={id:string;metrics:HealthMetric[];created_at:string;expires_at:string;revoked_at:string|null;last_used_at:string|null}
const endpoint=(import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/,'')+'/functions/v1/health-sync'
const hex=(bytes:Uint8Array)=>Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('')
export default function HealthSync(){
  const [opened,setOpened]=useState(false),[items,setItems]=useState<Credential[]>([]),[busy,setBusy]=useState(false)
  const [selected,setSelected]=useState<HealthMetric[]>(['steps']),[consent,setConsent]=useState(false),[secret,setSecret]=useState(''),[message,setMessage]=useState('')
  const [revokeId,setRevokeId]=useState<string|null>(null)
  async function load(){
    setBusy(true);setMessage('')
    try{const {data,error}=await supabase.rpc('list_health_sync_credentials');if(error)throw error;setItems(Array.isArray(data)?data:[])}
    catch{setMessage('No se pudo consultar la conexión automática. Inténtalo más tarde.')}
    finally{setBusy(false)}
  }
  async function issue(){
    if(!consent||!selected.length||busy)return
    setBusy(true);setMessage('');setSecret('')
    try{
      const token='eh1_'+hex(crypto.getRandomValues(new Uint8Array(32)))
      const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))))
      const {data,error}=await supabase.rpc('issue_health_sync_credential',{p_token_hash:digest,p_metrics:selected})
      if(error||!data?.id)throw Error('issue')
      setItems(old=>[data,...old.map(i=>({...i,revoked_at:i.revoked_at??new Date().toISOString()}))]);setSecret(token);setConsent(false)
    }catch{setMessage('No se pudo crear la credencial. No copies ni reutilices códigos anteriores.')}
    finally{setBusy(false)}
  }
  async function revoke(id:string){
    if(revokeId!==id||busy)return
    setBusy(true);setMessage('')
    try{const {data,error}=await supabase.rpc('revoke_health_sync_credential',{p_id:id});if(error||data!==true)throw Error('revoke')
      setItems(old=>old.map(i=>i.id===id?{...i,revoked_at:new Date().toISOString()}:i));setRevokeId(null);setSecret('');setMessage('Conexión revocada. Se conservan las métricas ya importadas.')
    }catch{setMessage('No se pudo confirmar la revocación. Reintenta.')}
    finally{setBusy(false)}
  }
  const active=items.find(i=>!i.revoked_at&&Date.parse(i.expires_at)>Date.now())
  return <section className="card health-sync">
    <button className="ghost" type="button" aria-expanded={opened} onClick={()=>{if(!opened)void load();else setSecret('');setOpened(v=>!v)}}>Sincronización automática · Atajos de iPhone</button>
    {opened&&<>
      <h3>Conectar Atajos</h3><p className="muted">Requiere configurar el atajo una vez y conceder acceso a Salud en iPhone. Funciona solo si el iPhone permite leer las muestras en ese momento; no se garantiza con el dispositivo bloqueado. Prueba primero con pasos de Merge, sin combinar fuentes.</p>
      {active?<p>Credencial activa hasta {active.expires_at.slice(0,10)} (caduca a los 90 días). {active.last_used_at?'Última conexión confirmada: '+active.last_used_at.slice(0,10):'Pendiente de la primera recepción del iPhone.'}</p>:<p>No hay una credencial activa verificada.</p>}
      <button className="ghost" type="button" disabled={busy} onClick={()=>void load()}>Comprobar conexión</button>
      {active&&<><label className="health-check"><input type="checkbox" checked={revokeId===active.id} onChange={e=>setRevokeId(e.target.checked?active.id:null)}/>Confirmo que quiero detener la sincronización de este atajo.</label><button type="button" disabled={busy||revokeId!==active.id} onClick={()=>void revoke(active.id)}>Revocar credencial</button></>}
      <fieldset disabled={busy}><legend>Métricas que autorizas enviar</legend>{HEALTH_METRICS.map(m=><label key={m} className="health-check"><input type="checkbox" checked={selected.includes(m)} onChange={e=>{setConsent(false);setSelected(old=>e.target.checked?[...old,m]:old.filter(k=>k!==m))}}/>{healthLabels[m][0]}</label>)}
      <label className="health-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>Autorizo una credencial de escritura de Salud, limitada a estas métricas, revocable y con caducidad; sustituirá cualquier credencial anterior.</label>
      <button type="button" disabled={!selected.length||!consent||busy} onClick={()=>void issue()}>Crear credencial de sincronización</button></fieldset>
      {secret&&<div className="health-secret"><strong>Este código se muestra una sola vez.</strong><p>No lo compartas por chat. Cópialo únicamente al atajo en tu iPhone.</p><input aria-label="Credencial de escritura" readOnly value={secret} autoComplete="off"/><button type="button" onClick={()=>{void navigator.clipboard.writeText(secret).then(()=>setMessage('Credencial copiada. Pégala en tu atajo.')).catch(()=>setMessage('Selecciona el código para copiarlo manualmente.'))}}>Copiar credencial</button><button type="button" className="ghost" onClick={()=>setSecret('')}>Ocultar definitivamente</button></div>}
      <div className="health-sync-guide"><h3>Configurar el piloto (pasos)</h3><p><a href="shortcuts://create-shortcut">Abrir editor de Atajos en iPhone</a></p><ol>
      <li>Abre Atajos y crea «Entreno Salud». Añade Buscar muestras de salud → Pasos → inicio ayer → fuente Merge, si está disponible.</li>
      <li>Añade Contar muestras y Si el resultado es mayor que 0. Si falta fuente o datos, no envíes nada.</li>
      <li>Dentro de Si: Obtener detalles de muestras de salud → Valor; Calcular estadísticas → Suma. Usa intervalos no solapados, sin mezclar fuentes.</li>
      <li>Añade Fecha actual → Ajustar fecha (restar 1 día) → Formatear fecha (personalizado: yyyy-MM-dd).</li>
      <li>Añade URL y Obtener contenido de URL: POST, URL siguiente. Cabeceras Authorization: Bearer seguida de tu credencial; Content-Type: application/json. Cuerpo JSON: version (número 1), days (lista) con un diccionario day (fecha formateada) y metrics (diccionario steps, suma como número). No pegues el ejemplo literal. Cierra el bloque Si.</li></ol><code>{endpoint}</code>
      <pre>{'{ "version": 1, "days": [{ "day": "AAAA-MM-DD", "metrics": { "steps": totalDeAyer }}] }'}</pre>
      <p>Ejecuta manualmente una vez, concede permiso de pasos y comprueba la respuesta accepted: 1. En Entreno, confirma la última recepción y elige fuente Atajo iPhone. Compara los pasos con la misma fuente y fecha de Apple Salud o importación manual antes de automatizar. Solo después, en Automatización, al abrir Merge o Salud, Ejecutar inmediatamente → Entreno Salud. Si iOS permite leer bloqueado, puedes probar también una hora diaria. Las otras métricas requieren reglas específicas de agregación antes de activarlas.</p></div>
      {message&&<p role="status">{message}</p>}
    </>}
  </section>
}
