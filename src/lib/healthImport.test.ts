import {describe,it,expect} from 'vitest'
import {aggregateHealthRecords,parseHealthDate} from './healthImport'
import type {HealthSample} from './healthImport'
function sample(type:string,value:string|null,unit:string|null,startDate='2026-12-20 23:00:00 +0100',endDate='2026-12-20 23:05:00 +0100',sourceName='Merge (Fictitious User)'):HealthSample {
  return {type,value,unit,startDate,endDate,sourceName}
}
const step='HKQuantityTypeIdentifierStepCount',hr='HKQuantityTypeIdentifierHeartRate',sleep='HKCategoryTypeIdentifierSleepAnalysis',energy='HKQuantityTypeIdentifierActiveEnergyBurned',exercise='HKQuantityTypeIdentifierAppleExerciseTime',rest='HKQuantityTypeIdentifierRestingHeartRate'
describe('Apple Health import, synthetic data',()=>{
  it('uses the recorded local day and validates invalid dates/timezones',()=>{
    expect(parseHealthDate('2026-12-20 23:59:59 +0100')?.day).toBe('2026-12-20')
    expect(parseHealthDate('2026-12-21 00:01:00 +0100')?.day).toBe('2026-12-21')
    expect(parseHealthDate('2026-12-20 23:59:59 -0500')?.day).toBe('2026-12-20')
    expect(parseHealthDate('2026-02-31 00:00:00 +0100')).toBeNull()
    expect(parseHealthDate('2026-12-20 25:00:00 +0100')).toBeNull()
    expect(parseHealthDate('2026-12-20 00:00:00 +2360')).toBeNull()
  })
  it('respects metric consent, exact dedup and source separation without exposing names',async()=>{
    const a=sample(step,'100','count'),b=sample(step,'200','count','2026-12-20 23:05:00 +0100','2026-12-20 23:10:00 +0100'),c=sample(step,'60','count',a.startDate!,a.endDate!,'Jane Example iPhone')
    const result=await aggregateHealthRecords([a,a,b,c,sample(hr,'77','count/min')],['steps'])
    expect(result.rows.map(r=>r.value).sort((a,b)=>a-b)).toEqual([60,300])
    expect(result.rows.every(r=>r.metric==='steps')).toBe(true)
    expect(result.rows.some(r=>r.source.startsWith('Merge · '))).toBe(true)
    expect(result.rows.some(r=>r.source.startsWith('iPhone · '))).toBe(true)
    expect(JSON.stringify(result)).not.toContain('Fictitious')
    expect(JSON.stringify(result)).not.toContain('Jane Example')
    expect(await aggregateHealthRecords([c,b,a],['steps'])).toEqual(result)
  })
  it('unions asleep stages and splits them by local midnight without counting awake/in bed',async()=>{
    const deep=sample(sleep,'HKCategoryValueSleepAnalysisAsleepDeep',null,'2026-12-20 23:30:00 +0100','2026-12-21 00:30:00 +0100')
    const core=sample(sleep,'HKCategoryValueSleepAnalysisAsleepCore',null,'2026-12-21 00:00:00 +0100','2026-12-21 01:00:00 +0100')
    const awake=sample(sleep,'HKCategoryValueSleepAnalysisAwake',null,'2026-12-21 01:00:00 +0100','2026-12-21 01:30:00 +0100')
    const inBed=sample(sleep,'HKCategoryValueSleepAnalysisInBed',null,'2026-12-21 01:30:00 +0100','2026-12-21 02:30:00 +0100')
    const result=await aggregateHealthRecords([deep,deep,core,awake,inBed],['sleep_minutes'])
    expect(result.rows.map(({day,value})=>({day,value}))).toEqual([{day:'2026-12-20',value:30},{day:'2026-12-21',value:60}])
  })
  it('separates resting HR from mean sample HR and converts supported energy units',async()=>{
    const workout={...sample('Workout',null,null),workoutActivityType:'HKWorkoutActivityTypeTraditionalStrengthTraining'}
    const result=await aggregateHealthRecords([sample(hr,'70','count/min'),sample(hr,'90','count/min'),sample(rest,'60','count/min'),sample(energy,'418.4','kJ'),sample(exercise,'25','min'),workout,workout],['average_heart_rate','resting_heart_rate','active_energy_kcal','exercise_minutes','workout_count'])
    expect(Object.fromEntries(result.rows.map(r=>[r.metric,r.value]))).toEqual({average_heart_rate:80,resting_heart_rate:60,active_energy_kcal:100,exercise_minutes:25,workout_count:1})
  })
  it('does not silently double count overlapping quantities from the same source',async()=>{
    const result=await aggregateHealthRecords([sample(step,'10','count'),sample(step,'20','count','2026-12-20 23:03:00 +0100','2026-12-20 23:06:00 +0100')],['steps'])
    expect(result.rows).toHaveLength(0)
    expect(result.warnings.join(' ')).toContain('solapadas')
  })
  it('omits unsupported units, malformed dates, empty values and nonfinite values',async()=>{
    const result=await aggregateHealthRecords([sample(step,'Infinity','count'),sample(step,'123','kg'),sample(step,'','count'),sample(step,'10','count','bad'),sample(step,'10','count')],['steps'])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].value).toBe(10)
    expect(result.skipped).toBe(4)
  })
  it('rejects empty consent',async()=>{
    await expect(aggregateHealthRecords([],[])).rejects.toThrow('Selecciona')
  })
})
