import { describe, expect, it } from 'vitest'
import type {Exercise,RoutineItem,PastSession} from '../types'
import { calendarVariant, canDefer, nextPlanned, orderWorkout, sameWorkoutTiming, startingLoad, wholeWorkout, workoutCutoff } from './workoutFlow'
import { fullVariant } from './fullRotation'
import { durationSlots, isDirectWrist, variedCore } from './sessionDesign'

const ex=(name:string,muscle_primary:string,id=name,load_type:Exercise['load_type']='per_hand'):Exercise=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type,bar_kg:0,min_increment_kg:2,rest_seconds:null,rep_min:8,rep_max:12,fixed_note:null,available:true})
const item=(x:Exercise,position:number):RoutineItem=>({id:'i'+position,day_id:'1',exercise_id:x.id,position,sets:3,rep_min:8,rep_max:12,rir_target:2,start_week:1,block:null,note:null})
describe('flujo de Entreno',()=>{
  it('rota por lunes calendario incluso al cambiar de año',()=>{
    expect(['2026-12-06','2026-12-07','2026-12-13','2026-12-14'].map(calendarVariant)).toEqual(['A','B','B','A'])
    expect(calendarVariant('2027-01-03')).toBe(calendarVariant('2026-12-31'))
    expect(calendarVariant('2027-03-29')).not.toBe(calendarVariant('2027-03-28'))
  })
  it('puede rotar el primer ejercicio y no rellena con un ejercicio fijo por detrás',()=>{
    const a=ex('Press de pecho máquina horizontal','Pecho'), b=ex('Press plano con mancuernas','Pecho')
    expect(fullVariant([item(a,1)],[a,b],'A').items[0].exercise_id).toBe(a.id)
    expect(fullVariant([item(a,1)],[a,b],'B').items[0].exercise_id).toBe(b.id)
    const missing=fullVariant([item(a,1)],[a,{...b,available:false}],'B')
    expect(missing.items).toEqual([]);expect(missing.unavailable).toEqual([a.name])
  })
  it('reconoce los dos remos del catálogo activo que no están en la rutina inicial',()=>{
    const a=ex('Remo sentado en polea baja','Espalda'), b=ex('Remo Hammer máquina','Espalda'), c=ex('Remo unilateral banco en polea','Espalda'), d=ex('Remo a una mano con mancuerna','Espalda');
    const result=fullVariant([item(a,1),item(b,2)],[a,b,c,d],'B');
    expect(result.items.map(i=>i.exercise_id)).toEqual([c.id,d.id]); expect(result.unavailable).toEqual([])
  });
  it('respeta la prioridad, alterna si puede y deja abdomen y agarre al final',()=>{
    const xs=[ex('Press','Pecho'),ex('Aperturas','Pecho'),ex('Remo','Espalda'),ex('Agarre','Antebrazo'),ex('Core','Abdomen')]
    const plan=orderWorkout(xs.map(item),new Map(xs.map(x=>[x.id,x])))
    expect(plan.map(i=>i.exercise_id)).toEqual(['Press','Remo','Aperturas','Agarre','Core'])
  })
  it('permite aplazar solo con cero series y continúa sin sustituir el ejercicio',()=>{
    expect(canDefer(true,0,true)).toBe(true)
    expect(canDefer(true,1,true)).toBe(false)
    expect(canDefer(false,0,true)).toBe(false)
    expect(canDefer(true,0,false)).toBe(false)
    const rows=[{id:'press'},{id:'remo'},{id:'jalón'}]
    expect(nextPlanned(rows,new Set(['remo']),new Set(['press']))?.id).toBe('jalón')
    expect(nextPlanned(rows,new Set(['remo','jalón']),new Set(['press']))).toBeUndefined()
    expect(nextPlanned(rows,new Set(['remo','jalón']),new Set())?.id).toBe('press')
  })
  it('usa peso conservador con equipo y unidad comparables',()=>{
    const newEx=ex('Press banca inclinado mancuernas','Pecho'), source=ex('Press plano con mancuernas','Pecho')
    const last:PastSession={date:'2026-12-01',session_id:'s',note:'',sets:[{load_kg:12,reps:10,rir:2,set_number:1}]}
    expect(startingLoad(newEx,[{source,last}],8)?.kg).toBe(10)
    expect(startingLoad(newEx,[{source:{...source,load_type:'total'},last}],8)).toBeNull()
    expect(startingLoad(newEx,[{source,last:{...last,sets:[{...last.sets[0],rir:0}]} }],8)).toBeNull()
  })
  it('acerca objetivos distintos a duraciones distintas sin cardio ni descanso de relleno', () => {
    const items = [
      ...Array.from({ length: 6 }, (_,i) => ({ id:'strength'+i, sets:3, group:'strength' as const })),
      ...Array.from({ length: 3 }, (_,i) => ({ id:'core'+i, sets:2, group:'core' as const })),
      ...Array.from({ length: 5 }, (_,i) => ({ id:'extra'+i, sets:2, group:'strength' as const, extra:true })),
    ]
    const plans = [45,60,75,90,105,120].map(target => wholeWorkout(items, target, 25, 120))
    plans.forEach((plan,i) => {
      expect(Math.abs(plan.totalMin - [45,60,75,90,105,120][i])).toBeLessThanOrEqual(4)
      expect(plan.strength).toBeGreaterThan(0)
      expect(plan.cardio).toBeGreaterThanOrEqual(10)
      expect(plan.totalMin).toBe(plan.warmup + plan.strength + plan.core + plan.cardio + plan.transition)
      if (i > 0) expect(plan.totalMin).toBeGreaterThan(plans[i-1].totalMin)
    })
    expect(sameWorkoutTiming(plans[4],plans[5])).toBe(false)
    expect(plans[5].sets.extra3).toBe(2)
    expect(plans[4].sets.extra3).toBe(0)
    expect(plans[4].cardio).toBe(plans[5].cardio)
    expect(plans[4].core).toBe(plans[5].core)
    expect(plans[5].sets.strength0).toBe(3)
    expect(wholeWorkout(items,null,25,120).sets.extra0).toBe(0)
  })
  it('ajusta 107 a 105 sin reducir series, descansos, calentamiento ni core', () => {
    const rows = [
      ...Array.from({ length: 5 }, (_,i) => ({ id:'f'+i, sets:3, group:'strength' as const })),
      { id:'c', sets:3, group:'core' as const },
    ]
    const original = wholeWorkout(rows, null, 25, 120, {warmup:8})
    const result = wholeWorkout(rows, original.totalMin - 2, 25, 120, {warmup:8})
    expect(result).toMatchObject({
      totalMin: original.totalMin - 2, cardio: 23, sets: original.sets,
      warmup: original.warmup, strength: original.strength, core: original.core, transition: original.transition,
    })
    expect(wholeWorkout(rows, original.totalMin - 17, 10, 120, {warmup:8}).cardio).toBe(10)
  })
  it('no inventa minutos si el catálogo no permite llegar al objetivo', () => {
    const result = wholeWorkout([{ id:'one', sets:3, group:'strength' }], 120, 25, 120)
    expect(result.cardio).toBe(25)
    expect(result.totalMin).toBeLessThan(80)
  })
  it('solo aplica corte de reloj a sesiones antiguas con un límite guardado', () => {
    const started = Date.UTC(2026, 11, 7)
    expect(workoutCutoff(45, undefined, started)).toBe(started + 45*60000)
    expect(workoutCutoff(45, 45, started)).toBeNull()
    expect(workoutCutoff(null, 120, started)).toBeNull()
    expect(workoutCutoff(null, null, started)).toBeNull()
  })
  it('rescata fuerza en un catálogo sin variantes B y añade músculos útiles sin clonar ejercicios', () => {
    const xs = [
      ex('Press de pecho máquina horizontal','Pecho'), ex('Press plano de pecho','Pecho'),
      ex('Elevación lateral mancuernas','Hombros'), ex('Encogimiento de hombros mancuernas','Trapecio'),
      ex('Encogimiento de hombros en polea','Trapecio'), ex('Gemelo en prensa','Gemelos'),
      ex('Crunch abdominal máquina','Abdomen'), ex('Crunch','Abdomen'), ex('Plancha frontal','Abdomen'),
      ex('Pallof press de pie','Abdomen'), ex('Dead bug','Abdomen'),
      {...ex('Press francés barra Z','Tríceps'),avoid_in_plans:true},
      ex('Extensión tríceps en polea','Tríceps'),
    ]
    const eligible = [item(xs[0],0),item(xs[6],1)]
    const rotated = fullVariant(eligible, xs, 'B')
    const result = durationSlots(variedCore(rotated.items,eligible,xs,'B'),eligible,xs,3,'B',new Set([xs[12].id]))
    expect(result.fallback).toEqual([xs[0].name])
    expect(result.base.map(x => x.exercise_id)).toEqual([xs[8].id,xs[6].id,xs[0].id])
    expect(result.extras.filter(x=>x.exercise_id.includes('Encogimiento'))).toHaveLength(1)
    expect(result.extras.map(x=>x.exercise_id)).toEqual(expect.arrayContaining([xs[2].id]))
    expect(result.extras.map(x=>x.exercise_id)).not.toContain(xs[5].id)
    expect(result.extras.map(x=>x.exercise_id)).not.toContain(xs[11].id)
    expect(result.extras.map(x=>x.exercise_id)).not.toContain(xs[12].id)
  })
  it('cuenta el antebrazo como fuerza en el tiempo total de la sesión',()=>{
    const plan=[{id:'core',sets:3,group:'core'},{id:'wrist',sets:2,group:'strength'},...['a','b','c','d','e'].map(id=>({id,sets:3,group:'strength'}))] as Parameters<typeof wholeWorkout>[0]
    const b=wholeWorkout(plan,45,20,120)
    expect(b.totalMin).toBeLessThanOrEqual(45)
    expect(b.totalMin).toBe(b.warmup+b.strength+b.core+b.cardio+b.transition)
    expect(b.sets.core).toBeGreaterThan(0)
    expect(wholeWorkout(plan,90,20,120).sets.wrist).toBe(2)
    expect(wholeWorkout(plan,2,20,120).overBudget).toBe(true)
  })
})

it('estimates neutral pulldown from a recent compatible cable movement, never from lever or row',()=>{
  const pull={...ex('Jalón al pecho agarre neutro','Espalda','neutral','total'),equipment:'Polea + agarre neutro',min_increment_kg:2.5}
  const source={...ex('Jalón al pecho','Espalda','straight','total'),equipment:'Polea / máquina'}
  const last:PastSession={date:'2026-12-06',session_id:'s',note:'',sets:[{load_kg:50,reps:10,rir:2,set_number:1}]}
  expect(startingLoad(pull,[{source,last}],8)?.kg).toBe(42.5)
  for(const incompatible of [{...source,equipment:'Máquina de palanca'},{...source,name:'Remo sentado en polea baja'}]) expect(startingLoad(pull,[{source:incompatible,last}],8)).toBeNull()
  expect(startingLoad(pull,[{source,last:{...last,sets:[{...last.sets[0],rir:0}]}}],8)).toBeNull()
})

describe('trabajo directo de antebrazo y trapecio en rutinas nuevas',()=>{
  const pull=ex('Jalón al pecho','Espalda')
  const rows=[pull,...Array.from({length:6},(_,i)=>ex('Accesorio '+i,'Espalda'))].map((e,i)=>item(e,i+1))
  const shrugA=ex('Encogimiento de hombros mancuernas','Trapecio')
  const shrugB=ex('Encogimiento de hombros polea baja','Trapecio')
  const flexA=ex('Flexión de muñeca mancuerna sentado','Antebrazo')
  const flexB=ex('Flexión de muñeca polea baja','Antebrazo')
  const extA=ex('Extensión de muñeca polea baja','Antebrazo')
  const extB=ex('Extensión de muñeca mancuerna sentado','Antebrazo')
  const rotate=ex('Rotación de antebrazo con mancuerna a una mano','Antebrazo')
  const neutral=ex('Curl de muñeca neutro con mancuernas','Antebrazo')
  const core=[ex('Plancha frontal','Abdomen'),ex('Pallof press de pie','Abdomen'),ex('Crunch en polea con cuerda','Abdomen')]
  const catalog=[pull,...Array.from({length:6},(_,i)=>ex('Accesorio '+i,'Espalda')),
    ex('Jalón al pecho agarre neutro','Espalda'),shrugA,shrugB,flexA,flexB,extA,extB,rotate,neutral,...core]
  const plan = (variant:'A'|'B', xs=catalog, input=rows, weekday=2, futureIds=new Set<string>()) => {
    const next=fullVariant(input,xs,variant)
    return durationSlots(variedCore(next.items,input,xs,variant),input,xs,weekday,variant,futureIds)
  }

  it.each([['A',flexA,shrugA],['B',extB,shrugB]] as const)('conserva trabajo directo y el ejercicio principal con 45 o 60 min (%s)',(variant,wrist,trap)=>{
    const frozen=JSON.stringify(rows)
    const s=plan(variant)
    expect(s.base.filter(row=>[wrist.id,trap.id].includes(row.exercise_id))).toHaveLength(2)
    expect(s.focusIds).toHaveLength(4)
    expect(s.base.filter(row=>isDirectWrist(catalog.find(e=>e.id===row.exercise_id)!))).toHaveLength(3)
    expect(s.extras.filter(row=>[shrugA.id,shrugB.id].includes(row.exercise_id))).toHaveLength(0)
    const byId=new Map(catalog.map(x=>[x.id,x]))
    const items=[...orderWorkout(s.base,byId),...s.extras].map(i=>({id:i.id,sets:i.sets,
      extra:s.extras.includes(i),group:byId.get(i.exercise_id)?.muscle_primary==='Abdomen'?'core' as const:'strength' as const}))
    const minimumSets=Object.fromEntries(s.focusIds.map(id=>[id,1]))
    for(const duration of [45,60,120]) {
      const t=wholeWorkout(items,duration,20,120,{warmup:3,minimumSets})
      expect(t.totalMin).toBeLessThanOrEqual(duration)
      expect(t.sets[items[0].id]).toBeGreaterThan(0)
      for(const id of s.focusIds) expect(t.sets[id]).toBeGreaterThan(0)
    }
    expect(JSON.stringify(rows)).toBe(frozen)
  })

  it('no pierde el movimiento de muñeca por falta de un aparato ni recupera descartados',()=>{
    const usable=catalog.map(e=>e.id===shrugA.id||e.id===flexA.id?{...e,available:false}:e)
    const a=plan('A',usable)
    expect(a.base.map(i=>i.exercise_id)).toEqual(expect.arrayContaining([shrugB.id,flexB.id]))
    const b=plan('B',catalog.map(e=>e.id===extB.id||e.id===shrugB.id?{...e,avoid_in_plans:true}:e))
    expect(b.base.map(i=>i.exercise_id)).toEqual(expect.arrayContaining([shrugA.id,extA.id]))
    expect(b.base.map(i=>i.exercise_id)).not.toContain(extB.id)
    expect(b.base.map(i=>i.exercise_id)).not.toContain(shrugB.id)
  })
  it('mantiene el ejercicio directo que ya estaba y no lo duplica ni en las extras',()=>{
    const existing=item({...shrugA,preference:5},20)
    const s=plan('A',catalog,[...rows,existing,item(shrugB,21)])
    expect([...s.base,...s.extras].filter(i=>[shrugA.id,shrugB.id].includes(i.exercise_id))).toEqual([existing])
    const lower=ex('Prensa de piernas','Cuádriceps')
    const legs=plan('A',[...catalog,lower],[item(lower,1)],1)
    expect(legs.focusIds).toEqual([])
    expect(legs.base.map(i=>i.exercise_id)).not.toContain(flexA.id)
    const future=plan('A',catalog,rows,2,new Set([shrugA.id,shrugB.id]))
    expect(future.base.some(i=>[shrugA.id,shrugB.id].includes(i.exercise_id))).toBe(false)
  })
})
