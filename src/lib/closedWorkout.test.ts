import {describe,expect,it} from 'vitest'
import { closedSeriesValues, closedTimedSeriesLabels, latestClosedWorkoutByDay } from './closedWorkout'
const row=(id:string,date:string,time:string,day_id:string|null='pull')=>({id,date,day_id,started_at:date+'T'+time+'Z',ended_at:null})
describe('editing a closed session',()=>{
 it('selects latest matching routine across days, not the earliest or future',()=>{
  const data=[row('new','2026-10-19','18:15:00'),row('old','2026-10-19','08:00:00'),row('future','2026-10-25','12:00:00'),row('other','2026-10-20','07:00:00','push'),row('none','2026-10-20','08:00:00',null)]
  expect([...latestClosedWorkoutByDay(data,'2026-10-20').values()].map(x=>x.id)).toEqual(['new','other'])
 })
 it('supports decimal loads, timed work, and leaving RIR unknown',()=>{
  expect(closedSeriesValues('12','8,5','',false)).toEqual({reps:12,load_kg:8.5,rir:null})
  expect(closedSeriesValues('50','','',true)).toEqual({reps:50,load_kg:null,rir:null})
  for(const [r,w,rir] of [['-1','8','2'],['2,5','8','2'],['12','NaN','2'],['12','8','7']])expect(closedSeriesValues(r,w,rir,false)).toBeNull()
 })
})

it('keeps elapsed time per side separate from front plank', () => {
  expect(closedTimedSeriesLabels('Plancha lateral')).toEqual({input:'Segundos por lado', unit:'s por lado'})
  expect(closedTimedSeriesLabels('Plancha')).toEqual({input:'Segundos', unit:'s'})
})
