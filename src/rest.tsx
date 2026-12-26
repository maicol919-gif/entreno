import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { recoverRestEnd, restRemaining } from './lib/restClock'

const KEY = 'entreno.rest.endsAt'
const KIND_KEY = 'entreno.rest.kind'
type RestKind = 'set' | 'side' | 'method'

interface RestCtx {
  /** segundos restantes (0 = sin descanso activo) */
  remaining: number
  finished: boolean
  kind: RestKind
  start: (seconds: number, kind?: RestKind) => void
  add: (seconds: number) => void
  clear: () => void
}

const Ctx = createContext<RestCtx | null>(null)

export function useRest(): RestCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error('useRest fuera de RestProvider')
  return v
}

function readEnd(key: string | null): number | null {
  if (!key) return null
  try {
    return recoverRestEnd(localStorage.getItem(key), Date.now())
  } catch {
    return null
  }
}

function writeEnd(key: string | null, v: number | null) {
  if (!key) return
  try {
    if (v == null) localStorage.removeItem(key)
    else localStorage.setItem(key, String(v))
  } catch {
    /* sin almacenamiento: el contador sigue funcionando en memoria */
  }
}

export function beep() {
  try {
    if (localStorage.getItem('entreno.sound.enabled') === 'false') return
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.value = 0.15
      o.connect(g)
      g.connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.25)
      o.stop(ctx.currentTime + i * 0.25 + 0.15)
      if (i===2) o.onended=()=>{void ctx.close().catch(()=>{})}
    }
  } catch {
    /* el navegador puede bloquear el audio: la vibración y el aviso visual bastan */
  }
}

/** El descanso se guarda como hora de fin: no se pierde al cambiar de pantalla, recargar o bloquear el celular. */
export function RestProvider({ children, practice = false, account }: { children: ReactNode; practice?: boolean; account?: string }) {
  // A legacy device-wide timer has no known owner and is deliberately never
  // assigned to a different person. Account-keyed DataProvider remounts here.
  const key = !practice && account ? KEY + ':' + account : null
  const kindKey = !practice && account ? KIND_KEY + ':' + account : null
  const [endsAt, setEndsAt] = useState<number | null>(() => readEnd(key))
  const [kind, setKind] = useState<RestKind>(() => {
    try { const saved = kindKey && readEnd(key) ? localStorage.getItem(kindKey) : null; return saved === 'side' || saved === 'method' ? saved : 'set' }
    catch { return 'set' }
  })
  const [now, setNow] = useState(() => Date.now())
  const [finished, setFinished] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)
  const alerted = useRef(false)

  useEffect(() => {
    const sync = () => {
      setVisible(!document.hidden)
      setNow(Date.now())
    }
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', sync)
    window.addEventListener('focus', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('focus', sync)
    }
  }, [practice])

  useEffect(() => {
    if (endsAt == null || !visible || finished) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [endsAt, visible, finished])

  const remaining = restRemaining(endsAt, now)

  useEffect(() => {
    if (endsAt != null && remaining === 0 && visible && !document.hidden && !alerted.current) {
      alerted.current = true
      if (recoverRestEnd(String(endsAt), Date.now()) == null) {
        if (!practice) writeEnd(key, null)
        setEndsAt(null)
        return
      }
      if (!practice) { navigator.vibrate?.([300, 150, 300, 150, 300]); beep() }
      setFinished(true)
      if (!practice) writeEnd(key, null)
      const t = window.setTimeout(() => {
        setFinished(false)
        setEndsAt(null)
      }, 8000)
      return () => window.clearTimeout(t)
    }
  }, [endsAt, remaining, visible, practice, key])

  const start = useCallback((seconds: number, nextKind: RestKind = 'set') => {
    setKind(nextKind)
    const end = Date.now() + seconds * 1000
    alerted.current = false
    setFinished(false)
    setNow(Date.now())
    setEndsAt(end)
    if (!practice) {
      writeEnd(key, end)
      try { kindKey && localStorage.setItem(kindKey, nextKind) } catch { /* el contador sigue en memoria */ }
    }
  }, [practice, key, kindKey])

  const add = useCallback((seconds: number) => {
    setEndsAt((cur) => {
      if (cur == null) return cur
      const next = Math.max(Date.now() + 1000, cur + seconds * 1000)
      if (!practice) writeEnd(key, next)
      return next
    })
  }, [practice, key])

  const clear = useCallback(() => {
    alerted.current = true
    setFinished(false)
    setEndsAt(null)
    if (!practice) writeEnd(key, null)
  }, [practice, key])

  return <Ctx.Provider value={{ remaining, finished, kind, start, add, clear }}>{children}</Ctx.Provider>
}

export function RestBar() {
  const { remaining, finished, kind, start, add, clear } = useRest()
  if (remaining === 0 && !finished) return null
  const mm = Math.floor(remaining / 60)
  const ss = String(remaining % 60).padStart(2, '0')
  return createPortal((
    <div className={`restbar ${finished ? 'done' : ''}`} role="timer" aria-live="off">
      {finished ? (
        <>
          <div className="restbar-finished" role="status"><span>{kind === 'side' ? 'CAMBIO DE LADO' : 'DESCANSO'}</span><strong>{kind === 'side' ? 'Ya puedes hacer el otro lado' : kind === 'set' ? '¿Listo para la siguiente serie?' : '¡Listo para la siguiente serie!'}</strong></div>
          <div className="restbar-actions">{kind === 'set' && <button onClick={() => start(30)} aria-label="+30 s, descansar 30 segundos más">+30 s</button>}<button className="restbar-primary" onClick={clear}>OK</button></div>
        </>
      ) : (
        <>
          <div className="restbar-readout"><span>{kind === 'side' ? 'CAMBIO DE LADO' : 'DESCANSO'}</span><strong className="clock">{mm}:{ss}</strong></div>
          <div className="restbar-actions">
            <button onClick={() => add(-30)} aria-label="−30, restar 30 segundos">−30</button>
            <button onClick={() => add(30)} aria-label="+30, sumar 30 segundos">+30</button>
            <button className="restbar-primary" onClick={clear}>Saltar</button>
          </div>
        </>
      )}
    </div>
  ), document.body)
}

/** Manual countdown uses the same durable clock and never creates working sets. */
export function ManualRestControl({seconds}:{seconds:number}) {
  const {remaining,finished,kind,start}=useRest()
  const active=remaining>0
  const protectedRest=(active || finished) && kind!=='set'
  const duration=Number.isFinite(seconds)&&seconds>0 ? Math.round(seconds) : 120
  const label=duration%60===0 ? `${duration/60} min` : `${duration} s`
  return <section className="card manual-rest-control" aria-label="Descanso manual">
    <h3>Descanso</h3>
    <p className="muted">{protectedRest ? 'El reloj del cambio de lado o método sigue activo.' : active ? 'El reloj sigue contando al cambiar de ejercicio.' : 'Inicia el reloj sin registrar ninguna serie.'}</p>
    <button type="button" className="ghost" disabled={protectedRest} onClick={()=>start(duration)}>{active?'Reiniciar descanso':'Iniciar descanso'} · {label}</button>
  </section>
}
