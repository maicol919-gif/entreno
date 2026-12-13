import {describe,it,expect} from 'vitest'
import type {Exercise} from '../types'
import {compareFirstSeries,type ProgressSeries} from './comparableProgress'
const press = {id:'press',equipment:'Prensa máquina',load_type:'total'} as Exercise
const dumbbell = {...press,equipment:'Mancuernas'}
const set = (id:string,day:string,change:Partial<ProgressSeries>={}):ProgressSeries=>({
  id,exercise_id:press.id,session_id:id,date:'2026-12-'+day,set_number:1,load_kg:80,reps:10,rir:2,...change
})
describe('Comparación del rendimiento',()=>{
  it('compara registros de máquina incluso sin identificarla, sin elegir marcas de otras series',()=>{
    const r=compareFirstSeries(press,[set('a','03'),set('b','09',{reps:12}),set('b2','09',{session_id:'b',set_number:2,load_kg:100,reps:5})])
    expect(r).toMatchObject({result:'improved',latest:{reps:12,load_kg:80},previous:{reps:10,load_kg:80}})
  })
  it('elige la sesión más cercana de ese ejercicio, sin mezclar otra variante',()=>{
    const rows=[set('darko','03'),set('synergym','07',{reps:11}),set('wrong','08',{exercise_id:'prensa-inclinada'}),set('untagged','09',{reps:12})]
    expect(compareFirstSeries(press,rows)).toMatchObject({previous:{id:'synergym',reps:11},latest:{id:'untagged',reps:12}})
  })
  it('ordena sesiones del mismo día por hora',()=>{
    const rows=[set('evening','09',{startedAt:'2026-12-09T19:00:00Z',reps:12}),set('morning','09',{startedAt:'2026-12-09T09:00:00Z'})]
    expect(compareFirstSeries(press,rows)).toMatchObject({previous:{id:'morning'},latest:{id:'evening'}})
  })
  it('no interpreta más repeticiones con menos reserva como avance',()=>{
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{reps:12,rir:1})])).toMatchObject({result:'mixed'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{rir:3})])).toEqual({reason:'effort'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{rir:null})])).toEqual({reason:'effort'})
    expect(compareFirstSeries(dumbbell,[set('a','03',{rir:0}),set('b','09',{rir:2})])).toEqual({reason:'match'})
  })
  it('identifica menos ayuda, pero no confunde cambios cruzados de repeticiones y kilos',()=>{
    const rows=[set('a','03'),set('b','09',{load_kg:75})]
    expect(compareFirstSeries({...press,load_type:'assistance'},rows)).toMatchObject({result:'improved'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{reps:12,load_kg:70})])).toMatchObject({result:'mixed'})
  })
})
