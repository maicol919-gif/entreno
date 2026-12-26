import { STYLE, type FreeStyle } from '../lib/freeWorkout'
const ROUTINE_ICONS: Record<number, { label: string; path: string; head?: [number, number] }> = {
  1: { label: 'Cuádr.', path: 'm12 7-1 6 6 2 3 6m-9-8-5 5H2m10-9 4 2h4M7 22H3m16 0h3', head: [13, 3.5] },
  2: { label: 'Espalda', path: 'M3 4h18m-15 0v5l5 4m7-9v5l-5 4m-5 9 2-6h4l2 6', head: [12, 9] },
  3: { label: 'Empuje', path: 'M3 6h18M5 4v4m14-4v4M7 13v-3m10 3v-3m-10 4 4 2h8m-14 3h16m-14 0v3m11-3v3', head: [4, 14] },
  4: { label: 'Femoral', path: 'm15 7-5 6-1 4-2 4m3-8 2 4 5 4m-4-10 3 4v4m-3 0h6m-13 3H3m14 0h5', head: [17.5, 4] },
  5: { label: 'Torso', path: 'M8 3 3 6l-2 5 5 2 2-3v11h8V10l2 3 5-2-2-5-5-3c0 3-8 3-8 0ZM9 10h6m-5 4h4m-3 3h2' },
}

export default function RoutineCycle({ cycle, order, counts = {}, names, free, onOpen }: {
  cycle: number
  order: number[]
  counts?: Readonly<Record<number, number>>
  names: Record<number, string>
  onOpen?: (day:number)=>void
  free?: {style:FreeStyle; minutes:number; date:string}
}) {
  return <section className="card routine-cycle" aria-labelledby="routine-cycle-title">
    <h2 id="routine-cycle-title">Tu constancia</h2>
    <div className="routine-cycle-line"><strong>Ciclo {cycle}</strong><span>{order.length} de 5</span></div>
    <ol className="routine-cycle-grid">
      {Array.from({ length: 5 }, (_, i) => {
        const value = order[i]
        const icon = ROUTINE_ICONS[value]
        const name = names[value] ?? (value ? 'Rutina ' + value : 'Espacio pendiente')
        const count = counts[value] ?? 0
        const label = count > 1 ? name + ' · ' + count + ' veces en este ciclo' : name
        const content=icon ? <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon.path} />
              {icon.head && <circle cx={icon.head[0]} cy={icon.head[1]} r="2" />}
            </svg>
            <small aria-hidden="true">{icon.label}</small>
            {count > 1 && <span className="routine-repeat" aria-hidden="true">×{count}</span>}
          </> : <span aria-hidden="true">·</span>
        return <li key={i} aria-label={label} title={label} className={value ? 'filled' : ''}>
          {icon && onOpen ? <button type="button" className="routine-cycle-open" aria-label={icon.label + (count > 1 ? ' ×' + count : '') + ' · Editar última sesión de ' + name} onClick={()=>onOpen(value)}>{content}</button> : content}
        </li>
      })}
    </ol>
    {free&&<div className="free-cycle"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={STYLE[free.style].icon}/></svg><span><strong>{STYLE[free.style].name}</strong><small>Sesión libre completada · {free.minutes} min · {free.date.split("-").slice(1).reverse().join("/")}</small></span></div>}
    {order.length === 0 && !free && <p className="muted">Tu primera rutina completada aparecerá aquí.</p>}
  </section>
}
