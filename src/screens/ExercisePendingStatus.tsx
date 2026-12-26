import { useEffect, useState } from 'react'
import { useData } from '../store'
import { exerciseDisplayName } from '../lib/exerciseNames'
import { conflictingExerciseRows, discardConflictingExerciseWrite, exercisePendingCount, exerciseStorageFailed, flushExerciseWrites } from '../lib/exerciseWrites'

function snapshot() {return {count:exercisePendingCount(),storageFailed:exerciseStorageFailed(),conflicts:conflictingExerciseRows()}}
export default function ExercisePendingStatus() {
  const {exercises}=useData()
  const [status,setStatus]=useState(snapshot)
  useEffect(()=>{
    const update=()=>setStatus(snapshot())
    update(); const timer=window.setInterval(update,1000)
    return ()=>window.clearInterval(timer)
  },[])
  if(!status.count)return null
  return <section className="card sync-status" aria-label="Series pendientes de sincronización">
    <h3>{status.count} {status.count===1?"serie pendiente de sincronizar":"series pendientes de sincronizar"}</h3><p role="status">{status.storageFailed ? 'No cierres ni recargues la app. No se pudieron conservar los cambios pendientes en este dispositivo.' : 'Los cambios están guardados en este dispositivo hasta que se confirme el envío.'}</p>
    {!status.conflicts.length&&<button className="ghost" onClick={()=>flushExerciseWrites()}>Reintentar sincronización</button>}
    {status.conflicts.map(row=>{
      const ex=exercises.find(e=>e.id===row.exercise_id)
      return <div key={row.id}>
        <p role="alert">{ex?exerciseDisplayName(ex):'Ejercicio'} · serie {row.set_number}: tiene otro registro guardado o ya no existe. No lo hemos sobrescrito.</p>
        <p className="muted">Tu cambio pendiente: {row.reps??'—'} reps/seg · {row.load_kg??'—'} kg (unidad del ejercicio) · RIR {row.rir??'—'} {row.done?'· hecha':''}. Si quieres conservar este cambio, anota estos valores antes de descartarlo.</p>
        <button className="ghost" onClick={()=>{if(window.confirm('¿Descartar solo este cambio local pendiente y conservar el estado del servidor?')&&discardConflictingExerciseWrite(row.id))setStatus(snapshot())}}>Conservar el registro guardado</button>
      </div>
    })}
  </section>
}
