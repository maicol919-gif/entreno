import { describe, expect, it } from 'vitest'
import { TREADMILL_DURATION_OPTIONS, guidedMinutes, preferredCardioOption } from './cardioDuration'
import { isWalkingIntervalProtocol, norwegianWalk, NORWEGIAN_WALK_ID, SHORT_WALK_INTERVAL_ID, WALK_INTERVAL_OPTIONS } from './norwegianWalk'
import { PERSONAL_DURATION_OPTIONS, personalProtocolFor } from './personalWalk'
import { DEFAULT_CONFIG, guidedSegments, totalSeconds, type Level, type Phase } from './treadmill'

describe('treadmill durations from 10 to 45 minutes', () => {
  it('chooses a fitting option without discarding the normal default', () => {
    const choices = PERSONAL_DURATION_OPTIONS.map(minutes => ({value:minutes, minutes}))
    expect([null, 29, 19, 10].map(limit => preferredCardioOption(choices, 30, limit))).toEqual([30,25,15,10])
    expect(guidedMinutes(null, 25, 16)).toBe(16)
  })

  it('exactly fills each guided duration for every effort and phase', () => {
    for (const level of ['suave', 'media', 'dura'] as Level[]) {
      for (const phase of [0,1,2] as Phase[]) {
        for (const minutes of TREADMILL_DURATION_OPTIONS) {
          const segments = guidedSegments(level, phase, DEFAULT_CONFIG, false, minutes)
          expect(totalSeconds(segments)).toBe(minutes * 60)
          expect(segments[0].kind).toBe('warm')
          expect(segments.at(-1)?.kind).toBe('cool')
        }
      }
    }
  })

  it('extends the standard running protocol with easy walking, never extra fast intervals', () => {
    expect(TREADMILL_DURATION_OPTIONS).toEqual([10,15,20,25,30,35,40,45])
    for (const level of ['media','dura'] as const) {
      for (const phase of [0,1,2] as const) {
        const base = guidedSegments(level, phase, DEFAULT_CONFIG, false)
        for (const minutes of [35,45]) {
          if (minutes * 60 <= totalSeconds(base)) continue
          const longer = guidedSegments(level, phase, DEFAULT_CONFIG, false, minutes)
          expect(longer.filter(s => s.kind === 'fast')).toEqual(base.filter(s => s.kind === 'fast'))
          expect(longer.at(-1)).toEqual(base.at(-1))
          expect(longer.at(-2)).toMatchObject({ kind: 'rec', speed: 4.5, incline: 1 })
        }
      }
    }
  })

  it('keeps incline walks exact, with a warmup and cooldown and no running in short variants', () => {
    for (const minutes of PERSONAL_DURATION_OPTIONS) {
      for (const reduced of [false,true]) {
        const segments = personalProtocolFor(minutes, reduced)
        expect(totalSeconds(segments)).toBe(minutes * 60)
        expect(segments[0].kind).toBe('warm')
        expect(segments.at(-1)?.kind).toBe('cool')
        if (minutes <= 20) expect(Math.max(...segments.map(s => s.speed))).toBeLessThanOrEqual(4)
        if (reduced) expect(Math.max(...segments.map(s => s.incline))).toBeLessThanOrEqual(2)
      }
    }
    expect(personalProtocolFor(10).map(s => s.sec)).toEqual([120,120,120,60,60,60,60])
  })

  it('uses a distinct identity for brief intervals and preserves the full 4×4', () => {
    for (const option of WALK_INTERVAL_OPTIONS) {
      const segments = norwegianWalk(option.value)
      expect(totalSeconds(segments)).toBe(option.minutes * 60)
      expect(segments[0].kind).toBe('warm')
      expect(segments.at(-1)?.kind).toBe('cool')
      expect(isWalkingIntervalProtocol(option.protocolId)).toBe(true)
      if (option.minutes <= 20) {
        expect(option.protocolId).toBe(SHORT_WALK_INTERVAL_ID)
        expect(option.title).not.toContain('4×4')
      }
    }
    expect(WALK_INTERVAL_OPTIONS.find(o => o.value === 'full')?.protocolId).toBe(NORWEGIAN_WALK_ID)
    expect(norwegianWalk('full').filter(s => s.kind === 'fast').map(s => s.sec)).toEqual([240,240,240,240])
  })
})
