// Private beta: local fixtures only. No request in this adapter reaches a server.
const key = 'entreno.ios-beta.db.v1'
export const demoOrigin = 'https://entreno-qa.invalid'
export const demoUserId = '48000000-0000-4000-8000-000000000001'
const keyAuth = 'entreno.ios-beta.auth.v1'
const expiry = 2070000000
const user = { id: demoUserId, email: 'beta@example.invalid', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
export function seedDemoAuth() {
  const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + btoa(JSON.stringify({ sub: demoUserId, exp: expiry })) + '.local'
  localStorage.setItem(keyAuth, JSON.stringify({ access_token: jwt, refresh_token: 'local', expires_at: expiry, token_type: 'bearer', user }))
}
export const demoAuthOptions = { storageKey: keyAuth, autoRefreshToken: false, detectSessionInUrl: false }

type Row = Record<string, unknown>
type Db = Record<string, Row[]>
const allowed = new Set(['body_weight', 'cardio_logs', 'exercises', 'gym_photos', 'routine_days', 'routine_items', 'session_exercise_notes', 'sessions', 'sets', 'settings'])
function cmp(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''))
}
function val(row: Row, field: string): unknown {
  if(field === 'sets.done') return (row.sets as Row[] | undefined)?.some(r => r.done === true) ?? false
  if(field === 'workout_plan->>freeStyle') return (row.workout_plan as Row | null)?.freeStyle ?? null
  return row[field]
}
function matches(row: Row, field: string, filter: string): boolean {
  const first = filter.indexOf('.')
  const op = filter.slice(0, first), arg = filter.slice(first + 1), value = val(row, field)
  if (op === 'eq') return String(value) === arg
  if (op === 'neq') return String(value) !== arg
  if (op === 'not' && arg === 'is.null') return value != null
  if (op === 'is' && arg === 'null') return value == null
  if (op === 'in') return arg.slice(1, -1).split(',').some(v => v.replace(/^"|"$/g, '') === String(value))
  if (op === 'gt') return cmp(value, arg) > 0
  if (op === 'gte') return cmp(value, arg) >= 0
  if (op === 'lt') return cmp(value, arg) < 0
  if (op === 'lte') return cmp(value, arg) <= 0
  return false
}
function ans(value: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(value === undefined ? null : JSON.stringify(value), { status, headers: { 'content-type': 'application/json', ...headers } })
}
function makeRow(table: string, fields: Row): Row {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  const id = [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-')
  const common = { id, user_id: demoUserId, ...fields }
  if(table === 'exercises') return { available: true, rest_seconds: null, ...common }
  if(table === 'settings') return { rest_seconds: 30, week_offset: 0, ...common }
  if(table === 'sessions') return { source: 'app', status: 'in_progress', started_at: new Date().toISOString(), ended_at: null, ...common }
  if(table === 'sets') return { done: false, is_warmup: false, rir: null, load_kg: null, ...common }
  return common
}

export const demoFetch: typeof fetch = async (input, init) => {
  const req = new Request(input, init)
  const url = new URL(req.url)
  if (url.origin !== demoOrigin) return ans({ message: 'La beta no se conecta a servicios externos.' }, 403)
  if (url.pathname === '/auth/v1/user') return ans(user)
  if (url.pathname === '/auth/v1/logout') return ans(undefined, 204)
  const prefix = '/rest/v1/'
  if (!url.pathname.startsWith(prefix)) return ans({ message: 'No disponible en la beta privada.' }, 404)
  const table = url.pathname.slice(prefix.length), method = req.method, query = url.searchParams
  if (!allowed.has(table) && table !== 'rpc/start_curl37') return ans({ message: 'No disponible en la beta privada.' }, 404)
  // Await body before storage read so concurrent writes observe the latest snapshot.
  const body: Row | Row[] = method === 'POST' || method === 'PATCH' ? await req.json() as Row | Row[] : {}
  const db = JSON.parse(localStorage.getItem(key) ?? '{}') as Db
  if (table === 'rpc/start_curl37' && !Array.isArray(body)) {
    const session = db.sessions?.find(s => s.id === body.p_session && s.status === 'in_progress')
    const exercise = db.exercises?.find(e => e.id === body.p_exercise && e.name === 'Curl de pie polea a dos manos')
    const old = db.sets ?? []
    const same = (s: Row) => s.session_id === body.p_session && s.exercise_id === body.p_exercise
    if (!session || !exercise || old.some(s => same(s) && s.done)) return ans({ message: 'No se pudo iniciar el 3/7.' }, 400)
    const plan = session.workout_plan as { curl37ExerciseId?: string; items?: Row[] } | null
    const planRow = plan?.items?.find(i => i.exercise_id === exercise.id)
    if (!plan || !planRow) return ans({ message: 'Ejercicio fuera del plan.' }, 400)
    plan.curl37ExerciseId = exercise.id as string
    planRow.sets = 10
    const created = [3,4,5,6,7,3,4,5,6,7].map((reps,i) => makeRow('sets', {session_id: session.id, exercise_id: exercise.id, reps, set_number:i+1}))
    db.sets = [...old.filter(s => !same(s)), ...created]
    localStorage.setItem(key, JSON.stringify(db))
    return ans(created)
  }
  const rows = db[table] ??= []
  const select = query.get('select') ?? ''
  const filters = [...query].filter(([k]) => !['select','order','limit','offset','on_conflict'].includes(k))
  const project = (r: Row): Row => table === 'sessions' ? {...r,sets:(db.sets ?? []).filter(s => s.session_id === r.id)}
    : select.includes('sessions') ? {...r,sessions:(db.sessions ?? []).find(s => s.id === r.session_id) ?? null} : r
  let selected = rows.filter(r => filters.every(([k,f]) => matches(project(r),k,f)))
  if (select.includes('sets!inner')) selected = selected.filter(r => (project(r).sets as Row[]).length)
  if (method === 'POST') {
    const prefer = req.headers.get('prefer') ?? ''
    selected = (Array.isArray(body) ? body : [body]).map(fields => {
      const implicit = table === 'settings' ? 'user_id' : table === 'session_exercise_notes' ? 'session_id,exercise_id' : table === 'body_weight' ? 'date' : ''
      const fieldsKey = (query.get('on_conflict') ?? implicit).split(',').filter(Boolean)
      const row = makeRow(table, fields)
      const existing = prefer.includes('resolution=merge-duplicates') && fieldsKey.length > 0 && rows.find(old => fieldsKey.every(k => old[k] === row[k]))
      if (existing) { Object.assign(existing, fields); return existing }
      rows.push(row)
      return row
    })
  } else if (method === 'PATCH' && !Array.isArray(body)) {
    for (const row of selected) Object.assign(row, body)
  } else if (method === 'DELETE') {
    db[table] = rows.filter(row => !selected.includes(row))
  }
  if (['POST', 'PATCH', 'DELETE'].includes(method)) localStorage.setItem(key, JSON.stringify(db))
  const order = query.get('order')?.split(',') ?? []
  selected.sort((a,b) => {
    for(const o of order) {
      const [field,dir] = o.split('.')
      const diff = cmp(a[field], b[field])
      if(diff) return (dir === 'desc' ? -1 : 1) * diff
    }
    return 0
  })
  const total = selected.length, offset = Number(query.get('offset') ?? '0')
  const limit = Number(query.get('limit') ?? total)
  const values = selected.slice(offset, offset + limit).map(project)
  const single = (req.headers.get('accept') ?? '').includes('application/vnd.pgrst.object')
  return ans(method === 'HEAD' ? undefined : single ? values[0] ?? null : values, method === 'POST' ? 201 : 200,
    { 'content-range': values.length ? offset + '-' + (offset + values.length - 1) + '/' + total : '*/' + total })
}
