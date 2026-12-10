/** A short transition, not a second inter-set rest. Only explicitly side-by-side movements. */
export function sideChangeSeconds(name: string): number | null {
  const clean = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
  if (/\bunilateral\b|\ba una mano\b|\ba una pierna\b|^pallof press\b|^plancha lateral\b/.test(clean)) return 15
  return null
}
