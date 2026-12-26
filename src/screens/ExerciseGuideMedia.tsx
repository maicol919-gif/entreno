import { getAnimatedGuide, type AnimatedGuide } from '../data/animatedGuides'
import GuideAnimation from './GuideAnimation'

export default function ExerciseGuideMedia({ animation }: { animation?: AnimatedGuide }) {
  if (!animation) return null
  const seated = animation.guideName === 'Curl martillo' ? getAnimatedGuide('Curl martillo sentado') : undefined
  return <>
    <h4>Animación 3D</h4>
    <GuideAnimation key={animation.video} guide={animation} />
    {seated && <details>
      <summary>Ver la variante sentada</summary>
      <GuideAnimation key={seated.video} guide={seated} />
    </details>}
  </>
}
