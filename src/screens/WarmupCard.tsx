import { useState } from 'react'
import { getWarmupGuide } from '../data/warmupGuides'
import type { GeneralWarmupPlan } from '../lib/generalWarmup'
import GuideAnimation from './GuideAnimation'

type Step = GeneralWarmupPlan['steps'][number]

function WarmupStep({ step, open, onToggle }: {
  step: Step
  open: boolean
  onToggle: (isOpen: boolean) => void
}) {
  const guide = getWarmupGuide(step.id, step.label)
  return <li>
    <strong>{step.label}</strong><span>{step.seconds % 60 === 0 ? step.seconds / 60 + ' min' : step.seconds + ' s'}</span>
    <details open={open} onToggle={event => {
      if (event.target === event.currentTarget) onToggle(event.currentTarget.open)
    }}>
      <summary aria-label={'Cómo hacerlo: ' + step.label}>Cómo hacerlo</summary>
      <p>{step.cue}</p>
      {open && guide && <GuideAnimation key={guide.video} guide={guide} />}
    </details>
  </li>
}

export default function WarmupCard({ plan }: { plan: GeneralWarmupPlan }) {
  const [expanded, setExpanded] = useState(false)
  const [openStep, setOpenStep] = useState<string | null>(null)
  return <section className="card hoy-warmup" aria-label="Calentamiento dinámico">
    <details className="warmup-disclosure" onToggle={event => {
      if (event.target !== event.currentTarget) return
      const open = event.currentTarget.open
      setExpanded(open)
      if (!open) setOpenStep(null)
    }}>
      <summary>{plan.focus === 'leg-mobility' ? 'Calentamiento · Movilidad de pierna' : plan.focus === 'shoulder-mobility' ? 'Calentamiento · Hombros' : 'Calentamiento'} · {plan.minutes} min</summary>
      <ul>{plan.steps.map(step => <WarmupStep
        key={step.id}
        step={step}
        open={expanded && openStep === step.id}
        onToggle={open => setOpenStep(current => {
          if (open && expanded) return step.id
          return current === step.id ? null : current
        })}
      />)}</ul>
      <p className="muted">{plan.focus === 'leg-mobility' ? 'Muévete despacio y sin dolor. No fuerces el recorrido: la idea es preparar la primera serie, no cansarte.' : plan.focus === 'shoulder-mobility' ? 'Usa carga mínima, sin buscar fatiga. Acorta el movimiento u omítelo si molesta.' : 'Sigue el orden indicado, con movimientos lentos y un rango cómodo.'}</p>
    </details>
  </section>
}
