import { useEffect, useState } from 'react'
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
  const [notificationTarget, setNotificationTarget] = useState<HTMLDivElement | null>(null)
  const [tab, setTab] = useState<Tab>('today')
  const [todayRequest,setTodayRequest]=useState(0)
  function selectTab(next:Tab){if(next==='today')setTodayRequest(value=>value+1);setTab(next)}
  const [evolutionView, setEvolutionView] = useState<EvolutionView>('progress')

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setAuth(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setAuth(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const midnight=useMidnightClose(recovering ? null : auth?.user.id ?? null)

  if (auth === undefined) return <div className="center"><p>Cargando…</p></div>
  if (!auth) return (
    <>
      <Login />
      <UpdateBanner />
    </>
  )
  if (recovering) return <PasswordRecovery onDone={() => setRecovering(false)} />

  let showRadarReminder = false
  if (tab === 'today') {
    try { showRadarReminder = reminderDue(parseRadar(localStorage.getItem('entreno.physical-radar.v1:' + auth.user.id)).remind, radarDateAfter(new Date(), 0)) }
    catch { /* Do not interrupt a workout if browser storage is unavailable. */ }
  }

  return (
    <DataProvider>
      <RestProvider>
      <RestBar />
      <main>
        <header className="app-header">
          <a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); selectTab('today') }} aria-label="Entreno, ir a Hoy">
            <span className="brand-glyph" aria-hidden="true">E</span>
            <span>ENTRENO<span className="brand-period">.</span><small>FUERZA · PROGRESO</small></span>
          </a>
          {tab === 'today' ? <div className="notification-slot" ref={setNotificationTarget} />
            : <span className="online-chip"><i /> DATOS AL DÍA</span>}
        </header>
        <UpdateBanner key={auth.user.id} account={auth.user.id} />
        {midnight && <MidnightStatus closed={midnight.closed} retry={midnight.retry} />}
        {showRadarReminder && <div className="screen"><button className="ghost" type="button" onClick={() => {setEvolutionView('radar'); setTab('evolution')}}>Revisar marcas del radar</button></div>}
        {tab === 'today' && (midnight ? <Today key={midnight.date} notificationTarget={notificationTarget} returnRequest={todayRequest} /> : <p role="status">Comprobando la sesión activa…</p>)}
        {tab === 'evolution' && <>
          <div className="subtabs" aria-label="Vistas de evolución">
            <button className={evolutionView === 'progress' ? 'active' : ''} onClick={() => setEvolutionView('progress')}>Progreso</button>
            <button className={evolutionView === 'history' ? 'active' : ''} onClick={() => setEvolutionView('history')}>Historial</button>
            <button className={evolutionView === 'library' ? 'active' : ''} onClick={() => setEvolutionView('library')}>Ejercicios</button>
          </div>
          {evolutionView === 'progress' ? <Progress onRadar={() => setEvolutionView('radar')} /> : evolutionView === 'radar' ? <PhysicalRadar key={auth.user.id} account={auth.user.id} onExit={() => setEvolutionView('progress')} /> : evolutionView === 'history' ? <HistoryTab /> : <ExerciseLibrary />}
        </>}
        {tab === 'health' && <Health key={auth.user.id} account={auth.user.id} />}
        {tab === 'settings' && <SettingsTab />}
      </main>
      <nav className="tabs">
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
