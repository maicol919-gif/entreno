import { describe, expect, it } from 'vitest'
import { correctionFor, historyCardioDate, historyCardioMinutes, historyCardioTitle, type HistoryCardioLog } from './historyCardio'

const baseline: HistoryCardioLog = {id:'row', user_id:'u', session_id:'workout', date:'2026-12-10', kind:'intervalos', machine:'Trotadora', minutes:16, protocol:{title:'Intervalos', elapsed_seconds:959, speed_kmh:9, save_id:'row'}}

describe('corrección de cardio histórico',()=>{
  it('reemplaza el protocolo y las mediciones viejas sin aportar métricas inventadas, sin identidades ni fecha en el patch',()=>{
    expect(correctionFor(baseline, 'incline','10')).toEqual({patch:{
      kind:'otra', machine:'Cinta', minutes:10,
      protocol:{type:'correccion_manual',title:'Caminata con inclinación',elapsed_seconds:600,save_id:'row'},
      rpe:null, avg_hr:null, distance_km:null, speech_test:null,
    }})
  })
  it('mantiene el tipo al editar solo la duración y admite coma decimal',()=>{
    expect(correctionFor(baseline, 'keep','8,5')).toEqual({patch:{minutes:8.5,protocol:{...baseline.protocol as object, elapsed_seconds:510}}})
  })
  it('no desactiva la protección de duplicados de registros antiguos',()=>{
    const result = correctionFor({...baseline,protocol:null},'incline','10')
    expect(result.patch?.protocol).not.toHaveProperty('save_id')
  })
  it('no modifica segundos del cronómetro al conservar la duración visible',()=>{
    expect(historyCardioMinutes(baseline)).toBe('15,98')
    expect(correctionFor(baseline,'keep','15,98')).toEqual({unchanged:true})
    expect(correctionFor(baseline,'incline','15,98')).toMatchObject({patch:{minutes:16,protocol:{elapsed_seconds:959}}})
  })
  it('does not let generic changes erase recorded treadmill segments or desync their total',()=>{
    const steps=[{start_seconds:0,end_seconds:959,speed_kmh:9,incline_pct:0}]
    const manual={...baseline,protocol:{...baseline.protocol as object,type:'cinta_real',steps}}
    const automatic={...baseline,protocol:{...baseline.protocol as object,actual_steps:steps}}
    for(const row of [manual,automatic]){
      expect(correctionFor(row,'incline','10')).toHaveProperty('error')
      expect(correctionFor(row,'keep','10')).toHaveProperty('error')
      expect(correctionFor(row,'keep','15,98')).toEqual({unchanged:true})
    }
    expect(correctionFor({...automatic,machine:'Exterior'},'keep','10')).toHaveProperty('patch')
  })
  it('rechaza entradas inválidas y usa la fecha de la sesión sin conversiones de día',()=>{
    for (const input of ['', '0','-1','1e2','601','12:55','0,011']) expect(correctionFor(baseline,'incline',input)).toHaveProperty('error')
    expect(historyCardioDate({id:'s',date:'2026-12-31',started_at:null})).toBe('31 de diciembre de 2026')
    expect(historyCardioTitle({...baseline,protocol:null})).toBe('Intervalos')
  })
})
