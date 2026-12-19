import { useState } from 'react'
import { GUIDES, VIDEOS, videoSearchUrl } from '../data/guides'
import type { Exercise } from '../types'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideInstructions from './GuideInstructions'
import GuideAnimation from './GuideAnimation'
import ExerciseGuideMedia from './ExerciseGuideMedia'

const artwork: Record<string,string> = {
  'Curl martillo':'curl-martillo-v2.webp',
  'Crunch':'crunch-suelo-v2.webp',
  'Plancha frontal':'plancha-frontal-v2.webp',
  'Plancha frontal inclinada':'plancha-inclinada-v2.webp',
  'Crunch abdominal máquina':'crunch-maquina-v2.webp',
  'Crunch en polea con cuerda':'crunch-polea-v2.webp',
  'Pallof press de pie':'pallof-v2.webp',
  'Pallof press con pausa':'pallof-v2.webp',
}
export default function GuidePanel({exercise}:{exercise:Exercise}){
  const [video,setVideo]=useState(false)
  const [loop,setLoop]=useState(false)
  const animation=getAnimatedGuide(exercise.name)
  const name=animation?.guideName ?? exercise.name
  const guide=GUIDES[exercise.name] ?? GUIDES[name]
  const img=artwork[name]
  const linked=VIDEOS[name]
  return <section className="card exercise-short-guide">
    <h3>Cómo hacerlo</h3>
    {guide && <GuideInstructions guide={guide} details={<ExerciseGuideMedia animation={animation} />} />}
    {!guide && animation && <GuideAnimation key={animation.video} guide={animation} />}
    {!animation&&img&&<figure>
      {loop ? <div className="guide-pose-sequence" role="img" aria-label={'Secuencia de dos posiciones: '+exercise.name} ><img src={import.meta.env.BASE_URL+'exercise-guides/'+img} alt="" /></div> :
        <><img src={import.meta.env.BASE_URL+'exercise-guides/'+img} alt={'Modelo 3D del ejercicio '+exercise.name+' en la posición inicial y final'}/><figcaption><span>Inicio</span><span>Final</span></figcaption></>}
      <button type="button" className="link" aria-pressed={loop} onClick={()=>setLoop(!loop)}>{loop?'Ver las dos posiciones':'Reproducir secuencia'}</button>
    </figure>}
    {!guide && <p className="muted">Guía propia aún no disponible para esta variante.</p>}
    {!animation&&linked&& !img && (video ? <div className="video"><iframe src={'https://www.youtube-nocookie.com/embed/'+linked+'?rel=0&playsinline=1'} title={exercise.name} allowFullScreen loading="lazy"/></div> : <button className="link" onClick={()=>setVideo(true)}>Ver demostración</button>)}
    {!animation&&!img&&!linked&&<a className="btnlink" href={videoSearchUrl(exercise.name,guide?.query)} target="_blank" rel="noreferrer">Buscar demostración</a>}
  </section>
}
