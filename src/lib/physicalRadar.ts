export const RADAR_AREAS = [
  ['pull', 'Tirón'], ['legs', 'Piernas'], ['push', 'Empuje'],
  ['cardio', 'Cardio'], ['power', 'Potencia'], ['grip', 'Agarre'],
] as const
export type Area = typeof RADAR_AREAS[number][0]
export const RADAR_UNITS = ['kg', 'reps', 's', 'min', 'm', 'cm', 'km'] as const
type Unit = typeof RADAR_UNITS[number]
type Direction = 'more' | 'less'
export interface RadarMark {
  area: Area; test: string; value: number; unit: Unit; direction: Direction; date: string; id: string
}
export const RADAR_REMINDER_WEEKS = [2, 4, 6, 8] as const
export type RadarReminderWeeks = typeof RADAR_REMINDER_WEEKS[number]
export const isRadarReminderWeeks = (value: unknown): value is RadarReminderWeeks =>
  RADAR_REMINDER_WEEKS.some(weeks => weeks === value)
export interface RadarState { marks: RadarMark[]; remind: string | null; intervalWeeks: RadarReminderWeeks }
export const emptyRadar = (): RadarState => ({ marks: [], remind: null, intervalWeeks: 4 })
const datePattern = /^\d{4}-\d{2}-\d{2}$/
function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !datePattern.test(value)) return false
  const d = new Date(value + 'T12:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value
}
export function validMark(m: unknown): m is RadarMark {
  if (!m || typeof m !== 'object') return false
  const x = m as Partial<RadarMark>
  return RADAR_AREAS.some(([area]) => area === x.area)
    && typeof x.test === 'string' && x.test.trim().length > 0 && x.test.length <= 70
    && typeof x.value === 'number' && Number.isFinite(x.value) && x.value > 0 && x.value <= 1000000
    && RADAR_UNITS.some(unit => unit === x.unit) && (x.direction === 'more' || x.direction === 'less')
    && validDate(x.date) && typeof x.id === 'string' && x.id.length > 0
}
export function parseRadar(raw: string | null): RadarState {
  if (!raw) return emptyRadar()
  const data = JSON.parse(raw) as Partial<RadarState> | null
  if (!data || !Array.isArray(data.marks) || !data.marks.every(validMark)
    || !(data.remind === null || validDate(data.remind))) throw new Error('Invalid radar data')
  const intervalWeeks = data.intervalWeeks === undefined ? 4 : data.intervalWeeks
  if (!isRadarReminderWeeks(intervalWeeks)) throw new Error('Invalid radar interval')
  return { marks: data.marks, remind: data.remind, intervalWeeks }
}

export function updateRadarReminder(state: RadarState, today: Date, action: 'regular' | 'snooze' | 'remove'): RadarState {
  return { ...state, remind: action === 'remove' ? null : radarDateAfter(today, action === 'snooze' ? 7 : state.intervalWeeks * 7) }
}
export function reminderDue(at: string | null, today: string): boolean {
  return at !== null && at <= today
}
export function radarDateAfter(now: Date, days: number) {
  const d = new Date(now.getTime())
  d.setDate(d.getDate() + days)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-')
}
export function radarComparison(marks: RadarMark[], area: Area) {
  // A change of measurement, unit, or direction starts a separate comparison.
  const sorted = marks.filter(m => m.area === area).slice().reverse().sort((a, b) => b.date.localeCompare(a.date))
  const latest = sorted[0]
  if (!latest) return null
  const name = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
  const previous = sorted.slice(1).find(m => name(m.test) === name(latest.test) && m.unit === latest.unit && m.direction === latest.direction)
  const change = previous ? (latest.direction === 'less' ? previous.value - latest.value : latest.value - previous.value) / previous.value : null
  return { latest, previous, change, history: sorted }
}
