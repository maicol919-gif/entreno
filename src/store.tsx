import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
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

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<Data, 'reload'> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      await seedIfEmpty()
      const [ex, d, it, st] = await Promise.all([
        supabase.from('exercises').select('*').order('name'),
        supabase.from('routine_days').select('*').order('weekday'),
        supabase.from('routine_items').select('*').order('position'),
        supabase.from('settings').select('*').maybeSingle(),
      ])
      for (const r of [ex, d, it, st]) if (r.error) throw r.error
      const exercises = ex.data as Exercise[]
      if (!exercises.some(e => e.name === GOBLET_SQUAT_NAME)) {
        const added = await ensureGoblet()
        if (added) exercises.push(added as Exercise)
        else {
          // A second tab may have inserted the same variant after our catalog read.
          const { data: existing } = await supabase.from('exercises').select('*').eq('name', GOBLET_SQUAT_NAME).maybeSingle()
          if (existing) exercises.push(existing as Exercise)
        }
      }
      const missing = [...missingApexForearm(exercises), ...missingBarForearm(exercises)]
      if (missing.length) {
        const { data: added, error: addError } = await supabase.from('exercises').upsert(missing, {
          onConflict: 'user_id,name', ignoreDuplicates: true,
        }).select('*')
        if (!addError) exercises.push(...(added as Exercise[] ?? []))
        // Optional additions must never prevent an existing account from loading.
      }
      await Promise.all(EXTRA_CORE_SEEDS.filter(seed=>!exercises.some(e=>e.name===seed.name)).map(async seed=>{
        const { data: created } = await supabase.from('exercises').insert({
          ...seed, available:true, muscles_secondary:[],
        }).select('*').maybeSingle()
        if (created) exercises.push(created as Exercise)
        else {
          const { data: existing } = await supabase.from('exercises').select('*').eq('name',seed.name).maybeSingle()
          if (existing) exercises.push(existing as Exercise)
        }
      }))
      setState({
        exercises,
        days: d.data as RoutineDay[],
        items: it.data as RoutineItem[],
        settings: (st.data as Settings | null) ?? { mesocycle_start: null, rest_seconds: 120, week_offset: 0 },
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  if (error) return <div className="center"><p className="err">No se pudieron cargar los datos: {error}</p></div>
  if (!state) return <div className="center"><p>Cargando…</p></div>
  return <Ctx.Provider value={{ ...state, reload }}>{children}</Ctx.Provider>
}
