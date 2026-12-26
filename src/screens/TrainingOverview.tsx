import type { ReactNode } from 'react'
import { trainingWeek, overviewEffort, muscleMapBand, type OverviewSeries } from '../lib/trainingOverview'
import { WEEKLY_MUSCLE_GOAL, MUSCLES } from '../lib/muscleVolume'
import { cardioDurationLabel } from '../lib/cardioDuration'
import './TrainingOverview.css'

export type OverviewCardio = { days: number, seconds: number, count: number } | null
export type OverviewWeight = { date: string, kg: number } | null
const fmt = (n: number) => new Intl.NumberFormat('es-ES', {maximumFractionDigits: 2}).format(n)
const shortDay = (date: string) => new Date(date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short'}).replace('.', '')
const fullDay = (date: string) => new Date(date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'})
const palette = ['#34454c','#307a79','#329f92','#90f2c5'] as const
const silhouette = 'M43 32 Q36 36 26 38 Q17 45 14 67 L4 113 Q1 121 8 122 L16 120 31 79 32 102 27 133 31 165 32 193 30 208 38 210 45 202 49 167 55 139 61 167 65 202 72 210 80 208 78 193 79 165 83 133 78 102 79 79 94 120 102 122 Q109 121 106 113 L96 67 Q93 45 84 38 L67 32 64 28 46 28Z'
type Muscle = typeof MUSCLES[number]
function BodyMap({ values }: { values: Record<string,number> }) {
  const path = (group: Muscle, d: string, key: string): ReactNode => <path key={key} d={d} fill={palette[muscleMapBand(values[group] ?? 0,WEEKLY_MUSCLE_GOAL)]} stroke="#152328" strokeWidth="1" strokeLinejoin="round" />
  const symmetric = (group: Muscle, d: string): ReactNode => <g key={group}>{path(group,d,'left')}<g transform="translate(110 0) scale(-1 1)">{path(group,d,'right')}</g></g>
  const draw = (back: boolean) => <svg className="overview-body" viewBox="0 0 110 214" aria-hidden="true" focusable="false">
    <ellipse cx="55" cy="15" rx="13" ry="15" fill="#34454c" stroke="#60747b" strokeWidth=".8"/>
    <path d={silhouette} fill="#26363c" stroke="#60747b" strokeWidth=".9"/>
    {back ? <>
      {path('Trapecio','M47 29 63 29 78 41 65 58 55 72 45 58 32 41Z','trap')}
      {symmetric('Hombros','M28 39 Q20 42 17 51 L20 62 32 62 40 48Z')}
      {symmetric('Tríceps','M20 63 31 64 28 81 20 94 14 87Z')}
      {symmetric('Espalda','M35 55 45 61 54 74 53 103 36 91 31 74Z')}
      {symmetric('Antebrazo','M14 89 21 97 14 116 6 118 9 104Z')}
      {symmetric('Glúteos','M32 100 53 105 53 129 43 138 31 129Z')}
      {symmetric('Isquiotibiales','M32 135 43 142 52 132 48 160 42 175 33 169Z')}
      {symmetric('Gemelos','M34 174 42 176 44 185 40 201 33 202 32 185Z')}
    </> : <>
      {symmetric('Hombros','M28 39 Q20 42 17 52 L20 62 33 60 40 46Z')}
      {symmetric('Pecho','M40 43 54 47 54 69 37 68 33 60Z')}
      {symmetric('Bíceps','M21 63 32 64 28 81 21 93 16 87Z')}
      {symmetric('Antebrazo','M15 90 21 96 14 116 6 118 9 104Z')}
      {path('Abdomen','M42 70 68 70 72 87 70 103 55 113 40 103 38 87Z','abs')}
      <path d="M55 71v37M42 81h26M40 92h30" stroke="#152328" strokeWidth=".8" fill="none"/>
      {symmetric('Cuádriceps','M31 109 43 115 45 135 42 162 33 171 29 142Z')}
      {symmetric('Aductores','M46 118 54 122 51 149 44 165 44 145Z')}
      {symmetric('Gemelos','M33 176 41 178 42 193 39 202 33 201Z')}
    </>}
  </svg>
  return <section className="card overview-map" aria-label="Mapa muscular del periodo">
    <div><h3>Mapa muscular</h3><p className="muted">Series equivalentes por semana · referencia personal {WEEKLY_MUSCLE_GOAL}</p></div>
    <div className="overview-figures"><figure>{draw(false)}<figcaption>Anterior</figcaption></figure><figure>{draw(true)}<figcaption>Posterior</figcaption></figure></div>
    <div className="overview-key" aria-label="Escala de series semanales">
      {['Sin series','Menos de 6','6 a menos de 12','12 o más'].map((label,i)=><span key={label}><i style={{background:palette[i]}}/>{label}</span>)}
    </div>
    <p className="muted overview-map-note">Distribución estimada, no fatiga ni recuperación. Consulta los valores exactos en «Series por grupo muscular».</p>
  </section>
}
export default function TrainingOverview({rows,values,today,period,cardio,weight}:{rows:OverviewSeries[];values:Record<string,number>;today:string;period:number;cardio:OverviewCardio;weight:OverviewWeight}) {
  const week=trainingWeek(rows,today), effort=overviewEffort(rows), max=Math.max(1,...week.map(d=>d.series))
  const strongest=[...MUSCLES].filter(m=>(values[m]??0)>0).sort((a,b)=>(values[b]??0)-(values[a]??0)).slice(0,2)
  return <div className="training-overview" role="group" aria-label="Panel de entrenamiento">
    <section className="card overview-activity">
      <h3>Actividad y esfuerzo</h3><p className="muted">Últimos 7 días · series de trabajo de sesiones cerradas</p>
      <div className="overview-week" role="group" aria-label="Series registradas en cada uno de los últimos siete días">
        {week.map(d=><div key={d.date} className="overview-day" role="group" aria-label={`${fullDay(d.date)}: ${d.series} series registradas`}><span>{d.series}</span><div className="overview-day-track"><i style={{height:`${d.series/max*100}%`}}/></div><small>{shortDay(d.date)}</small></div>)}
      </div>
      <div className="overview-facts">
        <div><span>Cardio · {period} días</span><strong>{cardio?.days===period&&cardio.count>0?cardioDurationLabel(cardio.seconds):'—'}</strong><small>{cardio?.days===period?(cardio.count===0?'Sin registros':`${cardio.count} ${cardio.count===1?'registro':'registros'}`):'Sin datos disponibles todavía'}</small></div>
        <div><span>Último peso registrado</span><strong>{weight?`${fmt(weight.kg)} kg`:'—'}</strong><small>{weight?fullDay(weight.date):'Sin dato disponible'}</small></div>
        <div><span>RIR 0–1 · {period} días</span><strong>{effort.recorded?`${effort.nearLimit}/${effort.recorded}`:'—'}</strong><small>{effort.recorded?`${effort.recorded} de ${effort.total} series con RIR`:'Sin RIR registrado'} </small></div>
        <div><span>Mayor volumen semanal</span><strong className="overview-muscle-name">{strongest.length?strongest[0]:'—'}</strong><small>{strongest.length?`${fmt(values[strongest[0]])} series equivalentes`:'Sin series registradas'}</small></div>
      </div>
      <p className="muted overview-map-note">El RIR describe el esfuerzo de las series registradas; no es una puntuación de recuperación. No incluye series del método 3/7, sueño ni HRV.</p>
    </section>
    <BodyMap values={values}/>
  </div>
}
