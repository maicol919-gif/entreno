import { describe, expect, it } from 'vitest'
import { autoExportLink, formatHealthValue, healthDate, healthRowsForDay, selectedHealthPayload } from './appleHealth'
describe('Apple Health', () => {
  it('uses the local date in Spain, not UTC', () => {
    expect(healthDate(new Date('2026-12-23T23:45:00Z'))).toBe('2026-12-24')
  })
  it('displays fractional hours as hours and minutes', () => {
    expect(formatHealthValue('sleep_analysis', 7.5)).toBe('7 h 30 min')
  })
  it('preserves independent potentially overlapping sources', () => {
    const base = { day: '2026-12-23', metric: 'step_count', unit: 'count', updated_at: '' }
    expect(healthRowsForDay([{...base,source:'Merge',value:4000},{...base,source:'iPhone',value:5000}],base.day,base.metric)).toHaveLength(2)
  })
  it('sets only daily metrics and disabled automation pending user review', () => {
    const link = new URL(autoExportLink('healthMetrics','https://example.invalid/','public-key','test-token'))
    expect(link.searchParams.get('enabled')).toBe('false')
    expect(link.searchParams.get('interval')).toBe('days')
    expect(link.searchParams.get('metrics')).not.toContain('Medications')
    expect(link.searchParams.get('headers')).toBe('apikey,public-key,x-entreno-health-token,test-token')
  })
  it('discards unrelated medical data and workout routes before manual upload', () => {
    const input = {data:{medications:[{secret:true}],metrics:[{name:'step_count',units:'count',data:[{date:'2026-12-23 00:00:00 +0100',qty:123,secret:true}]},{name:'blood_pressure',data:[]}],workouts:[{id:'one',name:'Running',route:[{latitude:2}]}]}}
    expect(selectedHealthPayload(input)).toEqual({data:{metrics:[{name:'step_count',units:'count',data:[{date:'2026-12-23 00:00:00 +0100',qty:123}]}],workouts:[{id:'one',name:'Running',source:{}}]}})
  })
  it('turns off location routes and additional workout metadata', () => {
    const link = new URL(autoExportLink('workouts','https://example.invalid','public-key','test-token'))
    expect(link.searchParams.get('includeroutes')).toBe('false')
    expect(link.searchParams.get('includeworkoutmetadata')).toBe('false')
    expect(link.searchParams.get('url')).toBe('https://example.invalid/rest/v1/rpc/health_ingest')
  })
})
