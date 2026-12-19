import { describe, expect, it } from 'vitest'
import type { Exercise } from '../types'
import { exerciseLibraryGroups, sameLibraryVariant } from './exerciseLibrary'
import { sessionOptions } from './sessionDesign'

const make = (name: string, muscle_primary='Abdomen', equipment='Peso corporal', fields: Partial<Exercise>={}): Exercise => ({
  id: name, name, muscle_primary, equipment, muscles_secondary: [], load_type:'bodyweight', bar_kg:0,
  min_increment_kg:0, rest_seconds:null, rep_min:8, rep_max:12, fixed_note:null, available:true, ...fields,
})
const defaults = { query:'', muscle:'Todos', equipment:'Todos', availableOnly:true }
describe('exercise library groups', () => {
  it('uses one frontal plank card, with inclined support as a variant and no record mutation', () => {
    const flat = make('Plancha frontal'), alias = make('Plancha'), incline = make('Plancha frontal inclinada')
    const rows = [alias,incline,flat]
    const before = JSON.stringify(rows)
    const result = exerciseLibraryGroups(rows, defaults)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({primary:flat,variants:[incline],entryCount:3})
    expect(JSON.stringify(rows)).toBe(before)
    expect(sameLibraryVariant(flat,alias)).toBe(true)
    expect(sameLibraryVariant(flat,incline)).toBe(false)
  })
  it('groups seated rows but keeps the neutral grip selectable and search respects equipment', () => {
    const cable = make('Remo sentado a dos manos en polea baja','Espalda','Polea baja')
    const alias = make('Remo sentado en polea baja','Espalda','Polea')
    const neutral = make('Remo sentado polea agarre neutro','Espalda','Polea + agarre neutro')
    const catalog = [alias, neutral, cable]
    expect(exerciseLibraryGroups(catalog,defaults)[0]).toMatchObject({primary:cable,variants:[neutral]})
    expect(exerciseLibraryGroups(catalog,{...defaults,query:'agarre neutro'}).map(g=>g.primary)).toEqual([neutral])
    expect(exerciseLibraryGroups(catalog,{...defaults,equipment:'Polea'}).map(g=>g.primary)).toEqual([alias])
  })
  it('finds the seated hammer technique in the existing card without creating a catalog exercise', () => {
    const bilateral = make('Curl martillo','Bíceps','Mancuernas')
    const alternating = make('Curl martillo alterno de pie','Bíceps','Mancuernas')
    const rows = [alternating, bilateral]
    expect(exerciseLibraryGroups(rows, defaults)[0]).toMatchObject({primary:bilateral,variants:[alternating]})
    for (const query of ['curl martillo sentado', 'martillo sentado']) {
      const result = exerciseLibraryGroups(rows, {...defaults,query})
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({primary:bilateral,variants:[],entryCount:1})
    }
    expect(rows).toEqual([alternating, bilateral])
  })
  it('preserves equipment, useful separate movements, and explicit preferred variants', () => {
    const cable = make('Flexión de muñeca polea baja','Antebrazo','Polea',{ preference:1 })
    const db = make('Flexión de muñeca mancuerna sentado','Antebrazo','Mancuernas',{available:false})
    const ext = make('Extensión de muñeca mancuerna sentado','Antebrazo','Mancuernas')
    expect(exerciseLibraryGroups([cable, db, ext],defaults)).toHaveLength(2)
    const all = exerciseLibraryGroups([cable, db, ext],{...defaults,availableOnly:false})
    expect(all.find(g=>g.primary === cable)?.variants).toEqual([db])
    const upper = make('Press inclinado Smith','Pecho','Smith')
    const flat = make('Press plano con mancuernas','Pecho','Mancuernas')
    expect(exerciseLibraryGroups([upper,flat],defaults)).toHaveLength(2)
    expect(exerciseLibraryGroups([cable,db],{...defaults,query:'flexion'})).toHaveLength(1)
  })
  it('expands Cambiar without dropping the previously selected alternatives or bypassing eligibility', () => {
    const main = make('Press plano con mancuernas','Pecho','Mancuernas')
    const variants = ['Press plano Smith','Press de pecho máquina horizontal','Press banca plano con barra','Press plano en polea'].map(name=>make(name,'Pecho'))
    const remembered = make('Aperturas en polea','Pecho')
    const all = [main,...variants,remembered]
    const short = sessionOptions(main,all,[],false,[],false,[remembered.id])
    const expanded = sessionOptions(main,all,[],false,[],false,[remembered.id],true)
    expect(expanded.slice(0,3)).toEqual(short)
    expect(expanded[0]).toEqual(remembered)
    expect(expanded).toHaveLength(5)
    expect(sessionOptions(main,all,[],true,[],false,[],true)).toHaveLength(3)
    expect(sessionOptions(main,all,[],false,[variants[0].id],false,[],true)).not.toContain(variants[0])
  })
})
