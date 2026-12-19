import { describe, expect, it } from 'vitest'
import { buildGeneralWarmup } from './generalWarmup'

const make = (firstMuscle: string, targetMinutes: number | null, rotationIndex = 0, routineGroups: string[] = []) =>
  buildGeneralWarmup({firstMuscle,targetMinutes,rotationIndex,routineGroups})

describe('calentamiento general dinámico', () => {
  it('asigna 3 minutos por debajo de 90 y 5 desde 90, con pasos que suman exactamente', () => {
    for (const [target, minutes] of [[45,3],[60,3],[89,3],[90,5],[105,5],[120,5],[null,5]] as const) {
      const plan = make('Pecho',target)
      expect(plan.minutes).toBe(minutes)
      expect(plan.steps.reduce((sum,step) => sum + step.seconds,0)).toBe(minutes * 60)
    }
  })
  it('prepara primero el patrón del primer ejercicio y combina con otro grupo si está presente', () => {
    expect(make('Pecho',45,0,['Espalda','Pecho']).steps.map(s=>s.id)).toEqual(['easy-press','scap-glide','hands-extend'])
    expect(make('Espalda',45,0,['Pecho','Espalda']).steps.map(s=>s.id)).toEqual(['easy-row','elbow-open','easy-curl'])
  })
  it('incluye tobillo y cadera en cada calentamiento de pierna, incluso si cambia el primer ejercicio', () => {
    for (const targetMinutes of [45, 60, 90, 120]) {
      for (let rotationIndex = 0; rotationIndex < 7; rotationIndex++) {
        const plan = buildGeneralWarmup({ targetMinutes, legDay: true, firstMuscle: 'Espalda', rotationIndex })
        expect(plan.focus).toBe('leg-mobility')
        expect(plan.steps.slice(0, 2).map(s => s.id)).toEqual(['ankle-knee-over-foot', 'hip-mobility-supported'])
        expect(plan.steps.reduce((sum, step) => sum + step.seconds, 0)).toBe(plan.minutes * 60)
        expect(plan.steps.slice(0, 2).every(s => /por lado/.test(s.cue))).toBe(true)
      }
    }
    expect(make('Cuádriceps',45,0,['Espalda','Gemelos']).focus).toBe('leg-mobility')
    expect(make('Pecho',45,0,['Pecho','Cuádriceps']).focus).toBeUndefined()
  })
  it('elige un solo calentamiento de hombros según el primer ejercicio y alterna al repetir el día', () => {
    const run = (firstExerciseName: string, rotationIndex: number, targetMinutes: number) =>
      buildGeneralWarmup({ targetMinutes, shoulderDay:true, firstMuscle:'Hombros', firstExerciseName, rotationIndex })
    const ids = (plan: ReturnType<typeof run>) => plan.steps.map(s=>s.id)
    for (const [targetMinutes, minutes] of [[45,3],[90,5]] as const) {
      const first=run('Press militar',0,targetMinutes)
      const next=run('Press militar',1,targetMinutes)
      const raises=run('Elevación lateral en polea',0,targetMinutes)
      expect(first.focus).toBe('shoulder-mobility')
      expect(ids(first)).not.toEqual(ids(next))
      expect(ids(first)).not.toEqual(ids(raises))
      expect(run('Press militar',0,targetMinutes)).toEqual(first)
      expect(ids(first)[1]).toBe('warmup-cable-external-rotation')
      expect(ids(next)[1]).toBe('warmup-cable-internal-rotation')
      for (const plan of [first,next,raises]) {
        expect(plan.steps[1].cue).toContain('altura del codo')
        expect(plan.steps[1].cue).not.toMatch(/banda|si no hay/)
        expect(plan.steps.reduce((sum,step) => sum + step.seconds,0)).toBe(minutes * 60)
        expect(new Set(ids(plan)).size).toBe(minutes)
      }
    }
    expect(buildGeneralWarmup({ legDay:true, shoulderDay:true, rotationIndex:0 }).focus).toBe('leg-mobility')
    expect(make('Pecho',90).steps.some(s=>s.id.startsWith('warmup-cable'))).toBe(false)
  })
  it('cubre grupos no clasificados con movimientos generales sin caminar obligatoriamente', () => {
    for (const focus of ['Abdomen','Espalda','Pecho','Glúteos']) {
      const plan = make(focus,120)
      expect(plan.steps).toHaveLength(5)
      expect(plan.steps.every(({label, cue}) => !/caminar|caminata|cinta|bicicleta/i.test(label) && cue.split('. ').length >= 3)).toBe(true)
    }
    expect(make('Abdomen',120).steps[0].id).toBe('mixed-shoulders')
    expect(make('',120,0,['Espalda']).steps[0].id).toBe('easy-row')
  })
  it('rota cada repetición de la rutina y conserva la selección al recargar', () => {
    for (const focus of ['Abdomen','Espalda','Pecho','Glúteos']) {
      for (const target of [45,120]) {
        for (let rotation = 0; rotation < 15; rotation++) {
          const a = make(focus,target,rotation)
          const b = make(focus,target,rotation+1)
          expect(make(focus,target,rotation)).toEqual(a)
          expect(new Set(a.steps.map(s=>s.id)).size).toBe(a.steps.length)
          expect(a.steps.filter((step,i)=>step.id!==b.steps[i].id).length).toBeGreaterThan(a.focus === 'leg-mobility' ? 0 : 1)
          expect(b.steps.some(step=>!a.steps.some(previous=>previous.id===step.id))).toBe(true)
        }
      }
    }
  })
  it('normaliza grupos e índices inválidos sin romper la lista', () => {
    expect(make('  GLÚTEOS ',120,NaN)).toEqual(make('Glúteos',120,0))
    expect(make('Pecho',120,-1)).toEqual(make('Pecho',120,6))
    expect(make('Pecho',120,Number.MAX_SAFE_INTEGER).steps).toHaveLength(5)
  })
})
