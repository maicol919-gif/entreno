import { useState } from 'react'
import { GUIDES, VIDEOS, videoSearchUrl } from '../data/guides'
import type { Exercise } from '../types'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideAnimation from './GuideAnimation'

const technique: Record<string,{cues:string[];avoid:string}> = {
  'Remo sentado en polea baja':{cues:['Torso firme. Lleva el agarre al abdomen.','Vuelve despacio.'],avoid:'Evita impulsarte hacia atrás.'},
  'Curl martillo':{cues:['Palmas enfrentadas y muñecas rectas.','Codos junto al cuerpo. Baja despacio.'],avoid:'Evita balancear el torso.'},
  'Plancha frontal':{cues:['Apoya antebrazos y coloca los codos debajo de los hombros.','Mantén el cuerpo alineado y sigue respirando.'],avoid:'Evita hundir la zona lumbar.'},
  'Plancha frontal inclinada':{cues:['Usa un apoyo alto y firme para los antebrazos.','Alinea hombros, cadera y tobillos.'],avoid:'Evita apoyarte en una superficie inestable.'},
  'Crunch abdominal máquina':{cues:['Planta los pies, siéntate firme y apoya los antebrazos antes de coger las asas altas.','Suelta el aire mientras acercas las costillas a la pelvis. Las manos acompañan el arco.','Haz una pausa breve y vuelve despacio sin perder el contacto con los apoyos.'],avoid:'No tires de las asas ni levantes la cadera.'},
  'Crunch en polea con cuerda':{cues:['Mantén la cuerda a los lados de tu cabeza.','Flexiona el tronco; vuelve de forma controlada.'],avoid:'Evita que todo el movimiento salga de la cadera.'},
  'Pallof press de pie':{cues:['Ponte de lado a la polea y empieza con las manos en el pecho.','Empuja hacia delante sin girar el tronco.'],avoid:'Evita rotar hacia el cable.'},
  'Pallof press con pausa':{cues:['Ponte de lado a la polea. Estira los brazos sin girar.','Mantén un instante y vuelve al pecho.'],avoid:'Evita rotar hacia el cable.'},
}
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
  const exact=technique[name]
  const guide=GUIDES[name]
  const img=artwork[name]
  const linked=VIDEOS[name]
  return <section className="card exercise-short-guide">
    <h3>Cómo hacerlo</h3>
    {animation && <GuideAnimation key={animation.video} guide={animation} />}
    {!animation&&img&&<figure>
      {loop ? <div className="guide-pose-sequence" role="img" aria-label={'Secuencia de dos posiciones: '+exercise.name} ><img src={import.meta.env.BASE_URL+'exercise-guides/'+img} alt="" /></div> :
        <><img src={import.meta.env.BASE_URL+'exercise-guides/'+img} alt={'Modelo 3D del ejercicio '+exercise.name+' en la posición inicial y final'}/><figcaption><span>Inicio</span><span>Final</span></figcaption></>}
      <button type="button" className="link" aria-pressed={loop} onClick={()=>setLoop(!loop)}>{loop?'Ver las dos posiciones':'Reproducir secuencia'}</button>
    </figure>}
    {exact ? <><ol>{exact.cues.map(i=><li key={i}>{i}</li>)}</ol><p className="fixed">{exact.avoid}</p></> : guide ? <><ol>{guide.steps.slice(0,2).map(i=><li key={i}>{i}</li>)}</ol>{guide.errors[0]&&<p className="fixed">Evita: {guide.errors[0]}</p>}</> : <p className="muted">Guía propia aún no disponible para esta variante.</p>}
    {!animation&&linked&& !img && (video ? <div className="video"><iframe src={'https://www.youtube-nocookie.com/embed/'+linked+'?rel=0&playsinline=1'} title={exercise.name} allowFullScreen loading="lazy"/></div> : <button className="link" onClick={()=>setVideo(true)}>Ver demostración</button>)}
    {!animation&&!img&&!linked&&<a className="btnlink" href={videoSearchUrl(exercise.name,guide?.query)} target="_blank" rel="noreferrer">Buscar demostración</a>}
  </section>
}
