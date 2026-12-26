import { exerciseDisplayName } from '../lib/exerciseNames'
import { nominalSuffix, nominalMachineBase, nominalMachineNote } from '../lib/nominalLoad'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../store'
import { compareFirstSeries } from '../lib/comparableProgress'
import { progressMetricFor, progressMetricUnit, progressMetricValue, bodyWeightWeekStats, bodyWeightInput, civilDaysAgo, type BodyWeightRecord, type ProgressMetric } from '../lib/progressMetrics'
import { isometricCore } from '../lib/sessionDesign'
import { recordedCardioSeconds, cardioDurationLabel } from '../lib/cardioDuration'
import { equivalentPerWeek, muscleVolume, muscleVolumePeriodStart, sumMuscleContributions, MUSCLES, WEEKLY_MUSCLE_GOAL } from '../lib/muscleVolume'
import { remainingMuscleVolume, selectedVolumeSession, type VolumeSession } from '../lib/plannedMuscleVolume'
import { reviewMuscleVolume } from '../lib/muscleVolumeTrends'
import { toISODate } from '../lib/plan'
import type { Exercise } from '../types'
import RecordedLineChart, { chartNumber } from './RecordedLineChart'
import OutdoorCardio, { type OutdoorCardioRecord } from './OutdoorCardio'
import TrainingOverview, { type OverviewCardio, type OverviewWeight } from './TrainingOverview'

interface Row {
  id:string
  set_number:number
  exercise_id: string
  reps: number | null
  load_kg: number | null
  rir: number | null
  session_id: string
  sessions: { date: string; started_at?: string | null; status: string; workout_plan?: {curl37ExerciseId?: string} | null } | { date: string; started_at?: string | null; status: string; workout_plan?: {curl37ExerciseId?: string} | null }[]
}

async function loadAllSets(today:string): Promise<Row[]> {
  const out: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('sets')
      .select('id,set_number,exercise_id,reps,load_kg,rir,session_id,sessions!inner(date,started_at,status,workout_plan)')
      .eq('done', true)
      .eq('is_warmup', false)
      .eq('sessions.status', 'done')
      .neq('sessions.source', 'app_incomplete')
      .gte('sessions.date', muscleVolumePeriodStart(today,90))
      .lte('sessions.date',today)
      .order('id')
      .range(from, from + 999)
    if (error) throw error
    out.push(...(data as unknown as Row[]).filter(r => (Array.isArray(r.sessions) ? r.sessions[0] : r.sessions).workout_plan?.curl37ExerciseId !== r.exercise_id))
    if (!data || data.length < 1000) break
  }
  return out
}

export default function Progress({ onRadar }: { onRadar: () => void }) {
  const { exercises, days } = useData()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [readRetry,setReadRetry]=useState(0)
  const [period, setPeriod] = useState<7 | 14 | 30 | 90>(14)
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null)
  const [cardioOverview, setCardioOverview] = useState<OverviewCardio>(null)
  const [weightOverview, setWeightOverview] = useState<OverviewWeight>(null)
  const [active, setActive] = useState<{ date: string; sessions?: VolumeSession[] } | null>(null)
  const today = toISODate(new Date())

  useEffect(() => {
    let current = true
    setErr(null)
    loadAllSets(today).then(data=>{if(current)setRows(data)}).catch(() => {if(current)setErr('No se pudo cargar tu progreso. Comprueba la conexión e inténtalo de nuevo.')})
    return ()=>{current=false}
  }, [today,readRetry])

  useEffect(() => {
    let current = true
    void supabase.from('sessions')
      .select('id,date,day_id,status,source,workout_plan,sets(id,exercise_id,done,is_warmup)')
      .eq('date', today)
      .eq('status', 'in_progress')
      .neq('source', 'app_incomplete')
      .eq('sets.done', true)
      .eq('sets.is_warmup', false)
      .limit(2)
      .then(({ data, error }) => {
        if (current) setActive({ date: today, ...(error ? {} : { sessions: (data ?? []) as VolumeSession[] }) })
      })
    return () => { current = false }
  }, [today])

  const exById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])
  const selected = useMemo(() => {
    const candidate = selectedVolumeSession(active?.date === today ? active.sessions ?? [] : [], today)
    return candidate && !rows?.some(row => row.session_id === candidate.session.id) ? candidate : null
  }, [active, today, rows])
  const running = useMemo(() => selected ? remainingMuscleVolume(
    selected.plan.items, selected.session.sets, exById, selected.plan.guidedCore, selected.plan.curl37ExerciseId,
  ) : null, [selected, exById])
  const runningTitle = selected?.plan.special === 'smith' ? 'Solo Smith' : days.find(d => d.id === selected?.session.day_id)?.name ?? 'Rutina elegida'
  const dateOf = (r: Row) => (Array.isArray(r.sessions) ? r.sessions[0].date : r.sessions.date)
  const cutoff = muscleVolumePeriodStart(today, period)
  const visibleRows = useMemo(() => (rows ?? []).filter((r) => dateOf(r) >= cutoff && dateOf(r) <= today), [rows, cutoff, today])
  const trainingDays = new Set(visibleRows.map(dateOf)).size
  const doneSets = visibleRows.length

  const weekly = useMemo(() => muscleVolume(visibleRows, exById), [visibleRows, exById])
  const overviewValues = useMemo(() => Object.fromEntries(MUSCLES.map(m=>[m,equivalentPerWeek(weekly.get(m)?.values() ?? [],period)])),[weekly,period])
  const review = useMemo(() => {
    // If an active plan could not be read, don't suggest something it may already cover.
    if (!active?.sessions || active.date !== today || (active.sessions.length > 0 && !running)) return []
    return reviewMuscleVolume((rows ?? []).map(row=>({date:dateOf(row),exercise_id:row.exercise_id})),exById,today,running)
  }, [active, rows, exById, today, running])
  const fmt = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n)

  if (err) return <div className="screen"><h2>Progreso</h2><section className="card"><p className="err" role="alert">{err}</p><button onClick={()=>setReadRetry(n=>n+1)}>Reintentar</button></section></div>

  return (
    <div className="screen">
      <div className="screen-heading"><h2>Progreso</h2><button className="ghost" type="button" onClick={onRadar}>Radar personal</button></div>
      {rows === null && <p>Cargando…</p>}

      {rows && (
        <>
          <section className="card evolution-range-card">
            <div><h3>Resumen de entrenamiento</h3></div>
            <div className="subtabs evolution-range" aria-label="Periodo de análisis">
              {([7, 14, 30, 90] as const).map((d) => <button key={d} className={period === d ? 'active' : ''} aria-pressed={period===d} onClick={() => setPeriod(d)}>{d} días</button>)}
            </div>
            <div className="evolution-kpis">
              <div><strong>{trainingDays}</strong><span>días con series</span></div>
              <div><strong>{doneSets}</strong><span>series de trabajo</span></div>
              <div><strong>{chartNumber(Math.round((doneSets / period) * 7 * 10) / 10)}</strong><span>series / semana</span></div>
            </div>
          </section>
          <TrainingOverview rows={visibleRows.map(row=>({date:dateOf(row),session_id:row.session_id,rir:row.rir}))} values={overviewValues} today={today} period={period} cardio={cardioOverview} weight={weightOverview} />
          <section className="card">
            <h3>Series por grupo muscular</h3>
            <p className="muted" id="muscle-equivalent-description">Referencia: <strong>{WEEKLY_MUSCLE_GOAL} series equivalentes por músculo y semana</strong>, no una obligación.</p>
            <p className="muted">{period === 7 ? 'Últimos 7 días.' : 'Promedio semanal en los últimos ' + period + ' días.'} Toca un músculo para ver sus ejercicios.</p>
            {active?.date === today && (running || !active.sessions) && (
              <div className="evolution-active-session">
                {running ? <>
                  <strong>Sesión en curso · {runningTitle}</strong>
                  <span>Sus series equivalentes hechas y pendientes aparecen por separado. La barra solo cuenta sesiones cerradas.</span>
                </> : <span>{active.sessions ? 'Inicia una rutina en Hoy para ver aquí sus series pendientes.' : 'No se pudo comprobar si hay una rutina en curso.'}</span>}
              </div>
            )}
            {review.length > 0 && <aside className="evolution-active-session evolution-volume-review" aria-label="Volumen a revisar">
              <strong>Volumen a revisar</strong>
              <span>Últimas 3 semanas completas, de la más antigua a la más reciente. Solo con registros suficientes.</span>
              {review.map(({muscle, weeks, donor}, i) => <div key={muscle} className="evolution-review-item">
                <strong>{muscle} · {weeks.map(fmt).join(' / ')} series equivalentes</strong>
                <span>{donor && i === 0
                  ? `Si quieres priorizarlo, cambia 2 series de un accesorio de ${donor.toLowerCase()} por 2 directas de ${muscle.toLowerCase()} en una próxima sesión del mismo bloque. No añadas series.`
                  : 'Revísalo al ajustar tu próxima rutina. No hace falta añadir series para perseguir el número.'}</span>
              </div>)}
            </aside>}
            {MUSCLES.map((m) => {
              const selected = weekly.get(m)
              const total = equivalentPerWeek(selected?.values() ?? [],period)
              const {direct, indirect} = sumMuscleContributions(selected?.values() ?? [])
              const reached = total >= WEEKLY_MUSCLE_GOAL
              const currentDone = equivalentPerWeek(running?.performed.get(m)?.values() ?? [], 7)
              const currentLeft = equivalentPerWeek(running?.remaining.get(m)?.values() ?? [], 7)
              const expanded = selectedMuscle === m
              return (
                <div className="evolution-muscle" key={m}>
                  <button className="evolution-muscle-row" aria-expanded={expanded} aria-describedby="muscle-equivalent-description" onClick={() => setSelectedMuscle(expanded ? null : m)}>
                    <span>{m}</span><span className="evolution-muscle-track"><i className={reached?'ok':''} style={{ width: `${Math.min(100, (total / WEEKLY_MUSCLE_GOAL) * 100)}%` }} /></span>
                    <strong className={reached?'ok':''}>{fmt(total)}<small> / {WEEKLY_MUSCLE_GOAL}</small></strong><span className="count" aria-hidden="true" data-symbol={expanded ? '−' : '+'} />
                  </button>
                  {(currentDone > 0 || currentLeft > 0) && <p className="evolution-active-sets">
                    {fmt(currentDone)} equivalentes hechas · <strong>{fmt(currentLeft)} pendientes</strong> en esta sesión
                  </p>}
                  {expanded && <div className="evolution-muscle-detail">
                    {selected ? <>
                      <p><strong>Total del periodo</strong><span>{direct} directas · {indirect} indirectas</span></p>
                      {[...selected].map(([id,count])=><p key={id}><strong>{exById.has(id) ? exerciseDisplayName(exById.get(id)!) : ''}</strong><span>{count.direct} directas · {count.indirect} indirectas</span></p>)}
                    </> : <p className="muted">Sin series registradas en este periodo.</p>}
                  </div>}
                </div>
              )
            })}
            <details className="recorded-chart-data"><summary>Cómo se calculan las series</summary><p className="muted">Contamos 1 por serie directa y ½ por trabajo indirecto relevante. El calentamiento no cuenta. La estimación no es exacta; no sumes los músculos, porque una serie puede contribuir a varios.</p></details>
          </section>

          <ExerciseProgress rows={visibleRows} exercises={exercises} dateOf={dateOf} />
        </>
      )}

      <CardioWeek days={period} onSummary={setCardioOverview} />
      <BodyWeight onSummary={setWeightOverview} />
    </div>
  )
}

function ExerciseProgress({ rows, exercises, dateOf }: { rows: Row[]; exercises: Exercise[]; dateOf: (r: Row) => string }) {
  const logged = exercises.filter((ex) => rows.some((r) => r.exercise_id === ex.id)).sort((a, b) => exerciseDisplayName(a).localeCompare(exerciseDisplayName(b),'es'))
  const [exerciseId, setExerciseId] = useState('')
  const [requestedMetric, setMetric] = useState<ProgressMetric>('load')
  const activeId = logged.some((e) => e.id === exerciseId) ? exerciseId : logged[0]?.id ?? ''
  const ex = logged.find((e) => e.id === activeId)
  const timed = !!ex && isometricCore(ex.name)
  const metric = progressMetricFor(ex,requestedMetric)
  const points = useMemo(() => {
    if (!ex) return []
    const by = new Map<string, Row[]>()
    for (const r of rows.filter((x) => x.exercise_id === ex.id)) by.set(r.session_id, [...(by.get(r.session_id) ?? []), r])
    return [...by.values()].map(sets=>({date:dateOf(sets[0]),startedAt:(Array.isArray(sets[0].sessions)?sets[0].sessions[0]:sets[0].sessions).started_at??'', value:progressMetricValue(ex,sets,metric)}))
      .sort((a,b)=>a.date.localeCompare(b.date)||a.startedAt.localeCompare(b.startedAt))
  }, [rows, ex, metric, dateOf])
  const measured=points.filter((p):p is {date:string;startedAt:string;value:number}=>p.value!=null)
  const unit = progressMetricUnit(ex,metric)
  const comparison = ex && !timed ? compareFirstSeries(ex,rows.map(row=>({...row,date:dateOf(row),startedAt:(Array.isArray(row.sessions)?row.sessions[0]:row.sessions).started_at}))) : null
  const fmtDay = (date:string) => new Date(date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'})
  const notation = (load:number,reps:number,rir:number) => {
    const unit = ex?.load_type==='assistance' ? 'kg de ayuda' : ex?.load_type==='per_hand' ? 'kg por mano' : ex?.load_type==='per_side' ? 'kg por lado' : ex?.load_type==='plates_per_side_plus_bar' ? 'kg en discos por lado' : 'kg'
    return `${load.toLocaleString('es-ES')} ${unit}${nominalSuffix(ex,load)} × ${reps} · RIR ${rir}`
  }
  const direction = metric === 'rir' ? 'El RIR se muestra como contexto del esfuerzo; no se interpreta por sí solo como mejora.' : ex?.load_type === 'assistance' && metric === 'load' ? 'En asistencia, menos kg significa menos ayuda.' : 'Compara la misma variante y equipo a lo largo del tiempo.'
  return <section className="card exercise-progress-card">
    <div className="section-heading"><div><h3>Evolución por ejercicio</h3></div></div>
    {logged.length>0&&<><label>Ejercicio<select value={activeId} onChange={(e) => setExerciseId(e.target.value)}>{logged.map((e) => <option key={e.id} value={e.id}>{exerciseDisplayName(e)}</option>)}</select></label>
    <div className="subtabs history-metrics" aria-label="Métrica de ejercicio">
      {!timed && ex?.load_type !== 'bodyweight' && <button className={metric === 'load' ? 'active' : ''} aria-pressed={metric==='load'} onClick={() => setMetric('load')}>{ex?.load_type === 'assistance' ? 'Asistencia' : 'Carga'}</button>}
      <button className={metric === 'reps' ? 'active' : ''} aria-pressed={metric==='reps'} onClick={() => setMetric('reps')}>{timed ? 'Duración' : 'Reps'}</button>
      {!timed && <button className={metric === 'rir' ? 'active' : ''} aria-pressed={metric==='rir'} onClick={() => setMetric('rir')}>RIR</button>}
    </div>
    {measured.length > 0 ? <>
      <RecordedLineChart points={points} unit={unit} label="Evolución por sesión"/>
      <div className="progress-chart-insight"><strong>{measured.length > 1 ? `${measured.length} sesiones registradas` : 'Primer dato de este periodo'}</strong><span>{measured.length > 1 ? `${chartNumber(measured[0].value)}${unit} → ${chartNumber(measured[measured.length - 1].value)}${unit}` : `${chartNumber(measured[0].value)}${unit}`}</span></div>
      <p className="muted">{direction}</p>{nominalMachineBase(ex)!=null && <p className="muted">El gráfico muestra los discos añadidos por lado, sin la base. {nominalMachineNote(ex)}</p>}
    </> : <p className="muted">No hay registros de {metric === 'rir' ? 'RIR' : metric === 'load' ? 'carga' : timed ? 'duración' : 'repeticiones'} para este ejercicio en el periodo.</p>}
    {comparison && <aside className="progress-chart-insight comparison-insight" aria-label="Comparación de rendimiento">
      <strong>Comparación de rendimiento</strong>
      {comparison.latest && comparison.previous ? <>
        <span>{comparison.result==='improved'?'Mejor registro con esfuerzo similar':comparison.result==='same'?'Rendimiento similar':comparison.result==='reserve'?'Misma serie, con más reserva':'La diferencia no confirma una mejora'}</span>
        <small>{fmtDay(comparison.previous.date)}: {notation(comparison.previous.load_kg,comparison.previous.reps,comparison.previous.rir)}</small>
        <small>{fmtDay(comparison.latest.date)}: {notation(comparison.latest.load_kg,comparison.latest.reps,comparison.latest.rir)}</small>
        <small>Primera serie de trabajo de cada sesión.</small>
      </> : <>
        <span>Sin datos comparables todavía.</span>
        <small>{comparison.reason==='unsupported' ? 'El gráfico conserva tu historial, pero estas series no se comparan por carga.'
          : 'Se necesitan dos primeras series de trabajo de la misma variante, con carga, repeticiones y RIR parecido (0 a 2). El RIR 3+ no es exacto.'}</small>
      </>}
    </aside>}
    </>}
    {logged.length === 0 && <div className="evolution-empty"><strong>Sin ejercicios registrados</strong><p>Cuando completes una sesión, aquí podrás comparar tus registros.</p></div>}
  </section>
}

function BodyWeight({onSummary}:{onSummary:(value:OverviewWeight)=>void}) {
  const [list, setList] = useState<BodyWeightRecord[]>([])
  const [value, setValue] = useState('')
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState<string|null>(null)
  const [message,setMessage] = useState('')
  const today = toISODate(new Date())

  async function load() {
    const { data,error } = await supabase.from('body_weight').select('date,kg').not('kg', 'is', null).lte('date',today).order('date', { ascending: false }).limit(30)
    if(error){onSummary(null);setError('No se pudo cargar el peso corporal. Inténtalo de nuevo.');return}
    setError(null)
    const valid = ((data ?? []) as BodyWeightRecord[]).filter(row=>Number.isFinite(row.kg)&&row.kg>0&&row.date<=today)
    setList(valid)
    onSummary(valid[0] ?? null)
  }
  useEffect(() => { void load() }, [today]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    if (saving) return
    const kg = bodyWeightInput(value)
    if (kg == null) {setError('Escribe un peso positivo válido en kg, con hasta dos decimales.');setMessage('');return}
    setSaving(true);setError(null);setMessage('')
    try {
      const {error} = await supabase.from('body_weight').upsert({ date: today, kg })
      if(error) {setError('No se guardó el peso. Tu dato queda aquí para volver a intentar.');return}
      setValue('');setMessage('Peso guardado.');await load()
    } catch {setError('No se pudo confirmar el guardado. Comprueba la conexión e inténtalo de nuevo.')}
    finally {setSaving(false)}
  }

  const stats = bodyWeightWeekStats(list,today)
  return (
    <section className="card">
      <h3>Peso corporal</h3>
      <div className="row">
        <input aria-label="Peso corporal de hoy en kg" inputMode="decimal" placeholder="kg de hoy" value={value} onChange={(e) => setValue(e.target.value)} disabled={saving}/>
        <button onClick={save} disabled={saving}>{saving?'Guardando…':'Guardar'}</button>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {stats.current != null && (
        <p>Media últimos 7 días: <strong>{stats.current.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})} kg</strong> <span className="muted">({stats.currentDays} {stats.currentDays===1?'registro':'registros'})</span>
          {stats.previous != null && <span className="muted"> ({stats.current - stats.previous >= 0 ? '+' : ''}{(stats.current - stats.previous).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})} kg vs. 7 días anteriores, {stats.previousDays} {stats.previousDays===1?'registro':'registros'})</span>}
        </p>
      )}
      {list.length > 1 && <RecordedLineChart points={list.slice().reverse().map((x) => ({ date: x.date, value: x.kg }))} unit=" kg" label="Evolución del peso corporal" calendar/>}
      {list.slice(0, 7).map((x) => <p key={x.date} className="muted">{new Date(x.date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})}: {chartNumber(x.kg)} kg</p>)}
    </section>
  )
}

interface CardioRow extends OutdoorCardioRecord { kind: string; speech_test: string | null; rpe?: number | null; protocol?: {activity_source?:string} | null }

function CardioWeek({ days, onSummary }: { days: number; onSummary: (value:OverviewCardio)=>void }) {
  const [rows, setRows] = useState<CardioRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [outdoorOpen, setOutdoorOpen] = useState(false)
  const [editingOutdoor, setEditingOutdoor] = useState<CardioRow | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [cardioMessage, setCardioMessage] = useState('')
  const today = toISODate(new Date())
  const cutoff = civilDaysAgo(today,days-1)
  useEffect(() => {
    let current = true
    onSummary(null)
    setRows(null)
    setError(null)
    void supabase
      .from('cardio_logs')
      .select('id,kind,minutes,speech_test,date,machine,rpe,distance_km,protocol,note')
      .gte('date', cutoff)
      .lte('date',today)
      .order('date', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!current) return
        if (queryError) { setError('Comprueba la conexión e inténtalo de nuevo.'); setRows([]); return }
        setError(null)
        const valid = (data ?? []).filter(r=>r.date>=cutoff&&r.date<=today)
        setRows(valid.map((r) => ({ ...r, minutes: recordedCardioSeconds(r)/60 })) as CardioRow[])
        onSummary({days,seconds:valid.reduce((sum,r)=>sum+recordedCardioSeconds(r),0),count:valid.length})
      })
    return ()=>{current=false}
  }, [cutoff, today, refresh,days,onSummary])
  const total = (rows ?? []).reduce((sum, r) => sum + r.minutes, 0)
  const intervals = (rows ?? []).filter((r) => r.kind === 'intervalos' || r.kind === 'hiit').length
  const moderate = (rows ?? []).filter((r) => r.kind === 'media' || r.kind === 'liss').length
  const gentle = (rows ?? []).filter((r) => r.kind === 'recuperacion').length
  const other = (rows ?? []).filter((r) => !['intervalos', 'hiit', 'media', 'liss', 'recuperacion'].includes(r.kind)).length
  const grouped = new Map<string, CardioRow[]>()
  for (const row of rows ?? []) {
    let key = row.date
    if (days > 7) {
      const date = new Date(`${row.date}T00:00:00`)
      date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
      key = toISODate(date)
    }
    grouped.set(key, [...(grouped.get(key) ?? []), row])
  }
  const buckets = [...grouped].map(([key, list]) => ({ key, list, minutes: list.reduce((sum, r) => sum + r.minutes, 0) }))
  const activeBucket = buckets.find((b) => b.key === selected)
  const latestSpeech = (rows ?? []).slice().reverse().find((r) => r.speech_test)?.speech_test
  const speechLabel = latestSpeech === 'entera' ? 'frase completa' : latestSpeech === 'dos' ? 'frase en dos partes' : latestSpeech === 'mitad' ? 'no salió completa' : null
  const maxMinutes = Math.max(1, ...buckets.map((b) => b.minutes))
  return (
    <section className="card">
      <h3>Cardio · últimos {days} días</h3>
      {outdoorOpen && <OutdoorCardio onCancel={() => setOutdoorOpen(false)} onDone={() => {setOutdoorOpen(false); setRefresh(n => n + 1); setCardioMessage('Actividad guardada.');}} />}
      {!outdoorOpen && !editingOutdoor && <button className="ghost" type="button" onClick={() => {setCardioMessage(''); setOutdoorOpen(true);}}>Registrar cardio fuera del gym</button>}
      {cardioMessage && <p role="status">{cardioMessage}</p>}
      {rows === null && <p className="muted">Cargando registros de cardio…</p>}
      {error && <div><p className="err" role="alert">No se pudieron cargar tus registros de cardio. {error}</p><button onClick={()=>setRefresh(n=>n+1)}>Reintentar</button></div>}
      {rows && !error && rows.length === 0 && <div className="evolution-empty"><strong>Sin sesiones de cardio registradas en este periodo</strong><p>El cardio que guardes al terminar aparecerá aquí. También puedes registrar lo que hiciste fuera del gimnasio.</p></div>}
      {rows && !error && rows.length > 0 && <>
        <div className="evolution-kpis cardio-kpis">
          <div><strong>{cardioDurationLabel(Math.round(total*60))}</strong><span>duración total</span></div>
          <div><strong>{rows.length}</strong><span>sesiones registradas</span></div>
          <div><strong>{intervals}</strong><span>sesiones de intervalos</span></div>
        </div>
        <div className="cardio-chart cardio-chart-scroll" role="group" aria-label="Minutos de cardio por día o semana">
          {buckets.map((b) => <button key={b.key} className={`cardio-chart-bar ${selected === b.key ? 'selected' : ''}`} onClick={() => {setEditingOutdoor(null); setSelected(selected === b.key ? null : b.key);}} aria-expanded={selected === b.key} aria-describedby="cardio-chart-description">
            <span className="cardio-bar-value">{cardioDurationLabel(Math.round(b.minutes*60))}</span><i aria-hidden="true" style={{ height: `${b.minutes / maxMinutes * 100}%` }} /><small>{new Date(`${b.key}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</small>
          </button>)}
        </div>
        <p className="muted cardio-chart-help" id="cardio-chart-description">Minutos por {days <= 7 ? 'día' : 'semana'}. Toca una barra para ver las sesiones. Solo se muestran días o semanas con registros.</p>
        {activeBucket && <div className="cardio-bucket-detail"><strong>{days <= 7 ? 'Día' : 'Semana desde'} {new Date(`${activeBucket.key}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</strong>
          {activeBucket.list.map(r => <div key={r.id} className="outdoor-log-row"><p>{cardioDurationLabel(Math.round(r.minutes*60))} · {cardioName(r.kind)}{r.machine ? ` · ${r.machine}` : ''}{r.protocol?.activity_source === 'outdoor_manual' && r.distance_km != null ? <span> · {new Intl.NumberFormat('es-ES', {maximumFractionDigits:2}).format(r.distance_km)} km</span> : null}{r.rpe != null ? ` · esfuerzo ${r.rpe}/10` : ''}</p>
            {r.protocol?.activity_source === 'outdoor_manual' && (editingOutdoor?.id === r.id ? (
              <OutdoorCardio key={r.id} record={r} onCancel={() => setEditingOutdoor(null)}
                onDone={() => {setEditingOutdoor(null); setRefresh(n => n + 1); setCardioMessage('Actividad corregida.');}} />
            ) : <button className="ghost" type="button" disabled={outdoorOpen || !!editingOutdoor}
              onClick={() => {setCardioMessage(''); setEditingOutdoor(r);}}>Editar actividad</button>)}
          </div>)}
        </div>}
        <div className="cardio-kind-legend">
          <span><i className="kind-hard" /> Intervalos: {intervals}</span><span><i className="kind-medium" /> Continuo: {moderate}</span><span><i className="kind-easy" /> Suave: {gentle}</span>{other > 0 && <span><i className="kind-other" /> Personalizado/otro: {other}</span>}
        </div>
        <p className="muted">{speechLabel ? `Último test de habla registrado: ${speechLabel}.` : 'El test de habla aún no tiene un registro en este periodo.'}</p>
      </>}
    </section>
  )
}

function cardioName(kind: string): string {
  if (kind === 'intervalos' || kind === 'hiit') return 'Intervalos'
  if (kind === 'media' || kind === 'liss') return 'Continuo medio'
  if (kind === 'recuperacion') return 'Suave/recuperación'
  return 'Personalizado/otro'
}
