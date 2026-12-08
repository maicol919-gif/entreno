import { useState } from 'react'
import { getWarmupGuide } from '../data/warmupGuides'
import type { GeneralWarmupPlan } from '../lib/generalWarmup'
import GuideAnimation from './GuideAnimation'

type Step = GeneralWarmupPlan['steps'][number]

function WarmupStep({ step, active }: { step: Step; active: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const guide = getWarmupGuide(step.id, step.label)
  return <li>
    <strong>{step.label}</strong><span>{step.seconds % 60 === 0 ? step.seconds / 60 + ' min' : step.seconds + ' s'}</span>
    <details onToggle={event => {
      if (event.target === event.currentTarget) setExpanded(event.currentTarget.open)
    }}>
      <summary>Cómo hacerlo</summary>
      <p>{step.cue}</p>
      {active && expanded && guide && <GuideAnimation key={guide.video} guide={guide} />}
    </details>
  </li>
}

export default function WarmupCard({ plan }: { plan: GeneralWarmupPlan }) {
  const [expanded, setExpanded] = useState(false)
  return <section className="card hoy-warmup" aria-label="Calentamiento dinámico">
    <details className="warmup-disclosure" onToggle={event => {
      if (event.target === event.currentTarget) setExpanded(event.currentTarget.open)
    }}>
      <summary>Calentamiento · {plan.minutes} min</summary>
      <ul>{plan.steps.map(step => <WarmupStep key={step.id} step={step} active={expanded} />)}</ul>
      <p className="muted">Ve despacio y usa un rango cómodo. Omite lo que moleste. Si llegas frío, puedes cambiar el primer tramo por una caminata suave.</p>
    </details>
  </section>
}
