import {describe, expect,it} from 'vitest'
import {hasSavedTreadmillSteps,parseRealTreadmill,readManualTreadmill,treadmillSegmentCorrection,treadmillSegmentDraft} from './manualTreadmill'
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


describe('corrección de tramos guardados',()=>{
  const text='0-1:30; 4,75; 0\n1:30-3; ?; 1\n3-4; 5; 2'
  const original=parseRealTreadmill(text).steps
  const metadata={elapsed_seconds:240,save_id:'same',observation:'Mantén esta nota',future:{something:true}}
  const manual={machine:'Trotadora',minutes:4,protocol:{...metadata,type:'cinta_real',steps:original}}
  const automatic={machine:'Cinta',minutes:4,protocol:{...metadata,type:'protocolo_personalizado',steps:[{label:'Plan',minutes:4}],actual_steps:original}}

  it('prefills existing exact seconds, decimals, zero inclines and unknown values',()=>{
    for(const row of [manual,automatic]){
      const draft=treadmillSegmentDraft(row)!
      expect(draft.lines).toBe('0:00-1:30; 4,75; 0\n1:30-3:00; ?; 1\n3:00-4:00; 5; 2')
      expect(treadmillSegmentCorrection(row,text)).toEqual({unchanged:true})
      expect(treadmillSegmentCorrection(row,'0-2; 4; 0\n3-4; 4; 0')).toHaveProperty('error')
    }
  })
  it('changes only the intended segment field and duration while retaining all unrelated protocol measurements',()=>{
    const changed=text.replace('4,75','5,25').replace('3-4;','3-4:30;')
    for(const [row,key] of [[manual,'steps'],[automatic,'actual_steps']] as const){
      const changedSteps=parseRealTreadmill(changed).steps
      expect(treadmillSegmentCorrection(row,changed)).toEqual({
        patch:{minutes:4.5,protocol:{...row.protocol,[key]:changedSteps,elapsed_seconds:270}},
      })
      expect(treadmillSegmentCorrection(row,text.replace('4,75','5,25')).patch?.minutes).toBe(4)
    }
  })
  it('does not rewrite legacy or unrelated records that cannot round-trip safely',()=>{
    const legacy={...manual,protocol:{...manual.protocol,steps:[{...original[0],source:'legacy'}]}}
    expect(hasSavedTreadmillSteps(legacy)).toBe(true)
    expect(treadmillSegmentDraft(legacy)).toBeNull()
    expect(treadmillSegmentCorrection(legacy,text)).toHaveProperty('error')
    expect(treadmillSegmentDraft({...automatic,machine:'Exterior'})).toBeNull()
    expect(treadmillSegmentDraft({...automatic,protocol:null})?.fixedSeconds).toBe(240)
  })
})

describe('completed treadmill without detail',()=>{
  const existing={machine:'Trotadora',minutes:20,protocol:{type:'protocolo_personalizado',title:'Caminata inclinada · 20 min',elapsed_seconds:1200,steps:[{label:'Plan anterior'}],future:{keep:true}}}
  it('only adds actual_steps on the same duration, leaving the plan and all metadata intact',()=>{
    const input='0-1; ?; ?\n1-19; 4; 4\n19-20; 3,5; 0'
    expect(treadmillSegmentDraft(existing)).toMatchObject({lines:'',fixedSeconds:1200})
    expect(treadmillSegmentCorrection(existing,input)).toEqual({patch:{protocol:{...existing.protocol,actual_steps:parseRealTreadmill(input).steps}}})
    expect(treadmillSegmentCorrection(existing,input.replace('19-20','19-21'))).toHaveProperty('error')
    expect(treadmillSegmentCorrection(existing,'0-20; ?; ?')).toHaveProperty('error')
  })
  it('leaves unknown or unrelated formats intact, and supports a null treadmill protocol',()=>{
    expect(treadmillSegmentDraft({...existing,protocol:'old'})).toBeNull()
    expect(treadmillSegmentDraft({...existing,protocol:{actual_steps:'old'}})).toBeNull()
    expect(treadmillSegmentDraft({...existing,machine:'Bicicleta'})).toBeNull()
    expect(treadmillSegmentCorrection({...existing,protocol:null},'0-20; 4; ?')).toMatchObject({patch:{protocol:{actual_steps:[{start_seconds:0,end_seconds:1200,speed_kmh:4,incline_pct:null}]}}})
  })
})
