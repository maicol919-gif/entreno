import { useState } from 'react'
import { healthLabels, healthSourceOptions, healthSummary, healthSeries, healthDateIndex, formatHealth } from '../lib/healthDashboard'
import type { HealthDailyMetric, HealthMetric } from '../lib/healthImport'
const shortDate=(day:string)=>day.slice(8,10)+'/'+day.slice(5,7)
export default function HealthDashboard({rows,start,end}:{rows:HealthDailyMetric[],start:string,end:string}){
  const [pickedSource,setPickedSource]=useState('')
  const [pickedMetric,setPickedMetric]=useState<HealthMetric|null>(null)
  const [showRows,setShowRows]=useState(false)
  const options=healthSourceOptions(rows),source=options.includes(pickedSource)?pickedSource:(options[0]??'')
  const summary=healthSummary(rows,source)
  const metric=pickedMetric??summary.find(r=>r.latest)?.metric??'steps'
  const series=healthSeries(rows,source,metric,start,end)
  const sourceRows=rows.filter(r=>r.source===source)
  const newest=sourceRows.reduce((date,r)=>r.day>date?r.day:date,'')
  const width=320,height=134,pad=14
  const spread=(series.max??0)-(series.min??0)
  const x=(day:string)=>series.days===1?width/2:pad+(healthDateIndex(day)-series.first)/(series.days-1)*(width-pad*2)
  const y=(value:number)=>spread>0?height-pad-(value-series.min!)/spread*(height-pad*2):height/2
  if(!source)return <p>No hay métricas guardadas en este período.</p>
  return <div className="health-dashboard">
    <div className="health-dashboard-source"><label>Fuente de datos<select value={source} onChange={e=>setPickedSource(e.target.value)}>{options.map(s=><option key={s}>{s==='apple_health_shortcut'?'Atajo iPhone':s}</option>)}</select></label><p className="muted">Última fecha registrada: <strong>{newest}</strong>{options.length>1?' · '+options.length+' fuentes independientes':''}</p>{options.includes('apple_health_shortcut')&&source!=='apple_health_shortcut'&&<button type="button" className="ghost" onClick={()=>setPickedSource('apple_health_shortcut')}>Ver datos del Atajo iPhone</button>}</div>
    <div className="health-summary" aria-label="Último registro por métrica">
      {summary.map(({metric:m,latest})=><button type="button" className={'health-tile'+(metric===m?' selected':'')} aria-pressed={metric===m} key={m} onClick={()=>setPickedMetric(m)}>
        <span>{healthLabels[m][0]}</span><strong>{latest?formatHealth(latest):'Sin datos'}</strong><small>{latest?shortDate(latest.day)+(latest.day===end?' · hoy':' · último dato'):'No registrado en este período'}</small>
      </button>)}
    </div>
    <section className="health-graph" aria-label="Evolución diaria">
      <h3>{healthLabels[metric][0]} · evolución</h3>
      {series.points.length>0?<><p className="muted">{series.points.length} de {series.days} días con registros. {series.points.length===1?'Aún no hay suficientes días para observar una tendencia.':'Los huecos son días sin datos, no ceros.'}</p>
      <div className="health-graph-range"><small>Máx. {formatHealth({...series.points[0],value:series.max!})}</small><small>Mín. {formatHealth({...series.points[0],value:series.min!})}</small></div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Gráfica de ${healthLabels[metric][0]} con ${series.points.length} días registrados de ${series.days}`}>
        {[pad,height/2,height-pad].map((n,i)=><line key={i} x1={pad} y1={n} x2={width-pad} y2={n} stroke="currentColor" opacity=".14"/>)}
        {series.segments.filter(segment=>segment.length>1).map(segment=><polyline key={segment[0].day} points={segment.map(r=>x(r.day)+','+y(r.value)).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round"/>)}
        {series.points.map(r=><circle key={r.day} cx={x(r.day)} cy={y(r.value)} r={series.days>90?2.3:4} fill="var(--accent)"><title>{r.day}: {formatHealth(r)}</title></circle>)}
      </svg><div className="health-graph-range"><small>{shortDate(start)}</small><small>{shortDate(end)}</small></div>
      </>:<p>No hay registros de esta métrica en la fuente y fechas seleccionadas.</p>}
    </section>
    <button className="ghost" type="button" aria-expanded={showRows} onClick={()=>setShowRows(v=>!v)}>{showRows?'Ocultar registros':'Ver registros diarios'}</button>
    {showRows&&<ul className="health-list" aria-label="Métricas guardadas">{sourceRows.slice().sort((a,b)=>b.day.localeCompare(a.day)||a.metric.localeCompare(b.metric)).map(r=><li key={r.day+'|'+r.metric}><div><strong>{healthLabels[r.metric][0]}</strong><small>{r.day}</small></div><b>{formatHealth(r)}</b></li>)}</ul>}
    <p className="muted health-explain">Solo se muestran los datos importados de esta fuente; hoy puede estar incompleto. El sueño se agrupa por fecha local y el pulso medio es la media de muestras. No se combinan fuentes ni se toman decisiones médicas o de carga automáticamente.</p>
  </div>
}
