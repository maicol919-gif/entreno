import { expect, it } from 'vitest'
import { approachLoads } from './strengthApproach'

const dumbbell = {load_type:'per_hand',min_increment_kg:2.5} as const
it('picks available steps below the first work weight and keeps units per hand',()=>{
  expect(approachLoads(20,dumbbell,2)).toEqual([10,15])
  expect(approachLoads(22.5,dumbbell,2)).toEqual([10,15])
  expect(approachLoads(30,dumbbell,1)).toEqual([17.5])
})
it('does not invent weight or reduce assistance when trying to warm up',()=>{
  expect(approachLoads(2.5,dumbbell,2)).toEqual([null,null])
  expect(approachLoads(null,dumbbell,1)).toEqual([null])
  expect(approachLoads(20,{...dumbbell,load_type:'assistance'},1)).toEqual([null])
  expect(approachLoads(5,{...dumbbell,load_type:'bodyweight'},1)).toEqual([null])
})
