import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../store'

interface Photo {
  id: string
  path: string
  note: string | null
  tags: string[]
  created_at: string
  url?: string
}

const BUCKET = 'gym-photos'

/** Reduce la foto (máx. 1600 px, JPEG) para ahorrar datos y espacio. */
async function shrink(file: File, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  try {
    const context = canvas.getContext('2d')
    if (!context) throw Error('No se pudo procesar la imagen.')
    context.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  } finally { bmp.close() }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), 'image/jpeg', 0.82),
  )
}

export default function GymPhotos() {
  const {account} = useData()
  const [photos, setPhotos] = useState<Photo[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [msg, setMsg] = useState<{text:string;error:boolean} | null>(null)
  const inFlight = useRef(false)
  const loadSequence = useRef(0)

  async function currentOwner() {
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session) throw new Error('No se pudo comprobar tu cuenta. Vuelve a iniciar sesión.')
    const uid = data.session.user.id
    if (uid !== account) throw new Error('Cambió la cuenta. No se realizará ninguna otra operación.')
    return uid
  }
  async function requireOwner(uid:string) {
    if (await currentOwner() !== uid) throw new Error('Cambió la cuenta. No se realizará ninguna otra operación.')
  }

  const load = useCallback(async () => {
    const generation = ++loadSequence.current
    setLoading(true)
    setLoadError(false)
    try {
      const uid = await currentOwner()
      const { data, error } = await supabase.from('gym_photos').select('*').eq('user_id',uid).order('created_at', { ascending: false })
      if (error || !Array.isArray(data)) throw Error('No se pudieron cargar las fotos.')
      const rows = (data as Photo[]).filter(photo=>photo.path.startsWith(uid + '/'))
      let previewsOk = true
      if (rows.length) {
        try {
          const { data: signed, error: signedError } = await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600)
          if (signedError) previewsOk = false
          else {
            const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]))
            for (const r of rows) r.url = byPath.get(r.path) ?? undefined
          }
        } catch { previewsOk = false }
      }
      await requireOwner(uid)
      if (generation === loadSequence.current) {
        setPhotos(rows)
        setLoadError(!previewsOk)
      }
    } catch {
      if (generation === loadSequence.current) setLoadError(true)
    } finally {
      if (generation === loadSequence.current) setLoading(false)
    }
  }, [account])

  useEffect(() => {
    void load()
    return () => { ++loadSequence.current }
  }, [load])

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (!files.length || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setMsg(null)
    let ok = 0
    try {
      const uid = await currentOwner()
      for (const f of files) {
        const blob = await shrink(f)
        await requireOwner(uid)
        // Each upload owns a fresh path, independent of tabs, device clocks
        // and earlier files. Never overwrite another stored image.
        const path = `${uid}/${crypto.randomUUID()}.jpg`
        const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert:false })
        if (up.error) throw Error('No se pudo subir esta imagen.')
        await requireOwner(uid)
        const ins = await supabase.from('gym_photos').insert({ user_id:uid, path }).select('id')
        if (ins.error || ins.data?.length !== 1) {
          // A timeout may happen after a successful insert. Read the metadata
          // first: remove the fresh storage object only if a successful read
          // proves that no metadata references it.
          const check = await supabase.from('gym_photos').select('id').eq('user_id',uid).eq('path',path).limit(2)
          if (check.error || !Array.isArray(check.data)) throw Error('No se pudo confirmar la foto. Revisa la lista antes de volver a subirla.')
          if (!check.data.length) {
            await requireOwner(uid)
            const cleanup = await supabase.storage.from(BUCKET).remove([path])
            if (cleanup.error) throw Error('La foto no se registró y no pudo limpiarse el archivo temporal.')
            throw Error('La foto no se registró. Puedes volver a intentarlo.')
          }
        }
        ok += 1
      }
      setMsg({ text:`${ok} foto${ok === 1 ? '' : 's'} subida${ok === 1 ? '' : 's'}.`, error:false })
    } catch(err) {
      setMsg({text:`${ok ? ok +' foto(s) confirmadas. ' : ''}${err instanceof Error ? err.message : 'No se pudo completar la subida.'}`,error:true})
    } finally {
      await load()
      inFlight.current = false
      setBusy(false)
    }
  }

  async function remove(p: Photo) {
    if (inFlight.current || !window.confirm('¿Borrar esta foto?')) return
    inFlight.current = true
    setBusy(true)
    setMsg(null)
    try {
      const uid = await currentOwner()
      if (!p.path.startsWith(uid + '/')) throw Error('No se pudo comprobar que esta foto pertenece a tu cuenta.')
      // Older records may reference the same storage path. Removing one
      // metadata record must not break another record's image.
      const refs = await supabase.from('gym_photos').select('id').eq('user_id',uid).eq('path',p.path).neq('id',p.id).limit(1)
      if (refs.error || !Array.isArray(refs.data)) throw Error('No se pudo comprobar la foto; no se ha borrado.')
      await requireOwner(uid)
      if (!refs.data.length) {
        const removed = await supabase.storage.from(BUCKET).remove([p.path])
        if (removed.error) throw Error('No se pudo borrar el archivo. Se conserva la ficha para volver a intentarlo.')
      }
      await requireOwner(uid)
      const deleted = await supabase.from('gym_photos').delete().eq('user_id',uid).eq('id', p.id).eq('path',p.path).select('id')
      if (deleted.error || deleted.data?.length !== 1) throw Error('No se pudo confirmar la eliminación de la ficha. Revisa la lista antes de volver a intentarlo.')
      setMsg({text:'Foto borrada.',error:false})
    } catch(err) {
      setMsg({text:err instanceof Error ? err.message : 'No se pudo confirmar la eliminación de la foto.',error:true})
    } finally {
      await load()
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <h3>Fotos del gimnasio</h3>
      <p className="muted">
        Sube fotos de las máquinas como referencia. Son privadas y no se borran automáticamente. Puedes eliminarlas desde aquí.
      </p>
      <label className="filebtn">
        {busy ? 'Subiendo…' : '📷 Subir fotos'}
        <input type="file" accept="image/*" multiple disabled={busy} onChange={onFiles} aria-label="Subir fotos del gimnasio" />
      </label>
      {msg && <p className={msg.error ? 'err' : 'ok'} role={msg.error ? 'alert' : 'status'}>{msg.text}</p>}

      {loading && <p className="muted" role="status">Cargando fotos…</p>}
      {loadError && <p className="err" role="alert">No se pudieron cargar las fotos. <button type="button" className="link" disabled={busy} onClick={()=>void load()}>Reintentar</button></p>}
      {!loading && !loadError && photos?.length===0 && <p className="muted">Todavía no tienes fotos.</p>}
      <div className="photogrid">
        {(photos ?? []).map((p) => (
          <figure key={p.id}>
            {p.url ? <img src={p.url} alt={p.note ?? 'Foto del gimnasio'} loading="lazy" /> : <div className="noimg">Sin vista previa</div>}
            <figcaption>
              <small>{new Date(p.created_at).toLocaleDateString('es-ES')}</small>
              <span className="row">
                <button type="button" className="link" disabled={busy} onClick={() => void remove(p)}>Borrar</button>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
