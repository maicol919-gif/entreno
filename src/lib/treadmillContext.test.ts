import { describe, it, expect } from 'vitest'
import { adaptGuidedContext, adaptWalk, intervalNextStep, runningCap, walkingCap, walkingContext, walkingLoad } from './treadmillContext'
import { norwegianWalk, WALK_INTERVAL_OPTIONS } from './norwegianWalk'
import { personalProtocolFor, PERSONAL_DURATION_OPTIONS } from './personalWalk'
import { DEFAULT_CONFIG, guidedSegments, totalSeconds, type Level } from './treadmill'

describe('cardio según esfuerzo, piernas y duración', () => {
  const efforts = ['suave', 'media', 'dura'] as const
  const legs = ['frescas', 'normales', 'cargadas'] as const
  const workload = (steps: ReturnType<typeof adaptWalk>) => steps.reduce((sum,s) => sum+s.sec*s.speed*(1+s.incline/5),0)

  for (const {value,minutes} of WALK_INTERVAL_OPTIONS) {
    it(`${value}: cada carga y el estado de piernas afectan el plan, nunca el tiempo`, () => {
      for (const feel of legs) {
        const choices = efforts.map(e => adaptWalk(norwegianWalk(value), e, feel, true))
        for (const plan of choices) {
          expect(totalSeconds(plan)).toBe(minutes*60)
          expect(plan[0].kind).toBe('warm')
          expect(plan.at(-1)?.kind).toBe('cool')
        }
        expect(choices[0].some(s=>s.kind==='fast')).toBe(false)
        expect(workload(choices[0])).toBeLessThan(workload(choices[1]))
        expect(workload(choices[1])).toBeLessThan(workload(choices[2]))
      }
      for (const effort of efforts) {
        expect(workload(adaptWalk(norwegianWalk(value), effort,'frescas', true)))
          .toBeGreaterThan(workload(adaptWalk(norwegianWalk(value), effort,'normales', true)))
      }
    })
  }

  it('mantiene los cuatro bloques fuertes de 4 min y las recuperaciones de 3 min', () => {
    const plan = adaptWalk(norwegianWalk('full'), 'dura', 'frescas', true)
    expect(plan.filter(s=>s.kind==='fast').map(s=>s.sec)).toEqual([240,240,240,240])
    expect(plan.filter(s=>s.kind==='rec').map(s=>s.sec)).toEqual([180,180,180])
  })

  it('20 min de carga baja no se parecen a un 4×4: cambian entre piernas y no tienen picos', () => {
    const base = norwegianWalk('short20')
    const plans = legs.map(feel => adaptWalk(base, 'suave', feel, true))
    expect(new Set(plans.map(workload)).size).toBe(3)
    expect(plans.every(p=>p.every(s=>s.kind!=='fast' && s.incline<=2 && s.speed<=4.5))).toBe(true)
  })

  it.each(PERSONAL_DURATION_OPTIONS)('caminata continua de %s min siempre tiene entrada y salida', minutes => {
    for (const feel of legs) for(const effort of efforts){
      const p=adaptWalk(personalProtocolFor(minutes), effort, feel, false)
      expect(totalSeconds(p)).toBe(minutes*60)
      expect(p[0].kind).toBe('warm')
      expect(p.at(-1)?.kind).toBe('cool')
      expect(p.every(s=>s.speed<=4.5)).toBe(true)
      if(effort==='suave') expect(p.every(s=>s.incline<=2 && s.kind!=='fast')).toBe(true)
    }
  })

  it('el contexto no permite saltarse el límite de recuperación o entrenamiento reciente', () => {
    expect(walkingCap('cargadas',false,false)).toBe('suave')
    expect(walkingCap('frescas',true,false)).toBe('suave')
    expect(walkingCap('frescas',false,true)).toBe('media')
    expect(runningCap('normales','dura',false)).toBe('media')
    expect(runningCap('frescas','dura',true)).toBe('media')
    expect(runningCap('cargadas','dura',false)).toBe('suave')
    expect(runningCap('frescas','suave',false)).toBe('suave')
  })

  it('fútbol adapta piernas a carga igual sin tocar la duración o las ventanas', () => {
    for (const level of ['suave','media'] as Level[]) {
      const plan = guidedSegments(level,1,DEFAULT_CONFIG,false,20)
      const normal = adaptGuidedContext(plan,level,'normales')
      const fresh = adaptGuidedContext(plan,level,'frescas')
      expect(normal.map(s=>s.sec)).toEqual(fresh.map(s=>s.sec))
      expect(workload(normal)).toBeLessThan(workload(fresh))
    }
  })

  it('solo plantea progresar si el 4×4 fue completo y sin molestias', () => {
    expect(intervalNextStep(3,false,false)).toBeNull()
    expect(intervalNextStep(3,true,true)).not.toMatch(/sube/)
    expect(intervalNextStep(3,true,false)).toMatch(/un punto de inclinación/)
    expect(intervalNextStep(9,true,false)).toMatch(/baja/)
  })
})

describe('carga de cinta por contexto', () => {
  const legsDay = { feel:'frescas', cap:'media', optional:true, hold:false, match:'no', recentHard:false } as const
  it('tras pierna permite media sin confundir el motivo con un partido', () => {
    expect(walkingContext(legsDay)).toMatchObject({ cap:'media', reason:expect.stringMatching(/Día de pierna/) })
    expect(walkingLoad('media','frescas').incline).toBeGreaterThan(walkingLoad('suave','frescas').incline)
    expect(walkingLoad('media','normales').incline).toBeLessThan(walkingLoad('media','frescas').incline)
  })
  it('conserva los límites de recuperación y mantiene alta en un día sin restricciones', () => {
    expect(walkingContext({...legsDay, match:'manana'}).cap).toBe('suave')
    expect(walkingContext({...legsDay, feel:'cargadas'}).cap).toBe('suave')
    expect(walkingContext({...legsDay, hold:true}).cap).toBe('suave')
    expect(walkingContext({...legsDay, cap:'suave'}).cap).toBe('suave')
    expect(walkingContext({...legsDay, cap:'dura', optional:false})).toEqual({cap:'dura',reason:null})
    expect(walkingContext({...legsDay, cap:'dura', optional:false, recentHard:true}).cap).toBe('media')
  })
})
