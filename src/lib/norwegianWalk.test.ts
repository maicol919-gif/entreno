import {describe, expect, it} from 'vitest'
import {availableWalkVariant, norwegianWalk, norwegianWalkBlock} from './norwegianWalk'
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
  const ready = {feel:'frescas',cap:'dura',optional:false,hold:false,match:'no',warnings:[]} as const
  const getBlock = (change: Partial<Parameters<typeof norwegianWalkBlock>[0]> = {}) => norwegianWalkBlock({...ready,warnings:[],...change})
  it('habilita el inicio al elegir cómo están las piernas', () => {
    expect(getBlock({feel:null})).toMatch(/Indica/)
    expect(getBlock()).toBeNull()
    expect(getBlock({feel:'normales'})).toBeNull()
  })
  it('explica el motivo real del bloqueo en vez de un mensaje genérico', () => {
    expect(getBlock({feel:'cargadas'})).toMatch(/piernas cargadas/)
    expect(getBlock({cap:'media',optional:true})).toMatch(/día de pierna/)
    expect(getBlock({cap:'suave',optional:true})).toMatch(/descarga/)
    expect(getBlock({hold:true})).toMatch(/molestia registrada/)
    expect(getBlock({match:'manana'})).toMatch(/partido mañana/)
    expect(getBlock({warnings:['Ayer']})).toMatch(/recientemente/)
  })
  it('permite probar el temporizador sin levantar las restricciones del entreno real', () => {
    const legs = {cap:'media',optional:true} as const
    expect(getBlock(legs)).not.toBeNull()
    expect(getBlock({...legs,practice:true})).toBeNull()
  })
})

describe('duración compatible con la carga seleccionada', () => {
  it('mantiene el 4×4 en alta y prefiere una caminata corta si la carga baja', () => {
    expect(availableWalkVariant('full','dura',40)).toBe('full')
    expect(availableWalkVariant('full','media',null)).toBe('short20')
    expect(availableWalkVariant('full','suave',15)).toBe('short15')
    expect(availableWalkVariant('short10','media',20)).toBe('short10')
  })
})
