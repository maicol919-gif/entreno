import {describe,it,expect} from 'vitest'
import {progressMetricValue,progressMetricUnit,progressMetricFor,bodyWeightInput,bodyWeightWeekStats,civilDaysAgo} from './progressMetrics'
describe('commercial metrics integrity',()=>{
 const example=[{load_kg:25,reps:12,rir:2},{load_kg:30,reps:8,rir:1}]
 it('retains the recorded unit for dumbbells, plates and assistance',()=>{
   for(const [type,unit] of [['per_hand',' kg por mano'],['per_side',' kg por lado'],['plates_per_side_plus_bar',' kg de discos por lado']] as const){
     const ex={name:'Prensa',load_type:type};expect(progressMetricValue(ex,example,'load')).toBe(30);expect(progressMetricUnit(ex,'load')).toBe(unit)
   }
   const assistance={name:'Fondos',load_type:'assistance'} as const
   expect(progressMetricValue(assistance,example,'load')).toBe(25);expect(progressMetricUnit(assistance,'load')).toBe(' kg de asistencia')
 })
 it('uses seconds for timed plank, not repetition or kg labels',()=>{
   const ex={name:'Plancha lateral',load_type:'total'} as const
   expect(progressMetricFor(ex,'load')).toBe('reps');expect(progressMetricFor(ex,'rir')).toBe('reps')
   expect(progressMetricValue(ex,[{load_kg:null,reps:50,rir:null}],'load')).toBe(50);expect(progressMetricUnit(ex,'reps')).toBe(' s')
 })
 it('weights calendar days, not last seven observations',()=>{
   const rows=[{date:'2026-12-26',kg:72},{date:'2026-12-20',kg:74},{date:'2026-12-19',kg:75},{date:'2026-12-13',kg:77},{date:'2026-12-12',kg:88},{date:'2026-12-27',kg:99},{date:'2026-12-25',kg:-2}]
   expect(bodyWeightWeekStats(rows,'2026-12-26')).toEqual({current:73,previous:76,currentDays:2,previousDays:2})
   expect(civilDaysAgo('2026-03-30',1)).toBe('2026-03-29');expect(civilDaysAgo('2026-01-02',6)).toBe('2025-12-27')
 })
 it('rejects invalid and ambiguous body-weight input',()=>{
   for(const v of ['','0','-1','1e2','0x40','Infinity','NaN','72,3.4','12345'])expect(bodyWeightInput(v)).toBe(null)
   expect(bodyWeightInput('72,35')).toBe(72.35);expect(bodyWeightInput('72.35')).toBe(72.35)
 })
})
