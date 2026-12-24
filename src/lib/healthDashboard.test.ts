// Entirely fabricated fixture dates, labels and values; no user or wearable data.
import {describe,it,expect} from 'vitest'
import {formatHealth,healthSeries,healthSourceOptions,healthSummary} from './healthDashboard'
import type {HealthDailyMetric} from './healthImport'
const rows:HealthDailyMetric[]=[
  {day:'2001-01-04',metric:'steps',source:'Merge · SYNTHETIC_A',value:100},
  {day:'2001-01-03',metric:'steps',source:'iPhone · SYNTHETIC_B',value:999},
  {day:'2001-01-02',metric:'steps',source:'Merge · SYNTHETIC_A',value:200},
  {day:'2001-01-01',metric:'steps',source:'Merge · SYNTHETIC_A',value:300},
  {day:'2001-01-01',metric:'active_energy_kcal',source:'Merge · SYNTHETIC_A',value:50},
]
describe('health dashboard',()=>{
  it('does not combine sources and preserves each latest date',()=>{
    expect(healthSourceOptions(rows)).toEqual(['Merge · SYNTHETIC_A','iPhone · SYNTHETIC_B'])
    const summary=healthSummary(rows,'Merge · SYNTHETIC_A')
    expect(summary.find(r=>r.metric==='steps')?.latest?.value).toBe(100)
    expect(summary.find(r=>r.metric==='active_energy_kcal')?.latest?.day).toBe('2001-01-01')
    expect(summary.find(r=>r.metric==='sleep_minutes')?.latest).toBeNull()
  })
  it('leaves gaps instead of connecting or zero-filling unrecorded days',()=>{
    const s=healthSeries(rows,'Merge · SYNTHETIC_A','steps','2001-01-01','2001-01-04')
    expect(s.days).toBe(4);expect(s.points.map(p=>p.value)).toEqual([300,200,100]);expect(s.segments.map(x=>x.length)).toEqual([2,1])
    expect(s.min).toBe(100);expect(s.max).toBe(300)
  })
  it('empty series has null bounds',()=>{const s=healthSeries(rows,'Merge · SYNTHETIC_A','sleep_minutes','2001-01-01','2001-01-04');expect(s.points).toEqual([]);expect(s.min).toBeNull()})
  it('formats duration with carried minute rounding',()=>expect(formatHealth({day:'2001-01-04',metric:'sleep_minutes',source:'Merge',value:119.9})).toBe('2 h 0 min'))
})
