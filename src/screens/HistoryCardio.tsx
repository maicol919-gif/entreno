import ManualTreadmill, { ClosedTreadmillSegmentsEditor, ManualTreadmillDetails } from './ManualTreadmill'
import { useRef, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { hasSavedTreadmillSteps, isTreadmillRecord, treadmillSegmentDraft } from '../lib/manualTreadmill'
import { reviewCardioTime } from '../lib/savedWorkoutReview'
import { cardioKinds, correctionFor, historyCardioDate, historyCardioMinutes, historyCardioTitle, INCLINE_WALK, type HistoryCardioEntry, type HistoryCardioMode } from '../lib/historyCardio'

const PAGE = 15
const fields = 'id,user_id,session_id,date,kind,machine,minutes,protocol'
type Edit = { row: HistoryCardioEntry; mode: HistoryCardioMode; minutes: string }

export default function HistoryCardio() {
  const [recentSessions,setRecentSessions]=useState<HistoryCardioEntry['sessions'][]>([])
  const [manualSession,setManualSession]=useState('')
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<HistoryCardioEntry[]>([])
  const [more, setMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [edit, setEdit] = useState<Edit | null>(null)
  const [segmentEdit, setSegmentEdit] = useState<HistoryCardioEntry | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const loadingRef = useRef(false)
  const savingRef = useRef(false)
  const lastTrigger = useRef<HTMLButtonElement | null>(null)

  async function load(offset: number) {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)
    setLoadError(false)
    try {
      const {data: {user}, error: authError} = await supabase.auth.getUser()
      if (authError || !user) throw authError ?? Error('Sin sesión')
      const result = await supabase.from('cardio_logs')
        .select(fields + ',sessions!inner(id,date,started_at)')
        .eq('user_id', user.id).eq('sessions.user_id', user.id).eq('sessions.status','done')
        .order('sessions(date)', {ascending:false}).order('sessions(started_at)', {ascending:false, nullsFirst:false}).order('session_id').order('created_at').order('id')
        .range(offset, offset + PAGE - 1)
      if (result.error) throw result.error
      if(offset===0) {
        const ready=await supabase.from('sessions').select('id,date,started_at').eq('status','done').eq('user_id',user.id)
          .order('started_at',{ascending:false}).limit(20)
        if(!ready.error)setRecentSessions((ready.data??[]) as HistoryCardioEntry['sessions'][])
      }
      const next = (result.data ?? []) as unknown as HistoryCardioEntry[]
      setRows(old => offset ? [...old, ...next] : next)
      setMore(next.length === PAGE)
      setLoaded(true)
    } catch { setLoadError(true) } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }

  function finishEditing() {
    setEdit(null)
    requestAnimationFrame(() => lastTrigger.current?.focus())
  }

  function finishSegments() {
    setSegmentEdit(null)
    requestAnimationFrame(() => lastTrigger.current?.focus())
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!edit || savingRef.current) return
    const {row, mode, minutes} = edit
    const corrected = correctionFor(row, mode, minutes)
    if (corrected.error) {setSaveError(corrected.error); return}
    if (!corrected.patch) {finishEditing(); return}
    savingRef.current = true
    setSaving(true); setSaveError(''); setMessage('')
    try {
      const {data: {user}, error: authError} = await supabase.auth.getUser()
      if (authError || user?.id !== row.user_id) throw Error('Sin autorización')
      const session = await supabase.from('sessions').select('id,date,started_at')
        .eq('id',row.session_id).eq('user_id',user.id).eq('status','done').maybeSingle()
      if (session.error) throw session.error
      if (!session.data) {
        setSaveError('La sesión ya no aparece como completada. No se modificó el cardio.')
        return
      }
      let update = supabase.from('cardio_logs').update(corrected.patch)
        .eq('id',row.id).eq('user_id',user.id).eq('session_id',row.session_id)
        .eq('minutes',row.minutes).eq('kind',row.kind)
      if (isTreadmillRecord(row)) update = row.protocol==null
        ? update.is('protocol',null) : update.eq('protocol',JSON.stringify(row.protocol))
      const result = await update.select(fields).maybeSingle()
      if (result.error?.code === '23505') {
        setSaveError('Ya existe un registro parecido en esta sesión. No se añadió ni se cambió nada.')
        return
      }
      if (result.error) throw result.error
      if (!result.data) {
        setSaveError('El registro cambió desde que lo abriste. Vuelve a entrar en Historial antes de editarlo.')
        return
      }
      const saved = {...row, ...(result.data as unknown as HistoryCardioEntry), sessions: session.data}
      setRows(old => old.map(item => item.id === row.id ? saved : item))
      setMessage('Guardado: ' + historyCardioTitle(saved) + ' · ' + reviewCardioTime(saved.minutes, saved.protocol) + '.')
      finishEditing()
    } catch {
      setSaveError('No se pudo confirmar el cambio. Revisa el registro en Historial antes de reintentar.')
    } finally { savingRef.current = false; setSaving(false) }
  }

  const sessions = new Map<string, HistoryCardioEntry[]>()
  for (const row of rows) {
    if (!row.sessions) continue
    const group = sessions.get(row.session_id)
    if (group) group.push(row)
    else sessions.set(row.session_id,[row])
  }

  return <details className="card history-cardio" open={open} onToggle={e=>{
    const expanded=e.currentTarget.open
    setOpen(expanded)
    if (expanded && !loaded && !loadError) void load(0)
  }}>
    <summary>Cardio de sesiones completadas</summary>
    {open && <>
      {recentSessions.length>0&&<label>Registrar cinta en una sesión ya cerrada
        <select value={manualSession} onChange={event=>setManualSession(event.target.value)}>
          <option value="">Elige una sesión</option>
          {recentSessions.map(s=><option key={s.id} value={s.id}>{historyCardioDate(s)}</option>)}
        </select>
      </label>}
      {manualSession&&<ManualTreadmill key={manualSession} sessionId={manualSession} onCancel={()=>setManualSession('')}
        onSaved={()=>{setManualSession('');setMessage('Cinta guardada en la sesión original.');void load(0)}} />}
      {message && <p role="status">{message}</p>}
      {loadError && <p role="alert" className="err">No se pudo cargar el cardio. <button className="link" onClick={()=>void load(rows.length)}>Reintentar</button></p>}
      {loading && <p className="muted" role="status">Cargando cardio…</p>}
      {loaded && rows.length === 0 && <p className="muted">No hay cardio registrado en sesiones completadas.</p>}
      {[...sessions].map(([id, entries])=><section className="history-cardio-session" key={id}>
        <h3>{historyCardioDate(entries[0].sessions)}</h3>
        {entries.map(row=><div key={row.id} className="history-cardio-record">
          <strong>{historyCardioTitle(row)} · {reviewCardioTime(row.minutes, row.protocol)}</strong>
          {row.machine && <span className="muted"> · {row.machine}</span>}
          <ManualTreadmillDetails protocol={row.protocol} />
          {treadmillSegmentDraft(row) && <button type="button" className="link"
            disabled={saving || !!edit || !!segmentEdit}
            aria-expanded={segmentEdit?.id===row.id}
            onClick={e=>{lastTrigger.current=e.currentTarget;setMessage('');setSegmentEdit(row)}}>{hasSavedTreadmillSteps(row) ? 'Editar tramos de cinta' : 'Añadir tramos de cinta'}</button>}
          {segmentEdit?.id===row.id && <ClosedTreadmillSegmentsEditor key={row.id} row={segmentEdit} sessionDate={row.sessions.date}
            onCancel={finishSegments} onSaved={patch=>{
              setRows(old=>old.map(item=>item.id===row.id?{...item,...patch}:item))
              setMessage('Tramos de cinta corregidos.')
              finishSegments()
            }} />}
          {hasSavedTreadmillSteps(row)
            ? (!treadmillSegmentDraft(row) && <p className="muted">Los tramos de este formato se conservan sin cambios.</p>)
            : <button type="button" className="link" disabled={saving || !!segmentEdit} onClick={e=>{
            lastTrigger.current=e.currentTarget
            setEdit({row, mode:'keep', minutes: historyCardioMinutes(row)})
            setSaveError(''); setMessage('')
          }}>Editar cardio</button>}
          {edit?.row.id === row.id && <form className="history-cardio-form" onSubmit={e=>void save(e)}>
            <label>Tipo de cardio
              <select value={edit.mode} disabled={saving} onChange={e=>setEdit({...edit,mode:e.target.value as HistoryCardioMode})}>
                <option value="keep">Mantener: {historyCardioTitle(row)}</option>
                <option value="incline">{INCLINE_WALK}</option>
                {Object.entries(cardioKinds).filter(([key])=>key!==row.kind).map(([key,title])=><option key={key} value={key}>{title}</option>)}
              </select>
            </label>
            <label>Duración (min)
              <input inputMode="decimal" value={edit.minutes} disabled={saving} onChange={e=>setEdit({...edit,minutes:e.target.value})} />
            </label>
            <p className="muted">Se corrige solo este cardio. {edit.mode==='keep' ? 'Se conservan las mediciones registradas.' : 'Si cambias el tipo, no se trasladan la distancia, el pulso, el esfuerzo ni la prueba de habla anteriores.'}</p>
            {saveError && <p className="err" role="alert">{saveError}</p>}
            <div className="row">
              <button type="submit" className="primary" disabled={saving}>{saving?'Guardando…':'Guardar corrección'}</button>
              <button type="button" className="link" disabled={saving} onClick={finishEditing}>Cancelar</button>
            </div>
          </form>}
        </div>)}
      </section>)}
      {more && loaded && !loading && !loadError && <button className="link" onClick={()=>void load(rows.length)}>Ver más cardio</button>}
    </>}
  </details>
}
