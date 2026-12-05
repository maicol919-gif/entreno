import { describe, expect, it } from 'vitest'
import { cardioElapsedSeconds, cardioStartBudget } from './cardioRun'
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
