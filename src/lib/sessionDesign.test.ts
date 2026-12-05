import { describe,expect,it } from 'vitest'
import type {Exercise,RoutineItem,SavedWorkout} from '../types'
import { amendWorkout,corePattern,sessionOptions,variedCore } from './sessionDesign'
import { DEFAULT_CONFIG,guidedSegments,totalSeconds } from './treadmill'
import { freePosition,generateFree,type FreeGear } from './freeWorkout'

const ex=(name:string,muscle='Abdomen'):Exercise=>({id:name,name,muscle_primary:muscle,muscles_secondary:[],equipment:'Mancuernas',load_type:'total',bar_kg:0,min_increment_kg:1,rest_seconds:null,rep_min:8,rep_max:12,fixed_note:null,available:true})
const row=(x:Exercise,id=x.id):RoutineItem=>({id,day_id:'routine-1',exercise_id:x.id,position:1,sets:3,rep_min:8,rep_max:12,rir_target:3,start_week:1,note:null,block:null})
const plan=(items:RoutineItem[]):SavedWorkout=>({version:1,variant:'A',items,maxMinutes:105,cardioMinutes:25,cardioOptional:true,restSeconds:100,week:1})
const crunch=ex('Crunch'), machine=ex('Crunch abdominal máquina'), cable=ex('Crunch en polea con cuerda'), pallof=ex('Pallof press de pie'), plank=ex('Plancha frontal'), dead=ex('Dead bug (toques de talón)'), rower=ex('Remo','Espalda')
const catalog=[crunch,machine,cable,pallof,plank,dead,rower]
describe('bloques y cambios de una sesión',()=>{
  it('no repite flexión y añade resistir el giro y estabilidad sin dead bug',()=>{
    const active=[row(crunch),row(machine),row(dead),row(rower)]
    const next=variedCore(active,active,catalog,'A')
    expect(next.map(i=>i.exercise_id)).toEqual([rower.id,machine.id,pallof.id,plank.id])
    expect(next.map(x=>corePattern(catalog.find(e=>e.id===x.exercise_id)!))).toEqual([null,'flexion','antirotation','stability'])
  })
  it('no sugiere variantes excluidas ni elementos ya incluidos',()=>{
    const limited=catalog.map(e=>e.id===cable.id?{...e,avoid_in_plans:true}:e)
    expect(sessionOptions(machine,limited,[row(machine),row(crunch),row(pallof)])).toEqual([])
    expect(sessionOptions(plank,catalog,[row(plank)])).toEqual([])
    expect(variedCore([row(machine)],[row(machine)],limited.map(e=>e.id===machine.id?{...e,avoid_in_plans:true}:e),'B').some(r=>r.exercise_id===cable.id)).toBe(false)
  })
  it('permite una preferencia sin convertir el ejercicio en fijo',()=>{
    const fav=catalog.map(e=>e.id===cable.id?{...e,preference:1}:e)
    expect(variedCore([row(machine)],[row(machine)],fav,'A')[0].exercise_id).toBe(cable.id)
    expect(variedCore([row(machine)],[row(machine)],catalog,'A')[0].exercise_id).toBe(machine.id)
  })
  it('cambia solo hoy y conserva la serie que ya está registrada',()=>{
    const original=plan([row(machine),row(pallof)])
    const copy=amendWorkout(original,machine.id,cable,1)!
    expect(copy.items.map(x=>[x.exercise_id,x.sets])).toEqual([[machine.id,1],[cable.id,2],[pallof.id,3]])
    expect(original.items[0].sets).toBe(3)
    expect(amendWorkout(original,machine.id,pallof,0)).toBeNull()
    expect(amendWorkout(original,machine.id,null,1)?.items[0].sets).toBe(1)
    expect(amendWorkout(original,machine.id,cable,3)).toBeNull()
  })
})
describe('un único presupuesto de cardio',()=>{
  it('muestra la misma suma en la caminata suave que en el ejemplo',()=>{
    expect(guidedSegments('suave',2,DEFAULT_CONFIG,false,25).map(s=>s.sec/60)).toEqual([4,17,4])
    expect(guidedSegments('media',2,DEFAULT_CONFIG,false,9)).toEqual([])
  })
  for(const n of [10,12,17,25,30,40,50]) it('respeta '+n+' min sin subir artificialmente los tramos duros',()=>{
    for(const style of ['suave','dura','media'] as const){
      const seg=guidedSegments(style,2,DEFAULT_CONFIG,false,n)
      expect(totalSeconds(seg)).toBe(n*60)
      expect(seg.every(x=>x.sec>0)).toBe(true)
      if(style!=='suave')expect(seg.at(-1)?.kind).toBe('cool')
    }
  })
})
describe('sesiones libres',()=>{
  for(const style of ['functional','calisthenics','hybrid'] as const)for(const m of [20,35,60])it(style+' '+m+' min cuenta descansos y no añade equipo ausente',()=>{
    const gear=new Set<FreeGear>(['body'])
    const steps=generateFree(style,m,gear,catalog)
    expect(steps.reduce((a,s)=>a+s.seconds,0)).toBe(m*60)
    expect(steps[0].kind).toBe('warmup')
    expect(steps.at(-1)?.kind).toBe('cooldown')
    expect(steps.every(s=>!/mancuerna|cinta|dominada/i.test(s.name))).toBe(true)
    expect(freePosition(steps,240)?.step.kind).toBe('work')
    expect(freePosition(steps,m*60)).toBeNull()
  })
  it('sin equipo compatible no promete una sesión falsa',()=>expect(generateFree('calisthenics',35,new Set(['treadmill']),catalog)).toEqual([]))
})
