/** Recorded values only: an explicit session axis, missing data breaks the line,
 * and an accessible table avoids packing labels into every chart point. */
export type RecordedPoint = { date: string; value: number | null }
export const chartNumber = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n)
const shortDate = (date: string) => new Date(date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'})
const fullDate = (date: string) => new Date(date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})
export default function RecordedLineChart({points,unit,label,calendar=false}:{points:RecordedPoint[];unit:string;label:string;calendar?:boolean}){
  const valid=points.flatMap((p,i)=>p.value!=null&&Number.isFinite(p.value)?[{...p,value:p.value,index:i}]:[])
  if(!valid.length)return <p className="muted">Aún no hay datos para esta métrica.</p>
  const min=Math.min(...valid.map(p=>p.value)),max=Math.max(...valid.map(p=>p.value));
  const spread=max-min || Math.max(1,Math.abs(max)*.1)
  const lower=Math.max(0,min-spread*.15-(max===min?spread*.35:0)),upper=max+spread*.15+(max===min?spread*.35:0)
  const w=340,h=140,left=52,right=12,top=12,bottom=15
  const dateValue=(d:string)=>Date.parse(d+'T00:00:00Z')
  const firstDay=dateValue(points[0].date),lastDay=dateValue(points[points.length-1].date)
  const x=(i:number)=>points.length===1 ? (left+w-right)/2 : left+(w-left-right)*(calendar&&lastDay>firstDay?(dateValue(points[i].date)-firstDay)/(lastDay-firstDay):i/(points.length-1))
  const y=(n:number)=>top+(upper-n)/(upper-lower)*(h-top-bottom)
  const ticks=[upper,(upper+lower)/2,lower]
  const segments:{index:number;value:number}[][]=[];let segment:{index:number;value:number}[]=[]
  points.forEach((p,i)=>{if(p.value==null||!Number.isFinite(p.value)){if(segment.length)segments.push(segment);segment=[]}else segment.push({index:i,value:p.value})});if(segment.length)segments.push(segment)
  return <div className="progress-chart-wrap recorded-chart">
    <svg viewBox={`0 0 ${w} ${h}`} className="progress-line-chart" role="img" aria-label={`${label}. ${valid.length} registros; último: ${chartNumber(valid[valid.length-1].value)}${unit}. Consulta los valores exactos debajo.`}>
      {ticks.map((tick,i)=><g key={i}><line x1={left} x2={w-right} y1={y(tick)} y2={y(tick)} className="chart-grid"/><text x={left-7} y={y(tick)+3} textAnchor="end" className="recorded-axis-label">{chartNumber(tick)}</text></g>)}
      {segments.filter(s=>s.length>1).map((s,i)=><polyline key={i} points={s.map(p=>`${x(p.index)},${y(p.value)}`).join(' ')} className="chart-line"/>)}
      {valid.map(p=><circle key={p.index} cx={x(p.index)} cy={y(p.value)} className="chart-point" r={p.index===valid[valid.length-1].index?4.5:3}><title>{fullDate(p.date)}: {chartNumber(p.value)}{unit}</title></circle>)}
    </svg>
    <div className="chart-date-row recorded-axis-dates"><span>{shortDate(points[0].date)}</span>{points.length>1&&<span>{shortDate(points[points.length-1].date)}</span>}</div>
    <p className="muted recorded-chart-context">{calendar?'Días naturales entre mediciones.':'Cada punto es una sesión; las sesiones están espaciadas por orden de registro.'} {valid.length!==points.length&&'Los huecos indican que no hay un valor registrado.'}</p>
    <details className="recorded-chart-data"><summary>Ver valores del gráfico ({points.length})</summary><dl>{points.map((point,i)=><div key={`${point.date}-${i}`}><dt>{fullDate(point.date)}</dt><dd>{point.value==null?'Sin dato':`${chartNumber(point.value)}${unit}`}</dd></div>)}</dl></details>
  </div>
}
