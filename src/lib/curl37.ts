export const CURL37_EXERCISE = 'Curl de pie polea a dos manos'
export const CURL37_REPS = [3, 4, 5, 6, 7, 3, 4, 5, 6, 7] as const
export const CURL37_MINUTES = 8
export function curl37Pause(setNumber: number): number {
  return setNumber >= 10 || setNumber < 1 ? 0 : setNumber === 5 ? 150 : 15
}
export function curl37Eligible(name: string, remaining: number | null | undefined, ready: boolean, started: boolean): boolean {
  return name === CURL37_EXERCISE && ready && !started && (remaining == null || remaining >= CURL37_MINUTES)
}
export function withCurl37<T extends {items: {exercise_id: string; sets: number}[]}>(plan: T, id: string) {
  return {...plan, curl37ExerciseId:id, items:plan.items.map(i=>i.exercise_id===id?{...i,sets:CURL37_REPS.length}:i)}
}
