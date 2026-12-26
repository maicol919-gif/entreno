import { exerciseDisplayName } from '../lib/exerciseNames'
import { useMemo, useState } from 'react'
import { useData } from '../store'
import { GUIDES } from '../data/guides'
import type { Exercise } from '../types'
import { exerciseLibraryGroups, libraryEquipment, type LibraryGroup } from '../lib/exerciseLibrary'
import { getAnimatedGuide } from '../data/animatedGuides'
import GuideInstructions from './GuideInstructions'
import ExerciseGuideMedia from './ExerciseGuideMedia'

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

  const hasFilters=query!==''||muscle!=='Todos'||equipment!=='Todos'||!availableOnly
  const clearFilters=()=>{setQuery('');setMuscle('Todos');setEquipment('Todos');setAvailableOnly(true);setOpen(null)}
  return <div className="screen library-screen">
    <h2>Biblioteca de ejercicios</h2>
    <p className="muted">Busca por nombre, músculo o equipo. Abre un ejercicio para ver su técnica y animación.</p>
    <section className="card exercise-library-filters">
      <input aria-label="Buscar ejercicio" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ejercicio, músculo o equipo…" />
      <div className="exercise-library-filter-row">
        <label>Músculo<select value={muscle} onChange={(e) => setMuscle(e.target.value)}>{muscles.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Equipo<select value={equipment} onChange={(e) => setEquipment(e.target.value)}>{equipmentTypes.map((e) => <option key={e}>{e}</option>)}</select></label>
      </div>
      <label className="exercise-library-toggle"><input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} /> Solo ejercicios disponibles</label>
    </section>
    <div className="library-result-bar"><p className="muted" role="status">{groups.length} {groups.length === 1 ? 'ficha' : 'fichas'}</p>{hasFilters&&<button className="link" onClick={clearFilters}>Limpiar filtros</button>}</div>
    {groups.map(group => <LibraryCard key={group.key} group={group} expanded={open === group.key} onToggle={() => setOpen(open === group.key ? null : group.key)} />)}
    {groups.length === 0 && <section className="card evolution-empty"><strong>No encontramos ejercicios</strong><p>Prueba otra palabra o restablece los filtros.</p>{availableOnly&&<button className="link" onClick={()=>setAvailableOnly(false)}>Mostrar también los no disponibles</button>}</section>}
  </div>
}

function LibraryCard({ group, expanded, onToggle }: { group: LibraryGroup; expanded: boolean; onToggle: () => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const {primary,variants} = group
  const ex = variants.find(variant => variant.id === selected) ?? primary
  return <section className="card exercise-library-card">
    <button className="exercise-library-heading" aria-expanded={expanded} onClick={() => {setSelected(null); onToggle()}}>
      <span><strong>{exerciseDisplayName(primary)}</strong><small>{primary.muscle_primary}{primary.equipment ? ` · ${primary.equipment}` : ''}{variants.length ? ` · +${variants.length} ${variants.length === 1 ? 'variante' : 'variantes'}` : ''}</small></span>
      <span className="count" aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>
    {expanded && <div className="exercise-library-detail">
      {variants.length > 0 && <label className="exercise-library-variant">Ver técnica de
        <select value={ex.id} onChange={event => setSelected(event.target.value)}>{[primary,...variants].map(item => <option key={item.id} value={item.id}>{exerciseDisplayName(item)}{item.equipment ? ` · ${item.equipment}` : ''}</option>)}</select>
      </label>}
      <ExerciseTechnique key={ex.id} ex={ex} />
    </div>}
  </section>
}

function ExerciseTechnique({ ex }: { ex: Exercise }) {
  const animation = getAnimatedGuide(ex.name)
  const guideName = animation?.guideName ?? ex.name
  const guide = GUIDES[ex.name] ?? GUIDES[guideName]
  return <>
      {!ex.available && <p className="warn-text">Marcado como no disponible en Entreno.</p>}
      {!!ex.muscles_secondary.length && <p><strong>También trabaja:</strong> {ex.muscles_secondary.join(', ')}</p>}
      {guide ? <GuideInstructions guide={guide} details={<ExerciseGuideMedia animation={animation} />} /> : <><ExerciseGuideMedia animation={animation}/><p className="muted">Guía técnica propia aún no disponible para esta variante.</p></>}
      {!animation && <p className="muted">Animación 3D propia aún no disponible para esta variante.</p>}
  </>
}
