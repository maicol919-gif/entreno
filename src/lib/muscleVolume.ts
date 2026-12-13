import type {Exercise} from '../types'

export const WEEKLY_MUSCLE_GOAL = 12
export const MUSCLES = ['Pecho','Espalda','Hombros','Trapecio','Bíceps','Tríceps','Antebrazo','Cuádriceps','Isquiotibiales','Glúteos','Aductores','Gemelos','Abdomen'] as const
const knownGroups = new Set<string>(MUSCLES)

type Contribution = {direct:number;indirect:number}
export function muscleVolume(rows:readonly {exercise_id:string; series?:number}[],catalog:ReadonlyMap<string,Exercise>) {
  const muscles = new Map<string,Map<string,Contribution>>()
  for (const row of rows) {
    const exercise=catalog.get(row.exercise_id)
    if(!exercise)continue
    for(const muscle of new Set([exercise.muscle_primary,...exercise.muscles_secondary])) {
      if(!knownGroups.has(muscle))continue
      const group=muscles.get(muscle)??new Map<string,Contribution>()
      const count=group.get(exercise.id)??{direct:0,indirect:0}
      if(muscle===exercise.muscle_primary)count.direct+=row.series??1; else count.indirect+=row.series??1
      group.set(exercise.id,count)
      muscles.set(muscle,group)
    }
  }
  return muscles
}

export function equivalentPerWeek(counts:Iterable<Contribution>,days:number) {
  let total=0
  for(const {direct,indirect} of counts) total+=direct + indirect/2
  return total * 7 / days
}
