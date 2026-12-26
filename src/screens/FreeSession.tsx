import { holdWorkoutUpdate } from '../lib/updateSafety'
import { useEffect, useRef, useState } from 'react'
import { useData } from '../store'
import { supabase } from '../lib/supabase'
import { calendarVariant } from '../lib/workoutFlow'
import { freePosition, generateFree, GEAR, STYLE, type FreeGear, type FreeStep, type FreeStyle } from '../lib/freeWorkout'
import type { SavedWorkout, Session } from '../types'
import { getAnimatedGuide } from '../data/animatedGuides'
import { GUIDES } from '../data/guides'
import GuideAnimation from './GuideAnimation'
import GuideInstructions from './GuideInstructions'

// Free names are not catalog IDs. Only explicitly checked presets may open a
// guide; a similar name does not establish that equipment or technique match.
const guidedPresets = new Set(["Plancha frontal", "Remo con mancuerna", "Puente de glúteos", "Cinta a ritmo cómodo", "Marcha rápida en el sitio", "Sentadilla al aire", "Flexiones inclinadas", "Paseo del granjero", "Dominadas controladas"])

export function freeStationGuide(step: Pick<FreeStep, 'name' | 'kind'>) {
  if (step.kind !== 'work' || !guidedPresets.has(step.name)) return undefined
  const written = GUIDES[step.name]
  const animation = getAnimatedGuide(step.name)
  return written || animation ? { written, animation } : undefined
}

function FreeStationGuide({step}: {step: Pick<FreeStep, 'name' | 'kind'>}) {
  const guide = freeStationGuide(step)
  if (!guide) return null
  const clip = guide.animation && <GuideAnimation key={guide.animation.video} guide={guide.animation} />
  return <details>
    <summary>Cómo hacerlo: {step.name}</summary>
    {guide.written ? <GuideInstructions guide={guide.written} details={clip} /> : clip}
  </details>
}


export function StyleIcon({ style }: { style:FreeStyle }){
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={STYLE[style].icon}/></svg>
}

export default function FreeSession({ active, date, week, onBack, onStarted }: {
  active:Session|null; date:string; week:number; onBack:()=>void; onStarted:(session:Session)=>void
}){
  const { exercises }=useData()
  const [style,setStyle]=useState<FreeStyle>('functional')
  const [minutes,setMinutes]=useState(35)
  const [gear,setGear]=useState<FreeGear[]>(['body'])
  const [edit,setEdit]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const lock=useRef(false)
  const [now,setNow]=useState(Date.now)
  const [clock,setClock]=useState<{pause?:number;prior:number}>(()=>{
    try{return active ? JSON.parse(localStorage.getItem('entreno.free.'+active.id)??'{"prior":0}') as {pause?:number;prior:number} : {prior:0}}
    catch{return {prior:0}}
  })
  const steps=active?.workout_plan?.freeSteps ?? generateFree(style,minutes,new Set(gear),exercises)
  useEffect(()=>{
    if (!active||clock.pause)return
    const handle=window.setInterval(()=>setNow(Date.now()),500)
    return ()=>window.clearInterval(handle)
  },[active,clock.pause])
  const total=steps.reduce((n,x)=>n+x.seconds,0)
  const elapsed=active ? Math.min(total,Math.max(0,Math.floor(((clock.pause??now)-(Date.parse(active.started_at??'')||now)-clock.prior)/1000))) : 0
  const position=freePosition(steps,elapsed)
  function pause(){
    if(!active)return
    const at=Date.now()
    const next=clock.pause?{prior:clock.prior+at-clock.pause}:{...clock,pause:at}
    setNow(at);setClock(next)
    try{localStorage.setItem('entreno.free.'+active.id,JSON.stringify(next))}catch{/* No persistencia */}
  }
  async function start(){
    if(!steps.length||lock.current)return
    const releaseUpdate = holdWorkoutUpdate()
    lock.current=true;setBusy(true);setError('')
    try{
      const current=await supabase.from('sessions').select('id').eq('date',date).eq('status','in_progress').limit(1)
      if(current.error||current.data?.length) {setError('Hay una sesión abierta o no se pudo comprobar. Vuelve a Hoy.');return}
      const workout_plan:SavedWorkout={version:1,variant:calendarVariant(date),week,items:[],maxMinutes:minutes,cardioMinutes:0,cardioOptional:true,restSeconds:30,freeStyle:style,freeSteps:steps}
      const {data,error:err}=await supabase.from('sessions').insert({date,workout_plan}).select('*').single()
      if(err||!data){setError('No se pudo iniciar. Inténtalo otra vez.');return}
      onStarted(data as Session)
    }finally{lock.current=false;setBusy(false);releaseUpdate()}
  }
  async function finish(complete:boolean){
    if(!active?.workout_plan||lock.current)return
    const releaseUpdate = holdWorkoutUpdate()
    lock.current=true;setBusy(true);setError('')
    try{
      const {data,error:err}=await supabase.from('sessions').update({status:complete?'done':'incomplete',ended_at:new Date().toISOString(),workout_plan:{...active.workout_plan,freeEndedElapsed:elapsed}}).eq('id',active.id).eq('status','in_progress').select('id')
      if(err||!data?.length){setError('No se pudo guardar. Inténtalo otra vez.');return}
      try{localStorage.removeItem('entreno.free.'+active.id)}catch{/* nada */}
      onBack()
    }finally{lock.current=false;setBusy(false);releaseUpdate()}
  }
  if(active){
    const activeStyle=active.workout_plan?.freeStyle??style
    return <div className="screen">
      <button className="link back" onClick={onBack}>← Hoy</button>
      <h2 className="new-icon-heading"><StyleIcon style={activeStyle}/>{STYLE[activeStyle].name}</h2>
      <section className="card">
        <p className="muted">{Math.floor(elapsed/60)} / {total/60} min</p>
        <h3>{position?.step.name??'Confirmar sesión'}</h3>
        {position&&<strong className="free-countdown">{Math.floor(position.left/60)}:{String(position.left%60).padStart(2,'0')}</strong>}
        {position&&<p className="muted">Después: {steps[position.index+1]?.name??'Fin de la sesión'}</p>}
        {position&&<FreeStationGuide key={position.index} step={position.step}/> }
        {error&&<p className="err" role="alert">{error}</p>}
        {position ? <><button className="primary" onClick={pause}>{clock.pause?'Reanudar':'Pausar'}</button><button className="link" disabled={busy} onClick={()=>void finish(false)}>Guardar como incompleta</button></> :
          <><button className="primary" disabled={busy} onClick={()=>void finish(true)}>Marcar completada</button><button className="link" disabled={busy} onClick={()=>void finish(false)}>Guardar como incompleta</button></>}
      </section>
      <details className="card"><summary>Ver estaciones</summary><ol>{steps.filter(x=>x.kind!=='rest').map((x,i)=><li key={i}>{x.name} · {x.seconds} s</li>)}</ol></details>
    </div>
  }
  return <div className="screen">
    <button className="link back" onClick={onBack}>← Hoy</button>
    <h2>Sesión libre</h2>
    <section className="card">
      {(Object.keys(STYLE) as FreeStyle[]).map(k=><button key={k} className={'exrow free-style '+(style===k?'is-chosen':'')} aria-pressed={style===k} onClick={()=>setStyle(k)}><StyleIcon style={k}/><span><strong>{STYLE[k].name}</strong><small>{STYLE[k].caption}</small></span></button>)}
    </section>
    <section className="card">
      <button className="exrow" onClick={()=>setEdit(!edit)} aria-expanded={edit}><span><strong>{minutes} min</strong><small>{gear.map(x=>GEAR[x]).join(' · ')}</small></span><span className="count">Editar ›</span></button>
      {edit&&<><div className="timechips">{[20,35,45,60].map(m=><button key={m} className={'levelchip '+(minutes===m?'on':'')} aria-pressed={minutes===m} onClick={()=>setMinutes(m)}>{m} min</button>)}</div>
        <div className="timechips free-gear-choices">{(Object.keys(GEAR) as FreeGear[]).map(g=><label key={g}><input type="checkbox" checked={gear.includes(g)} onChange={()=>setGear(x=>x.includes(g)?x.filter(i=>i!==g):[...x,g])}/>{GEAR[g]}</label>)}</div></>}
    </section>
    <section className="card"><h3>Tu sesión · {minutes} min</h3>
      <p>{steps.length?[...new Set(steps.filter(x=>x.kind==='work').map(x=>x.name))].join(' · '):'Selecciona equipo compatible con este estilo.'}</p>
      {[...new Map(steps.filter(step=>freeStationGuide(step)).map(step=>[step.name,step])).values()].map(step=><FreeStationGuide key={step.name} step={step}/>)}
    </section>
    {error&&<p className="err" role="alert">{error}</p>}
    <button className="primary" onClick={()=>void start()} disabled={!steps.length||busy}>{busy?'Iniciando…':'Empezar'}</button>
  </div>
}
