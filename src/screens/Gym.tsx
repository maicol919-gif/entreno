import { exerciseDisplayName } from '../lib/exerciseNames'
import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../store'
import GymPhotos from './GymPhotos'

export default function EquipmentAndPhotos() {
  const { exercises, reload } = useData()
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const saving = useRef(false)

  async function restore(id: string, name: string) {
    if (saving.current) return
    saving.current = true
    setBusy(id)
    setMessage(null)
    try {
      const {data,error}=await supabase.from('exercises').update({available:true}).eq('id',id).eq('available',false).select('id')
      if (error || data?.length !== 1) {
        setMessage({text:'No se pudo confirmar el cambio. Cierra esta sección y vuelve a intentarlo.', error:true})
        return
      }
      await reload()
      setMessage({text:name + ': vuelve a estar disponible.'})
    } catch {
      setMessage({text:'No se pudo confirmar el cambio. Vuelve a intentarlo.', error:true})
    } finally {
      saving.current=false
      setBusy(null)
    }
  }

  const missing = exercises.filter(e=>!e.available)
  return <div className="equipment-photo-content">
    <section className="card">
      <h3>Disponibilidad de ejercicios</h3>
      <p className="muted">Si una máquina está ocupada, usa «Cambiar» dentro del ejercicio. Los ajustes de asiento, respaldo o polea también están allí.</p>
      {missing.length === 0
        ? <p className="muted">No tienes ejercicios marcados como no disponibles.</p>
        : <ul>{missing.map(e=><li className="row between" key={e.id}>
            <span>{exerciseDisplayName(e)}</span>
            <button type="button" className="link" disabled={busy!==null} aria-label={'Volver a habilitar '+exerciseDisplayName(e)} onClick={()=>void restore(e.id,exerciseDisplayName(e))}>
              {busy===e.id?'Guardando…':'Volver a habilitar'}
            </button>
          </li>)}</ul>}
      {message&&<p className={message.error?'err':'ok'} role={message.error?'alert':'status'}>{message.text}</p>}
    </section>
    <GymPhotos />
  </div>
}
