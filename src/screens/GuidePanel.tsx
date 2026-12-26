import { GUIDES } from '../data/guides'
import type { Exercise } from '../types'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideInstructions from './GuideInstructions'
import ExerciseGuideMedia from './ExerciseGuideMedia'

export default function GuidePanel({exercise}:{exercise:Exercise}){
  const animation=getAnimatedGuide(exercise.name)
  const guide=GUIDES[exercise.name] ?? (animation ? GUIDES[animation.guideName] : undefined)
  return <section className="card exercise-short-guide">
    <h3>Cómo hacerlo</h3>
    {guide
      ? <GuideInstructions guide={guide} details={<ExerciseGuideMedia animation={animation} />} />
      : <><ExerciseGuideMedia animation={animation}/><p className="muted">Guía técnica propia aún no disponible para esta variante.</p></>}
    {!animation && <p className="muted">Animación 3D propia aún no disponible para esta variante.</p>}
  </section>
}
