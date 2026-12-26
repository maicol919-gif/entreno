import type {Exercise} from '../types'

export const WEEKLY_MUSCLE_GOAL = 12
export const MUSCLES = ['Pecho','Espalda','Hombros','Trapecio','Bíceps','Tríceps','Antebrazo','Cuádriceps','Isquiotibiales','Glúteos','Aductores','Gemelos','Abdomen'] as const
const knownGroups = new Set<string>(MUSCLES)

/** Today is a local YYYY-MM-DD. Subtract calendar dates, not hours from the current instant. */
export function muscleVolumePeriodStart(today: string, days: 7 | 14 | 30 | 90) {
  const civilDate = new Date(today + 'T00:00:00Z')
  civilDate.setUTCDate(civilDate.getUTCDate() - (days - 1))
  return civilDate.toISOString().slice(0, 10)
}

// Only for the hypertrophy-volume estimate. The catalogue's muscle labels and
// exercise IDs still guide exercise selection and history; never rewrite them.
const adductorCompounds = new Set([
  'Prensa de piernas', 'Prensa lineal inclinada de discos (Linear Leg Press)',
  'Sentadilla Smith', 'Sentadilla abierta Smith', 'Sentadilla abierta con mancuerna',
  'Sentadilla goblet sin banco', 'Sentadilla a banco con mancuerna', 'Sentadilla Perfect Squat',
])
const bentKneeHipThrusts = new Set(['Hip thrust', 'Hip thrust Technogym de discos', 'Glute Trainer'])

function volumeMuscles(exercise: Exercise) {
  const muscles = new Set([exercise.muscle_primary, ...exercise.muscles_secondary])
  // Longitudinal MRI: Kubo 2019 (PMID 31230110), Plotkin 2023
  // (PMID 37877099), and leg press vs extension (PMID 41630124).
  // Conservative estimates for these named movement patterns, not machine-
  // specific validation. Participation is not equivalent to hypertrophic dose.
  if (exercise.muscle_primary === 'Cuádriceps' && adductorCompounds.has(exercise.name)) {
    muscles.add('Aductores') // adductor magnus contributes to hip extension
    muscles.delete('Isquiotibiales') // simultaneous hip and knee extension
  }
  if (exercise.muscle_primary === 'Glúteos' && bentKneeHipThrusts.has(exercise.name)) {
    muscles.delete('Isquiotibiales') // don't credit bent-knee thrusts as femoral hypertrophy sets
  }
  return muscles
}

type Contribution = {direct:number;indirect:number}
export function muscleVolume(rows:readonly {exercise_id:string; series?:number; done?:boolean; is_warmup?:boolean}[],catalog:ReadonlyMap<string,Exercise>) {
  const muscles = new Map<string,Map<string,Contribution>>()
  for (const row of rows) {
    const exercise=catalog.get(row.exercise_id)
    if(!exercise || row.is_warmup || row.done === false)continue
    for(const muscle of volumeMuscles(exercise)) {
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

export function sumMuscleContributions(counts:Iterable<Contribution>): Contribution {
  let direct = 0, indirect = 0
  for(const count of counts) { direct += count.direct; indirect += count.indirect }
  return {direct, indirect}
}

// Pelland et al. (PMID 41343037) compared full, fractional and direct-only
// counting. Fractional counting best fit the pooled outcomes. The factor 0.5
// is a practical approximation, not a validated constant for each exercise.
export function equivalentPerWeek(counts:Iterable<Contribution>,days:number) {
  const {direct, indirect} = sumMuscleContributions(counts)
  return (direct + indirect / 2) * 7 / days
}
