import { describe, expect, it } from 'vitest'
import { equipmentPresetsKey, putEquipmentPreset, readEquipmentPresets, stationKey } from './equipmentPresets'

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
