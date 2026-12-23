import type { Exercise } from '../types'
import { SEATED_CALF, LINEAR_LEG_PRESS } from './manualExercise'

type Machine = Pick<Exercise,'name'|'load_type'|'fixed_note'>
/** The plate-loaded calf variant was created for the photographed 43 kg machine.
 * Do not apply a base load to other equipment or to entries without that evidence.
 * Nominal display only; never use in stored loads or progression calculations. */
export function nominalMachineBase(ex:Machine|undefined) {
  if(ex?.load_type!=='per_side')return null
  if(ex.name===SEATED_CALF && /resistencia inicial 43 kg/i.test(ex.fixed_note??''))return 43
  if(ex.name===LINEAR_LEG_PRESS && /resistencia inicial 47 kg/i.test(ex.fixed_note??''))return 47
  return null
}
export function nominalLoad(ex:Machine|undefined, perSide:number|null|undefined) {
  const base=nominalMachineBase(ex)
  return base==null || perSide==null || !Number.isFinite(perSide) || perSide<0 ? null : base+2*perSide
}
export const nominalText = (ex:Machine|undefined,kg:number|null|undefined) => {
  const n=nominalLoad(ex,kg)
  return n==null ? '' : `${n.toLocaleString('es-ES',{maximumFractionDigits:2})} kg nominales (base ${nominalMachineBase(ex)} kg)`
}
export const nominalSuffix = (ex:Machine|undefined,kg:number|null|undefined) => {
  const n=nominalText(ex,kg)
  return n ? ` · ${n}` : ''
}
export const nominalMachineNote = (ex:Machine|undefined)=>`Solo para esta máquina fotografiada: ${nominalMachineBase(ex)} kg de base + los discos de ambos lados. Es carga nominal, no fuerza real por la inclinación o palanca. Si utilizas otra máquina, usa una variante diferente.`
