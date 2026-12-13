import { useEffect, useRef, useState } from 'react'
import { CORE_TRACK, corePosition, type CorePhase } from '../lib/guidedCore'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideAnimation from './GuideAnimation'

const timeLabel = (n:number) => String(Math.floor(n/60))+':'+String(n%60).padStart(2,'0')
export default function GuidedCore({ phases, onBack, onSave }: {
  phases: readonly CorePhase[]; onBack:()=>void; onSave:()=>Promise<boolean>
}) {
  const [offset,setOffset]=useState(0)
  const [start,setStart]=useState<number|null>(null)
  const [now,setNow]=useState(0)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState(false)
  const [showGuide,setShowGuide]=useState(false)
  const inFlight=useRef(false)
  const total=phases.reduce((n,p)=>n+p.seconds,0)
  const elapsed=offset+(start===null?0:Math.max(0,now-start))
  const pos=corePosition(phases,elapsed)
  const phase=phases[pos.index]
  const next=phases.slice(pos.index+1).find(p=>p.move)?.move
  const awaiting=offset===0&&start===null
  const done=pos.index>=phases.length
  const demo=phase?.move && getAnimatedGuide(phase.move.name.replace(/ · (?:izquierda|derecha)$/,''))
  useEffect(()=>{
    if(start===null||done)return
    const id=window.setInterval(()=>setNow(Date.now()),200)
    return ()=>window.clearInterval(id)
  },[start,done])
  async function save(){
    if(!done||inFlight.current)return
    inFlight.current=true
    setSaving(true);setError(false)
    try { if(!await onSave())setError(true) }
    catch { setError(true) }
    finally { inFlight.current=false;setSaving(false) }
  }
  return <section className="screen guided-core" aria-labelledby="guided-core-title">
    <button className="ghost" disabled={saving} onClick={onBack}>‹ Volver al entreno</button>
    <div className="card guided-core-panel">
      <span className="eyebrow">CORE GUIADO · {timeLabel(total)}</span>
      <h2 id="guided-core-title">{done?'Bloque terminado':phase?.move?.name??phase?.label}</h2>
      <p className="muted">{done?'Guárdalo para sustituir el core habitual.':phase?.move?.hint??'Prepárate para el siguiente movimiento.'}</p>
      <div className="guided-core-time" role="timer" aria-label="Tiempo de la fase">{done?'0:00':timeLabel(pos.seconds)}</div>
      {!done&&next&&<p className="muted">Siguiente: <strong>{next.name}</strong></p>}
      {awaiting&&<p className="muted">Sustituye el core del día. Si algo te molesta, para y vuelve al entreno sin guardar.</p>}
      {awaiting&&demo&&<><button className="ghost" onClick={()=>setShowGuide(!showGuide)} aria-expanded={showGuide}>{showGuide?'Ocultar demostración':'Ver demostración'}</button>{showGuide&&<GuideAnimation guide={demo}/>}</>}
      {awaiting&&<a className="guided-core-track" href={CORE_TRACK.url} target="_blank" rel="noopener noreferrer"><strong>{CORE_TRACK.title} · {CORE_TRACK.artist}</strong><span>Abrir en Amazon Music ↗ · opcional</span></a>}
      {awaiting&&<p className="muted">Si pones música, vuelve aquí y toca Empezar.</p>}
      {done?<button className="primary" disabled={saving} onClick={()=>void save()}>{saving?'Guardando…':'Guardar core guiado'}</button>
        : <button className="primary" onClick={()=>{
          const mark=Date.now()
          if(start===null){setNow(mark);setStart(mark)}
          else {setOffset(offset+Math.max(0,mark-start));setStart(null)}
        }}>{start!==null?'Pausar':awaiting?'Empezar core':'Reanudar'}</button>}
      {error&&<p role="alert">No se guardó el bloque. Tu core habitual sigue intacto.</p>}
    </div>
  </section>
}
