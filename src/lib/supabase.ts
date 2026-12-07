import { createClient } from '@supabase/supabase-js'
import { demoAuthOptions, demoFetch, demoOrigin, seedDemoAuth } from './iosDemo'

const isolatedBeta = import.meta.env.MODE === 'ios-probe' && import.meta.env.VITE_ENTRENO_DEMO === '1'

if (isolatedBeta) seedDemoAuth()

export const supabase = isolatedBeta
  ? createClient(demoOrigin, 'local-beta-only', { auth: demoAuthOptions, global: { fetch: demoFetch } })
  : createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_KEY as string)
