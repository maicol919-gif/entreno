export const HEALTH_METRICS = [
  { key: 'sleep_analysis', name: 'Sueño', unit: 'h' },
  { key: 'heart_rate', name: 'Pulso medio', unit: 'lpm' },
  { key: 'resting_heart_rate', name: 'Pulso en reposo', unit: 'lpm' },
  { key: 'heart_rate_variability', name: 'Variabilidad cardiaca', unit: 'ms' },
  { key: 'step_count', name: 'Pasos', unit: 'pasos' },
  { key: 'active_energy', name: 'Energía activa', unit: 'kcal' },
] as const

export interface HealthDaily {
  day: string
  metric: string
  source: string
  value: number
  unit: string
  updated_at: string
}
export interface HealthWorkout {
  external_id: string
  name: string
  started_at: string
  finished_at: string
  duration_seconds: number
  source: string
  updated_at: string
}
export interface HealthStatus { linked: boolean; lastSync?: string | null; createdAt?: string }

export function healthDate(date: Date) {
  const part = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  return [part.find(p => p.type === 'year')?.value, part.find(p => p.type === 'month')?.value, part.find(p => p.type === 'day')?.value].join('-')
}

export function formatHealthValue(metric: string, value: number) {
  if (!Number.isFinite(value)) return '—'
  if (metric === 'sleep_analysis') {
    const min = Math.round(value * 60)
    return Math.floor(min / 60) + ' h ' + (min % 60).toString().padStart(2, '0') + ' min'
  }
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(value)
}

// Never sum across sources: a phone and watch may count the same steps or sleep.
export function healthRowsForDay(rows: HealthDaily[], day: string, metric: string) {
  return rows.filter(r => r.day === day && r.metric === metric).sort((a,b) => a.source.localeCompare(b.source))
}

export function autoExportLink(kind: 'healthMetrics' | 'workouts', url: string, key: string, token: string) {
  const params = new URLSearchParams({
    url: url.replace(/\/$/, '') + '/rest/v1/rpc/health_ingest',
    name: kind === 'healthMetrics' ? 'Entreno · Salud' : 'Entreno · Actividad',
    datatype: kind, format: 'json', exportversion: 'v2', period: 'none',
    enabled: 'false', syncinterval: 'hours', syncquantity: '4', notifywhenrun: 'false', notifyonupdate: 'false',
    headers: 'apikey,' + key + ',x-entreno-health-token,' + token,
  })
  // Legacy JWT anon keys also serve as the authorization header; publishable keys do not.
  if (key.startsWith('eyJ')) params.set('headers', params.get('headers') + ',Authorization,Bearer ' + key)
  if (kind === 'healthMetrics') {
    params.set('metrics', 'Step Count,Active Energy,Heart Rate,Resting Heart Rate,Heart Rate Variability,Sleep Analysis')
    params.set('aggregatedata', 'true')
    params.set('interval', 'days')
    params.set('aggregatesleep', 'true')
  } else {
    params.set('includeroutes', 'false')
    params.set('includeworkoutmetadata', 'false')
  }
  return 'com.HealthExport://automation?' + params.toString().replace(/\+/g, '%20')
}

// Remove unrelated fields before manual imports ever leave the browser.
export function selectedHealthPayload(input: unknown) {
  if (!input || typeof input !== 'object' || !('data' in input) || !input.data || typeof input.data !== 'object') throw new Error('Invalid export')
  const data = input.data as Record<string, unknown>
  const names: Set<string> = new Set(HEALTH_METRICS.map(m => m.key))
  names.add('heart_rate_variability_sdnn')
  const pick = (record: unknown, fields: string[]) => {
    if (!record || typeof record !== 'object') return {}
    const source = record as Record<string, unknown>
    return Object.fromEntries(fields.filter(field => ['number','string'].includes(typeof source[field])).map(field => [field,source[field]]))
  }
  const metrics = (Array.isArray(data.metrics) ? data.metrics : []).filter(metric => metric && names.has(metric.name) && Array.isArray(metric.data)).map(metric => ({
    ...pick(metric,['name','units']),
    data: metric.data.map((point: unknown) => pick(point,['date','source','Avg','qty','totalSleep'])),
  }))
  const workouts = (Array.isArray(data.workouts) ? data.workouts : []).map(workout => ({
    ...pick(workout,['id','name','start','end','duration']),
    source: pick(workout?.source,['name']),
  }))
  return { data: { metrics, workouts } }
}

// Query a 48h UTC bracket and then filter by local date, accounting for DST.
export function healthDayBracket(day: string) {
  const start = new Date(day + 'T00:00:00Z')
  return {
    from: new Date(start.getTime() - 12 * 3600000).toISOString(),
    until: new Date(start.getTime() + 36 * 3600000).toISOString(),
  }
}
