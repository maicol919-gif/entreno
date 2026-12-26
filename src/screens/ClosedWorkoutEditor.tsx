import { exerciseDisplayName, exerciseSearchNames } from '../lib/exerciseNames'
import { nominalSuffix } from '../lib/nominalLoad'
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../store'
import { closedSeriesValues, closedTimedSeriesLabels, type ClosedWorkoutRef } from '../lib/closedWorkout'
import { exerciseSearchText } from '../lib/addSessionExercise'
import { historyCardioDate, historyCardioTitle, type HistoryCardioLog } from '../lib/historyCardio'
import { cardioDurationLabel, recordedCardioSeconds } from '../lib/cardioDuration'
import { isometricCore } from '../lib/sessionDesign'
import type { LoadType, SetRow } from '../types'
import { hasSavedTreadmillSteps, isTreadmillRecord, treadmillSegmentDraft } from '../lib/manualTreadmill'
import ManualTreadmill, { ClosedTreadmillSegmentsEditor, ManualTreadmillDetails } from './ManualTreadmill'

const LOAD_LABEL:Record<LoadType,string>={total:'kg',per_side:'kg por lado',per_hand:'kg por mano',plates_per_side_plus_bar:'kg de discos por lado',assistance:'kg de ayuda',bodyweight:'kg adicionales'}
type Edit = {row:SetRow; reps:string; load:string; rir:string}
const viewNumber=(n:number|null)=>n==null?'':String(n).replace('.',',')

export default function ClosedWorkoutEditor({ session, name, onBack }:{ session:ClosedWorkoutRef;name:string;onBack:()=>void }) {
  const {exercises}=useData()
  const byId=new Map(exercises.map(x=>[x.id,x]))
  const [rows,setRows]=useState<SetRow[]|null>(null)
  const [planOrder,setPlanOrder]=useState<readonly string[]>([])
  const [cardio,setCardio]=useState<HistoryCardioLog[]>([])
  const [editing,setEditing]=useState<Edit|null>(null)
  const [adding,setAdding]=useState(false)
  const [addId,setAddId]=useState('')
  const [query,setQuery]=useState('')
  const [n,setN]=useState('1')
  const [reps,setReps]=useState('')
  const [weight,setWeight]=useState('')
  const [rir,setRir]=useState('')
  const [manual,setManual]=useState(false)
  const [editingTreadmill,setEditingTreadmill]=useState<HistoryCardioLog|null>(null)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const lock=useRef(false)
  const target=useCallback(async()=>{
    const r=await supabase.from('sessions').select('id,date,ended_at,workout_plan').eq('id',session.id).eq('date',session.date).eq('status','done').maybeSingle()
    if(r.error || !r.data)throw Error('Esta sesión ya no aparece como completada.')
    return r.data
  },[session.id,session.date])
  const load=useCallback(async()=>{
    try {
      const original=await target()
      const planned=original.workout_plan?.items
      setPlanOrder(Array.isArray(planned)?planned.flatMap(item=>typeof item?.exercise_id==='string'?[item.exercise_id]:[]):[])
      const [sets,logs]=await Promise.all([
        supabase.from('sets').select('*').eq('session_id',session.id).eq('done',true).order('set_number'),
        supabase.from('cardio_logs').select('id,user_id,session_id,date,kind,machine,minutes,protocol').eq('session_id',session.id).order('created_at'),
      ])
      if(sets.error||logs.error)throw Error('No se pudo cargar el entrenamiento.')
      setRows((sets.data??[]) as SetRow[])
      setCardio((logs.data??[]) as HistoryCardioLog[])
    } catch (e) {setError(e instanceof Error?e.message:'No se pudo cargar el entrenamiento.')}
  },[session.id,target])
  useEffect(()=>{void load()},[load])
  async function saveEdit() {
    if(lock.current || !editing)return
    const ex=byId.get(editing.row.exercise_id)
    const values=ex&&closedSeriesValues(editing.reps,editing.load,editing.rir,isometricCore(ex.name))
    if(!values){setError('Revisa las repeticiones, el peso o el RIR.');return}
    lock.current=true;setSaving(true);setError('');setMessage('')
    try{
      await target()
      const old=editing.row
      let q=supabase.from('sets').update(ex && isometricCore(ex.name) ? {reps:values.reps} : values).eq('id',old.id).eq('session_id',session.id).eq('done',true)
      for(const field of ['reps','load_kg','rir'] as const)q=old[field]===null?q.is(field,null):q.eq(field,old[field])
      const r=await q.select('*').maybeSingle()
      if(r.error||!r.data)throw Error('Esta serie cambió o no pudo guardarse. Vuelve a abrir la sesión.')
      setRows(curr=>curr?.map(row=>row.id===old.id?r.data as SetRow:row)??null)
      setEditing(null);setMessage('Serie corregida.')
    }catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.')}
    finally{lock.current=false;setSaving(false)}
  }
  async function addSets() {
    if(lock.current||!addId)return
    const ex=byId.get(addId)
    const values=ex&&closedSeriesValues(reps,weight,rir,isometricCore(ex.name))
    if(!values || !/^([1-9]|10)$/.test(n)){setError('Revisa las series y las repeticiones.');return}
    lock.current=true;setSaving(true);setError('');setMessage('')
    try {
      await target()
      const existing=await supabase.from('sets').select('set_number').eq('session_id',session.id).eq('exercise_id',addId).order('set_number',{ascending:false}).limit(1)
      if(existing.error)throw Error('No se pudieron comprobar las series anteriores.')
      const offset=Number(existing.data?.[0]?.set_number??0)
      const r=await supabase.from('sets').insert(Array.from({length:Number(n)},(_,i)=>({
        id:crypto.randomUUID(),session_id:session.id,exercise_id:addId,set_number:offset+i+1,
        ...values,done:true,is_warmup:false,
      }))).select('*')
      if(r.error||r.data?.length!==Number(n))throw Error('No se confirmó el guardado. Vuelve a abrir la sesión antes de repetir.')
      setRows(current=>[...(current??[]),...r.data as SetRow[]])
      setAdding(false);setMessage('Series añadidas al historial.')
    }catch(e){setError(e instanceof Error?e.message:'No se pudieron añadir las series.')}
    finally{lock.current=false;setSaving(false)}
  }
  const groups=new Map<string,SetRow[]>()
  for(const row of rows??[])groups.set(row.exercise_id,[...(groups.get(row.exercise_id)??[]),row])
  const ordered=[...groups].filter(([id])=>byId.has(id)).sort(([a],[b])=>{
    const ia=planOrder.indexOf(a),ib=planOrder.indexOf(b)
    if(ia===-1 && ib===-1)return exerciseDisplayName(byId.get(a)!).localeCompare(exerciseDisplayName(byId.get(b)!),'es')
    return (ia===-1?Infinity:ia)-(ib===-1?Infinity:ib)
  })
  const sections=[
    {title:'Fuerza', groups:ordered.filter(([id])=>byId.get(id)?.muscle_primary!=='Abdomen')},
    {title:'Core', groups:ordered.filter(([id])=>byId.get(id)?.muscle_primary==='Abdomen')},
  ]
  const chosen=byId.get(addId)
  const timed=!!chosen&&isometricCore(chosen.name)
  const search=exerciseSearchText(query)
  return <div className="screen">
    <button className="link back" type="button" disabled={saving} onClick={onBack}>← Hoy</button>
    <h2>{name}</h2>
    <p>{historyCardioDate(session)} · Sesión cerrada</p>
    <p className="muted">Corrige lo que hiciste sin reabrir el entreno ni cambiar la fecha o el cierre.</p>
    {message&&<p role="status">{message}</p>}
    {error&&<p role="alert" className="err">{error}</p>}
    {!rows&&!error&&<p role="status">Cargando series…</p>}
    {rows?.length===0&&<p>No hay series completadas.</p>}
    {rows&&sections.map(({title,groups})=><section className="card closed-workout-section" key={title} aria-label={title}>
      <h3>{title}</h3>
      {!groups.length&&<p className="muted">{title==='Core'?'Sin core registrado.':'Sin fuerza registrada.'}</p>}
      {groups.map(([key,items])=>{
      const ex=byId.get(key)
      if(!ex)return null
      const time=isometricCore(ex.name)
      return <details key={key} className="closed-workout-exercise">
        <summary>{exerciseDisplayName(ex)} · {items.filter(row=>!row.is_warmup).length} series</summary>
        <ol className="closed-workout-list">{items.map(row=><li key={row.id}>
          <span>{row.is_warmup?'Aproximación':'Serie '+row.set_number}: {row.reps??'—'} {time?closedTimedSeriesLabels(ex.name).unit:'reps'}{row.load_kg!=null&&!time?` · ${viewNumber(row.load_kg)} ${LOAD_LABEL[ex.load_type]}${nominalSuffix(ex,row.load_kg)}`:''}{row.rir!=null&&!time?` · RIR ${row.rir}`:''}</span>
          <button type="button" className="link" disabled={saving} aria-label={`Editar ${exerciseDisplayName(ex)}, serie ${row.set_number}`} onClick={()=>{setAdding(false);setError('');setEditing({row,reps:viewNumber(row.reps),load:viewNumber(row.load_kg),rir:viewNumber(row.rir)})}}>Editar</button>
          {editing?.row.id===row.id&&<div className="history-cardio-form">
            <label>{time?closedTimedSeriesLabels(ex.name).input:'Repeticiones'}<input inputMode="numeric" disabled={saving} value={editing.reps} onChange={e=>setEditing({...editing,reps:e.target.value})} /></label>
            {!time&&<><label>Carga ({LOAD_LABEL[ex.load_type]})<input inputMode="decimal" disabled={saving} value={editing.load} onChange={e=>setEditing({...editing,load:e.target.value})} /></label>
            <label>RIR<input inputMode="numeric" disabled={saving} value={editing.rir} onChange={e=>setEditing({...editing,rir:e.target.value})} /></label></>}
            <button type="button" className="primary" disabled={saving} onClick={()=>void saveEdit()}>Guardar serie</button>
            <button type="button" className="link" disabled={saving} onClick={()=>{setEditing(null);setError('')}}>Cancelar</button>
          </div>}
        </li>)}</ol>
      </details>
      })}
    </section>)}
    {rows&&!adding&&<button type="button" className="ghost" disabled={saving} onClick={()=>{setEditing(null);setAdding(true);setError('');setMessage('')}}>+ Añadir series hechas</button>}
    {adding&&<section className="card history-cardio-form">
      <h3>Añadir series hechas</h3><p className="muted">Si las series tienen cargas distintas, añádelas por separado.</p>
      <label>Buscar ejercicio<input type="search" value={query} disabled={saving} onChange={e=>{setQuery(e.target.value);setAddId('')}} /></label>
      <label>Ejercicio<select value={addId} disabled={saving} onChange={e=>setAddId(e.target.value)}>
        <option value="">Elige un ejercicio</option>{exercises.filter(ex=>exerciseSearchText(exerciseSearchNames(ex)).includes(search)).map(ex=><option key={ex.id} value={ex.id}>{exerciseDisplayName(ex)}</option>)}
      </select></label>
      <label>Series<input inputMode="numeric" value={n} disabled={saving} onChange={e=>setN(e.target.value)} /></label>
      <label>{timed?closedTimedSeriesLabels(chosen?.name).input:'Repeticiones'}<input inputMode="numeric" value={reps} disabled={saving} onChange={e=>setReps(e.target.value)} /></label>
      {!timed&&<><label>Carga{chosen?` (${LOAD_LABEL[chosen.load_type]})`:''}<input inputMode="decimal" value={weight} disabled={saving} onChange={e=>setWeight(e.target.value)} /></label>
      <label>RIR<input inputMode="numeric" value={rir} disabled={saving} onChange={e=>setRir(e.target.value)} /></label></>}
      <button type="button" className="primary" disabled={saving||!addId} onClick={()=>void addSets()}>Guardar series hechas</button>
      <button type="button" className="link" disabled={saving} onClick={()=>{setAdding(false);setError('')}}>Cancelar</button>
    </section>}
    {rows&&<section className="card closed-workout-section" aria-label="Cardio">
      <h3>Cardio</h3>
      {cardio.map(log=><div key={log.id}>
        <strong>{historyCardioTitle(log)} · {cardioDurationLabel(recordedCardioSeconds(log))}</strong>
        <ManualTreadmillDetails protocol={log.protocol} />
        {editingTreadmill?.id===log.id
          ? <ClosedTreadmillSegmentsEditor key={log.id} row={editingTreadmill} sessionDate={session.date}
              onCancel={()=>setEditingTreadmill(null)} onSaved={patch=>{
                setCardio(current=>current.map(record=>record.id===log.id?{...record,...patch}:record))
                setEditingTreadmill(null);setMessage('Tramos de cinta corregidos.')
              }} />
          : treadmillSegmentDraft(log)
            ? <button type="button" className="link" disabled={!!editingTreadmill}
                onClick={()=>{setMessage('');setEditingTreadmill(log)}}>{hasSavedTreadmillSteps(log) ? 'Editar tramos de cinta' : 'Añadir tramos de cinta'}</button>
            : hasSavedTreadmillSteps(log) && <p className="muted">Los tramos de este formato se conservan sin cambios.</p>}
      </div>)}
      {!cardio.length&&<p>Sin cardio registrado.</p>}
      {!manual&&!cardio.some(isTreadmillRecord)&&<button type="button" className="link" onClick={()=>setManual(true)}>Registrar cinta ya realizada</button>}
    </section>}
    {manual&&<ManualTreadmill sessionId={session.id} onCancel={()=>setManual(false)} onSaved={()=>{setManual(false);setMessage('Cinta guardada.');void load()}} />}
  </div>
}
