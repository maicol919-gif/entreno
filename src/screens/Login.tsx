import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in')
  const [msg, setMsg] = useState<{ text:string; error:boolean } | null>(null)
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setMsg(null)
    try {
      if (mode === 'in') {
        const {error} = await supabase.auth.signInWithPassword({ email, password })
        if (error) setMsg({text:'No se pudo iniciar sesión. Revisa el correo, la contraseña y tu conexión.', error:true})
      } else if (mode === 'up') {
        const result = await supabase.auth.signUp({ email, password })
        if (result.error) {
          setMsg({text:'No se pudo completar el registro. Comprueba los datos y vuelve a intentarlo.', error:true})
        } else if (!result.data.session) {
          // Keep the result neutral when email-confirmation rules hide whether
          // this address was registered before.
          setMsg({text:'Revisa tu correo y el correo no deseado. Si el registro es posible, recibirás instrucciones para confirmar tu cuenta.', error:false})
        }
      } else {
        const {error} = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` })
        setMsg(error
          ? {text:'No se pudo enviar la solicitud. Comprueba tu conexión e inténtalo más tarde.',error:true}
          : {text:'Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña. Revisa también el correo no deseado.',error:false})
      }
    } catch {
      setMsg({text:'No se pudo completar la solicitud. Comprueba tu conexión e inténtalo de nuevo.',error:true})
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <div className="center" role="main">
      <div className="login-layout">
        <section className="login-intro">
          <span className="brand-glyph" aria-hidden="true">E</span>
          <p className="eyebrow">FUERZA · DÍA A DÍA</p>
          <h1>Tu progreso<br />se construye aquí.</h1>
          <p className="login-lead">Entrena con intención. Guarda cada sesión. Vuelve más fuerte.</p>
          <div className="login-points"><span><i /> Tu historial, siempre contigo</span><span><i /> Tu ritmo, tus datos</span></div>
        </section>
        <form className="card login" onSubmit={submit}>
          <div className="login-form-head"><span className="eyebrow">ESPACIO PERSONAL</span><h2>{mode === 'reset' ? 'Recupera el acceso' : mode === 'up' ? 'Crea tu cuenta' : 'Inicia sesión'}</h2><p className="muted">{mode === 'reset' ? 'Te enviaremos un enlace de recuperación a tu correo.' : mode === 'up' ? 'Crea tu espacio personal de entrenamiento.' : 'Continúa donde lo dejaste.'}</p></div>
        <label>
          Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        {mode !== 'reset' && <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={mode === 'up' ? 8 : undefined} required />
        </label>}
        {msg && <p className={msg.error ? 'err' : 'ok'} role={msg.error ? 'alert' : 'status'}>{msg.text}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Un momento…' : mode === 'in' ? 'Entrar' : mode === 'up' ? 'Crear cuenta' : 'Enviar enlace de recuperación'}</button>
        {mode === 'in' && <button type="button" className="link" disabled={busy} onClick={() => { setMsg(null); setMode('reset') }}>Olvidé mi contraseña</button>}
        {mode !== 'in' && <button type="button" className="link" disabled={busy} onClick={() => { setMsg(null); setMode('in') }}>Volver a iniciar sesión</button>}
        {mode === 'in' && <button type="button" className="link" disabled={busy} onClick={() => { setMsg(null); setMode('up') }}>Primera vez: crear cuenta</button>}
        </form>
      </div>
    </div>
  )
}
