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
