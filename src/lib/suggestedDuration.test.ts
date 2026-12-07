import { describe, expect, it } from 'vitest'
import { suggestDuration, WORKOUT_DURATION_OPTIONS, type RecentDuration } from './suggestedDuration'

const days = WORKOUT_DURATION_OPTIONS.map((target, i) => ({ target, totalMin:[44,59,90,106,122][i], strength:[17,23,50,55,71][i] }))
const recorded = (day: number, minutes: number, sameRoutine=true): RecentDuration => {
  const start = new Date(Date.UTC(2026, 11, day, 9))
  return { date:start.toISOString().slice(0,10), sameRoutine, started_at:start.toISOString(), ended_at:new Date(start.getTime()+minutes*60000).toISOString() }
}

describe('duración sugerida', () => {
  it('solo ofrece los objetivos aprobados y puede sugerir 45, 60, 105 o 120 según el historial', () => {
    expect(WORKOUT_DURATION_OPTIONS).toEqual([45,60,90,105,120])
    expect([45,61,103,119].map(m=>suggestDuration(days,[recorded(1,m)]))).toEqual([45,60,105,120])
  })
  it('prioriza la mediana de la misma rutina y omite duraciones anómalas', () => {
    expect(suggestDuration(days,[recorded(1,110), recorded(2,106), recorded(3,105),
      recorded(4,45,false), recorded(5,46,false), recorded(6,47,false), recorded(7,480),
      recorded(8,-60), { ...recorded(9,65), ended_at:null }, recorded(10,12)])).toBe(105)
  })
  it('usa la mediana general si no hay una sesión comparable de la misma rutina', () => {
    expect(suggestDuration(days,[recorded(1,46,false),recorded(2,58,false),recorded(3,61,false),recorded(4,7)])).toBe(60)
  })
  it('no usa muestras antiguas una vez que hay cinco más recientes', () => {
    const samples = Array.from({length:10},(_,i)=>recorded(i+1,i<5?45:119)).reverse()
    expect(suggestDuration(days,samples)).toBe(120)
  })
  it('sin historial usa el plan base y no fija noventa minutos por defecto', () => {
    expect(suggestDuration(days,[],52)).toBe(60)
    expect(suggestDuration(days,[],118)).toBe(120)
  })
  it('prefiere una duración alcanzable y nunca sugiere un plan sin fuerza', () => {
    const sparse = [...days.slice(0,2),{target:90,totalMin:64,strength:22},{target:105,totalMin:69,strength:22},{target:120,totalMin:72,strength:22}]
    expect(suggestDuration(sparse,[recorded(1,110)])).toBe(60)
    expect(suggestDuration([{target:90,totalMin:90,strength:0}],[],90)).toBeNull()
    expect(suggestDuration([{target:75,totalMin:75,strength:50}],[],75)).toBeNull()
  })
})
