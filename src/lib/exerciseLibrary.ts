import { exerciseDisplayName, exerciseSearchNames } from './exerciseNames'
import type { Exercise } from '../types'

export const libraryText = (value: string) => value.toLocaleLowerCase('es').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

const families: Array<[string, string, RegExp]> = [
  ['Abdomen','plancha-frontal', /^plancha(?: (?:frontal|peso corporal|inclinada|en banco|con apoyo))*$/],
  ['Abdomen','crunch', /^crunch(?: (?:abdominal|en|suelo|polea|con|cuerda|maquina))*$/],
  ['Abdomen','pallof', /^pallof press(?: (?:de pie|con pausa))?$/],
  ['Abdomen','dead-bug', /^dead bug/],
  ['Espalda','remo-sentado', /^remo sentado.*polea/],
  ['Espalda','remo-a-una-mano', /^remo (?:a una mano|unilateral)/],
  ['Espalda','jalon', /^jalon al pecho/],
  ['Hombros','lateral', /^elevacion lateral/],
  ['Hombros','posterior', /^elevacion posterior|^pec deck inverso$/],
  ['Hombros','press-vertical', /^press (?:militar|de hombros|sentado.*neutro)/],
  ['Pecho','press-plano', /^press (?:plano|banca plano|de pecho.*horizontal)/],
  ['Pecho','press-inclinado', /^press.*inclinado/],
  ['Pecho','aperturas', /^aperturas|^pec deck aperturas/],
  ['Bíceps','martillo', /^curl martillo/],
  ['Bíceps','concentrado', /^curl concentrado/],
  ['Bíceps','predicador', /^curl predicador/],
  ['Bíceps','curl-estandar', /^curl (?:de biceps|de pie polea|a una mano polea)/],
  ['Tríceps','extension-polea', /^extension(?: de)? triceps (?:con cuerda|cuerda empuje abajo|polea alta)/],
  ['Tríceps','extension-tumbada', /^extension.*triceps tumbado|^press frances/],
  ['Cuádriceps','extension', /^extension.*cuadriceps/],
  ['Cuádriceps','goblet', /^sentadilla (?:goblet|a banco con mancuerna)/],
  ['Cuádriceps','sentadilla-abierta', /^sentadilla abierta/],
  ['Isquiotibiales','curl-femoral', /^curl femoral/],
  ['Isquiotibiales','rumano', /^peso muerto rumano/],
  ['Glúteos','empuje-cadera', /^hip thrust|^glute trainer/],
  ['Glúteos','abduccion', /^abduccion|^abductor/],
  ['Aductores','aduccion', /^aduccion|^encogimiento aductor/],
  ['Gemelos','gemelo-extendido', /^(?:elevacion (?:de )?)?gemelos? (?!sentad)/],
  ['Trapecio','encogimientos', /^encogimiento de hombros/],
  ['Antebrazo','flexion', /^flexion de muneca/],
  ['Antebrazo','extension', /^extension de muneca/],
]

export function exerciseLibraryFamily(ex: Exercise) {
  const name = libraryText(ex.name)
  const family = families.find(([muscle,, pattern]) => muscle === ex.muscle_primary && pattern.test(name))?.[1]
  return ex.muscle_primary + '|' + (family ?? 'name:' + (name || ex.id))
}

// Strict alias sets: don't collapse different grips, supports, or loading units.
const aliasGroups = [
  ['plancha frontal', 'plancha', 'plancha peso corporal', 'plancha frontal peso corporal'],
  ['crunch en polea con cuerda', 'crunch en polea'],
  ['elevacion lateral en polea','elevacion lateral polea baja'],
  ['remo sentado a dos manos en polea baja','remo sentado en polea baja'],
  ['extension triceps cuerda empuje abajo','extension triceps con cuerda','extension de triceps con cuerda'],
]
const aliasName = (e: Exercise) => {
  const name = libraryText(e.name)
  return aliasGroups.find(group => group.includes(name))?.[0] ?? name
}
const aliasKey = (e: Exercise) => [exerciseLibraryFamily(e), aliasName(e), e.load_type,
  aliasGroups.some(g => g.includes(libraryText(e.name))) ? '' : libraryText(e.equipment ?? '')].join('|')
const defaultRank = (e: Exercise) => {
  const n = libraryText(e.name)
  if (n === 'plancha frontal' || n === 'sentadilla goblet sin banco' || n === 'curl martillo') return 2
  if (/inclinada|a banco/.test(n) && /^(?:plancha|sentadilla)/.test(n)) return -2
  return n === aliasName(e) ? 1 : 0
}

export type LibraryFilter = {query: string; muscle: string; equipment: string; availableOnly: boolean}
export const libraryEquipment = (e: Exercise) => e.equipment || 'Sin equipo especificado'
export function libraryMatches(e: Exercise, filter: LibraryFilter) {
  const techniqueAlias = libraryText(e.name) === 'curl martillo' ? 'curl martillo sentado' : ''
  return (!filter.availableOnly || e.available) &&
    (filter.muscle === 'Todos' || e.muscle_primary === filter.muscle || e.muscles_secondary.includes(filter.muscle)) &&
    (filter.equipment === 'Todos' || libraryEquipment(e) === filter.equipment) &&
    libraryText([exerciseSearchNames(e),e.muscle_primary,...e.muscles_secondary,libraryEquipment(e),techniqueAlias].join(' ')).includes(libraryText(filter.query))
}

export type LibraryGroup = {key: string; primary: Exercise; variants: Exercise[]; entryCount: number}
export function exerciseLibraryGroups(exercises: readonly Exercise[], filter: LibraryFilter): LibraryGroup[] {
  const familiesByKey = new Map<string, Exercise[]>()
  for (const e of exercises) {
    if (!libraryMatches(e,filter)) continue
    const key = exerciseLibraryFamily(e)
    const group = familiesByKey.get(key) ?? []
    group.push(e)
    familiesByKey.set(key,group)
  }
  return [...familiesByKey].map(([key, entries]) => {
    const ordered = entries.slice().sort((a,b) => Number(b.available)-Number(a.available) ||
      Number(!!a.avoid_in_plans)-Number(!!b.avoid_in_plans) || (b.preference ?? 0)-(a.preference ?? 0) ||
      defaultRank(b)-defaultRank(a) || exerciseDisplayName(a).localeCompare(exerciseDisplayName(b),'es') || a.id.localeCompare(b.id))
    const representatives = new Map<string,Exercise>()
    for (const e of ordered) if (!representatives.has(aliasKey(e))) representatives.set(aliasKey(e), e)
    const [primary, ...variants] = [...representatives.values()]
    return {key,primary,variants,entryCount:entries.length}
  }).sort((a,b) => exerciseDisplayName(a.primary).localeCompare(exerciseDisplayName(b.primary),'es'))
}

export const sameLibraryVariant = (a: Exercise,b: Exercise) => aliasKey(a) === aliasKey(b)
