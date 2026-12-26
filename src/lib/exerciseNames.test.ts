import { describe, expect, it } from 'vitest'
import type { Exercise, SavedWorkout } from '../types'
import { exerciseDisplayName, exerciseSearchNames } from './exerciseNames'
import { exerciseLibraryGroups, sameLibraryVariant } from './exerciseLibrary'
import { additionalExerciseOptions, addSessionExercise } from './addSessionExercise'
import { getAnimatedGuide } from '../data/animatedGuides'
import { GUIDES } from '../data/guides'

const record = (id: string, name: string, equipment: string, load_type: Exercise['load_type'], muscle_primary: string): Exercise => ({
  id, name, equipment, load_type, muscle_primary, muscles_secondary:[], bar_kg:0, min_increment_kg:2,
  rep_min:8, rep_max:12, rest_seconds:90, fixed_note:null, available:true,
})
const cases = [
  [record('dip-id','Fondos libres','Fondos asistidos','assistance','Pecho'), 'Fondos asistidos', 'fondos-asistidos-maquina-v2.mp4'],
  [record('add-id','Encogimiento aductor','Máquina','total','Aductores'), 'Aducción en máquina', 'aduccion-maquina-almohadillas-internas-v3.mp4'],
  [record('roll-id','Rotación de antebrazo con barra en polea baja','Polea con barra','total','Antebrazo'), 'Giro de barra con dedos y muñecas', 'giro-barra-polea-baja-v1.mp4'],
] as const
const filter = {query:'', muscle:'Todos', equipment:'Todos', availableOnly:true}
const plan: SavedWorkout = {version:1,variant:'A',items:[],maxMinutes:null,cardioMinutes:30,cardioOptional:true,restSeconds:90,week:2}

describe('etiquetas precisas, sin renombrar datos ni fusionar identidades', () => {
  it.each(cases)('muestra %j como %s y conserva ambas búsquedas y la misma guía', (ex,label,video) => {
    const snapshot = JSON.stringify(ex)
    Object.freeze(ex)
    expect(exerciseDisplayName(ex)).toBe(label)
    expect(exerciseSearchNames(ex)).toContain(ex.name)
    expect(exerciseSearchNames(ex)).toContain(label)
    for (const query of [ex.name,label]) {
      expect(exerciseLibraryGroups([ex], {...filter, query})[0]?.primary).toBe(ex)
      expect(additionalExerciseOptions(plan,[ex],query)).toEqual([ex])
    }
    const selected = addSessionExercise(plan,ex,'day-original',3)!
    expect(selected.items[0].exercise_id).toBe(ex.id)
    expect(selected.items[0].id).toBe('added-'+ex.id)
    expect(getAnimatedGuide(ex.name)?.video).toBe(video)
    expect(getAnimatedGuide(label)).toBe(getAnimatedGuide(ex.name))
    expect(GUIDES[getAnimatedGuide(label)!.guideName]).toBeDefined()
    expect(JSON.stringify(ex)).toBe(snapshot)
  })
  it('solo corrige fondos si los kg y el equipo representan realmente asistencia', () => {
    const free = record('free','Fondos libres','Paralelas','bodyweight','Pecho')
    const noEquipment = {...free, load_type:'assistance' as const, equipment:null}
    const wrongUnits = {...free, equipment:'Fondos asistidos'}
    for (const ex of [free,noEquipment,wrongUnits]) expect(exerciseDisplayName(ex)).toBe('Fondos libres')
    expect(exerciseSearchNames(free)).not.toContain('asistidos')
    expect(sameLibraryVariant(cases[0][0],free)).toBe(false)
  })
  it('no fusiona aducción en polea, abducción ni pronación-supinación', () => {
    for (const name of ['Aducción de cadera en polea','Abductor máquina','Rotación de antebrazo con mancuerna a una mano']) {
      const exercise = record(name,name,'Polea','total','Aductores')
      expect(exerciseDisplayName(exercise)).toBe(name)
    }
  })
})
