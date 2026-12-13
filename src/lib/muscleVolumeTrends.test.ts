import {describe,expect,it} from 'vitest'
import type {Exercise} from '../types'
import {muscleVolume,MUSCLES} from './muscleVolume'
import {reviewMuscleVolume} from './muscleVolumeTrends'
const today = '2026-12-05'
const catalog = new Map<string,Exercise>(MUSCLES.map(m=>[m,{id:m,muscle_primary:m,muscles_secondary:[]} as Exercise]))
const dates = [['2026-11-09','2026-11-11','2026-11-13'],['2026-11-16','2026-11-18','2026-11-20'],['2026-11-23','2026-11-25','2026-11-27']]
const add = (date:string, exercise_id:string,n:number)=>Array.from({length:n},()=>({date,exercise_id}))
const seed = () => dates.flatMap(([mon,wed,fri],i)=>[
  ...add(mon,'Pecho',7),...add(wed,'Pecho',7),...add(fri,'Antebrazo',i+3),
  ...MUSCLES.filter(x=>x!=='Antebrazo'&&x!=='Pecho').flatMap(x=>add(fri,x,9))
])
describe('Volumen bajo que se repite',()=>{
  it('identifica las tres semanas cerradas y solo sugiere reasignar desde un grupo con margen',()=>{
    expect(reviewMuscleVolume(seed(),catalog,today)).toEqual([{muscle:'Antebrazo',weeks:[3,4,5],donor:'Pecho'}])
  })
  it('no alerta con una semana corta, una semana sin suficientes registros o fechas futuras',()=>{
    expect(reviewMuscleVolume([...seed(),...add(dates[1][0],'Antebrazo',5)],catalog,today)).toEqual([])
    expect(reviewMuscleVolume(seed().filter(r=>r.date!==dates[0][0]),catalog,today)).toEqual([])
    expect(reviewMuscleVolume(add('2026-12-08','Pecho',40),catalog,today)).toEqual([])
  })
  it('oculta el aviso si ya hay trabajo directo en la rutina iniciada o volumen suficiente esta semana',()=>{
    const db=seed(), empty=muscleVolume([],catalog), remaining=muscleVolume([{exercise_id:'Antebrazo',series:2}],catalog)
    expect(reviewMuscleVolume(db,catalog,today,{performed:empty,remaining})).toEqual([])
    expect(reviewMuscleVolume([...db,...add(today,'Antebrazo',9)],catalog,today)).toEqual([])
  })
  it('sin margen en el mismo bloque no propone quitar series',()=>{
    expect(reviewMuscleVolume(seed().filter((r,i)=>r.exercise_id!=='Pecho'||i!==0),catalog,today)).toEqual([{muscle:'Antebrazo',weeks:[3,4,5]}])
  })
  it('muestra como máximo dos señales y no usa una semana parcial como historial',()=>{
    expect(reviewMuscleVolume(seed().filter(r=>!['Bíceps','Tríceps','Hombros'].includes(r.exercise_id)),catalog,today)).toHaveLength(2)
    expect(reviewMuscleVolume([...seed(),...add(today,'Antebrazo',2)],catalog,today)[0].weeks).toEqual([3,4,5])
  })
})
