import { describe, expect, it } from 'vitest'
import { strengthApproach } from './strengthApproach'
import { wholeWorkout } from './workoutFlow'

describe('aproximación dentro de fuerza', () => {
  it('mantiene una aproximación simple para un accesorio y dos para un principal exigente', () => {
    expect(strengthApproach({name:'Curl alterno',load_type:'per_hand'}, 10)).toMatchObject({reps:[6], beforeWorkSeconds:120})
    expect(strengthApproach({name:'Prensa de piernas',load_type:'total'}, 8)).toMatchObject({reps:[6,4], betweenSeconds:60, beforeWorkSeconds:120})
    expect(strengthApproach({name:'Press banca',load_type:'total'}, 6)).toMatchObject({reps:[6,4], betweenSeconds:60, beforeWorkSeconds:180})
  })
  it('cuenta la aproximación y sus pausas en fuerza, no en calentamiento ni en series efectivas', () => {
    const rows = [{id:'a',sets:3,group:'strength' as const}]
    const plan = strengthApproach({name:'Prensa',load_type:'total'}, 8)
    const result = wholeWorkout(rows,60,15,120,{warmup:3, approach:{itemId:'a',seconds:plan.estimatedSeconds}})
    const base = wholeWorkout(rows,60,15,120,{warmup:3})
    expect(result.warmup).toBe(3)
    expect(result.strength-base.strength).toBe(4)
    expect(result.sets.a).toBe(3)
    expect(result.totalMin).toBe(result.warmup+result.strength+result.core+result.cardio+result.transition)
    expect(wholeWorkout(rows,60,15,120,{warmup:3, approach:{itemId:'missing',seconds:240}})).toEqual(base)
  })
})
