import { describe, expect, it } from 'vitest'
import type { Exercise, RoutineItem, SavedWorkout } from '../types'
import { supersetSavingsSeconds, pairedItems, sharedRest, suggestSuperset, supersetTurn } from './supersets'
import { amendWorkout } from './sessionDesign'

function row(id: string): RoutineItem {
  return {id, day_id:'day', exercise_id:id, position:0, sets:2, rep_min:8, rep_max:12, rir_target:2,start_week:1,note:null,block:null}
}
function move(id: string,name: string,muscle_primary: string,equipment: string): Exercise {
  return {id,name,muscle_primary,equipment,available:true,muscles_secondary:[],load_type:'total',bar_kg:0,min_increment_kg:1,rest_seconds:null,rep_min:8,rep_max:12,fixed_note:null}
}
const catalog = new Map([
  move('a','Press de pecho','Pecho','Máquina'), move('b','Jalón al pecho','Espalda','Polea'),
  move('c','Press de banca inclinado','Pecho','Banco'), move('curl','Curl martillo','Bíceps','Mancuernas'),
  move('machine','Gemelo en prensa','Gemelos','Prensa'), move('plank','Plancha frontal','Abdomen','Peso corporal'),
  move('pallof','Pallof press de pie','Abdomen','Polea'), move('bench','Plancha frontal inclinada','Abdomen','Peso corporal y banco'),
].map(x=>[x.id,x]))
const items = [...catalog.keys()].map(row)
const sets = Object.fromEntries(items.map(i=>[i.id,i.sets]))
const pair = {firstId:'curl',secondId:'plank'}
describe('superseries',()=>{
  it('only pairs an existing accessory and floor movement with two or more working sets in short sessions',()=>{
    expect(suggestSuperset(items,catalog,sets,60)).toEqual(pair)
    expect(suggestSuperset(items,catalog,sets,90)).toBeUndefined()
    expect(suggestSuperset(items,catalog,{...sets,plank:1},45)).toBeUndefined()
    expect(suggestSuperset(items,catalog,sets,60,new Set(['curl']))).toBeUndefined()
    expect(suggestSuperset(items,catalog,sets,60,new Set(['plank']))).toBeUndefined()
    expect(suggestSuperset([row('curl'),...items.filter(i=>i.id!=='curl')],catalog,sets,60)).toBeUndefined()
  })
  it('resumes rounds from saved counts and leaves surplus sets unpaired',()=>{
    expect(supersetTurn(3,2,0,0)).toEqual({side:'first',round:1,rounds:2})
    expect(supersetTurn(3,2,1,0)).toEqual({side:'second',round:1,rounds:2})
    expect(supersetTurn(3,2,1,1)).toEqual({side:'first',round:2,rounds:2})
    expect(supersetTurn(3,2,2,1)).toEqual({side:'second',round:2,rounds:2})
    expect(supersetTurn(3,2,2,2)).toBeUndefined()
    expect(supersetTurn(3,2,1,2)?.side).toBe('first') // undone A set is recoverable
  })
  it('keeps the longer prescribed recovery and does not count the last rest as time saved',()=>{
    expect(sharedRest(120,150)).toBe(150)
    expect(supersetSavingsSeconds(3,2,120,150)).toBe(120)
    expect(supersetSavingsSeconds(3,1,120,150)).toBe(0)
  })
  it('leaves old plans alone and clears the pairing when a member is replaced or skipped',()=>{
    expect(pairedItems(undefined,items)).toBeUndefined()
    const saved: SavedWorkout = {version:1,variant:'A',items,maxMinutes:null,cardioMinutes:10,cardioOptional:true,restSeconds:120,week:1,superset:pair}
    expect(amendWorkout(saved,'plank',null,0)?.superset).toBeNull()
    expect(amendWorkout(saved,'curl',null,1)?.items.find(x=>x.id==='curl')?.sets).toBe(1)
    expect(amendWorkout(saved,'b',null,0)?.superset).toEqual(pair)
  })
})
