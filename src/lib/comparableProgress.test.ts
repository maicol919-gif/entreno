import {describe,it,expect} from 'vitest'
import type {Exercise} from '../types'
import {compareFirstSeries,identifyStation,requiresStation,type ProgressSeries} from './comparableProgress'
const press = {id:'press',equipment:'Prensa máquina',load_type:'total'} as Exercise
const dumbbell = {...press,equipment:'Mancuernas'}
const set = (id:string,day:string,change:Partial<ProgressSeries>={}):ProgressSeries=>({
  id,exercise_id:press.id,session_id:id,date:'2026-12-'+day,set_number:1,load_kg:80,reps:10,rir:2,...change
})
const darko=identifyStation({station:'Prensa Matrix (Darko)',adjustment:'Asiento 4'})
const synergy=identifyStation({station:'Prensa Matrix (Synergym)',adjustment:'Asiento 4'})
const station = (o:Record<string,string>) => (id:string)=>o[id]??''
describe('Comparación del rendimiento',()=>{
  it('detecta 80 × 10 → 80 × 12 con el mismo RIR y máquina, sin elegir marcas de otras series',()=>{
    const r=compareFirstSeries(press,[set('a','03'),set('b','09',{reps:12}),set('b2','09',{session_id:'b',set_number:2,load_kg:100,reps:5})],station({a:darko,b:darko}))
    expect(r).toMatchObject({result:'improved',latest:{reps:12,load_kg:80},previous:{reps:10,load_kg:80}})
  })
  it('no atribuye máquinas a registros antiguos ni compara máquinas o ajustes distintos',()=>{
    const rows=[set('a','03'),set('b','09',{reps:12})]
    expect(compareFirstSeries(press,rows,station({a:darko}))).toEqual({reason:'station'})
    expect(compareFirstSeries(press,rows,station({a:darko,b:synergy}))).toEqual({reason:'match_station'})
    expect(compareFirstSeries(press,rows,station({a:darko,b:identifyStation({station:'Prensa Matrix (Darko)',adjustment:'Asiento 7'})}))).toEqual({reason:'match_station'})
  })
  it('busca la referencia reciente que sí coincide y no mezcla variantes',()=>{
    const rows=[set('a','03'),set('wrong','06',{exercise_id:'prensa-inclinada'}),set('gym','07'),set('b','09',{reps:12})]
    expect(compareFirstSeries(press,rows,station({a:darko,wrong:darko,gym:synergy,b:darko}))).toMatchObject({previous:{id:'a'}})
  })
  it('no interpreta más repeticiones con menos reserva como avance',()=>{
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{reps:12,rir:1})],()=> '')).toMatchObject({result:'mixed'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{rir:3})],()=> '')).toEqual({reason:'effort'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{rir:null})],()=> '')).toEqual({reason:'effort'})
  })
  it('identifica menos ayuda, pero no confunde cambios cruzados de repeticiones y kilos',()=>{
    const rows=[set('a','03'),set('b','09',{load_kg:75})]
    expect(compareFirstSeries({...press,load_type:'assistance'},rows,()=>darko)).toMatchObject({result:'improved'})
    expect(compareFirstSeries(dumbbell,[set('a','03'),set('b','09',{reps:12,load_kg:70})],()=> '')).toMatchObject({result:'mixed'})
    expect(requiresStation({...press,equipment:'Smith con mancuernas'})).toBe(true)
  })
})
