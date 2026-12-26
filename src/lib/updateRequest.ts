/** Manual discovery requests go through the same safe update gate as the banner. */
export type UpdateCheck = 'available' | 'current' | 'unavailable'
export const UPDATE_CHECK_EVENT = 'entreno:check-update'
export type UpdateCheckDetail = { complete: (result: UpdateCheck) => void }

export function requestUpdateCheck(): Promise<UpdateCheck> {
  return new Promise(resolve => {
    const timeout = window.setTimeout(() => resolve('unavailable'), 15_000)
    const complete = (result: UpdateCheck) => {
      window.clearTimeout(timeout)
      resolve(result)
    }
    window.dispatchEvent(new CustomEvent<UpdateCheckDetail>(UPDATE_CHECK_EVENT, { detail: { complete } }))
  })
}

export function exactAppScope(base: string, origin: string): string {
  return new URL(base, origin).href
}

/** Limit destructive fallback to the exact Workbox default cache names for this app. */
export function ownWorkboxCaches(keys: readonly string[], scope: string): string[] {
  return keys.filter(key => key === 'workbox-precache-v2-' + scope || key === 'workbox-runtime-' + scope)
}
