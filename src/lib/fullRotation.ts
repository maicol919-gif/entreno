import { exerciseDisplayName } from './exerciseNames'
import { isApexForearm } from './apexForearm'

import type { Exercise, RoutineItem } from '../types'
import { exerciseChoiceKey } from './exerciseAliases'
import { availableForWorkout, excludedFromWorkout, nearDuplicateKey } from './sessionDesign'

const replacement: Record<string,string> = {
  "Press de pecho máquina horizontal": "Press plano con mancuernas",
  "Press banca inclinado mancuernas": "Press inclinado con mancuernas agarre neutro",
  "Press inclinado Smith": "Press banca inclinado mancuernas",
  "Fondos libres": "Press cerrado con mancuernas",
  "Remo unilateral máquina": "Remo sentado polea agarre neutro",
  "Remo sentado en polea baja": "Remo unilateral banco en polea",
  "Remo Hammer máquina": "Remo a una mano con mancuerna",
  "Remo unilateral banco en polea": "Remo sentado a dos manos en polea baja",
  "Remo pecho en banco mancuernas": "Remo a una mano con mancuerna",
  "Jalón al pecho": "Jalón al pecho agarre neutro",
  "Elevación posterior sentado": "Elevación posterior mancuernas con apoyo",
  "Elevación posterior cruzada polea baja": "Elevación posterior mancuernas",
  "Elevación lateral polea baja": "Elevación lateral mancuernas",
  "Elevación unilateral isométrica": "Elevación lateral en polea",
  "Press militar mancuernas": "Press sentado con mancuernas agarre neutro",
  "Press militar Smith": "Press militar mancuernas",
  "Elevación a mentón (trapecio)": "Encogimiento de hombros mancuernas",
  "Encogimiento de hombros mancuernas": "Encogimiento de hombros polea baja",
  "Curl martillo": "Curl martillo alterno de pie",
  "Curl martillo alterno de pie": "Curl martillo en polea con cuerda",
  "Curl a una mano polea baja": "Curl de bíceps sentado mancuernas",
  "Curl de pie polea a dos manos": "Curl de bíceps con barra Z",
  "Curl de bíceps sentado mancuernas": "Curl inclinado mancuernas",
  "Curl concentrado en máquina": "Curl concentrado con mancuerna",
  "Press francés barra Z": "Extensión de tríceps tumbado con mancuernas",
  "Extensión tríceps polea alta (una mano)": "Extensión tríceps con cuerda",
  "Prensa de piernas": "Sentadilla Perfect Squat",
  "Sentadilla Smith": "Sentadilla a banco con mancuerna",
  "Sentadilla abierta Smith": "Sentadilla abierta con mancuerna",
  "Sentadilla búlgara": "Subida a escalón bajo con apoyo",
  "Extensión de cuádriceps": "Extensión unilateral de cuádriceps",
  "Curl femoral sentado": "Curl femoral unilateral sentado",
  "Hip thrust": "Glute Trainer",
  "Peso muerto rumano barra": "Peso muerto rumano con mancuernas",
  "Encogimiento aductor": "Aducción de cadera en polea",
  "Elevación gemelo máquina": "Gemelo en prensa",
  "Crunch": "Crunch abdominal máquina",
  "Crunch abdominal máquina": "Crunch en polea con cuerda",
  "Abdominales estilo bicicleta": "Plancha frontal",
  "Dead bug (toques de talón)": "Plancha frontal",
  "Pallof press de pie": "Pallof press con pausa",
  "Abductor máquina": "Abducción de cadera de pie en polea",
  "Sentadilla Perfect Squat": "Sentadilla Smith",
  "Glute Trainer": "Hip thrust",
  "Curl predicador con barra Z": "Curl de bíceps sentado mancuernas",
  "Flexión de muñeca polea baja": "Flexión de muñeca mancuerna sentado",
  "Extensión de muñeca polea baja": "Extensión de muñeca mancuerna sentado"
}

export function fullVariant(input: RoutineItem[], exercises: Exercise[], variant: 'A' | 'B', preferred: ReadonlySet<string> = new Set(), fixedRows: ReadonlySet<string> = new Set(), fallbackToSource = false) {
  const byId = new Map(exercises.map(x=>[x.id,x]))
  const byName = new Map(exercises.map(x=>[x.name,x]))
  const wristFamilies = ['Antebrazo|flexion-muneca', 'Antebrazo|extension-muneca']
  const wristChoice = (family: string) => exercises.filter(e => !isApexForearm(e.name) && availableForWorkout(e) && nearDuplicateKey(e) === family)
    .sort((a,b) => (b.preference??0)-(a.preference??0) ||
      Number(/mancuerna/i.test(b.name)) - Number(/mancuerna/i.test(a.name)) ||
      a.name.localeCompare(b.name, 'es'))[0]
  const result: RoutineItem[] = []
  const unavailable: string[] = []
  const seen = new Set<string>()
  const rows = input.filter(i => !i.block || i.block === 'A').sort((a,b)=>a.position-b.position)
  for(const item of rows) {
    const source = byId.get(item.exercise_id)
    if (!source) continue
    const db = input.find(i=>i.position===item.position && i.block==='B')
    const listed = byName.get(replacement[source.name])
    const possible = [db ? byId.get(db.exercise_id) : undefined, listed].filter(x=>x && availableForWorkout(x) && x.id!==source.id && x.muscle_primary===source.muscle_primary && !seen.has(x.id))
      .sort((a,b)=>(b?.preference??0)-(a?.preference??0))[0]
    const family = nearDuplicateKey(source)
    const preferSource = preferred.has(source.id) && (source.preference??0) > 0 && availableForWorkout(source) && (!possible || (source.preference??0) >= (possible.preference??0))
    const choice = wristFamilies.includes(family) ? wristChoice(family)
      : (variant==='A' || preferSource || fixedRows.has(item.id)) ? (availableForWorkout(source) ? source : possible) : (possible ?? (fallbackToSource && availableForWorkout(source) ? source : undefined))
    if (!choice || !availableForWorkout(choice) || seen.has(choice.id)) {
      if (!excludedFromWorkout(source)) unavailable.push(exerciseDisplayName(source))
      continue
    }
    seen.add(choice.id)
    result.push({...item, exercise_id:choice.id, rep_min: choice.id === source.id ? item.rep_min : choice.rep_min, rep_max: choice.id === source.id ? item.rep_max : choice.rep_max })
  }
  const add = (name:string, suffix:string, sets:number) => {
    const ex=byName.get(name)
    if (!ex || !availableForWorkout(ex) || seen.has(ex.id) || !rows[0]) return
    result.push({ ...rows[0], id: rows[0].day_id+'-'+suffix, exercise_id:ex.id, sets, position:100+result.length, start_week:1, rep_min:ex.rep_min,rep_max:ex.rep_max, rir_target:3, block:null })
  }
  if (!result.some(i=>byId.get(i.exercise_id)?.muscle_primary==='Abdomen'))
    add(variant==='A'?'Crunch abdominal máquina':'Plancha frontal','core',2)
  // Alternate complementary motions; dumbbells win by default in both blocks.
  // Choose within the requested motion before trying the other.
  if (rows.some(i=>['Pecho','Espalda','Bíceps','Hombros','Tríceps'].includes(byId.get(i.exercise_id)?.muscle_primary??'')) && !result.some(i=>byId.get(i.exercise_id)?.muscle_primary==='Antebrazo')) {
    const ordered = variant === 'A' ? wristFamilies : [...wristFamilies].reverse()
    const candidate = ordered.map(wristChoice).find(exercise => exercise && !seen.has(exercise.id))
    if (candidate) add(candidate.name,'antebrazo',2)
  }
  return { items:result, unavailable }
}

export function knownVariantCandidates(source:Exercise, exercises: Exercise[], excluded: readonly string[]) {
 const occupied = new Set([exerciseChoiceKey(source), ...exercises.filter(e=>excluded.includes(e.id)).map(exerciseChoiceKey)])
 return exercises.filter(e=>availableForWorkout(e) && !occupied.has(exerciseChoiceKey(e)) && e.muscle_primary===source.muscle_primary && (replacement[e.name]===source.name || replacement[source.name]===e.name))

}
