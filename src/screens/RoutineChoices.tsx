import type { RoutineDay } from '../types'
import { routineRecency } from '../lib/routineRecency'

interface Props {
  routines: readonly RoutineDay[]
  selected: string | null
  lastDates: ReadonlyMap<string, string> | null
  today: string
  onChoose: (id: string) => void
}

export default function RoutineChoices({ routines, selected, lastDates, today, onChoose }: Props) {
  return <>
    {lastDates && <p className="hoy-routine-caption">Última vez que hiciste cada rutina</p>}
    <ul className="notification-list">
    {routines.map((routine) => {
      const recency = lastDates && (routineRecency(lastDates.get(routine.id), today) ?? 'Sin registro')
      return <li key={routine.id}>
        <button type="button" className="hoy-routine" aria-current={selected === routine.id ? 'true' : undefined} onClick={() => onChoose(routine.id)}>
          <span>{routine.name}{recency && <small>{recency}</small>}</span><span aria-hidden="true">›</span>
        </button>
      </li>
    })}
    </ul>
  </>
}
