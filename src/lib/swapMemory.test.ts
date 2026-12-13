import {expect,it} from 'vitest'
import type {Exercise,RoutineItem,SavedWorkout} from '../types'
import { applySwapPreferences,recordedSwaps,swapPreferences } from './swapMemory'
const ex=(id:string,name:string):Exercise=>({id,name,available:true,muscle_primary:'Abdomen',muscles_secondary:[],equipment:null,load_type:'bodyweight',bar_kg:0,min_increment_kg:0,rest_seconds:null,rep_min:30,rep_max:45,fixed_note:null})
const a=ex('a','Plancha frontal inclinada'),b=ex('b','Plancha Peso corporal'),c=ex('c','Plancha lateral')
const row=(exercise_id:string,id='slot'):RoutineItem=>({id,exercise_id,day_id:'1',position:1,sets:2,rep_min:8,rep_max:9,rir_target:3,start_week:1,note:null,block:null})
const plan=(items:RoutineItem[],exerciseSwaps?:SavedWorkout['exerciseSwaps']):SavedWorkout=>({version:1,variant:'A',items,maxMinutes:null,cardioMinutes:0,cardioOptional:true,restSeconds:0,week:1,exerciseSwaps})
it('deja la plancha inclinada como alternativa sin alterar la sesión guardada',()=>{
  const data=plan([row('a')]);const pref=swapPreferences([data],[a,b,c])
  expect(pref.alternativesFor('b')).toEqual(['a'])
  expect(applySwapPreferences(data.items,pref,[b,c])).toEqual([{...row('b'),rep_min:30,rep_max:45}])
  expect(data.items[0].exercise_id).toBe('a')
})
it('recupera solo los cambios antiguos que conservan las dos filas del hueco',()=>{
  expect(recordedSwaps(plan([row('b'),row('c','slot-replacement')]))).toEqual([{from:'b',to:'c'}])
  expect(recordedSwaps(plan([row('c','slot-replacement')]))).toEqual([])
  expect(recordedSwaps(plan([row('b'),{...row('c','slot-replacement'),position:2}]))).toEqual([])
})
it('permite cambiar de opinión y no usa un destino que ya no está disponible',()=>{
  const swaps=swapPreferences([plan([],[{from:'b',to:'c'}]),plan([],[{from:'c',to:'b'}])],[a,b,c])
  expect(swaps.choices.has('b')).toBe(false)
  expect(swaps.alternativesFor('b')).toEqual(['a','c'])
  expect(applySwapPreferences([row('c')],swaps,[{...b,available:false},c])).toEqual([])
})
