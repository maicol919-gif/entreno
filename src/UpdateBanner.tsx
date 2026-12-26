import { useCallback, useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { hasPendingExerciseWrites } from './screens/ExerciseView'
import { readRun } from './lib/cardioRun'
import { toISODate } from './lib/plan'
import { supabase } from './lib/supabase'
import { exactAppScope, ownWorkboxCaches, UPDATE_CHECK_EVENT, type UpdateCheck, type UpdateCheckDetail } from './lib/updateRequest'
import { unchangedAndIdle, useWorkoutUpdateHeld, workoutUpdateRevision } from './lib/updateSafety'

interface Remote { version: string; build: string }
type Safety = 'waiting' | 'workout' | 'unknown' | 'ready'
const localPending = () => hasPendingExerciseWrites() || !!readRun()
const updatingDay = () => toISODate(new Date())
const activePage = () => navigator.onLine && document.visibilityState === 'visible'

async function updateSafety(account: string | undefined, revision: number): Promise<Safety> {
  const localClear = () => unchangedAndIdle(revision, localPending())
  if (!localClear()) return 'workout'
  if (!activePage()) return 'unknown'
  if (!account) return 'ready'
  try {
    const day = updatingDay()
    const { data, error } = await supabase.from('sessions').select('id')
      // The active workout belongs to today's local calendar date, just as
      // in Hoy. Legacy sessions left open on older dates must not block
      // updates indefinitely. Local pending writes, running cardio and
      // the workout transition hold remain checked before and after this read.
      .eq('user_id', account).eq('status', 'in_progress').eq('date', day).limit(1)
    if (!localClear()) return 'workout'
    if (error || !Array.isArray(data) || day !== updatingDay() || !activePage()) return 'unknown'
    return data.length ? 'workout' : 'ready'
  } catch { return 'unknown' }
}

const delay = (ms: number) => new Promise<null>(resolve => setTimeout(resolve, ms))

export default function UpdateBanner({ account }: { account?: string }) {
  const [remote, setRemote] = useState<Remote | null>(null)
  const [{ value: safety, revision: checkedAt }, setSafety] = useState<{ value: Safety; revision: number }>({ value: 'waiting', revision: -1 })
  const [applying, setApplying] = useState(false)
  const versionGeneration = useRef(0)
  const held = useWorkoutUpdateHeld()
  const generation = useRef(0)
  const alive = useRef(true)
  const workerReload = useRef<(() => void) | null>(null)
  const installed = useRef(false)
  const manual = useRef(false)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onNeedReload() {
      // Workbox's updateServiceWorker(false) does NOT disable its default reload.
      // When another browser tab activates a worker, never reload automatically.
      installed.current = true
      workerReload.current?.()
    },
  })
  const available = !!remote || needRefresh

  const checkVersion = useCallback(async (): Promise<UpdateCheck> => {
    const request = ++versionGeneration.current
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10_000)
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, {
        cache: 'no-store', signal: controller.signal,
      })
      if (!res.ok) return 'unavailable'
      const r = (await res.json()) as Partial<Remote>
      if (typeof r.version !== 'string' || typeof r.build !== 'string' || !r.version || !r.build) return 'unavailable'
      if (!alive.current || request !== versionGeneration.current) return 'unavailable'
      const available = r.build !== __BUILD_ID__
      setRemote(available ? { version: r.version, build: r.build } : null)
      return available ? 'available' : 'current'
    } catch { return 'unavailable' } finally { window.clearTimeout(timeout) }
  }, [])

  useEffect(() => {
    alive.current = true
    void checkVersion()
    const wake = () => { if (document.visibilityState === 'visible') void checkVersion() }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    const manualCheck = (event: Event) => {
      const { complete } = (event as CustomEvent<UpdateCheckDetail>).detail
      void (async () => {
        // This only discovers a waiting worker; activation is still via Apply.
        const scope = exactAppScope(import.meta.env.BASE_URL, location.origin)
        const registration = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration(scope).catch(() => undefined) : undefined
        if (registration?.scope === scope) void registration.update().catch(() => undefined)
        const result = await checkVersion()
        complete(registration?.waiting ? 'available' : result)
      })().catch(() => complete('unavailable'))
    }
    window.addEventListener(UPDATE_CHECK_EVENT, manualCheck)
    const timer = window.setInterval(wake, 5 * 60 * 1000)
    return () => {
      alive.current = false
      ++versionGeneration.current
      window.removeEventListener(UPDATE_CHECK_EVENT, manualCheck)
      workerReload.current = null
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      window.clearInterval(timer)
    }
  }, [checkVersion])

  useEffect(() => {
    if (!available || held || applying) return
    const refresh = async () => {
      const id = ++generation.current
      const revision = workoutUpdateRevision()
      const next = await updateSafety(account, revision)
      if (alive.current && id === generation.current) setSafety({ value: next, revision })
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      ++generation.current
      clearInterval(timer)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [account, applying, available, held])

  async function apply() {
    if (manual.current) return
    manual.current = true
    ++generation.current
    const revision = workoutUpdateRevision()
    const valid = () => alive.current && unchangedAndIdle(revision, localPending()) && activePage()
    const verify = async () => {
      const next = await updateSafety(account, revision)
      if (alive.current) setSafety({ value: next, revision })
      return next === 'ready' && valid()
    }
    setApplying(true)
    try {
      if (!await verify()) return
      if (needRefresh && !installed.current) {
        const activating = new Promise<true>(resolve => { workerReload.current = () => resolve(true) })
        if (!valid()) return
        await updateServiceWorker(false)
        if (!await Promise.race([activating, delay(8000)])) return
      } else if (remote && !installed.current) {
        // Old cached app fallback: only unregister this app and its Workbox cache.
        const scope = exactAppScope(import.meta.env.BASE_URL, location.origin)
        const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : []
        if (!valid()) return
        for (const reg of regs.filter(r => r.scope === scope)) {
          if (!valid()) return
          await reg.unregister()
        }
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys()
          for (const key of ownWorkboxCaches(keys, scope)) {
            if (!valid()) return
            await caches.delete(key)
          }
        }
      }
      // Slow activation / cache I/O must not race a workout started meanwhile.
      if (await verify() && valid()) location.reload()
    } catch {
      if (alive.current) setSafety({ value: 'unknown', revision })
    } finally {
      manual.current = false
      workerReload.current = null
      if (alive.current) setApplying(false)
    }
  }

  if (!available) return null
  const ready = safety === 'ready' && checkedAt === workoutUpdateRevision()
  return (
    <section className="update-banner" aria-label="Actualización de Entreno">
      <p className="muted" role="status">
        Nueva versión{remote ? ` (${remote.version})` : ''}.{' '}
        {held || safety === 'workout' ? 'Puedes actualizar cuando termines el entreno y se guarden tus cambios.'
          : applying ? 'Comprobando la actualización…'
          : ready ? 'Lista para instalar. No se recarga sola.'
          : 'Esperando confirmar que no haya un entreno en curso.'}
      </p>
      {!held && ready && !applying && <button className="link" type="button" onClick={() => void apply()}>Actualizar ahora</button>}
    </section>
  )
}
