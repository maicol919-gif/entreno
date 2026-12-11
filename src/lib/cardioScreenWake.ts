type ScreenLock = { readonly released?: boolean; release: () => Promise<void> }
type Visibility = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>

/** The browser may release the screen lock when the tab is hidden. Reacquire on return. */
export function keepCardioScreenAwake(page: Visibility, request: () => Promise<ScreenLock>) {
  let active = true
  let pending = false
  let lock: ScreenLock | undefined
  const release = (current: ScreenLock | undefined) => {
    if (current && !current.released) void current.release().catch(() => undefined)
  }
  const sync = () => {
    if (page.visibilityState !== 'visible') {
      release(lock)
      lock = undefined
      return
    }
    if (!active || pending || (lock && !lock.released)) return
    pending = true
    void request().then(current => {
      if (!active || page.visibilityState !== 'visible') release(current)
      else lock = current
    }).catch(() => undefined).finally(() => { pending = false })
  }
  page.addEventListener('visibilitychange', sync)
  sync()
  return () => {
    active = false
    page.removeEventListener('visibilitychange', sync)
    release(lock)
    lock = undefined
  }
}
