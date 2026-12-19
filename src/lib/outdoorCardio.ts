export const OUTDOOR_ACTIVITIES = ['Caminata al aire libre', 'Carrera al aire libre', 'Bicicleta al aire libre', 'Fútbol', 'Otra actividad'] as const
export function outdoorCardioLog(fields: FormData, today: string, id: string) {
  const activity = String(fields.get('activity') ?? '')
  const date = String(fields.get('date') ?? '')
  const minutes = Number(fields.get('minutes'))
  const rawDistance = String(fields.get('distance') ?? '').trim()
  const distance = rawDistance ? Number(rawDistance.replace(',', '.')) : null
  const note = String(fields.get('note') ?? '').trim()
  if (!OUTDOOR_ACTIVITIES.some(x => x === activity)) throw new Error('Elige una actividad.')
  const day = new Date(date + 'T12:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+day) || day.toISOString().slice(0, 10) !== date || date > today) throw new Error('Elige una fecha válida que no sea futura.')
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 360) throw new Error('Indica entre 1 y 360 minutos enteros.')
  if (distance !== null && (!Number.isFinite(distance) || distance <= 0 || distance > 300)) throw new Error('Escribe una distancia mayor que 0 y hasta 300 km, o deja el campo vacío.')
  if (note.length > 240) throw new Error('La nota no puede superar los 240 caracteres.')
  return { id, session_id: null, date, kind: 'otra' as const, machine: activity, minutes, distance_km: distance, note: note || null, protocol: { activity_source: 'outdoor_manual', save_id: id } }
}
