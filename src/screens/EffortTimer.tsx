import {useEffect,useState} from 'react'
import {clearEffortState,effortSeconds,effortState,emptyEffort,pauseEffort,resumeEffort,saveEffortState,stopEffort} from '../lib/effortClock'

export default function EffortTimer({clockKey,series,side,disabled,onMeasured}:{clockKey:string;series:number;side:'single'|'first'|'second';disabled:boolean;onMeasured:(seconds:number)=>void}) {
  const [state,setState]=useState(()=>effortState(clockKey))
  const [now,setNow]=useState(Date.now)
  const update=(next:ReturnType<typeof emptyEffort>)=>{saveEffortState(clockKey,next);setState(next);setNow(Date.now())}
  useEffect(()=>{
    // Rehydrate an unconfirmed measured duration after returning to this row.
    const saved=effortState(clockKey)
    if(saved.stopped && effortSeconds(saved,Date.now())>0)onMeasured(effortSeconds(saved,Date.now()))
    const tick=()=>setNow(Date.now())
    const id=window.setInterval(tick,200)
    return ()=>{window.clearInterval(id);const current=effortState(clockKey);if(current.startedAt!=null)saveEffortState(clockKey,pauseEffort(current,Date.now()))}
  },[clockKey])
  const seconds=effortSeconds(state,now),running=state.startedAt!=null
  const time=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
  return <section className="card effort-timer" aria-label="Cronómetro de esfuerzo">
    <h3>Cronómetro de esfuerzo · Serie {series}{side==='first'?' · Primer lado':side==='second'?' · Segundo lado':''}</h3>
    <div role="timer" aria-label="Tiempo de esfuerzo" className="clock">{time}</div>
    <p className="muted">Mide el esfuerzo, no el descanso. Si sales del ejercicio, queda en pausa para retomarlo.</p>
    <div className="row">
      {!state.stopped && <button type="button" className="ghost" disabled={disabled} onClick={()=>update(running?pauseEffort(state,Date.now()):resumeEffort(state,Date.now()))}>{running?'Pausar cronómetro':seconds>0?'Reanudar cronómetro':'Iniciar cronómetro'}</button>}
      {!state.stopped && <button type="button" className="primary" disabled={disabled||seconds<1} onClick={()=>{const next=stopEffort(state,Date.now());update(next);onMeasured(effortSeconds(next,Date.now()))}}>Detener y usar segundos</button>}
      {state.stopped&&<button type="button" className="ghost" disabled={disabled} onClick={()=>onMeasured(seconds)}>Usar {seconds} s</button>}
      {(seconds>0||running||state.stopped)&&<button type="button" className="link" disabled={disabled} onClick={()=>{clearEffortState(clockKey);update(emptyEffort())}}>Reiniciar cronómetro</button>}
    </div>
    {state.stopped&&<p className="muted">Tiempo medido: {seconds} s. Confirma la serie con ✓ para registrarla.</p>}
  </section>
}
