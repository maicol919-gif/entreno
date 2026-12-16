import {describe,expect,it} from 'vitest'
import type {PastSession} from '../types'
import {goalAction} from './goalAction'
import {suggest} from './progression'
import {personalWalkingContext} from './treadmillContext'
import {personalProtocolFor} from './personalWalk'
const weight=(n:number)=>n+' kg'
const session=(reps:number,rir:number,load_kg=30):PastSession=>({session_id:'a',date:'2026-12-15',note:'',sets:[1,2].map(set_number=>({set_number,reps,rir,load_kg}))})
const base={sets:2,repMin:8,repMax:12,rirTarget:2,loadType:'total' as const,increment:2}
describe('objetivo con una acción visible',()=>{
  it('sube reps con la misma carga y dice cuántas dejar en reserva',()=>{
    const last=session(9,2)
    expect(goalAction(suggest({...base,last}),last,'total',2,weight)?.text).toBe('Sube a 10 reps con 30 kg solo si puedes hacerlo dejando 2 repeticiones en reserva.')
  })
  it('sube peso o baja ayuda sin confundir el sentido del esfuerzo',()=>{
    const last=session(12,2)
    expect(goalAction(suggest({...base,last}),last,'total',2,weight)?.text).toContain('Sube el peso a 32 kg y vuelve a 8 reps')
    expect(goalAction(suggest({...base,last,loadType:'assistance'}),last,'assistance',2,weight)?.text).toContain('Baja la ayuda a 28 kg')
  })
  it('no empuja a más reps si se llegó al límite o no toca progresar',()=>{
    const last=session(11,0); const s=suggest({...base,last})
    expect(goalAction(s,last,'total',2,weight)).toMatchObject({text:expect.stringMatching('Recupera margen'),showTargets:false})
    expect(goalAction({...s,referenceOnly:true},last,'total',2,weight)?.text).toBe('No subas la carga hoy.')
  })
})
describe('descarga en la caminata de 20 min',()=>{
  const context={feel:'normales',cap:'suave',optional:false,hold:false,match:'no',recentHard:false} as const
  it('empieza en Baja y permite elegir Media o Alta si es torso y no hay otros límites',()=>{
    expect(personalWalkingContext(context,true,null).effort).toBe('suave')
    expect(personalWalkingContext(context,true,'media').effort).toBe('media')
    expect(personalWalkingContext(context,true,'dura').effort).toBe('dura')
    const peak=(choice:'suave'|'media'|'dura')=>Math.max(...personalProtocolFor(20,personalWalkingContext(context,true,choice).effort,'normales').map(s=>s.incline))
    expect(peak('media')).toBeGreaterThan(peak('suave'))
    expect(peak('dura')).toBeGreaterThan(peak('media'))
  })
  it('no altera límites de recuperación ni el tope de Alta',()=>{
    for (const ctx of [{...context,feel:'cargadas' as const},{...context,hold:true},{...context,match:'hoy' as const}]) {
      expect(personalWalkingContext(ctx,true,'dura').effort).toBe('suave')
    }
    expect(personalWalkingContext({...context,optional:true},true,'dura').effort).toBe('media')
    expect(personalWalkingContext({...context,recentHard:true},true,'dura').effort).toBe('media')
    expect(personalWalkingContext(context,false,'dura').effort).toBe('suave')
  })
})
