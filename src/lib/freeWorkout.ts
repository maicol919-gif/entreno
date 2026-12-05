import type { Exercise } from '../types'

export type FreeStyle = 'functional' | 'calisthenics' | 'hybrid'
export type FreeGear = 'body' | 'dumbbells' | 'treadmill' | 'pullup'
export interface FreeStep { name:string; seconds:number; kind:'warmup'|'work'|'rest'|'cooldown' }
export const STYLE:Record<FreeStyle,{name:string;caption:string;icon:string}> = {
  functional:{name:'Funcional',caption:'Circuitos · tipo CrossFit',icon:'M13 1 4 13h7l-1 10 10-13h-7z'},
  calisthenics:{name:'Calistenia',caption:'Peso corporal',icon:'M2 4h20M6 4v7l6 3 6-3V4m-6 10v8M9 22l3-3 3 3m0-14a2 2 0 1 1-4 0 2 2 0 0 1 4 0'},
  hybrid:{name:'Híbrido',caption:'Cardio + fuerza · tipo HYROX',icon:'m2 17 5-7 4 4 5-8h6m-4-3 4 3-4 3M5 22h15'},
}
export const GEAR:Record<FreeGear,string>={body:'Peso corporal',dumbbells:'Mancuernas',treadmill:'Cinta',pullup:'Barra de dominadas'}
const moves:Record<FreeStyle,[string,FreeGear][]> = {
 functional:[['Sentadilla al aire','body'],['Remo con mancuerna','dumbbells'],['Flexiones inclinadas','body'],['Paseo del granjero','dumbbells'],['Marcha rápida en el sitio','body']],
 calisthenics:[['Flexiones inclinadas','body'],['Dominadas controladas','pullup'],['Sentadilla al aire','body'],['Puente de glúteos','body'],['Plancha frontal','body']],
 hybrid:[['Cinta a ritmo cómodo','treadmill'],['Marcha rápida en el sitio','body'],['Remo con mancuerna','dumbbells'],['Sentadilla al aire','body'],['Paseo del granjero','dumbbells'],['Flexiones inclinadas','body']],
}
export function generateFree(style:FreeStyle,minutes:number,gear:ReadonlySet<FreeGear>,catalog:Exercise[]): FreeStep[]{
  const blocked = new Set(catalog.filter(x=>x.avoid_in_plans || !x.available).map(x=>x.name.toLowerCase()))
  const options=moves[style].filter(([name,g])=>gear.has(g)&&!blocked.has(name.toLowerCase()))
  if (!options.length || !Number.isInteger(minutes) || minutes<15 || minutes>60) return []
  const stations=options.filter(([,g],i)=>!(style==='hybrid'&&g==='body'&&i===1&&options[0][1]==='treadmill'))
  const seconds=minutes*60
  const out:FreeStep[]=[{name:'Calentamiento suave',seconds:240,kind:'warmup'}]
  let remaining=seconds-420,index=0
  while(remaining>0){
    const [name,g]=stations[index%stations.length]
    const work=Math.min(remaining,style==='hybrid'&&g==='treadmill'?120:style==='calisthenics'?30:40)
    out.push({name,seconds:work,kind:'work'})
    remaining-=work
    const rest=Math.min(remaining,style==='calisthenics'?45:30)
    if(rest>0)out.push({name:'Descanso y cambio',seconds:rest,kind:'rest'})
    remaining-=rest
    index++
  }
  out.push({name:'Vuelta a la calma',seconds:180,kind:'cooldown'})
  return out
}
export function freePosition(steps:FreeStep[],elapsed:number){
  let start=0
  for(const [index,step] of steps.entries()){
    if(elapsed<start+step.seconds)return {index,step,left:start+step.seconds-elapsed}
    start+=step.seconds
  }
  return null
}
