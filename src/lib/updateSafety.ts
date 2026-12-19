import { useLayoutEffect, useSyncExternalStore } from 'react'

let holds = 0
let revision = 0
const listeners = new Set<() => void>()
function notify() { for (const listener of listeners) listener() }
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const workoutUpdateHeld = () => holds > 0
export const workoutUpdateRevision = () => revision

// Retain the hold even if the workout screen unmounts while its request is pending.
export function holdWorkoutUpdate() {
  let released = false
  holds++
  revision++
  notify()
  return () => {
    if (released) return
    released = true
    holds--
    revision++
    notify()
  }
}
export function useWorkoutUpdateHold(hold: boolean) {
  useLayoutEffect(() => hold ? holdWorkoutUpdate() : undefined, [hold])
}
export function useWorkoutUpdateHeld() {
  return useSyncExternalStore(subscribe, workoutUpdateHeld, () => false)
}

export function unchangedAndIdle(since: number, pending: boolean): boolean {
  return !pending && !workoutUpdateHeld() && since === workoutUpdateRevision()
}
