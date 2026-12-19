import { describe, expect, it } from 'vitest'
import { holdWorkoutUpdate, unchangedAndIdle, workoutUpdateHeld, workoutUpdateRevision } from './updateSafety'

describe('safe workout update lifecycle', () => {
  it('only allows a fresh check when no transition or save is pending', () => {
    const before = workoutUpdateRevision()
    expect(unchangedAndIdle(before, false)).toBe(true)
    const releaseA = holdWorkoutUpdate()
    const releaseB = holdWorkoutUpdate()
    expect(unchangedAndIdle(workoutUpdateRevision(), false)).toBe(false)
    releaseA()
    releaseA()
    expect(workoutUpdateHeld()).toBe(true)
    releaseB()
    expect(workoutUpdateHeld()).toBe(false)
    expect(unchangedAndIdle(before, false)).toBe(false)
    const after = workoutUpdateRevision()
    expect(unchangedAndIdle(after, true)).toBe(false)
    expect(unchangedAndIdle(after, false)).toBe(true)
  })
})
