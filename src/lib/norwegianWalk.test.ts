import {describe, expect, it} from 'vitest'
import {norwegianWalk, norwegianWalkBlock} from './norwegianWalk'
import {locate, totalSeconds} from './treadmill'

describe('intervalos opcionales caminando en cinta', () => {
  it.each([['intro',30,120],['full',38,240]] as const)('conserva los cuatro bloques y todas las fases: %s', (variant,minutes,work) => {
    const segments = norwegianWalk(variant)
    expect(totalSeconds(segments)).toBe(minutes*60)
    expect(segments.filter(s=>s.kind==='fast').map(s=>s.sec)).toEqual(Array(4).fill(work))
    expect(segments.filter(s=>s.kind==='rec').map(s=>s.sec)).toEqual([180,180,180])
    expect(locate(segments,600)).toEqual({index:2,left:work})
    expect(locate(segments,minutes*60)).toBeNull()
  })
  it('respeta descanso, molestias, pierna y partido', () => {
    expect(norwegianWalkBlock('frescas','dura',false,[])).toBeNull()
    expect(norwegianWalkBlock('cargadas','dura',false,[])).not.toBeNull()
    expect(norwegianWalkBlock('frescas','media',false,[])).not.toBeNull()
    expect(norwegianWalkBlock('frescas','dura',true,[])).not.toBeNull()
    expect(norwegianWalkBlock('frescas','dura',false,['Ayer'])).not.toBeNull()
  })
})
