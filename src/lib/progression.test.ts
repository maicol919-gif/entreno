import { describe, expect, it } from 'vitest'
import { suggest, totalLoad } from './progression'
import { cardioFor, isDeload, mesocycleWeek, pendingDays, prescribe } from './plan'
import type { PastSession, RoutineItem } from '../types'

const mk = (sets: [number, number, number | null][]): PastSession => ({
  session_id: 's',
  date: '2026-09-29',
  note: '',
  sets: sets.map(([reps, load_kg, rir], i) => ({ reps, load_kg, rir, set_number: i + 1 })),
})

const base = { sets: 3, repMin: 8, repMax: 12, rirTarget: 2, loadType: 'total' as const, increment: 2.5 }

describe('suggest', () => {
  it('sin historial pide elegir carga', () => {
    expect(suggest({ ...base, last: null }).kind).toBe('new')
  })
  it('sube carga si todas las series llegan al tope con RIR suficiente', () => {
    const r = suggest({ ...base, last: mk([[12, 50, 2], [12, 50, 2], [12, 50, 3]]) })
    expect(r.kind).toBe('raise')
    expect(r.targets[0]).toEqual({ reps: 8, load_kg: 52.5 })
  })
  it('no sube si el RIR fue menor al objetivo', () => {
    const r = suggest({ ...base, last: mk([[12, 50, 1], [12, 50, 2], [12, 50, 2]]) })
    expect(r.kind).toBe('repeat')
  })
  it('reduce el objetivo si alguna serie quedó por debajo de la reserva', () => {
    const r = suggest({ ...base, last: mk([[10, 50, 2], [9, 50, 2], [8, 50, 1]]) })
    expect(r.targets).toEqual(Array(3).fill({ reps: 8, load_kg: 50 }))
    expect(r.effortLimited).toBe(true)
  })
  it('explica el 25-nov: no salta de 12 a 13 reps ni esconde el intento de 4,5 kg', () => {
    const last = { ...mk([[12, 2.3, 1], [9, 4.5, 0]]), date: '2026-11-25' }
    const r = suggest({ ...base, last, repMin: 10, repMax: 15, loadType: 'per_hand' })
    expect(r.kind).toBe('repeat')
    expect(r.targets).toEqual(Array(3).fill({ reps: 11, load_kg: 2.3 }))
    expect(r.message).toContain('4,5 kg por mano (9 reps, RIR 0)')
    expect(r.message).toContain('2,3 kg por mano')
  })
  it('mantiene reps con RIR desconocido hasta confirmar la reserva', () => {
    const r = suggest({ ...base, last: mk([[9, 50, null], [9, 50, 2]]) })
    expect(r.targets[0]).toEqual({reps:9,load_kg:50})
    expect(r.effortLimited).toBe(true)
  })
  it('permite sumar reps con esfuerzo comparable y suficiente', () => {
    const r = suggest({ ...base, last: mk([[9, 50, 2], [9, 50, 2], [9,50,3]]) })
    expect(r.targets[0]).toEqual({reps:10,load_kg:50})
  })
  it('no vuelve a recomendar una carga mayor que ya falló aunque la base esté al tope', () => {
    const r = suggest({ ...base, last: mk([[12, 50, 2], [12, 50, 2], [12, 50, 2], [7, 52.5, 0]]) })
    expect(r.kind).toBe('repeat')
    expect(r.targets[0]).toEqual({ reps: 12, load_kg: 50 })
  })
  it('explica la misma decisión cuando menos asistencia significa más esfuerzo', () => {
    const r = suggest({ ...base, loadType: 'assistance', last: mk([[10, 20, 1], [7, 15, 0]]) })
    expect(r.targets[0]).toEqual({ reps: 9, load_kg: 20 })
    expect(r.message).toContain('15 kg de ayuda (7 reps, RIR 0)')
  })
  it('no bloquea la progresión si la carga más exigente ya cumplió reps y reserva', () => {
    const r = suggest({ ...base, last: mk([[12, 50, 2], [12, 50, 2], [12, 50, 2], [8, 52.5, 2]]) })
    expect(r.kind).toBe('raise')
    expect(r.targets[0]).toEqual({ reps: 8, load_kg: 52.5 })
  })
  it('con pirámide usa la carga más exigente repetida (press militar 25-sep)', () => {
    const r = suggest({ ...base, last: mk([[12, 10, 2], [10, 10, 2], [10, 12.5, 2], [8, 12.5, 2], [6, 15, 2]]) })
    expect(r.targets.every((t) => t.load_kg === 12.5)).toBe(true)
    expect(r.targets[0].reps).toBe(10)
  })
  it('curl martillo 24-sep: base 20 kg', () => {
    const r = suggest({ ...base, last: mk([[12, 17.5, 2], [10, 17.5, 2], [10, 20, 1], [8, 20, 1], [6, 20, 1]]) })
    expect(r.targets[0].load_kg).toBe(20)
  })
  it('fondos 29-sep: base 13.6 kg y, como superó el tope de reps, baja la ayuda a 6.8', () => {
    const r = suggest({ ...base, loadType: 'assistance', increment: 6.8, rirTarget: 1, last: mk([[15, 20.4, 3], [15, 13.6, 3], [15, 13.6, 1], [15, 13.6, 1]]) })
    expect(r.kind).toBe('raise')
    expect(r.targets[0].load_kg).toBe(6.8)
  })
  it('sin repeticiones registradas usa el rango mínimo', () => {
    const r = suggest({ ...base, last: { session_id: 's', date: '2026-09-29', note: '', sets: [{ reps: null, load_kg: 12.5, rir: 2, set_number: 1 }, { reps: null, load_kg: 12.5, rir: 2, set_number: 2 }] } })
    expect(r.targets[0]).toEqual({ reps: 8, load_kg: 12.5 })
  })
  it('en ejercicios con ayuda la carga baja', () => {
    const r = suggest({ ...base, loadType: 'assistance', increment: 6.8, last: mk([[12, 13.6, 2], [12, 13.6, 2], [12, 13.6, 2]]) })
    expect(r.kind).toBe('raise')
    expect(r.targets[0].load_kg).toBe(6.8)
  })
  it('does not increase load on incomplete or mixed heavier attempts', () => {
    const good = [[12,50,2],[12,50,2],[12,50,2]] as [number,number,number|null][]
    const last = mk([...good,[12,52.5,2],[6,52.5,0]])
    expect(suggest({...base,last})).toMatchObject({kind:'repeat',effortLimited:true})
    const unmeasured = {...mk(good),sets:[...mk(good).sets,{set_number:4,load_kg:52.5,reps:null,rir:null}]}
    expect(suggest({...base,last:unmeasured}).kind).toBe('repeat')
    const missingSameLoad = {...mk(good),sets:[...mk(good).sets,{set_number:4,load_kg:50,reps:null,rir:2}]}
    expect(suggest({...base,last:missingSameLoad}).kind).toBe('repeat')
  })
  it('does not propose added kg for bodyweight or a lower assistance load from zero', () => {
    const last=mk([[12,0,2],[12,0,2],[12,0,2]])
    expect(suggest({...base,last,loadType:'bodyweight'}).kind).toBe('repeat')
    expect(suggest({...base,last,loadType:'assistance'})).toMatchObject({kind:'repeat',targets:[{reps:12,load_kg:0},{reps:12,load_kg:0},{reps:12,load_kg:0}]})
  })
  it('la ayuda nunca baja de 0', () => {
    const r = suggest({ ...base, loadType: 'assistance', increment: 6.8, last: mk([[12, 3, 2], [12, 3, 2], [12, 3, 2]]) })
    expect(r.targets[0].load_kg).toBe(0)
  })
})

describe('totalLoad', () => {
  it('discos por lado + barra', () => {
    expect(totalLoad(10, 'plates_per_side_plus_bar', 20)).toBe(40)
  })
})

describe('plan', () => {
  const item: RoutineItem = { id: 'i', day_id: 'd', exercise_id: 'e', position: 1, sets: 3, rep_min: 8, rep_max: 12, rir_target: 2, start_week: 1, note: null }
  it('pierna: 2 series y RIR 3 las semanas 1-3', () => {
    const p = prescribe(item, 'Cuádriceps', 2)
    expect(p.sets).toBe(2)
    expect(p.rirTarget).toBe(3)
  })
  it('pierna: series completas en semana 4 y RIR normal desde la 5', () => {
    expect(prescribe(item, 'Cuádriceps', 4).sets).toBe(3)
    expect(prescribe(item, 'Cuádriceps', 5).rirTarget).toBe(2)
  })
  it('torso no tiene arranque suave', () => {
    expect(prescribe(item, 'Pecho', 1).sets).toBe(3)
  })
  it('descarga cada 7 semanas reduce a la mitad', () => {
    expect(isDeload(7)).toBe(true)
    expect(prescribe(item, 'Pecho', 7).sets).toBe(2)
  })
  it('semana del mesociclo desde el lunes de inicio', () => {
    expect(mesocycleWeek('2026-09-28', new Date('2026-10-01T10:00:00'))).toBe(1)
    expect(mesocycleWeek('2026-09-28', new Date('2026-10-05T10:00:00'))).toBe(2)
  })
})

describe('cardioFor', () => {
  it('días 2, 3 y 5 (torso): hasta nivel dura', () => {
    for (const d of [2, 3, 5]) expect(cardioFor(d, 2)).toEqual({ cap: 'dura', optional: false })
  })
  it('días 1 y 4 (pierna): como máximo media y opcional', () => {
    expect(cardioFor(1, 2)).toEqual({ cap: 'media', optional: true })
    expect(cardioFor(4, 2)).toEqual({ cap: 'media', optional: true })
  })
  it('semana de descarga: solo suave', () => {
    expect(cardioFor(1, 7)?.cap).toBe('suave')
  })
  it('fuera de los días 1-5 no hay cardio programado', () => {
    expect(cardioFor(6, 1)).toBeNull()
  })
})
