import { exerciseDisplayName } from '../lib/exerciseNames'
import { nominalMachineBase, nominalSuffix, nominalMachineNote } from '../lib/nominalLoad'
import { useEffect, useState } from 'react'
import DiscomfortDetails from './DiscomfortDetails'
import HistoryCardio from './HistoryCardio'
import { cardioDurationLabel } from '../lib/cardioDuration'
import { useData } from '../store'
import { fmtDate, loadPast, loadDiscomfortHistory } from '../lib/history'
import { previousSetSummary } from '../lib/exerciseRecord'
import { supabase } from '../lib/supabase'
import { STYLE } from '../lib/freeWorkout'
import { isometricCore } from '../lib/sessionDesign'
import RecordedLineChart, { chartNumber } from './RecordedLineChart'
import type { Exercise, PastSession, Session } from '../types'

export default function HistoryTab() {
  const { exercises } = useData()
  const [query,setQuery]=useState('')
  const [open, setOpen] = useState<Exercise | null>(null)
  const [guided,setGuided]=useState<Session[]>([])
  const [smith,setSmith]=useState<Session[]>([])
  const [free,setFree]=useState<Session[]>([])
  useEffect(()=>{
    let live=true
    void supabase.from('sessions').select('*').not('workout_plan->>freeStyle','is',null).neq('status','in_progress').order('started_at',{ascending:false}).limit(20).then(({data})=>{
      if(live)setFree((data??[]) as Session[])
    })
    void supabase.from('sessions').select('id,date,workout_plan').not('workout_plan->>guidedCore','is',null).neq('status','in_progress').order('started_at',{ascending:false}).limit(20).then(({data})=>{
      if(live)setGuided((data??[]) as Session[])
    })
    void supabase.from('sessions').select('id,date,status,source,workout_plan').eq('workout_plan->>special','smith').neq('status','in_progress').order('started_at',{ascending:false}).limit(20).then(({data})=>{
      if(live)setSmith((data??[]) as Session[])
    })
    return()=>{live=false}
  },[])
  if (open) return <ExerciseHistory ex={open} onBack={() => setOpen(null)} />

  const groups = new Map<string, Exercise[]>()
  const normalized=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const needle=normalized(query.trim())
  for (const e of exercises.filter(e=>normalized(exerciseDisplayName(e)+' '+e.name+' '+e.muscle_primary+' '+e.equipment).includes(needle))) groups.set(e.muscle_primary, [...(groups.get(e.muscle_primary) ?? []), e])
  return (
    <div className="screen">
      <h2>Historial</h2>
      <HistoryCardio />
      {guided.length>0&&<details className="card"><summary>Core guiado</summary>
        {guided.map(row=>{const log=row.workout_plan?.guidedCore;return log&&<div key={row.id}><strong>{fmtDate(row.date)} · {cardioDurationLabel(log.seconds)}</strong><p>{log.moves.flatMap(id=>exercises.find(e=>e.id===id)?.name??[]).join(' · ')}</p></div>})}
      </details>}
      {smith.length>0&&<details className="card"><summary>Solo Smith</summary>
        {smith.map(row=><details key={row.id}><summary>{fmtDate(row.date)}{row.status==='incomplete'||row.source==='app_incomplete'?' · incompleta':''}</summary><p>Plan: {row.workout_plan?.items.flatMap(item=>exercises.find(e=>e.id===item.exercise_id)?.name??[]).join(' · ')}</p><p className="muted">Consulta los pesos y series guardados en el historial de cada ejercicio.</p></details>)}
      </details>}
      <h3>Por ejercicio</h3>
      <div className="history-search"><label htmlFor="history-search-input">Buscar en el historial</label><div className="history-search-controls"><input id="history-search-input" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ejercicio, músculo o equipo"/><button type="button" className="ghost" aria-label="Limpiar búsqueda" disabled={!query} onClick={()=>setQuery('')}>Limpiar</button></div></div>
      {groups.size===0&&<div className="evolution-empty"><strong>No hay coincidencias</strong><p>Prueba con otro nombre o músculo.</p></div>}
      {free.length>0&&<details className="card"><summary>Sesiones libres</summary>
        {free.map(row=>{const plan=row.workout_plan;return plan?.freeStyle&&<details key={row.id}><summary>{STYLE[plan.freeStyle].name} · {fmtDate(row.date)} · {Math.round((plan.freeEndedElapsed??0)/60)} min{row.status==='incomplete'?' · incompleta':''}</summary><p>Plan: {[...new Set((plan.freeSteps??[]).filter(x=>x.kind==='work').map(x=>x.name))].join(' · ')}</p></details>})}
      </details>}
      {[...groups.entries()].map(([muscle, list]) => (
        <section key={muscle} className="card">
          <h3>{muscle}</h3>
          {list.map((e) => (
            <button key={e.id} className="exrow" onClick={() => setOpen(e)}>
              <span><strong>{exerciseDisplayName(e)}</strong></span>
              <span className="count">›</span>
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}

function ExerciseHistory({ ex, onBack }: { ex: Exercise; onBack: () => void }) {
  const [historyError,setHistoryError]=useState(false)
  const [retry,setRetry]=useState(0)
  const [past, setPast] = useState<PastSession[] | null>(null)
  const [discomforts, setDiscomforts] = useState<Awaited<ReturnType<typeof loadDiscomfortHistory>>>([])
  const [discomfortHistoryError, setDiscomfortHistoryError] = useState(false)
  const {reload,exercises}=useData()
  const current=exercises.find(x=>x.id===ex.id)??ex
  const [metric, setMetric] = useState<'load' | 'reps' | 'rir'>(isometricCore(ex.name)?'reps':'load')
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  useEffect(() => {
    let live = true
    setHistoryError(false);setDiscomfortHistoryError(false)
    void loadPast(ex.id, undefined, true).then(result=>{if(live)setPast(result)}).catch(()=>{if(live){setPast(null);setHistoryError(true)}})
    void loadDiscomfortHistory(ex.id).then(result=>{if(live)setDiscomforts(result)}).catch(()=>{if(live)setDiscomfortHistoryError(true)})
    return ()=>{live=false}
  }, [ex.id,retry])
  async function save(change:{preference?:number;avoid_in_plans?:boolean}){
    if(saving)return
    setSaving(true);setError('')
    try{
      const r=await supabase.from('exercises').update(change).eq('id',ex.id).select('id')
      if(r.error||!r.data?.length)setError('No se pudo guardar la preferencia.')
      else await reload()
    }finally{setSaving(false)}
  }
  const standard = (past ?? []).filter(s=>!s.method)
  const chronological = standard.slice(0, 12).reverse()
  const repsReference=standard[0]?.sets.find(x=>x.reps!=null && x.load_kg!=null)?.reps
  const tops = chronological.map((s) => {
    const loads = s.sets.filter(x=>repsReference==null || x.reps===repsReference).map((x) => x.load_kg).filter((x): x is number => x != null)
    return loads.length ? (ex.load_type === 'assistance' ? Math.min(...loads) : Math.max(...loads)) : null
  })
  const reps = chronological.map((s) => s.sets.reduce<number | null>((best, set) => set.reps == null ? best : best == null ? set.reps : Math.max(best, set.reps), null))
  const rir = chronological.map((s) => {
    const values = s.sets.map((x) => x.rir).filter((x): x is number => x != null)
    return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 10) / 10 : null
  })
  const values = metric === 'load' ? tops : metric === 'reps' ? reps : rir
  const units = { total:'kg', per_hand:'kg por mano', per_side:'kg por lado', plates_per_side_plus_bar:'kg de discos por lado', assistance:'kg de ayuda', bodyweight:'kg adicionales' } satisfies Record<Exercise['load_type'],string>
  const formatSummary = (s: PastSession) => previousSetSummary(s.sets,
    kg => new Intl.NumberFormat('es-ES', {maximumFractionDigits:2}).format(kg)+' '+units[ex.load_type]+nominalSuffix(ex,kg),
    isometricCore(ex.name))


  return (
    <div className="screen">
      <button className="link back" onClick={onBack}>← Historial</button>
      <h2>{exerciseDisplayName(ex)}</h2>
      {exerciseDisplayName(ex)!==ex.name && <p className="muted">Antes: {ex.name}. Mismo ejercicio y registros.</p>}
      {nominalMachineBase(ex)!=null && <p className="muted">{nominalMachineNote(ex)}</p>}
      {past?.[0]&&<section className="card"><h3>Última vez</h3><span className="muted">{fmtDate(past[0].date)}{past[0].method ? ' · Método '+past[0].method : ''}</span><p>{formatSummary(past[0])}</p></section>}
      {error&&<p className="err" role="alert">{error}</p>}
      {historyError ? <section className="card"><p className="err" role="alert">No se pudo cargar el historial de este ejercicio.</p><button onClick={()=>setRetry(n=>n+1)}>Reintentar</button></section> : past===null&&<p role="status">Cargando historial…</p>}
      {past && past.length === 0 && <p className="muted">Sin sesiones registradas.</p>}
      {discomfortHistoryError && <p className="muted">No se pudieron cargar las molestias de este ejercicio.</p>}
      {discomforts.length > 0 && <section className="card" aria-label="Molestias registradas">
        <h3>Molestias registradas</h3>
        {discomforts.map(entry=><div key={entry.id} className="pastrow"><small>{fmtDate(entry.date)}</small><DiscomfortDetails reason={entry.reason}/></div>)}
      </section>}
      {standard.length > 0 && <section className="card history-chart-card">
        <h3>Evolución reciente</h3>{metric==='load'&&repsReference!=null&&<p className="muted">Comparando series de {repsReference} reps</p>}
        {!isometricCore(ex.name)&&<div className="subtabs history-metrics" aria-label="Métrica del gráfico">
          <button className={metric === 'load' ? 'active' : ''} aria-pressed={metric==='load'} onClick={() => setMetric('load')}>Carga</button>
          <button className={metric === 'reps' ? 'active' : ''} aria-pressed={metric==='reps'} onClick={() => setMetric('reps')}>Reps</button>
          <button className={metric === 'rir' ? 'active' : ''} aria-pressed={metric==='rir'} onClick={() => setMetric('rir')}>RIR</button>
        </div>}
        <Spark values={values} metric={metric} sessions={chronological} loadType={ex.load_type} seconds={isometricCore(ex.name)} />
        <p className="muted history-chart-caption">Hasta {chronological.length} sesiones completadas · cada punto representa una sesión.</p>
      </section>}
      <section className="card">
        <h3>Tu preferencia</h3>
        <div className="row"><button disabled={saving} aria-pressed={current.preference===1} onClick={()=>void save({preference:current.preference===1?0:1})}>Me gusta</button>
        <button disabled={saving} aria-pressed={current.preference===-1} onClick={()=>void save({preference:current.preference===-1?0:-1})}>No es para mí</button></div>
        <label className="check-row"><input type="checkbox" checked={!!current.avoid_in_plans} disabled={saving} onChange={(e)=>void save({avoid_in_plans:e.target.checked})}/> Evitar esta variante en futuras rutinas</label>
      </section>
      {past?.slice(1).map((s) => (
        <section key={s.session_id} className="card">
          <p className="muted">{fmtDate(s.date)}{s.method ? ' · Método '+s.method : ''}</p>
          <p>{formatSummary(s)}</p>
          {s.note && <p className="note">“{s.note}”</p>}
        </section>
      ))}
    </div>
  )
}

function Spark({ values, metric, sessions, loadType, seconds }: { values: (number | null)[]; metric: 'load' | 'reps' | 'rir'; sessions: PastSession[]; loadType: Exercise['load_type']; seconds:boolean }) {
  const points = values.flatMap((value, index) => value == null ? [] : [{ value, index }])
  const v = points.map((point) => point.value)
  if (v.length === 0) return <p className="muted">Todavía no hay datos suficientes para esta métrica.</p>
  const unit = metric === 'load' ? `kg${loadType === 'assistance' ? ' de asistencia' : loadType==='per_hand' ? '/mano' : loadType==='per_side' || loadType==='plates_per_side_plus_bar' ? '/lado' : ''}` : metric === 'reps' ? (seconds?'s':'reps') : 'RIR'
  const label = metric === 'load' ? (loadType === 'assistance' ? 'Menor asistencia registrada' : 'Carga máxima registrada') : metric === 'reps' ? (seconds?'Mayor duración de una serie':'Repeticiones máximas en una serie') : 'RIR medio de la sesión'
  const last = points[points.length - 1].value
  const suffix = ' ' + unit
  return <div>
    <p className="history-chart-value">{chartNumber(last)}{suffix}<small>{label}</small></p>
    <RecordedLineChart points={sessions.map((session,i)=>({date:session.date,value:values[i]}))} unit={suffix} label={label}/>
  </div>
}
