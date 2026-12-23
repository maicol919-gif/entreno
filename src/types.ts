export type LoadType = 'total' | 'per_side' | 'per_hand' | 'plates_per_side_plus_bar' | 'assistance' | 'bodyweight'

export interface Exercise {
  id: string
  name: string
  muscle_primary: string
  muscles_secondary: string[]
  equipment: string | null
  load_type: LoadType
  bar_kg: number
  min_increment_kg: number
  rest_seconds: number | null
  rep_min: number
  rep_max: number
  fixed_note: string | null
  available: boolean
  preference?: number
  avoid_in_plans?: boolean
}

export interface RoutineDay {
  id: string
  weekday: number
  name: string
  calendar_weekday?: number | null
  is_active?: boolean
}

export interface RoutineItem {
  id: string
  day_id: string
  exercise_id: string
  position: number
  sets: number
  rep_min: number
  rep_max: number
  rir_target: number
  start_week: number
  note: string | null
  /** null = ejercicio fijo; A/B/C = opción que rota cada 3 ciclos */
  block: 'A' | 'B' | 'C' | null
  /** Optional work added only to this saved session. */
  manuallyAdded?: boolean
  optionalCore?: boolean
}

export interface Session {
  id: string
  date: string
  day_id: string | null
  note: string | null
  soreness: number | null
  status: 'in_progress' | 'done' | 'incomplete'
  source: string
  started_at?: string | null
  workout_plan?: SavedWorkout | null
}

export type SupersetPair = { firstId: string; secondId: string }

export interface SavedWorkout {
  version: 1
  variant: 'A' | 'B'
  trainingBlock?: { index: number; epochCycle?: number; anchors: Record<string,string>; legStage?: number; recovery?: import('./lib/trainingBlock').Recovery }
  items: RoutineItem[]
  maxMinutes: number | null
  /** New plans use an estimate, never a timer cutoff. Older plans can still have maxMinutes. */
  targetMinutes?: number | null
  /** False only for a saved workout below the consistency threshold. */
  countsForCycle?: boolean
  /** Saved so refreshing or resuming never re-rolls the warm-up. */
  preparation?: {
    rotationIndex: number
    general: import('./lib/generalWarmup').GeneralWarmupPlan
    approach?: { itemId: string; plan: import('./lib/strengthApproach').StrengthApproach }
  }
  cardioMinutes: number
  cardioOptional: boolean
  restSeconds: number
  week: number
  skipped?: number
  exerciseSwaps?: { from: string; to: string }[]
  superset?: SupersetPair | null
  guidedCoreEnabled?: boolean
  guidedCore?: import('./lib/guidedCore').GuidedCoreLog
  curl37ExerciseId?: string
  special?: 'smith'
  freeStyle?: import('./lib/freeWorkout').FreeStyle
  freeSteps?: import('./lib/freeWorkout').FreeStep[]
  freeEndedElapsed?: number
}

export interface SetRow {
  id: string
  session_id: string
  exercise_id: string
  set_number: number
  reps: number | null
  load_kg: number | null
  rir: number | null
  is_warmup: boolean
  done: boolean
}

export interface PastSet {
  reps: number | null
  load_kg: number | null
  rir: number | null
  set_number: number
}

export interface PastSession {
  uncomfortable?: boolean
  discomfort_reason?: string | null
  method?: "3/7"
  session_id: string
  date: string
  sets: PastSet[]
  note: string
  note_type?: string
}
