import {describe, expect,it} from 'vitest'
import {parseRealTreadmill,readManualTreadmill} from './manualTreadmill'
describe('cinta manual',()=>{
  it('keeps decimal speeds, exact seconds and unknown measurements',()=>{
    const r=parseRealTreadmill('0-1:30; 4,75; 0\n1:30-3; ?; 1\n3-4; 5; 2')
    expect(r.seconds).toBe(240)
    expect(r.steps.map(s=>[s.start_seconds,s.end_seconds,s.speed_kmh,s.incline_pct])).toEqual([[0,90,4.75,0],[90,180,null,1],[180,240,5,2]])
    expect(readManualTreadmill({type:'cinta_real',steps:r.steps})).toEqual(r.steps)
    expect(readManualTreadmill({type:'protocolo_personalizado',steps:r.steps})).toEqual([])
  })
  it('rejects gaps, overlaps, impossible seconds and invalid physical values',()=>{
    for(const input of ['1-4; 4; 1','0-2;4;1\n3-4;5;1','0-2;4;1\n1-5;5;1','0-1:90;4;1','0-1; 36;1','0-1;4;hola','0-2;4;1;x'])expect(parseRealTreadmill(input).error).toBeTruthy()
  })
})
