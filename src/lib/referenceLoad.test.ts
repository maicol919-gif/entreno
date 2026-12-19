import { describe, expect, it } from 'vitest'
import { referenceLoadChanges } from './referenceLoad'

describe('using the suggested starting load', () => {
  it('only changes unfinished working sets that differ', () => {
    const rows = [
      { id: 'empty', load_kg: null, done: false, is_warmup: false, rir: 2 },
      { id: 'same', load_kg: 40, done: false, is_warmup: false, rir: 1 },
      { id: 'different', load_kg: 45, done: false, is_warmup: false, rir: 0 },
      { id: 'done', load_kg: 35, done: true, is_warmup: false, rir: 1 },
      { id: 'warmup', load_kg: 20, done: false, is_warmup: true, rir: 3 },
    ]
    expect(referenceLoadChanges(rows, 40)).toEqual([rows[0], rows[2]])
    expect(rows[0].load_kg).toBeNull()
    expect(rows[2].rir).toBe(0)
  })

  it('has nothing left to change after the first apply', () => {
    const pending = { id: 'work', load_kg: 40, done: false, is_warmup: false }
    const done = { id: 'done', load_kg: 35, done: true, is_warmup: false }
    expect(referenceLoadChanges([pending, done], 40)).toEqual([])
  })
})
