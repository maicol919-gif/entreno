import { describe, expect, it } from 'vitest'
import { equipmentPresetsKey, putEquipmentPreset, readEquipmentPresets, saveEquipmentPreset, stationKey } from './equipmentPresets'

describe('ajustes del equipo', () => {
  it('separa ejercicios, gimnasios y máquinas', () => {
    let options = putEquipmentPreset([], 'Darko · Matrix 1', 'Asiento 3')
    options = putEquipmentPreset(options, 'Synergym · Matrix 1', 'Asiento 7')
    options = putEquipmentPreset(options, 'Darko · Matrix 2', 'Asiento 5')
    expect(options.map(p => p.adjustment)).toEqual(['Asiento 3', 'Asiento 7', 'Asiento 5'])
    expect(equipmentPresetsKey('prensa')).not.toEqual(equipmentPresetsKey('extensión'))
  })

  it('actualiza el equipo con el mismo nombre sin duplicarlo', () => {
    const old = putEquipmentPreset([], 'Darko   · Banco', 'Nivel 1')
    const next = putEquipmentPreset(old, '  darko · banco  ', '  Nivel  2  ')
    expect(next).toEqual([{ station: 'darko · banco', adjustment: 'Nivel 2' }])
    expect(stationKey('POLÉA')).toBe(stationKey('pole\u0301a'))
  })

  it('recupera registros válidos sin interpretar ajustes antiguos como perfiles', () => {
    expect(readEquipmentPresets('Banco 2')).toEqual([])
    const good = { station: 'Synergym · Polea', adjustment: 'Altura 7' }
    expect(readEquipmentPresets(JSON.stringify([null, good, {}, { station: '', adjustment: 'x' }]))).toEqual([good])
  })
})

describe('editar máquina', () => {
  const matrix = { station: 'Prensa Matrix (Darko)', adjustment: 'Asiento 4, respaldo 2' }
  const other = { station: 'Prensa Matrix (Synergym)', adjustment: 'Asiento 7' }
  const original = [matrix, other]
  it('renombra sin mover ni duplicar el registro y conserva el ajuste', () => {
    const next = saveEquipmentPreset(original, stationKey(matrix.station), '  Prensa izquierda  ', matrix.adjustment)
    expect(next).toEqual({ key: 'prensa izquierda', presets: [{ ...matrix, station: 'Prensa izquierda' }, other] })
    expect(original[0]).toBe(matrix)
    if ('presets' in next) expect(readEquipmentPresets(JSON.stringify(next.presets))).toEqual(next.presets)
  })
  it('admite cambios de mayúsculas y de ajuste en la misma máquina', () => {
    expect(saveEquipmentPreset(original, stationKey(matrix.station), matrix.station.toUpperCase(), 'Asiento 5')).toEqual({
      key: stationKey(matrix.station), presets: [{ station: matrix.station.toUpperCase(), adjustment: 'Asiento 5' }, other],
    })
  })
  it('impide sobrescribir otra máquina al renombrar o crear', () => {
    for (const key of [null, stationKey(matrix.station)]) {
      expect(saveEquipmentPreset(original, key, other.station.toUpperCase(), 'Asiento 2')).toHaveProperty('error')
    }
    expect(original).toEqual([matrix, other])
  })
  it('rechaza vacíos o un original inexistente y permite añadir otra máquina', () => {
    expect(saveEquipmentPreset(original, null, '  ', 'Asiento 2')).toHaveProperty('error')
    expect(saveEquipmentPreset(original, 'no-existe', 'Otra', 'Asiento 2')).toHaveProperty('error')
    expect(saveEquipmentPreset(original, null, 'Otra', 'Asiento 2')).toEqual({ key: 'otra', presets: [...original, { station: 'Otra', adjustment: 'Asiento 2' }] })
  })
})
