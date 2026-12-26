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
  return <section className="card" aria-label="Series pendientes de sincronización">
    <p role="status">{status.count} serie(s) pendientes de guardar. {status.storageFailed ? 'No cierres ni recargues: este navegador no permite conservar la cola.' : 'Conservadas en este dispositivo hasta que el servidor las confirme.'}</p>
    {!status.conflicts.length&&<button className="ghost" onClick={()=>flushExerciseWrites()}>Reintentar sincronización</button>}
    {status.conflicts.map(row=>{
      const ex=exercises.find(e=>e.id===row.exercise_id)
      return <div key={row.id}>
        <p role="alert">{ex?exerciseDisplayName(ex):'Ejercicio'} · serie {row.set_number}: cambió en el servidor o ya no existe. No la sobrescribimos.</p>
        <p className="muted">Tu cambio pendiente: {row.reps??'—'} reps/seg · {row.load_kg??'—'} kg en unidad de registro · RIR {row.rir??'—'} {row.done?'· hecha':''}. Si necesitas conservarlo, anota estos valores antes de descartar.</p>
        <button className="ghost" onClick={()=>{if(window.confirm('¿Descartar solo este cambio local pendiente y conservar el estado del servidor?')&&discardConflictingExerciseWrite(row.id))setStatus(snapshot())}}>Conservar el registro del servidor</button>
      </div>
    })}
  </section>
}
