import { TREADMILL_DURATION_OPTIONS as PERSONAL_DURATION_OPTIONS } from './cardioDuration'
import type { LegsFeel, Level, Segment } from './treadmill'

export { TREADMILL_DURATION_OPTIONS as PERSONAL_DURATION_OPTIONS } from './cardioDuration'

/** Continuous walking, with different slopes on purpose. The clock sees these exact same rows. */
export function personalProtocolFor(minutes: number, effort: Level | boolean = 'dura', feel: LegsFeel | null = 'frescas'): Segment[] {
  if (!Number.isFinite(minutes) || minutes < 10 || minutes > 45) return []
  const total = Math.floor(minutes)
  const level = effort === true || feel === 'cargadas' ? 'suave' : effort === false ? 'dura' : effort
  const peak = level === 'suave' ? (feel === 'cargadas' ? 1 : 2)
    : level === 'media' ? (feel === 'frescas' ? 8 : 6)
    : feel === 'frescas' ? 12 : 10
  const steady = level === 'suave' ? peak : peak - 2
  const warm = total < 15 ? 2 : total < 25 ? 3 : 4
  const build = total < 15 ? 2 : total < 30 ? 3 : 4
  const down = total < 15 ? 1 : total < 30 ? 2 : 3
  const cool = total < 15 ? 1 : total < 30 ? 2 : 3
  const work = total - warm - build - down - cool
  const peakTime = level === 'suave' ? 0 : Math.min(level === 'dura' ? 5 : 4, Math.floor(work / 3))
  const repeat = peakTime > 0 ? Math.floor((work - peakTime) / 2) : 0
  const activeSpeed = feel === 'cargadas' ? 3.8 : 4
  const activeKind = level === 'suave' ? 'rec' : 'fast'
  const blocks: Array<[string, number, number, number, Segment['kind']]> = [
    ['Calentamiento', warm, 3.5, 0, 'warm'],
    ['Subida gradual', build, activeSpeed, Math.floor(steady / 2), 'warm'],
    [level === 'suave' ? 'Caminata cómoda' : 'Caminata sostenida', work - peakTime - repeat, activeSpeed, steady, activeKind],
    ['Pico de pendiente', peakTime, activeSpeed, peak, 'fast'],
    ['Vuelta al ritmo sostenido', repeat, activeSpeed, steady, activeKind],
    ['Bajada', down, 3.8, Math.floor(steady / 2), 'rec'],
    ['Enfriamiento', cool, 3.5, 0, 'cool'],
  ]
  return blocks.filter(([,duration])=>duration>0).map(([label,duration,speed,incline,kind])=>({label,sec:duration*60,speed,incline,kind}))
}

/** La recomendación nunca es un techo. El tiempo restante informa, pero no altera una elección. */
export function recommendedWalkMinutes(planned: number | null | undefined, remaining: number | null, choice: number | null) {
  const suggested = Number.isFinite(planned) && (planned ?? 0) > 0 ? planned! : 30
  const recommended = PERSONAL_DURATION_OPTIONS.reduce<number>((best,value) => Math.abs(value-suggested)<Math.abs(best-suggested) ? value : best, 10)
  return {
    recommended,
    selected: PERSONAL_DURATION_OPTIONS.find(value=>value===choice) ?? recommended,
    suggestedRemaining: remaining == null ? null : Math.max(0, Math.floor(remaining)),
  }
}
