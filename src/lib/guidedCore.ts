import type { Exercise, SavedWorkout } from '../types'
import { availableForWorkout } from './sessionDesign'

export const CORE_TRACK = { title:'The Business', artist:'Tiësto', url:'https://music.amazon.es/tracks/B09VRHSQY5' }
type Slot = { id:string; name:string; hint:string }
export type CorePhase = { label:string; seconds:number; move?:Slot }
export type GuidedCoreLog = { seconds:number; moves:string[]; replacedItemIds:string[] }
const frontal = /^plancha(?: frontal)?(?: peso corporal)?$/i
const lateral = /^plancha lateral(?: con rodillas apoyadas)?$/i
const pallof = /^pallof press (?:de pie|con pausa)$/i
const bird = /^bird dog(?: en cuadrupedia)?$/i

const floorCrunch = /^crunch(?: en (?:suelo|colchoneta))?$/i

export function guidedPhases(catalog: readonly Exercise[], excluded: ReadonlySet<string>, recent: readonly ReadonlySet<string>[] = []): CorePhase[] {
  const families=[frontal,lateral,pallof,bird,floorCrunch]
  const family=(e:Exercise)=>families.findIndex(rule=>rule.test(e.name))
  const blocked = new Set(catalog.filter(e=>excluded.has(e.id)||e.avoid_in_plans||(e.preference??0)<0).map(family).filter(i=>i>=0))
  const available = catalog.filter(e => e.muscle_primary === 'Abdomen' && family(e)>=0 && !blocked.has(family(e)) && availableForWorkout(e))
    .sort((a,b) => rank(a)-rank(b) || (b.preference??0)-(a.preference??0))
  function rank(e:Exercise) {
    return recent.reduce((score,set,index) => score + (catalog.some(other=>set.has(other.id)&&family(other)===family(e)) ? recent.length-index : 0), 0)
  }
  const front=available.find(e=>frontal.test(e.name))
  const side=available.find(e=>lateral.test(e.name))
  const cable=available.find(e=>pallof.test(e.name))
  const balance=available.find(e=>bird.test(e.name))
  const flexion=available.find(e=>floorCrunch.test(e.name))
  const stability=[balance,front].filter((e):e is Exercise=>!!e).sort((a,b)=>rank(a)-rank(b))[0]
  const obliques=[side,cable].filter((e):e is Exercise=>!!e).sort((a,b)=>rank(a)-rank(b))[0]
  if(flexion && stability && obliques) {
    const moves: Slot[]=[
      {id:flexion.id,name:flexion.name,hint:'Eleva un poco los hombros y exhala. Hazlo solo si no molesta la cadera.'},
      {id:stability.id,name:stability.name,hint:stability===balance?'Alterna lados despacio, sin girar la pelvis.':'Antebrazos apoyados. Respira sin arquear la espalda.'},
      ...['izquierda','derecha'].map(lado=>({
        id:obliques.id,name:obliques.name+' · '+lado,
        hint:obliques===side?'Apoya ese lado y mantén el tronco alineado.':'Polea a ese lado; carga ligera, sin girarte.',
      })),
    ]
    return [...moves,...moves].flatMap((move,i)=>[
      ...(i===moves.length?[{label:'Vuelta 2',seconds:15}]
        : i?[{label:move.id===moves[(i-1)%moves.length]?.id?'Cambia de lado':'Cambio',seconds:5}]:[]),
      {label:'Movimiento',seconds:15,move},
    ])
  }
  const groups = [
    front && { ex:front, hints:['Antebrazos apoyados. Respira sin arquear la espalda.'] },
    side && { ex:side, hints:['Apoyo izquierdo. Mantén el tronco alineado.', 'Apoyo derecho. Mantén el tronco alineado.'] },
    balance && { ex:balance, hints:['Alterna lados despacio, sin girar la pelvis.'] },
    cable && { ex:cable, hints:['Polea a la izquierda; carga ligera, sin girarte.', 'Polea a la derecha; carga ligera, sin girarte.'] },
  ].flatMap(g=>g?[g]:[])
  // Prefer no equipment and avoid switching station to complete a circuit.
  const floor = groups.filter(g=>g.ex!==cable)
  const chosen=(floor.length>=2?floor:groups).sort((a,b)=>rank(a.ex)-rank(b.ex))
  if(chosen.length<2)return []
  const moves: Slot[]=chosen.flatMap(({ex,hints})=>hints.map((hint,i)=>({
    id:ex.id,
    name:ex.name+(hints.length===2?(i===0?' · izquierda':' · derecha'):''),
    hint,
  })))
  return moves.flatMap((move,i)=>[
    ...(i?[{ label:move.id===moves[i-1]?.id?'Cambia de lado':'Cambio',seconds:10 }]:[]),
    {label:'Movimiento',seconds:20,move},
  ])
}
export function corePosition(phases: readonly CorePhase[], elapsedMs: number) {
  let left = Math.max(0,elapsedMs)
  for(const [index,phase] of phases.entries()) {
    if(left<phase.seconds*1000)return { index, seconds:Math.ceil((phase.seconds*1000-left)/1000) }
    left-=phase.seconds*1000
  }
  return {index:phases.length,seconds:0}
}
export function replaceableCore(plan: SavedWorkout, exById: ReadonlyMap<string,Exercise>, counts: Readonly<Record<string,number>>) {
  if(!plan.guidedCoreEnabled || plan.guidedCore)return []
  const items=plan.items.filter(i=>(!i.manuallyAdded || i.optionalCore) && exById.get(i.exercise_id)?.muscle_primary==='Abdomen')
  if(items.some(i=>counts[i.exercise_id]>0 || plan.superset?.firstId===i.id || plan.superset?.secondId===i.id))return []
  return items
}
export function ordinaryItems<T extends {id:string}>(items: T[], log: GuidedCoreLog | undefined): T[] {
  return log?items.filter(i=>!log.replacedItemIds.includes(i.id)):items
}
