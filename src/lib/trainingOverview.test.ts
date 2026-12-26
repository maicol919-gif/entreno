import {describe, expect, it} from 'vitest'
import {trainingWeek, overviewEffort, muscleMapBand} from './trainingOverview'
const r = (date: string, rir: number | null = null) => ({date,rir,session_id:'test'})
describe('training overview', () => {
  it('counts completed series per civil day across month boundaries and does not infer a workout on absent days', () => {
    const days = trainingWeek([r('2026-11-28'),r('2026-11-28'),r('2026-12-01'),r('2026-11-24'),r('2026-12-02')], '2026-12-01')
    expect(days.map(d=>d.date)).toEqual(['2026-11-25','2026-11-26','2026-11-27','2026-11-28','2026-11-29','2026-11-30','2026-12-01'])
    expect(days.map(d=>d.series)).toEqual([0,0,0,2,0,0,1])
  })
  it('uses only reported valid RIR; does not make up reserve or a readiness score', () => {
    expect(overviewEffort([r('x',0),r('x',1),r('x',2),r('x',3),r('x'),r('x',NaN),r('x',-1)])).toEqual({recorded:4,total:7,nearLimit:2})
    expect(overviewEffort([])).toEqual({recorded:0,total:0,nearLimit:0})
  })
  it('maps weekly equivalent sets against the personal reference, with neutral missing data', () => {
    expect([0,1,5.9,6,11.9,12,30,NaN].map(x=>muscleMapBand(x,12))).toEqual([0,1,1,2,2,3,3,0])
  })
})
