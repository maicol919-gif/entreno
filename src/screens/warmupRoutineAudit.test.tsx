import {describe, expect, it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {buildGeneralWarmup} from '../lib/generalWarmup'
import {getWarmupGuide} from '../data/warmupGuides'
import WarmupCard from './WarmupCard'
const days = [
  ['Pierna A · cuádriceps y glúteos','Prensa de piernas','Cuádriceps',['Cuádriceps','Glúteos','Gemelos'],'leg-mobility'],
  ['Espalda, bíceps y core','Jalón al pecho','Espalda',['Espalda','Bíceps'],''],
  ['Pecho, hombros y tríceps','Press de pecho máquina horizontal','Pecho',['Pecho','Hombros','Tríceps'],'shoulder-mobility'],
  ['Pierna B · femoral y glúteos','Curl femoral sentado','Isquiotibiales',['Isquiotibiales','Glúteos','Gemelos'],'leg-mobility'],
  ['Torso completo, brazos y core','Jalón al pecho','Espalda',['Espalda','Pecho','Bíceps','Tríceps'],''],
] as const
describe('Secuencia única: los cinco días de la rutina',()=>{
  it.each(days)('%s mantiene una sola secuencia pertinente, sin selector', (name,firstExerciseName,firstMuscle,routineGroups,focus)=>{
    for (const targetMinutes of [45,90]) {
      const prep=(rotationIndex:number)=>buildGeneralWarmup({targetMinutes,legDay:name.startsWith('Pierna'),shoulderDay:/hombro|deltoide/i.test(name),rotationIndex,firstExerciseName,firstMuscle,routineGroups})
      for(let i=0;i<7;i++){
        const plan=prep(i), html=renderToStaticMarkup(<WarmupCard plan={plan}/>)
        expect(plan.focus??'').toBe(focus)
        expect((html.match(/class="warmup-disclosure"/g)??[]).length).toBe(1)
        expect(html).not.toMatch(/<select|<button[^>]+(?:radio|tab)/)
        expect(new Set(plan.steps.map(x=>x.id)).size).toBe(plan.minutes)
        expect(plan.steps.every(x=>!!getWarmupGuide(x.id,x.label))).toBe(true)
        expect(prep(i)).toEqual(plan)
        expect(prep(i+1).steps.map(x=>x.id)).not.toEqual(plan.steps.map(x=>x.id))
        if(name.startsWith('Espalda')) expect(plan.steps.every(x=>/^(easy-row|scap-glide|easy-curl|shoulder-set|pull-turn|elbow-pull|grip-release)$/.test(x.id))).toBe(true)
        if(name.startsWith('Torso')){
          expect(plan.steps.some(x=>/^(easy-row|scap-glide|easy-curl|shoulder-set|pull-turn|elbow-pull|grip-release)$/.test(x.id))).toBe(true)
          expect(plan.steps.some(x=>/^(easy-press|elbow-open|hands-extend|shoulder-roll|scap-push|forearm-turn|wrist-open)$/.test(x.id))).toBe(true)
        }
      }
    }
  })
})
