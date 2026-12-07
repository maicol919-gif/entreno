import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const f = vi.hoisted(() => ({
  platform: vi.fn(),
  cancel: vi.fn(),
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  schedule: vi.fn(),
}))
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: f.platform } }))
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: f }))

beforeEach(() => {
  vi.resetModules()
  vi.resetAllMocks()
  f.platform.mockReturnValue('ios')
  f.checkPermissions.mockResolvedValue({ display: 'granted' })
  f.requestPermissions.mockResolvedValue({ display: 'granted' })
  vi.stubGlobal('localStorage', { getItem: () => null })
})
afterEach(() => { vi.unstubAllGlobals() })

describe('native rest notification', () => {
  it('schedules for the end time, replaces on adjustment and cancels on skip', async () => {
    const { connectNativeRest } = await import('./nativeRest')
    const end = Date.now() + 60_000
    connectNativeRest(end)
    await vi.waitFor(() => expect(f.schedule).toHaveBeenCalledTimes(1))
    expect(f.schedule.mock.calls[0][0].notifications[0].schedule.at.getTime()).toBe(end)
    connectNativeRest(end + 30_000)
    await vi.waitFor(() => expect(f.schedule).toHaveBeenCalledTimes(2))
    const job = f.schedule.mock.calls[1][0].notifications[0]
    expect(job.schedule.at.getTime()).toBe(end + 30_000)
    connectNativeRest(null)
    await vi.waitFor(() => expect(f.cancel).toHaveBeenCalledTimes(3))
    expect(f.cancel).toHaveBeenLastCalledWith({ notifications: [{ id: job.id }] })
    expect(f.schedule).toHaveBeenCalledTimes(2)
  })

  it('does not schedule if skip happens while notification permission is requested', async () => {
    f.checkPermissions.mockResolvedValue({ display: 'prompt' })
    let finishPermission: (value: { display: string }) => void = () => {}
    f.requestPermissions.mockImplementation(() => new Promise(resolve => { finishPermission = resolve }))
    const { connectNativeRest } = await import('./nativeRest')
    connectNativeRest(Date.now() + 60_000)
    await vi.waitFor(() => expect(f.requestPermissions).toHaveBeenCalledOnce())
    connectNativeRest(null)
    finishPermission({ display: 'granted' })
    await vi.waitFor(() => expect(f.cancel).toHaveBeenCalledTimes(2))
    expect(f.schedule).not.toHaveBeenCalled()
  })

  it('does not schedule in a browser', async () => {
    f.platform.mockReturnValue('web')
    const { connectNativeRest } = await import('./nativeRest')
    connectNativeRest(Date.now() + 60_000)
    await vi.waitFor(() => expect(f.platform).toHaveBeenCalled())
    expect(f.cancel).not.toHaveBeenCalled()
    expect(f.schedule).not.toHaveBeenCalled()
  })
})
