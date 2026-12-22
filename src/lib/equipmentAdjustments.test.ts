import { describe, expect, it } from 'vitest'
import { adjustmentFields, adjustmentKey, readAdjustments, validAdjustments } from './equipmentAdjustments'

const fields = (name: string, equipment: string) => adjustmentFields({ name, equipment })
const ids = (name: string, equipment: string) => fields(name, equipment).map(f => f.id)
describe('ajustes contextualizados', () => {
  it('solo ofrece altura y accesorio en polea', () => {
    for (const name of ['Elevación lateral polea baja', 'Extensión tríceps polea alta', 'Curl de pie', 'Face pull', 'Remo en polea']) {
      expect(ids(name, 'Polea')).toEqual(['pulley', 'handle'])
    }
    expect(ids('Jalón al pecho', 'Polea / máquina')).toEqual(['thigh', 'handle'])
  })
  it('distingue ajustes de diferentes máquinas y bancos', () => {
    expect(ids('Press de pecho máquina horizontal','Máquina')).toEqual(['seat','back','start'])
    expect(ids('Extensión unilateral de cuádriceps','Máquina')).toEqual(['seat','back','roller','start'])
    expect(ids('Curl femoral sentado','Máquina')).toEqual(['seat','back','thigh','roller','start'])
    expect(ids('Curl femoral tumbado','Máquina')).toEqual(['roller','start'])
    expect(ids('Remo unilateral máquina','Máquina')).toEqual(['seat','chest-pad'])
    expect(ids('Press banca inclinado mancuernas','Mancuernas y banco')).toEqual(['incline'])
    expect(ids('Sentadilla Smith','Smith')).toEqual(['bar','safety'])
    expect(ids('Sentadilla Perfect Squat','Perfect Squat (palanca con discos)')).toEqual(['pad','start'])
  })
  it('no pide ajustes en ejercicios sin equipo regulable', () => {
    for (const [name,equipment] of [['Curl martillo','Mancuernas'],['Peso muerto rumano barra','Barra'],['Sentadilla búlgara','Mancuernas y banco'],['Crunch','Peso corporal'],['Fondos libres','Fondos asistidos']]) {
      expect(ids(name,equipment)).toEqual([])
    }
  })
  it('permite posiciones numeradas y sin mando, sin texto ni valores inventados', () => {
    const f = fields('Extensión tríceps','Polea')
    expect(validAdjustments(f,{pulley:'7',handle:'Cuerda',seat:'3',back:'2',other:'anything'})).toEqual({pulley:'7',handle:'Cuerda'})
    expect(validAdjustments(f,{pulley:'no-adjustment',handle:''})).toEqual({pulley:'no-adjustment'})
    expect(validAdjustments(f,{pulley:'posición libre',handle:'inventado'})).toEqual({})
    expect(readAdjustments(f,'{"pulley":"Alta","handle":"Asa individual"}')).toEqual({pulley:'Alta',handle:'Asa individual'})
    expect(readAdjustments(f,'broken')).toEqual({})
    expect(adjustmentKey('one')).not.toBe(adjustmentKey('two'))
  })
})
