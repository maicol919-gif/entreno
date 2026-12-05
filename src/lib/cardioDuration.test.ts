import { describe, expect, it } from 'vitest'
import { cardioDurationLabel, recordedCardioSeconds } from './cardioDuration'

describe('duración real de cardio', () => {
  it('muestra la duración exacta incluso al guardar menos de un minuto', () => {
    const seconds = recordedCardioSeconds({ minutes: 0.3, protocol: { elapsed_seconds: 17 } })
    expect(seconds).toBe(17)
    expect(cardioDurationLabel(seconds)).toBe('17 s')
    expect(cardioDurationLabel(79)).toBe('1 min 19 s')
  })
  it('conserva los registros antiguos con minutos como única fuente', () => {
    expect(cardioDurationLabel(recordedCardioSeconds({ minutes: '25' }))).toBe('25 min')
    expect(recordedCardioSeconds({ minutes: 2, protocol: { elapsed_seconds: 'inválido' } })).toBe(120)
  })
})
