import { describe,expect,it } from 'vitest'
import type {Exercise,RoutineItem,SavedWorkout} from '../types'
import { GOBLET_SQUAT_NAME } from './exerciseNames'
import { GUIDES } from '../data/guides'
import { getAnimatedGuide } from '../data/animatedGuides'
import { amendWorkout,completedCoreHistory,corePattern,durationSlots,sessionOptions,uniqueExerciseVariants,variedCore } from './sessionDesign'
import { additionalExerciseOptions } from './addSessionExercise'
import { swapPreferences } from './swapMemory'
import { fullVariant,knownVariantCandidates } from './fullRotation'
import { wholeWorkout } from './workoutFlow'
import { DEFAULT_CONFIG,guidedSegments,totalSeconds } from './treadmill'
import { freePosition,generateFree,type FreeGear } from './freeWorkout'

const ex=(name:string,muscle='Abdomen'):Exercise=>({id:name,name,muscle_primary:muscle,muscles_secondary:[],equipment:'Mancuernas',load_type:'total',bar_kg:0,min_increment_kg:1,rest_seconds:null,rep_min:8,rep_max:12,fixed_note:null,available:true})
const row=(x:Exercise,id=x.id):RoutineItem=>({id,day_id:'routine-1',exercise_id:x.id,position:1,sets:3,rep_min:8,rep_max:12,rir_target:3,start_week:1,note:null,block:null})
const plan=(items:RoutineItem[]):SavedWorkout=>({version:1,variant:'A',items,maxMinutes:105,cardioMinutes:25,cardioOptional:true,restSeconds:100,week:1})
const crunch=ex('Crunch'), machine=ex('Crunch abdominal máquina'), cable=ex('Crunch en polea con cuerda'), pallof=ex('Pallof press de pie'), plank=ex('Plancha frontal'), dead=ex('Dead bug (toques de talón)'), rower=ex('Remo','Espalda')
const catalog=[crunch,machine,cable,pallof,plank,dead,rower]
describe('bloques y cambios de una sesión',()=>{
  it('no rellena con Pallof ni dead bug en los planes automáticos',()=>{
    const active=[row(crunch),row(machine),row(dead),row(rower)]
    const next=variedCore(active,active,catalog,'A')
    expect(next.map(i=>i.exercise_id)).toEqual([rower.id,plank.id,machine.id])
    expect(next.map(x=>corePattern(catalog.find(e=>e.id===x.exercise_id)!))).toEqual([null,'stability','flexion'])
  })
  it('no sugiere variantes excluidas ni elementos ya incluidos',()=>{
    const limited=catalog.map(e=>e.id===cable.id?{...e,avoid_in_plans:true}:e)
    expect(sessionOptions(machine,limited,[row(machine),row(crunch),row(pallof),row(plank)])).toEqual([])
    expect(sessionOptions(plank,[plank,dead],[row(plank)])).toEqual([])
    expect(variedCore([row(machine)],[row(machine)],limited.map(e=>e.id===machine.id?{...e,avoid_in_plans:true}:e),'B').some(r=>r.exercise_id===cable.id)).toBe(false)
  })
  it('no repite un patrón del resto del plan ni del ejercicio que ya se empezó',()=>{
    const active = [row(machine),row(pallof)]
    expect(sessionOptions(machine,catalog,active).map(e=>e.id)).toEqual([crunch.id,cable.id,plank.id])
    expect(sessionOptions(machine,catalog,active,false,[machine.id]).map(e=>e.id)).toEqual([plank.id])
    expect(sessionOptions(machine,catalog,active,true,[machine.id,plank.id])).toEqual([])
  })
  it('no vuelve a sugerir dead bug (incluidas las variantes de rotación) aunque figure como disponible',()=>{
    const slide=ex('Dead bug con deslizamiento de talón')
    const bike=ex('Abdominales estilo bicicleta')
    const all=[...catalog,slide,bike]
    for (const variant of ['A','B'] as const) {
      expect(fullVariant([row(dead),row(bike)],all,variant).items.every(i=>i.exercise_id!==dead.id&&i.exercise_id!==slide.id)).toBe(true)
    }
    expect(knownVariantCandidates(plank,all,[]).map(e=>e.id)).not.toContain(dead.id)
    expect(amendWorkout(plan([row(plank)]),plank.id,slide,0)).toBeNull()
  })
  it('incluye un patrón disponible del catálogo si faltan las variantes estándar',()=>{
    const twist=ex('Antirrotación con banda')
    const side=ex('Plancha lateral')
    const day = [row(rower)]
    expect(variedCore(day,day,[rower,twist,side,dead],'B').map(i=>i.exercise_id)).toEqual([rower.id,side.id,twist.id])
  })
  it('integra antebrazo en fuerza sin casilla, solo en una rutina adecuada y con equipo disponible',()=>{
    const wrist={...ex('Flexión de muñeca mancuerna sentado'),muscle_primary:'Antebrazo'}
    const press={...ex('Press de pecho máquina horizontal'),muscle_primary:'Pecho'}
    const leg={...ex('Prensa de piernas'),muscle_primary:'Cuádriceps'}
    expect(fullVariant([row(press)],[press,wrist],'A').items.map(x=>x.exercise_id)).toContain(wrist.id)
    expect(fullVariant([row(press)],[press,{...wrist,available:false}],'A').items.map(x=>x.exercise_id)).not.toContain(wrist.id)
    expect(fullVariant([row(leg)],[leg,wrist],'A').items.map(x=>x.exercise_id)).not.toContain(wrist.id)
    const result = wholeWorkout([{id:'press',sets:2,group:'strength'}, {id:'wrist',sets:2,group:'strength'}],60,10,60)
    expect(result.sets.wrist).toBe(2)
    expect(result.strength).toBe(9)
  })
  it('permite una preferencia sin convertir el ejercicio en fijo',()=>{
    const fav=catalog.map(e=>e.id===cable.id?{...e,preference:1}:e)
    expect(variedCore([row(machine)],[row(machine)],fav,'A').at(-1)?.exercise_id).toBe(cable.id)
    expect(variedCore([row(machine)],[row(machine)],catalog,'A').at(-1)?.exercise_id).toBe(machine.id)
  })
  it('rota dentro del patrón según lo entrenado y no rellena con crunch de suelo o bicicleta', () => {
    const bike=ex('Abdominales estilo bicicleta')
    const last = [new Set([machine.id]), new Set([pallof.id])]
    const day = [row(rower)]
    const rotated = variedCore(day, day, [...catalog, bike], 'A', last)
    expect(rotated.map(i=>i.exercise_id)).toEqual([rower.id,plank.id,cable.id])
    expect(variedCore(day, day, [rower,plank,crunch,bike,dead], 'A').map(i=>i.exercise_id)).toEqual([rower.id,plank.id])
  })
  it('no repite un tercer bloque de core ni considera una plancha renombrada una variante', () => {
    const favorite = {...machine,preference:1}
    const alias = ex('Plancha')
    const day = [row(rower)]
    const all = [...catalog.filter(e=>e.id!==machine.id),favorite,alias]
    const last = [new Set([alias.id,pallof.id,machine.id]), new Set([plank.id,pallof.id,machine.id])]
    expect(variedCore(day,day,all,'A',last).at(-1)?.exercise_id).toBe(cable.id)
    expect(variedCore(day,day,all,'A',last.slice(0,1)).at(-1)?.exercise_id).toBe(machine.id)
    expect(variedCore(day,day,all.map(e=>e.id===cable.id?{...e,avoid_in_plans:true}:e),'A',last).at(-1)?.exercise_id).toBe(machine.id)
  })
  it('rota el patrón realmente usado en dos sesiones cortas, sin volver a la plancha inclinada', () => {
    const side=ex('Plancha lateral')
    const inclined=ex('Plancha frontal inclinada')
    const day=[row(rower)]
    const all=[...catalog.map(e=>e.id===plank.id?{...e,preference:1}:e),side,inclined]
    const history=[new Set([plank.id]),new Set([plank.id])]
    const rotated=variedCore(day,day,all,'A',history)
    expect(rotated.find(i=>i.position===150)?.exercise_id).toBe(side.id)
    expect(variedCore(day,day,all.filter(e=>e.id!==side.id),'A',history).find(i=>i.position===150)?.exercise_id).toBe(plank.id)
  })
  it('ofrece las dos variantes de mancuerna y no reusa el vídeo del banco', () => {
    const bench = ex('Sentadilla a banco con mancuerna','Cuádriceps')
    const goblet = ex(GOBLET_SQUAT_NAME,'Cuádriceps')
    const others = ['A','B','C','D'].map(name=>ex(name,'Cuádriceps'))
    expect(sessionOptions(bench,[bench,goblet,...others],[row(bench)])[0]?.id).toBe(goblet.id)
    expect(sessionOptions(goblet,[bench,goblet,...others],[row(goblet)])[0]?.id).toBe(bench.id)
    expect(sessionOptions(bench,[bench,{...goblet,avoid_in_plans:true},...others],[row(bench)]).some(e=>e.id===goblet.id)).toBe(false)
    expect(GUIDES[goblet.name].setup).toContain('No necesitas banco')
    expect(getAnimatedGuide(goblet.name)?.video).toBe('sentadilla-goblet-sin-banco-3d-v1.mp4')
    expect(getAnimatedGuide(goblet.name)).not.toBe(getAnimatedGuide(bench.name))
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

it('does not offer another Pallof as a genuinely different replacement',()=>{
  const pause = ex('Pallof press con pausa')
  expect(sessionOptions(pallof,[pallof,pause,plank,crunch],[row(pallof),row(crunch)]).map(e=>e.id)).toEqual([plank.id])
})


describe('variantes casi iguales en planes nuevos', () => {
  const standing = ex('Curl martillo alterno de pie','Bíceps')
  const seated = {...ex('Curl martillo sentado','Bíceps'), preference:1}
  const neutral = ex('Curl de bíceps sentado mancuernas','Bíceps')
  const preacher = ex('Curl predicador con barra Z','Bíceps')
  const vertical = ex('Jalón al pecho','Espalda')
  const cable = ex('Remo unilateral banco en polea','Espalda')
  const machine = ex('Remo unilateral máquina','Espalda')
  const horizontal = ex('Press de pecho máquina horizontal','Pecho')
  const incline = ex('Press banca inclinado mancuernas','Pecho')
  const all = [standing,seated,neutral,preacher,vertical,cable,machine,horizontal,incline]
  it.each(['A','B'] as const)('conserva la variante favorita en %s, sin recuperarla como extra ni mezclar otras mecánicas', variant => {
    const keep = {...row(seated), sets:2, note:'Mi ajuste'}
    const base = [row(standing),keep,row(neutral),row(vertical),row(cable),row(machine)]
    const out = durationSlots(base,base,all,2,variant)
    expect(out.base.map(x=>x.exercise_id)).toEqual([seated.id,neutral.id,vertical.id,cable.id])
    expect(out.base[0]).toBe(keep)
    expect(out.extras.map(x=>x.exercise_id)).not.toContain(standing.id)
    expect(out.extras.map(x=>x.exercise_id)).not.toContain(machine.id)
    expect(base).toHaveLength(6)
  })
  it('no confunde agarre martillo, curl normal y predicador, ni press plano e inclinado', () => {
    const rows = [standing,neutral,preacher,horizontal,incline].map(e=>row(e))
    expect(uniqueExerciseVariants(rows,new Map(all.map(e=>[e.id,e])))).toEqual(rows)
  })
  it('cuando no hay preferencia, mantiene la primera variante de la rotación sin modificarla', () => {
    const first = row(machine), second = row(cable)
    const byId = new Map(all.map(e=>[e.id,e]))
    expect(uniqueExerciseVariants([first,second],byId)).toEqual([first])
    expect(uniqueExerciseVariants([second,first],byId)).toEqual([second])
  })
})

it('offers only one equivalent cable lateral, but keeps the machine and other shoulder movements', () => {
  const active = ex('Elevación lateral mancuernas','Hombros')
  const cable = ex('Elevación lateral en polea','Hombros')
  const low = {...ex('Elevación lateral polea baja','Hombros'),preference:1}
  const machine = ex('Elevación lateral máquina','Hombros')
  const press = ex('Press militar mancuernas','Hombros')
  const list = [active,cable,low,machine,press]
  const choices = sessionOptions(active,list,[row(active)]).map(e=>e.id)
  expect(choices).toHaveLength(3)
  expect(choices).toContain(low.id)
  expect(choices).not.toContain(cable.id)
  expect(choices).toContain(machine.id)
  expect(sessionOptions(cable,list,[row(cable)]).map(e=>e.id)).not.toContain(low.id)
  expect(sessionOptions(press,list,[row(press),row(cable)],true).map(e=>e.id)).not.toContain(low.id)
  expect(sessionOptions(press,list,[row(press)],true,[cable.id]).map(e=>e.id)).not.toContain(low.id)
})

it('deduplicates matched names across muscle groups but preserves meaningful variants', () => {
  const triceps = ex('Extensión tríceps polea alta (una mano)','Tríceps')
  const rope = ex('Extensión tríceps con cuerda','Tríceps')
  const ropeAlias = ex('Extensión tríceps cuerda (empuje abajo)','Tríceps')
  const press = ex('Press francés barra Z','Tríceps')
  expect(sessionOptions(triceps,[triceps,rope,ropeAlias,press],[row(triceps)]).map(e=>e.id)).toHaveLength(2)
  const back = ex('Remo unilateral máquina','Espalda')
  const seated = ex('Remo sentado en polea baja','Espalda')
  const seatedAlias = ex('Remo sentado a dos manos en polea baja','Espalda')
  const one = ex('Remo unilateral banco en polea','Espalda')
  expect(sessionOptions(back,[back,seated,seatedAlias,one],[row(back)]).map(e=>e.id)).toContain(one.id)
  expect(sessionOptions(back,[back,seated,seatedAlias,one],[row(back)]).map(e=>e.id)).toHaveLength(2)
})

it('usa solo una lateral y un pájaro por plan sin borrar la opción preferida', () => {
  const lateral = ex('Elevación lateral mancuernas','Hombros')
  const pause = {...ex('Elevación unilateral isométrica','Hombros'),preference:1}
  const fly = ex('Elevación posterior mancuernas','Hombros')
  const reverse = {...ex('Pec deck inverso','Hombros'),preference:1}
  const press = ex('Press militar mancuernas','Hombros')
  const face = ex('Face pull polea','Hombros')
  const shrugs = ex('Encogimiento de hombros mancuernas','Trapecio')
  const eq=[lateral,pause,fly,reverse,press,face,shrugs]
  const rows=eq.map(e=>row(e))
  expect(uniqueExerciseVariants(rows,new Map(eq.map(e=>[e.id,e])))).toEqual([rows[1],rows[3],rows[4],rows[5],rows[6]])
  expect(rows).toHaveLength(7)
})

it('privilegia mancuernas para ambas muñecas, conserva preferencias y admite polea como alternativa', () => {
  const upper = ex('Press de pecho máquina horizontal','Pecho')
  const incline = ex('Press banca inclinado mancuernas','Pecho')
  const curls = ['Flexión de muñeca mancuerna sentado','Flexión de muñeca polea baja',
    'Extensión de muñeca mancuerna sentado','Extensión de muñeca polea baja'].map(name=>ex(name,'Antebrazo'))
  const [df, cf, de, ce] = curls
  const all = [upper,incline,...curls]
  expect(fullVariant([row(upper)],all,'A').items.at(-1)?.exercise_id).toBe(df.id)
  expect(fullVariant([row(upper)],all,'B').items.at(-1)?.exercise_id).toBe(de.id)
  expect(fullVariant([row(ce)],all,'A').items[0]?.exercise_id).toBe(de.id)
  expect(fullVariant([row(ce)],all.map(e=>e.id===de.id?{...e,available:false}:e),'B').items[0]?.exercise_id).toBe(ce.id)
  expect(fullVariant([row(upper)],all.map(e=>e.id===cf.id?{...e,preference:1}:e),'A').items.at(-1)?.exercise_id).toBe(cf.id)
  expect(sessionOptions(df,all,[row(df)]).map(e=>e.id)).toContain(cf.id)
})

it.each([
  ['Espalda','Remo Hammer máquina','Remo sentado en polea baja','Jalón al pecho'],
  ['Pecho','Press plano con mancuernas','Press de pecho máquina horizontal','Press inclinado Smith'],
  ['Tríceps','Extensión tríceps polea alta (una mano)','Extensión tríceps con cuerda','Press francés barra Z'],
  ['Cuádriceps','Extensión de cuádriceps','Extensión unilateral de cuádriceps','Prensa de piernas'],
  ['Isquiotibiales','Curl femoral sentado','Curl femoral unilateral sentado','Peso muerto rumano barra'],
  ['Glúteos','Hip thrust','Glute Trainer','Abductor máquina'],
  ['Gemelos','Elevación gemelo máquina','Gemelo en prensa','Gemelo sentado'],
  ['Antebrazo','Flexión de muñeca polea baja','Flexión de muñeca mancuerna sentado','Extensión de muñeca mancuerna sentado'],
])('separa alternativas de patrones distintos en %s', (primary, a, b, distinct) => {
  const all=[ex(a,primary),{...ex(b,primary),preference:1},ex(distinct,primary)]
  const rows=all.map(e=>row(e))
  expect(uniqueExerciseVariants(rows,new Map(all.map(e=>[e.id,e])))).toEqual([rows[1],rows[2]])
})

it('no ofrece una copia del remo que ya está en otro hueco del plan', () => {
  const vertical = ex('Jalón al pecho','Espalda')
  const rowA = ex('Remo Hammer máquina','Espalda')
  const rowB = ex('Remo sentado en polea baja','Espalda')
  expect(sessionOptions(vertical,[vertical,rowA,rowB],[row(vertical),row(rowA)])).toEqual([])
})

it('guarda qué ejercicio se cambió antes de hacer la primera serie', () => {
  const old = ex('Plancha frontal inclinada')
  const chosen = ex('Plancha frontal')
  const base = {version:1 as const,variant:'B' as const,items:[row(old)],maxMinutes:null,cardioMinutes:10,cardioOptional:true,restSeconds:60,week:1}
  expect(amendWorkout(base,base.items[0].id,chosen,0)?.exerciseSwaps).toEqual([{from:old.id,to:chosen.id}])
  expect(amendWorkout(base,base.items[0].id,null,0)?.exerciseSwaps).toBeUndefined()
})


it('respeta el último cambio explícito de crunch en ambas variantes y tras dos sesiones', () => {
  const altCable = ex('Crunch en polea')
  const otherFlexion = ex('Crunch inverso')
  const all = [...catalog, altCable, otherFlexion]
  const original = {...plan([row(cable)]), exerciseSwaps:[{from:cable.id,to:machine.id}]}
  const prefs = swapPreferences([original],all)
  expect(prefs.mainFor(altCable.id)).toBe(machine.id)
  const day=[row(rower)]
  const repeated = [new Set([machine.id]),new Set([machine.id])]
  const eligible = all.filter(e=>!prefs.choices.has(e.id))
  for (const alt of ['A','B'] as const) {
    expect(variedCore(day,day,eligible,alt,repeated,prefs.explicitRank).at(-1)?.exercise_id).toBe(machine.id)
  }
  const reverse=swapPreferences([original,{...original,exerciseSwaps:[{from:machine.id,to:altCable.id}]}],all)
  expect(reverse.mainFor(machine.id)).toBe(altCable.id)
  expect(variedCore(day,day,all.filter(e=>!reverse.choices.has(e.id)),'A',repeated,reverse.explicitRank).at(-1)?.exercise_id).toBe(altCable.id)
  // El crunch inverso pasa al repertorio manual; no debe rellenar una sesión automáticamente.
  expect(variedCore(day,day,eligible.map(e=>e.id===machine.id?{...e,available:false}:e),'B',repeated,prefs.explicitRank).map(i=>i.exercise_id)).not.toContain(otherFlexion.id)
})

describe('rotación de core basada en series realizadas', () => {
  const wheel = ex('Rueda abdominal'), twist = ex('Giro ruso con kettlebell'), raise = ex('Elevaciones de piernas colgado')
  const side = ex('Plancha lateral'), pause = ex('Pallof press con pausa'), alias = ex('Plancha')
  const coreCatalog = [...catalog, wheel, twist, raise, side, pause, alias]
  const day = [row(rower)]
  it('incluye rueda, giro y elevaciones cuando liberan los patrones repetidos', () => {
    const history = [new Set([plank.id,machine.id,cable.id,side.id]),new Set([alias.id,machine.id,cable.id,side.id]),new Set([plank.id,machine.id,cable.id,side.id])]
    const selected = variedCore(day,day,coreCatalog,'A',history).map(i=>i.exercise_id)
    expect(selected).toEqual([rower.id,wheel.id,twist.id,raise.id])
  })
  it('no autoelige Pallof, ni repite por cuarta vez aunque falte alternativa', () => {
    const history = [new Set([plank.id,machine.id,pallof.id]),new Set([alias.id,machine.id,pause.id]),new Set([plank.id,machine.id,pallof.id])]
    const selected = variedCore(day,day,[rower,plank,alias,machine,pallof,pause],'B',history).map(i=>i.exercise_id)
    expect(selected).toEqual([rower.id])
    expect(variedCore(day,day,[rower,pallof,pause],'B').map(i=>i.exercise_id)).toEqual([rower.id])
    expect(variedCore(day,day,[rower,pallof,pause],'B',[],new Map([[pallof.id,1]])).map(i=>i.exercise_id)).toContain(pallof.id)
  })
  it('cuenta los alias de crunch en máquina y la polea de la misma familia para que no salgan por cuarta vez',()=>{
    const aliasMachine={...ex('Crunch en máquina abdominal'),preference:5}
    const all=[rower,machine,aliasMachine,cable,raise]
    const history=[new Set([machine.id]),new Set([cable.id]),new Set([aliasMachine.id])]
    const decision=new Map([[machine.id,1]])
    expect(variedCore(day,day,all,'A',history,decision).map(i=>i.exercise_id)).toEqual([rower.id,raise.id])
    expect(variedCore(day,day,all,'A',history.slice(0,2),decision).map(i=>i.exercise_id)).toContain(machine.id)
    expect(variedCore(day,day,all,'B',history,decision).map(i=>i.exercise_id)).toEqual([rower.id,raise.id])
  })
  it('omite una familia agotada sin bloquear que el usuario elija el crunch en máquina',()=>{
    const machineAlias=ex('Crunch en máquina')
    const all=[rower,machine,machineAlias,cable]
    const history=[new Set([machine.id]),new Set([machine.id]),new Set([machine.id])]
    const items=variedCore(day,day,all,'A',history)
    expect(items.map(i=>i.exercise_id)).toEqual([rower.id])
    expect(additionalExerciseOptions(plan(items),all,'crunch máquina').map(e=>e.id)).toEqual([machine.id,machineAlias.id])
  })
  it('no cuenta calentamientos o sesiones sin core; sí cuenta guiado guardado y series añadidas', () => {
    const histories = completedCoreHistory([
      {id:'a',sets:[{exercise_id:rower.id,is_warmup:false},{exercise_id:plank.id,is_warmup:true}],workout_plan:null},
      {id:'b',sets:[],workout_plan:{guidedCore:{moves:[side.id,side.id]}}},
      {id:'c',sets:[{exercise_id:wheel.id,is_warmup:false},{exercise_id:wheel.id,is_warmup:false}],workout_plan:{items:[row(machine)]}},
      {id:'d',sets:[{exercise_id:twist.id,is_warmup:false}],workout_plan:null},
    ], coreCatalog)
    expect(histories.map(ids=>[...ids])).toEqual([[side.id],[wheel.id],[twist.id]])
  })
})

it('recognizes supported straight-leg raise as a distinct core exercise and same movement for rotation',async()=>{
 const { ROMAN_CHAIR_LEGS_SEED }=await import('./manualExercise')
 const {corePattern,nearDuplicateKey,availableForWorkout}=await import('./sessionDesign')
 const ex={...ROMAN_CHAIR_LEGS_SEED,id:'roman'}, hanging={...ex,id:'hanging',name:'Elevaciones de piernas colgado'}
 expect(corePattern(ex)).toBe('flexion');expect(nearDuplicateKey(ex)).toBe(nearDuplicateKey(hanging));expect(availableForWorkout(ex)).toBe(true)
})
