import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session as AuthSession } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { DataProvider } from './store'
import Login from './screens/Login'
import Today from './screens/Today'
import HistoryTab from './screens/History'
import SettingsTab from './screens/Settings'
import Progress from './screens/Progress'
import Health from './screens/Health'
import PhysicalRadar from './screens/PhysicalRadar'
import { parseRadar, reminderDue, radarDateAfter } from './lib/physicalRadar'
import ExerciseLibrary from './screens/ExerciseLibrary'
import { RestBar, RestProvider, useRest } from './rest'
import { useMidnightClose } from './lib/midnightClose'
import UpdateBanner from './UpdateBanner'
import PasswordRecovery from './screens/PasswordRecovery'
import { setExerciseWriteAccount } from './lib/exerciseWrites'
import ExercisePendingStatus from './screens/ExercisePendingStatus'

type Tab = 'today' | 'evolution' | 'health' | 'settings'
type EvolutionView = 'progress' | 'history' | 'library' | 'radar'

const TABS: [Tab, string, string][] = [
  ['today', 'Hoy', 'home'],
  ['evolution', 'Evolución', 'trend'],
  ['health', 'Salud', 'heart'],
  ['settings', 'Ajustes', 'settings'],
]

function TabIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    trend: <><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 6-7" /><path d="M16 6h4v4" /></>,
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4L17 17.4a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2A1.7 1.7 0 0 0 7.8 17l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2A1.7 1.7 0 0 0 5.4 7l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2v-.2a1.7 1.7 0 1 1 3.4 0v.2A1.7 1.7 0 0 0 17 4.6l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 1.7Z" /></>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function MidnightStatus({closed,retry}:{closed:boolean;retry:boolean}) {
  const {clear} = useRest()
  useEffect(()=>{if(closed)clear()},[closed,clear])
  return retry ? <p className="muted" role="status">No se pudo sincronizar el cierre de medianoche. Se volverá a intentar.</p>
    : closed ? <p className="muted" role="status">Sesión cerrada a medianoche. Lo registrado sigue en el día en que empezaste.</p> : null
}

export default function App() {
  const [auth, setAuth] = useState<AuthSession | null | undefined>(undefined)
  const [recovering, setRecovering] = useState(false)
  const recoveryAccount = useRef<string | null>(null)
  const [authError, setAuthError] = useState(false)
  const [authAttempt, setAuthAttempt] = useState(0)
  const [online, setOnline] = useState(() => navigator.onLine)
  const mainRef = useRef<HTMLElement | null>(null)
  const screenFocus = useRef(false)
  const [notificationTarget, setNotificationTarget] = useState<HTMLDivElement | null>(null)
  const [tab, setTab] = useState<Tab>('today')
  const [todayRequest,setTodayRequest]=useState(0)
  const [evolutionView, setEvolutionView] = useState<EvolutionView>('progress')

  function selectTab(next: Tab) {
    // When the user explicitly selects a screen, make its contents reachable
    // by keyboard and don't retain the scroll position of the previous screen.
    if (next !== tab || next === 'today') screenFocus.current = true
    if (next === 'today') setTodayRequest(value => value + 1)
    setTab(next)
  }
  function selectEvolution(next: EvolutionView) {
    if (next !== evolutionView || tab !== 'evolution') screenFocus.current = true
    setEvolutionView(next)
    setTab('evolution')
  }

  useLayoutEffect(() => {
    if (!screenFocus.current) return
    screenFocus.current = false
    window.scrollTo({ top: 0 })
    mainRef.current?.focus({ preventScroll: true })
  }, [tab, todayRequest, evolutionView])

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])

  useEffect(() => {
    let alive = true
    let receivedAuthEvent = false
    const apply = (session: AuthSession | null, recovery = false) => {
      const account = session?.user.id ?? null
      if (recovery) recoveryAccount.current = account
      else if (recoveryAccount.current !== account) recoveryAccount.current = null
      const isRecovering = account !== null && recoveryAccount.current === account
      setExerciseWriteAccount(isRecovering ? null : account)
      setRecovering(isRecovering)
      setAuth(session)
      setAuthError(false)
    }
    const fail = () => {
      if (!alive || receivedAuthEvent) return
      setExerciseWriteAccount(null)
      setAuthError(true)
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive || event === 'INITIAL_SESSION') return
      // INITIAL_SESSION can be null on a connection failure. The explicit
      // getSession result below distinguishes missing session from error.
      receivedAuthEvent = true
      apply(session, event === 'PASSWORD_RECOVERY')
    })
    const timeout = window.setTimeout(fail, 20000)
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!alive || receivedAuthEvent) return
      if (error) fail()
      else apply(data.session)
    }).catch(fail).finally(() => window.clearTimeout(timeout))
    return () => {
      alive = false
      window.clearTimeout(timeout)
      data.subscription.unsubscribe()
    }
  }, [authAttempt])

  const midnight=useMidnightClose(recovering ? null : auth?.user.id ?? null)

  if (auth === undefined && authError) return <div className="center" role="main"><section className="card login"><h1>No se pudo comprobar el acceso</h1><p role="alert">Comprueba tu conexión. No se han cerrado ni modificado tus entrenamientos.</p><button className="primary" type="button" onClick={() => {setAuthError(false);setAuthAttempt(value=>value+1)}}>Reintentar</button></section></div>
  if (auth === undefined) return <div className="center" role="main"><p role="status">Comprobando acceso…</p></div>
  if (!auth) return (
    <>
      <Login />
      <UpdateBanner />
    </>
  )
  if (recovering) return <PasswordRecovery onDone={() => {
    recoveryAccount.current = null
    setExerciseWriteAccount(auth.user.id)
    setRecovering(false)
  }} />

  let showRadarReminder = false
  if (tab === 'today') {
    try { showRadarReminder = reminderDue(parseRadar(localStorage.getItem('entreno.physical-radar.v1:' + auth.user.id)).remind, radarDateAfter(new Date(), 0)) }
    catch { /* Do not interrupt a workout if browser storage is unavailable. */ }
  }

  return (
    <DataProvider key={auth.user.id} account={auth.user.id}>
      <RestProvider account={auth.user.id}>
      <RestBar />
      <main ref={mainRef} tabIndex={-1}>
        <header className="app-header">
          <a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); selectTab('today') }} title="Ir a Hoy">
            <span className="brand-glyph" aria-hidden="true">E</span>
            <span>ENTRENO<span className="brand-period">.</span><small>FUERZA · PROGRESO</small></span>
          </a>
          {tab === 'today' ? <div className="notification-slot" ref={setNotificationTarget} />
            : <span className={'online-chip' + (online ? '' : ' offline')}><i aria-hidden="true" /> {online ? 'RED DISPONIBLE' : 'SIN CONEXIÓN'}</span>}
        </header>
        {!online && <p className="connection-notice" role="status">Sin conexión. No se puede confirmar la sincronización con el servidor hasta recuperar la red.</p>}
        <UpdateBanner key={auth.user.id} account={auth.user.id} />
        <ExercisePendingStatus />
        {midnight && <MidnightStatus closed={midnight.closed} retry={midnight.retry} />}
        {showRadarReminder && <div className="screen"><button className="ghost" type="button" onClick={() => selectEvolution('radar')}>Revisar marcas del radar</button></div>}
        {tab === 'today' && (midnight ? <Today key={midnight.date} notificationTarget={notificationTarget} returnRequest={todayRequest} /> : <p role="status">Comprobando la sesión activa…</p>)}
        {tab === 'evolution' && <>
          <div className="subtabs" role="group" aria-label="Vistas de evolución">
            <button className={evolutionView === 'progress' ? 'active' : ''} aria-pressed={evolutionView === 'progress'} onClick={() => selectEvolution('progress')}>Progreso</button>
            <button className={evolutionView === 'history' ? 'active' : ''} aria-pressed={evolutionView === 'history'} onClick={() => selectEvolution('history')}>Historial</button>
            <button className={evolutionView === 'library' ? 'active' : ''} aria-pressed={evolutionView === 'library'} onClick={() => selectEvolution('library')}>Ejercicios</button>
          </div>
          {evolutionView === 'progress' ? <Progress onRadar={() => selectEvolution('radar')} /> : evolutionView === 'radar' ? <PhysicalRadar key={auth.user.id} account={auth.user.id} onExit={() => selectEvolution('progress')} /> : evolutionView === 'history' ? <HistoryTab /> : <ExerciseLibrary />}
        </>}
        {tab === 'health' && <Health key={auth.user.id} account={auth.user.id} />}
        {tab === 'settings' && <SettingsTab />}
      </main>
      <nav className="tabs" aria-label="Navegación principal">
        {TABS.map(([k, label, icon]) => (
          <button key={k} className={tab === k ? 'active' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => selectTab(k)}>
            <TabIcon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      </RestProvider>
    </DataProvider>
  )
}
