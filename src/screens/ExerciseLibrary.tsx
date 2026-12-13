import { useMemo, useState } from 'react'
import { useData } from '../store'
import { GUIDES, VIDEOS, videoSearchUrl } from '../data/guides'
import type { Exercise } from '../types'
import { exerciseLibraryGroups, libraryEquipment, type LibraryGroup } from '../lib/exerciseLibrary'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideAnimation from './GuideAnimation'

export default function ExerciseLibrary() {
  const { exercises } = useData()
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState('Todos')
  const [equipment, setEquipment] = useState('Todos')
  const [availableOnly, setAvailableOnly] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const muscles = useMemo(() => ['Todos', ...new Set(exercises.map((e) => e.muscle_primary).filter(Boolean).sort())], [exercises])
  const equipmentTypes = useMemo(() => ['Todos', ...new Set(exercises.map(libraryEquipment).sort())], [exercises])
  const groups = useMemo(() => exerciseLibraryGroups(exercises, { query, muscle, equipment, availableOnly }), [exercises, query, muscle, equipment, availableOnly])

  return <div className="screen">
    <h2>Biblioteca de ejercicios</h2>
    <p className="muted">Una ficha por movimiento. Ábrela para ver la técnica u otra variante; puedes buscarla por nombre o equipo.</p>
    <section className="card exercise-library-filters">
      <input aria-label="Buscar ejercicio" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ejercicio, músculo o equipo…" />
      <div className="exercise-library-filter-row">
        <label>Músculo<select value={muscle} onChange={(e) => setMuscle(e.target.value)}>{muscles.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Equipo<select value={equipment} onChange={(e) => setEquipment(e.target.value)}>{equipmentTypes.map((e) => <option key={e}>{e}</option>)}</select></label>
      </div>
      <label className="exercise-library-toggle"><input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} /> Solo ejercicios disponibles</label>
    </section>
    <p className="muted">{groups.length} {groups.length === 1 ? 'ficha' : 'fichas'}</p>
    {groups.map(group => <LibraryCard key={group.key} group={group} expanded={open === group.key} onToggle={() => setOpen(open === group.key ? null : group.key)} />)}
    {groups.length === 0 && <section className="card"><p>No hay ejercicios que coincidan con esos filtros.</p><button className="link" onClick={() => { setQuery(''); setMuscle('Todos'); setEquipment('Todos') }}>Limpiar filtros</button></section>}
  </div>
}

function LibraryCard({ group, expanded, onToggle }: { group: LibraryGroup; expanded: boolean; onToggle: () => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const {primary,variants} = group
  const ex = variants.find(variant => variant.id === selected) ?? primary
  return <section className="card exercise-library-card">
    <button className="exercise-library-heading" aria-expanded={expanded} onClick={() => {setSelected(null); onToggle()}}>
      <span><strong>{primary.name}</strong><small>{primary.muscle_primary}{primary.equipment ? ` · ${primary.equipment}` : ''}{variants.length ? ` · +${variants.length} ${variants.length === 1 ? 'variante' : 'variantes'}` : ''}</small></span>
      <span className="count" aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>
    {expanded && <div className="exercise-library-detail">
      {variants.length > 0 && <label className="exercise-library-variant">Ver técnica de
        <select value={ex.id} onChange={event => setSelected(event.target.value)}>{[primary,...variants].map(item => <option key={item.id} value={item.id}>{item.name}{item.equipment ? ` · ${item.equipment}` : ''}</option>)}</select>
      </label>}
      <ExerciseTechnique key={ex.id} ex={ex} />
    </div>}
  </section>
}

function ExerciseTechnique({ ex }: { ex: Exercise }) {
  const animation = getAnimatedGuide(ex.name)
  const guideName = animation?.guideName ?? ex.name
  const guide = GUIDES[guideName]
  const video = VIDEOS[guideName]
  const hasDemo = !animation && ex.name === 'Jalón al pecho agarre neutro'
  return <>
      {!ex.available && <p className="warn-text">Marcado como no disponible en Entreno.</p>}
      {!!ex.muscles_secondary.length && <p><strong>También trabaja:</strong> {ex.muscles_secondary.join(', ')}</p>}
      {animation && <GuideAnimation key={animation.video} guide={animation} />}
      {hasDemo && <div className="exercise-library-animation"><span className="eyebrow">GUÍA ANIMADA INTERACTIVA</span><iframe title={`Animación: ${ex.name}`} src={`${import.meta.env.BASE_URL}demos/jalon-al-pecho/?embedded=1`} loading="lazy" /></div>}
      {guide ? <>
        <h4>Preparación</h4><p>{guide.setup}</p>
        <h4>Cómo hacerlo</h4><ol>{guide.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
        <h4>Evita</h4><ul>{guide.errors.map((err, i) => <li key={i}>{err}</li>)}</ul>
      </> : <p className="muted">Aún no hay una guía técnica escrita para este ejercicio.</p>}
      {!animation && !hasDemo && (video ? <details><summary>Ver referencia en video</summary><div className="exercise-library-video"><iframe title={`Video: ${ex.name}`} src={`https://www.youtube-nocookie.com/embed/${video}`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div></details> : <a className="link" href={videoSearchUrl(ex.name, guide?.query)} target="_blank" rel="noreferrer">Buscar demostración en YouTube ↗</a>)}
  </>
}
