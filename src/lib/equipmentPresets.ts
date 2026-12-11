export type EquipmentPreset = { station: string; adjustment: string }

const clean = (value: string) => value.trim().replace(/\s+/g, ' ')
export const stationLimit = 60
export const adjustmentLimit = 100
export const equipmentPresetsKey = (exerciseId: string) => 'entreno.equipment.v2.' + exerciseId
export const stationKey = (station: string) => clean(station).normalize('NFC').toLocaleLowerCase('es')

export function readEquipmentPresets(raw: string | null): EquipmentPreset[] {
  if (!raw) return []
  try {
    const entries: unknown = JSON.parse(raw)
    if (!Array.isArray(entries)) return []
    return entries.reduce<EquipmentPreset[]>((out, entry) => (
      typeof entry?.station === 'string' && typeof entry?.adjustment === 'string' &&
      clean(entry.station) && clean(entry.adjustment)
        ? putEquipmentPreset(out, entry.station, entry.adjustment)
        : out
    ), [])
  } catch { return [] }
}

export function putEquipmentPreset(presets: EquipmentPreset[], station: string, adjustment: string): EquipmentPreset[] {
  const label = clean(station).slice(0, stationLimit)
  const value = clean(adjustment).slice(0, adjustmentLimit)
  if (!label || !value) return presets
  const key = stationKey(label)
  if (!presets.some(preset => stationKey(preset.station) === key)) return [...presets, { station: label, adjustment: value }]
  return presets.map(preset => stationKey(preset.station) === key ? { station: label, adjustment: value } : preset)
}

// Reemplaza el registro original en su lugar; un nombre coincidente nunca pisa otro ajuste.
export function saveEquipmentPreset(
  presets: EquipmentPreset[], original: string | null, station: string, adjustment: string,
): { presets: EquipmentPreset[]; key: string } | { error: string } {
  const name = clean(station).slice(0, stationLimit)
  const value = clean(adjustment).slice(0, adjustmentLimit)
  if (!name || !value) return { error: 'Escribe un nombre y un ajuste.' }
  const key = stationKey(name)
  if (presets.some(p => stationKey(p.station) === key && key !== original)) {
    return { error: 'Ya guardaste una máquina con ese nombre. Elige otro nombre para no sobrescribirla.' }
  }
  if (original !== null && !presets.some(p => stationKey(p.station) === original)) {
    return { error: 'No se encontró la máquina original. Cierra y vuelve a abrir los ajustes.' }
  }
  return {
    key,
    presets: original === null
      ? [...presets, { station: name, adjustment: value }]
      : presets.map(p => stationKey(p.station) === original ? { station: name, adjustment: value } : p),
  }
}
