import { describe, expect, it } from 'vitest'
import { activeTreadmillAdjustment, parseTreadmillAdjustment, recordedTreadmillSteps } from './liveTreadmill'
import { readManualTreadmill } from './manualTreadmill'
import type { Segment } from './treadmill'
const s: Segment = { label: 'Ritmo', sec: 60, speed: 5, incline: 2, kind: 'rec' }
const a = { segment: 0, at: 20, speed: 4.5, incline: 7 }
const b = { segment: 1, at: 60, speed: 6, incline: 0 }
describe('tramos reales anotados en cinta',()=>{
  it('valida comas, rangos y entradas vacías',()=>{
    expect(parseTreadmillAdjustment('4,5','7')).toEqual({speed:4.5,incline:7})
    expect(parseTreadmillAdjustment('4', '')).toBeNull()
    expect(parseTreadmillAdjustment('-4', '2')).toBeNull()
    expect(parseTreadmillAdjustment('36','2')).toBeNull()
  })
  it('no inventa ajustes ni los arrastra al siguiente tramo',()=>{
    expect(activeTreadmillAdjustment([a],0,18)).toBeUndefined()
    expect(activeTreadmillAdjustment([a],0,36)).toEqual(a)
    expect(activeTreadmillAdjustment([a],1,66)).toBeUndefined()
    expect(recordedTreadmillSteps([s,s],[],75)).toEqual([])
  })
  it('recorta al tiempo activo y no presenta lo sugerido como real',()=>{
    const steps=recordedTreadmillSteps([s,s,s],[a,b],75)
    expect(steps).toEqual([
      {start_seconds:0,end_seconds:20,speed_kmh:null,incline_pct:null},
      {start_seconds:20,end_seconds:60,speed_kmh:4.5,incline_pct:7},
      {start_seconds:60,end_seconds:75,speed_kmh:6,incline_pct:0},
    ])
    expect(readManualTreadmill({phase:2,actual_steps:steps})).toEqual(steps)
  })
  it('usa el último ajuste si se cambia dos veces en el mismo segundo',()=>{
    expect(recordedTreadmillSteps([s],[a,{...a,speed:5.5}],35).at(-1)?.speed_kmh).toBe(5.5)
    expect(recordedTreadmillSteps([s],[a],20)).toEqual([])
  })
})
