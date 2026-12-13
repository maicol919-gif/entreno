import type {Exercise} from '../types'
import {equivalentPerWeek, muscleVolume, MUSCLES, WEEKLY_MUSCLE_GOAL} from './muscleVolume'

type Series = {date: string; exercise_id: string}
type Muscle = typeof MUSCLES[number]
type Volume = ReturnType<typeof muscleVolume>
export type VolumeReview = {muscle: Muscle; weeks: number[]; donor?: Muscle}
const reviewFloor = WEEKLY_MUSCLE_GOAL * .75
const bodyRegions: readonly (readonly Muscle[])[] = [
  ['Pecho','Espalda','Hombros','Trapecio','Bíceps','Tríceps','Antebrazo'],
  ['Cuádriceps','Isquiotibiales','Glúteos','Aductores','Gemelos'],
  ['Abdomen'],
]
const value = (volume: Volume | undefined, muscle: Muscle) =>
  equivalentPerWeek(volume?.get(muscle)?.values() ?? [], 7)

/** Calendar weeks use local date strings, but date-only arithmetic avoids daylight-saving shifts. */
export function reviewMuscleVolume(
  rows: readonly Series[],
  catalog: ReadonlyMap<string, Exercise>,
  today: string,
  current?: {performed: Volume; remaining: Volume} | null,
): VolumeReview[] {
  const day = Date.parse(today + 'T00:00:00Z')
  if (!Number.isFinite(day)) return []
  const monday = day - ((new Date(day).getUTCDay() + 6) % 7) * 86400000
  const offset = (days:number) => new Date(monday + days * 86400000).toISOString().slice(0,10)
  const recognized = rows.filter(r => catalog.has(r.exercise_id) && r.date >= offset(-21) && r.date <= today)
  const dates = [-21,-14,-7,0].map(offset)
  const complete = dates.slice(0,3).map((from,i)=>recognized.filter(r=>r.date >= from && r.date < dates[i+1]))
  const days = complete.map(week => new Set(week.map(row => row.date)).size)
  // Missing or unusually light recording is not evidence that a specific muscle was neglected.
  if (complete.some((week,i)=>week.length < 18 || days[i] < 3) || Math.min(...days) + 2 < Math.max(...days)) return []
  const weeks = complete.map(week => muscleVolume(week,catalog))
  const thisWeek = muscleVolume(recognized.filter(row=>row.date>=dates[3]),catalog)
  const history = (muscle:Muscle) => weeks.map(week=>value(week,muscle))
  const mid = (values:number[]) => [...values].sort((a,b)=>a-b)[1]
  return MUSCLES.flatMap((muscle):VolumeReview[] => {
    const amounts = history(muscle)
    if (amounts.some(n=>n>=reviewFloor)) return []
    const directPending = [...(current?.remaining.get(muscle)?.values() ?? [])].some(c=>c.direct > 0)
    if (directPending || value(thisWeek,muscle) + value(current?.performed,muscle) + value(current?.remaining,muscle) >= reviewFloor) return []
    const donors = bodyRegions.find(region=>region.includes(muscle)) ?? []
    // To suggest giving up two sets, the donor needs a margin in every observed week.
    const donor = donors.filter(other=>other!==muscle && history(other).every(n=>n>=WEEKLY_MUSCLE_GOAL+2))
      .sort((a,b)=>Math.min(...history(b))-Math.min(...history(a)))[0]
    return [{muscle,weeks:amounts,...(donor ? {donor} : {})}]
  }).sort((a,b)=>Number(!!b.donor)-Number(!!a.donor) || mid(a.weeks)-mid(b.weeks)).slice(0,2)
}
