const WEEK_MS = 7 * 24 * 60 * 60 * 1000
// Lunes de inicio de la primera paleta. Usamos fechas civiles locales y
// aritmética UTC para que adelantar o atrasar la hora no tuerza la semana.
const LAVENDER_MONDAY = Date.UTC(2026, 10, 30)
export const WEEKLY_THEMES = [
  { id: 'lavanda', rgb: '188, 168, 255', highlight: '#dfd2ff' },
  { id: 'azul', rgb: '137, 193, 255', highlight: '#c4e0ff' },
  { id: 'menta', rgb: '132, 224, 181', highlight: '#c5f6db' },
  { id: 'coral', rgb: '255, 158, 158', highlight: '#ffd0ca' },
  { id: 'ambar', rgb: '245, 196, 123', highlight: '#ffe2b7' },
  { id: 'rosa', rgb: '240, 162, 217', highlight: '#ffd1ef' },
] as const

export function weeklyTheme(now: Date) {
  const localDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const week = Math.floor((localDay - LAVENDER_MONDAY) / WEEK_MS)
  return WEEKLY_THEMES[((week % WEEKLY_THEMES.length) + WEEKLY_THEMES.length) % WEEKLY_THEMES.length]
}

export function startWeeklyTheme() {
  const root = document.documentElement
  const apply = () => {
    const theme = weeklyTheme(new Date())
    if (root.dataset.weeklyTheme === theme.id) return
    root.dataset.weeklyTheme = theme.id
    root.style.setProperty('--accent-rgb', theme.rgb)
    root.style.setProperty('--accent-highlight', theme.highlight)
  }
  apply()
  window.setInterval(apply, 30_000)
  window.addEventListener('focus', apply)
  document.addEventListener('visibilitychange', apply)
}
