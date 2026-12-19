import { describe, expect, it } from 'vitest'
import { discomfortHeadline, emptyDiscomfort, encodeDiscomfort, hasDiscomfortDetail, readDiscomfort } from './discomfort'
describe('discomfort detail', () => {
  it('round-trips the distinct fields and ignores empty fragments', () => {
    const d = {...emptyDiscomfort(), area:'Rodilla', side:'Izquierda', sensation:'Pinchazo', moment:'Al bajar', level:'Moderada', adjustment:'Revisar el asiento'}
    expect(readDiscomfort(encodeDiscomfort(d))).toEqual(d)
    expect(discomfortHeadline(d)).toBe('Rodilla · Izquierda · Pinchazo · Al bajar · Moderada')
    expect(hasDiscomfortDetail(d)).toBe(true)
  })
  it('keeps old categories and tolerates malformed content', () => {
    expect(discomfortHeadline(readDiscomfort('agarre'))).toBe('Agarre')
    expect(discomfortHeadline(readDiscomfort('entreno:discomfort:v1:bad'))).toBe('')
    expect(discomfortHeadline(readDiscomfort('entreno:discomfort:v1:{"cause":"toString"}'))).toBe('')
    expect(hasDiscomfortDetail({...emptyDiscomfort(),area:'    '})).toBe(false)
  })
})
