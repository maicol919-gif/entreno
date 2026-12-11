import { describe, expect, it, vi } from 'vitest'
import { keepCardioScreenAwake } from './cardioScreenWake'

const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve() }
function fixture() {
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
  const change = (state: DocumentVisibilityState) => {
    page.visibilityState = state
    page.dispatchEvent(new Event('visibilitychange'))
  }
  const makeLock = () => {
    const lock = { released: false, release: vi.fn(async () => { lock.released = true }) }
    return lock
  }
  return { page, change, makeLock }
}

describe('bloqueo de pantalla del cardio', () => {
  it('recupera el bloqueo al volver de otra app y lo suelta al terminar o pausar', async () => {
    const { page, change, makeLock } = fixture()
    const first = makeLock(), second = makeLock()
    const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second)
    const stop = keepCardioScreenAwake(page, request)
    await flush()
    change('hidden')
    expect(first.release).toHaveBeenCalledOnce()
    change('visible')
    change('visible')
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    stop()
    expect(second.release).toHaveBeenCalledOnce()
    change('hidden')
    change('visible')
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('libera un bloqueo que llega después de salir del cardio', async () => {
    const { page, makeLock } = fixture()
    const lock = makeLock()
    let resolve!: (lock: ReturnType<typeof makeLock>) => void
    const stop = keepCardioScreenAwake(page, () => new Promise(ok => { resolve = ok }))
    stop()
    resolve(lock)
    await flush()
    expect(lock.release).toHaveBeenCalledOnce()
  })

  it('si el navegador lo deniega, permite intentarlo al volver sin interrumpir el cardio', async () => {
    const { page, change, makeLock } = fixture()
    const lock = makeLock()
    const request = vi.fn().mockRejectedValueOnce(new Error('no disponible')).mockResolvedValueOnce(lock)
    const stop = keepCardioScreenAwake(page, request)
    await flush()
    change('hidden')
    change('visible')
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    stop()
    expect(lock.release).toHaveBeenCalledOnce()
  })
})
