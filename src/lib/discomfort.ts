export const causeNames: Record<string, string> = { posicion: 'Posición', agarre: 'Agarre', equipo: 'Equipo', otra: 'Otro' }
export const discomfortSides = ['Izquierda', 'Derecha', 'Ambos lados'] as const
export const discomfortLevels = ['Leve', 'Moderada', 'Fuerte'] as const
export type Discomfort = { cause: string; area: string; side: string; sensation: string; moment: string; level: string; adjustment: string }
export const emptyDiscomfort = (): Discomfort => ({cause: '', area: '', side: '', sensation: '', moment: '', level: '', adjustment: ''})
const PREFIX = 'entreno:discomfort:v1:'
export const hasDiscomfortDetail = (d: Discomfort) => Object.values(d).some(s => s.trim() !== '')
export function encodeDiscomfort(d: Discomfort): string {
  return PREFIX + JSON.stringify(d)
}
export function readDiscomfort(value: string | null): Discomfort {
  const d = emptyDiscomfort()
  if (!value) return d
  if (!value.startsWith(PREFIX)) return { ...d, cause: Object.hasOwn(causeNames, value) ? value : 'otra' }
  try {
    const raw = JSON.parse(value.slice(PREFIX.length))
    for (const k of Object.keys(d) as (keyof Discomfort)[]) if (typeof raw?.[k] === 'string') d[k] = raw[k].trim()
    return d
  } catch { return d }
}
export function discomfortHeadline(d: Discomfort): string {
  const location = [d.area, d.side].filter(Boolean).join(' · ')
  return [location, d.sensation, d.moment, d.level, Object.hasOwn(causeNames,d.cause) ? causeNames[d.cause] : ''].filter(Boolean).join(' · ')
}
