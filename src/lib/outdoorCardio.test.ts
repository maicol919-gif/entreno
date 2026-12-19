import { describe, expect, it } from 'vitest'
import { outdoorCardioLog } from './outdoorCardio'
function form(override: Record<string,string> = {}) {
  const f = new FormData()
  for (const [k,v] of Object.entries({ activity: 'Fútbol', date: '2026-12-19', minutes: '55', ...override })) f.set(k,v)
  return f
}
describe('cardio fuera del gimnasio', () => {
  it('registra cardio sin crear sesión ni fingir datos de cinta', () => {
    const row = outdoorCardioLog(form({ distance: '4,5' }), '2026-12-19', 'same-retry-id')
    expect(row).toMatchObject({ date:'2026-12-19',minutes:55,distance_km:4.5,machine:'Fútbol',kind:'otra',session_id:null,protocol:{activity_source:'outdoor_manual',save_id:'same-retry-id'} })
    expect(row).not.toHaveProperty('speech_test')
    expect(row.protocol).not.toHaveProperty('actual_steps')
  })
  it('valida campos sin inventar distancia', () => {
    expect(outdoorCardioLog(form(), '2026-12-19','x').distance_km).toBeNull()
    for(const date of ['2026-12-20','2026-11-31','']) expect(()=>outdoorCardioLog(form({date}), '2026-12-19','x')).toThrow()
    for(const minutes of ['0','5.5','361','Infinity']) expect(()=>outdoorCardioLog(form({minutes}), '2026-12-19','x')).toThrow()
    expect(()=>outdoorCardioLog(form({distance:'-1'}), '2026-12-19','x')).toThrow()
  })
})
