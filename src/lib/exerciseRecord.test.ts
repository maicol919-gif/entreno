import { expect, it } from 'vitest'
import { equipmentKey, previousSetSummary, previousWorkoutHeadline } from './exerciseRecord'
const kg = (n: number) => n + ' kg por mano'
const set = (reps: number, rir: number | null, load_kg = 20) => ({set_number:1,reps,rir,load_kg})
it('combines uniform sets, retaining RIR zero instead of treating it as missing',()=>{
  expect(previousSetSummary([set(11,0),set(11,0),set(12,0)],kg)).toBe('20 kg por mano · 11 / 11 / 12 reps · RIR 0')
})
it('does not mix effort across sets with different loads or RIR',()=>{
  expect(previousSetSummary([set(11,0),{...set(9,null,22.5),set_number:2}],kg)).toBe('S1: 20 kg por mano · 11 reps · RIR 0 / S2: 22.5 kg por mano · 9 reps · sin RIR')
})
it('uses only seconds for a timed plank',()=>{
  expect(previousSetSummary([set(45,null),set(60,null)],kg,true)).toBe('45 / 60 s')
})
it('stores setup per exercise outside the workout record',()=>{
  expect(equipmentKey('a')).not.toBe(equipmentKey('b'))
})

it('does not renumber a skipped series or show stray units for empty timed history',()=>{
  expect(previousSetSummary([set(11,0),{...set(9,null,22.5),set_number:3}],kg)).toContain('S3:')
  expect(previousSetSummary([],kg,true)).toBe('')
})

it('shows a legible history headline without RIR or individual labels', () => {
  expect(previousWorkoutHeadline([set(12,0),set(10,1),set(12,2)],kg)).toBe('3 series de 10 a 12 reps con 20 kg por mano')
  expect(previousWorkoutHeadline([set(11,0),set(9,null,22.5)],kg)).toBe('2 series de 9 a 11 reps · cargas en detalle')
  expect(previousWorkoutHeadline([set(45,null)],kg,true)).toBe('1 serie de 45 s')
})
