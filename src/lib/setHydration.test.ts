import { describe, expect, it } from 'vitest'
import type { SetRow } from '../types'
import { createSetHydration } from './setHydration'

const server: SetRow = { id: 'a', exercise_id: 'ex', session_id: 'session', set_number: 1, load_kg: 35, reps: 8, rir: 2, done: false, is_warmup: false }

describe('sets hydrated after resuming an exercise', () => {
  it('keeps an overlapping saved value even if the request finishes before stale data arrives', () => {
    const hydration = createSetHydration()
    const pending = new Map([['a', { ...server, load_kg: 40 }]])
    const read = hydration.begin('session', 'ex', pending.values())
    pending.clear()
    expect(read.merge([server])[0]).toMatchObject({ load_kg: 40, reps: 8, rir: 2 })
    read.close()
    expect(hydration.begin('session', 'ex', []).merge([server])[0]).toBe(server)
  })

  it('keeps the newest local values from before/during the read without replacing other rows or server metadata', () => {
    const hydration = createSetHydration()
    const read = hydration.begin('session', 'ex', [{ ...server, load_kg: 40 }])
    const completed = { ...server, id: 'b', done: true }
    const otherExercise = { ...server, exercise_id: 'other' }
    const otherSession = { ...server, session_id: 'other' }
    hydration.noteWrite({ ...server, reps: 9, rir: 1, load_kg: 40, set_number: 99 })
    hydration.noteWrite({ ...otherExercise, reps: 22 })
    hydration.noteWrite({ ...otherSession, rir: 0 })
    expect(read.merge([server, completed, otherExercise, otherSession])).toEqual([
      { ...server, reps: 9, load_kg: 40, rir: 1 }, completed, otherExercise, otherSession,
    ])
    expect(read.merge([])).toEqual([])
    read.close()
  })

  it('retains failed values across reopened reads until retry succeeds; cancellation detaches the read', () => {
    const hydration = createSetHydration()
    const failed = { ...server, load_kg: 40 }
    const cancelled = hydration.begin('session', 'ex', [])
    cancelled.close()
    const retryRead = hydration.begin('session', 'ex', [failed])
    hydration.noteWrite({ ...failed, reps: 10 })
    expect(cancelled.merge([server])).toEqual([server])
    expect(retryRead.merge([server])[0]).toMatchObject({ load_kg: 40, reps: 10, rir: 2 })
    retryRead.close()
  })
})
