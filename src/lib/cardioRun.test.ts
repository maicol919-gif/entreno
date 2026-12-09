import { describe, expect, it } from 'vitest'
import { canRecordCardioSpeech, cardioElapsedSeconds, cardioStartBudget } from './cardioRun'
import { DEFAULT_CONFIG, guidedSegments, mergeSteadySegments, speechWindow, totalSeconds, type Segment } from './treadmill'

describe('tiempo de cardio de hoy', () => {
  it('si ya no caben 13:00, propone 12 min sin iniciar el cronómetro', () => {
    const deadline = 800_000
    const chosenAt = 20_000
    expect(cardioStartBudget(780, chosenAt, deadline, 13).fits).toBe(true)
    expect(cardioStartBudget(780, chosenAt + 1, deadline, 13)).toEqual({ fits: false, remainingWholeMinutes: 12 })
    expect(cardioStartBudget(720, chosenAt + 1, deadline, 13).fits).toBe(true)
  })

  it('la duración total del guiado y el tiempo de arranque coinciden con la vista previa', () => {
    const segments = guidedSegments('suave', 2, DEFAULT_CONFIG, true, 13)
    expect(segments.map(segment => segment.sec)).toEqual([240, 300, 240])
    const total = totalSeconds(segments)
    const run = { start: 17_000 }
    expect(total - cardioElapsedSeconds(run, 17_000, null)).toBe(780)
    expect(total - cardioElapsedSeconds(run, 18_000, null)).toBe(779)
  })

  it('registra el tiempo real y no suma espera tras pausar, cerrar o agotar el límite', () => {
    expect(cardioElapsedSeconds({ start: 1_000, pausedAt: 12_789 }, 25_000, null)).toBe(11)
    expect(cardioElapsedSeconds({ start: 1_000, endedAt: 12_789 }, 200_000, null)).toBe(11)
    expect(cardioElapsedSeconds({ start: 1_000 }, 200_000, 20_000)).toBe(19)
  })

  it('agrupa tramos planos idénticos sin alterar el total ni la prueba del habla', () => {
    const rec = { label: 'Bajada', sec: 60, speed: 5, incline: 2, kind: 'rec' } as const
    const original: Segment[] = [rec, { ...rec, label: 'Ritmo suave' }, { ...rec, label: 'Recuperación · test de habla' }, { ...rec, kind: 'cool' }]
    const merged = mergeSteadySegments(original)
    expect(merged).toHaveLength(3)
    expect(merged[0].sec).toBe(120)
    expect(totalSeconds(merged)).toBe(totalSeconds(original))
    expect(speechWindow(merged)).toEqual(speechWindow(original))
    expect(original[0].sec).toBe(60)
  })
})

describe('coherencia entre tiempo elegido, tramos y temporizador', () => {
  const cases = (['suave','media','dura'] as const).flatMap(level =>
    ([0,1,2] as const).map(phase => ({level, phase})))
  it.each(cases)('$level fase $phase conserva el total y los límites de los tramos', ({level,phase}) => {
    for (const minutes of [10, 12, 13, 15, 20, 25, 30, 35, 40, 45]) {
      const segments = guidedSegments(level, phase, DEFAULT_CONFIG, false, minutes)
      const displayed = totalSeconds(segments)
      expect(displayed).toBe(minutes * 60)
      expect(segments.every(segment => segment.sec > 0)).toBe(true)
      const start = 10_000
      expect(displayed - cardioElapsedSeconds({start}, start, null)).toBe(displayed)
      expect(displayed - cardioElapsedSeconds({start}, start + 1000, null)).toBe(displayed - 1)
    }
  })
  it.each(['media','dura'] as const)('al alargar %s no añade minutos al enfriamiento ni al bloque rápido', level => {
    const normal = guidedSegments(level, 0, DEFAULT_CONFIG, false)
    const extended = guidedSegments(level, 0, DEFAULT_CONFIG, false, 45)
    expect(extended.at(-1)).toEqual(normal.at(-1))
    expect(extended.filter(s => s.kind === 'fast')).toEqual(normal.filter(s => s.kind === 'fast'))
    expect(speechWindow(extended)).toEqual(speechWindow(normal))
    expect(extended.at(-2)?.label).toBe('Caminata suave extra')
  })
})

describe('comprobación de habla opcional', () => {
  const window = {from: 100,to: 115}
  const run = {level:'media',mode:'guided'} as const
  it('solo registra el resultado durante su ventana', () => {
    expect(canRecordCardioSpeech(run,99,window)).toBe(false)
    expect(canRecordCardioSpeech(run,100,window)).toBe(true)
    expect(canRecordCardioSpeech(run,114,window)).toBe(true)
    expect(canRecordCardioSpeech(run,115,window)).toBe(false)
  })
  it('no lo pide a un cardio personalizado, suave, pausado o finalizado', () => {
    for (const change of [{mode:'custom'}, {level:'suave'}, {pausedAt:100}, {endedAt:100}] as const) {
      expect(canRecordCardioSpeech({...run,...change},110,window)).toBe(false)
    }
  })
})
