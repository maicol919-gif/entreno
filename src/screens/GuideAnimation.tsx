import { useState } from 'react'
import type { AnimatedGuide } from '../data/animatedGuides'

const base = import.meta.env.BASE_URL + 'exercise-guides/'

export default function GuideAnimation({ guide }: { guide: AnimatedGuide }) {
  const [unavailable, setUnavailable] = useState(false)
  return <figure className="guide-animation">
    {unavailable
      ? <>
        <img src={base + guide.poster} width={guide.width} height={guide.height} alt={guide.description} />
        <p className="muted" role="status">No se pudo cargar la animación 3D. Puedes seguir la guía escrita.</p>
        <button type="button" className="link" onClick={() => setUnavailable(false)}>Reintentar animación</button>
      </>
      : <video
        aria-label={guide.description}
        src={base + guide.video}
        poster={base + guide.poster}
        width={guide.width}
        height={guide.height}
        preload="none"
        controls
        playsInline
        loop
        muted
        onError={() => setUnavailable(true)}
      />}
    {guide.variantNote && <figcaption className="muted">{guide.variantNote}</figcaption>}
  </figure>
}
