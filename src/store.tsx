import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from './lib/supabase'
import { ensureGoblet, seedIfEmpty } from './lib/seed'
import { EXTRA_CORE_SEEDS } from './lib/addSessionExercise'
import { missingBarForearm } from './lib/barForearm'
import { missingApexForearm } from './lib/apexForearm'
import { GOBLET_SQUAT_NAME } from './lib/exerciseNames'
import type { Exercise, RoutineDay, RoutineItem } from './types'

export interface Settings {
  mesocycle_start: string | null
  rest_seconds: number
  week_offset: number
}

interface Data {
  account: string
  exercises: Exercise[]
  days: RoutineDay[]
  items: RoutineItem[]
  settings: Settings
  reload: () => Promise<void>
}

const Ctx = createContext<Data | null>(null)

export function useData(): Data {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData fuera de DataProvider')
  return v
}

export function DataProvider({ children, account }: { children: ReactNode; account: string }) {
  const [state, setState] = useState<Omit<Data, 'reload' | 'account'> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mounted = useRef(false)
  const busy = useRef<Promise<void> | null>(null)
  const failed = useRef(false)
  const ownerStillCurrent = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession()
    return !error && data.session?.user.id === account
  }, [account])

  const reload = useCallback(() => {
    if (busy.current) return busy.current
    setError(null)
    const work = (async () => {
      try {
        if (!await ownerStillCurrent()) throw new Error('La cuenta cambió. Vuelve a abrir Entreno.')
        await seedIfEmpty(account)
        const [ex, d, it, st] = await Promise.all([
          supabase.from('exercises').select('*').eq('user_id', account).order('name'),
          supabase.from('routine_days').select('*').eq('user_id', account).order('weekday'),
          supabase.from('routine_items').select('*').eq('user_id', account).order('position'),
          supabase.from('settings').select('*').eq('user_id', account).maybeSingle(),
        ])
        for (const r of [ex, d, it, st]) if (r.error) throw r.error
        if (!mounted.current) return
        if (!await ownerStillCurrent()) throw new Error('La cuenta cambió. Vuelve a abrir Entreno.')
        const exercises = ex.data as Exercise[]
        if (!exercises.some(e => e.name === GOBLET_SQUAT_NAME)) {
          const added = await ensureGoblet(account)
          if (added) exercises.push(added as Exercise)
          else {
            const { data: existing } = await supabase.from('exercises').select('*').eq('user_id', account).eq('name', GOBLET_SQUAT_NAME).maybeSingle()
            if (existing) exercises.push(existing as Exercise)
          }
        }
        const missing = [...missingApexForearm(exercises), ...missingBarForearm(exercises)]
        if (missing.length && await ownerStillCurrent()) {
          const { data: added, error: addError } = await supabase.from('exercises').upsert(missing.map(row=>({...row, user_id:account})), {
            onConflict: 'user_id,name', ignoreDuplicates: true,
          }).select('*')
          if (!addError) exercises.push(...(added as Exercise[] ?? []))
          // Optional additions must never prevent an existing account from loading.
        }
        if (!mounted.current) return
        if (!await ownerStillCurrent()) throw new Error('La cuenta cambió. Vuelve a abrir Entreno.')
        await Promise.all(EXTRA_CORE_SEEDS.filter(seed=>!exercises.some(e=>e.name===seed.name)).map(async seed=>{
          const { data: created } = await supabase.from('exercises').upsert({
            ...seed, user_id:account, available:true, muscles_secondary:[],
          }, { onConflict:'user_id,name', ignoreDuplicates:true }).select('*').maybeSingle()
          if (created) exercises.push(created as Exercise)
          else {
            const { data: existing } = await supabase.from('exercises').select('*').eq('user_id', account).eq('name',seed.name).maybeSingle()
            if (existing) exercises.push(existing as Exercise)
          }
        }))
        if (!mounted.current) return
        if (!await ownerStillCurrent()) throw new Error('La cuenta cambió. Vuelve a abrir Entreno.')
        failed.current = false
        setError(null)
        setState({
          exercises,
          days: d.data as RoutineDay[],
          items: it.data as RoutineItem[],
          settings: (st.data as Settings | null) ?? { mesocycle_start: null, rest_seconds: 120, week_offset: 0 },
        })
      } catch (e) {
        if (!mounted.current) return
        failed.current = true
        setError(e instanceof Error ? e.message : 'Comprueba la conexión e inténtalo de nuevo.')
      }
    })().finally(() => { if (busy.current === work) busy.current = null })
    busy.current = work
    return work
  }, [account, ownerStillCurrent])

  useEffect(() => {
    mounted.current = true
    void reload()
    const recover = () => { if (failed.current) void reload() }
    window.addEventListener('online', recover)
    return () => { mounted.current = false; window.removeEventListener('online', recover) }
  }, [reload])

  const warning = error ? <div className={state ? 'screen' : 'center'}>
    <p className="err" role="alert">No se pudieron cargar o actualizar los datos: {error}</p>
    <button type="button" className="ghost" onClick={()=>void reload()}>Reintentar</button>
  </div> : null
  if (!state) return warning ?? <div className="center"><p role="status">Cargando…</p></div>
  return <Ctx.Provider value={{ ...state, reload, account }}>{warning}{children}</Ctx.Provider>
}
