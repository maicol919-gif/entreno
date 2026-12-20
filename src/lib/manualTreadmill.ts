import { recordedCardioSeconds } from './cardioDuration'

export type RealTreadmillStep = { start_seconds: number; end_seconds: number; speed_kmh: number | null; incline_pct: number | null }
const asSeconds = (v: string) => {
  const match=/^(\d{1,3})(?::([0-5]\d))?$/.exec(v.trim())
  return match ? Number(match[1])*60+Number(match[2]??0) : NaN
}
const measure = (v: string, max: number) => {
  const s=v.trim().replace(',','.')
  return s==='?' || s==='' ? null : /^\d{1,2}(\.\d{1,2})?$/.test(s) && Number(s)<=max ? Number(s) : NaN
}

export function parseRealTreadmill(input: string) {
  const lines=input.trim().split(/\n/).map(x=>x.trim()).filter(Boolean)
  const steps: RealTreadmillStep[]=[]
  if (!input.trim() || lines.length>100) return { error:'Escribe entre 1 y 100 tramos.', steps }
  let end=0
  for(const [index,line] of lines.entries()) {
    const [range,speed='',incline='',...rest]=line.split(';')
    const parts=range.split(/[-–—]/)
    const start=asSeconds(parts[0]), next=asSeconds(parts[1]??'')
    const speed_kmh=measure(speed,35), incline_pct=measure(incline,45)
    if(parts.length!==2 || rest.length || start!==end || !Number.isFinite(next) || next<=start
      || Number.isNaN(speed_kmh) || Number.isNaN(incline_pct) || next>6*3600) {
      return {error:`Revisa el tramo ${index+1}: usa tiempos seguidos desde 0 y el formato inicio-fin; velocidad; inclinación.`,steps:[]}
    }
    steps.push({start_seconds:start,end_seconds:next,speed_kmh,incline_pct})
    end=next
  }
  return {steps, seconds:end}
}

export function formatTreadmillTimestamp(seconds:number) {
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
}
type TreadmillRecord = { machine: string | null; minutes: number; protocol: unknown }
const asProtocol = (protocol: unknown) => protocol && typeof protocol==='object' && !Array.isArray(protocol)
  ? protocol as Record<string, unknown> : null

function savedStepField(protocol: Record<string, unknown> | null) {
  if(Array.isArray(protocol?.actual_steps) && protocol.actual_steps.length) return 'actual_steps'
  if(protocol?.type==='cinta_real' && Array.isArray(protocol.steps) && protocol.steps.length) return 'steps'
  return null
}

export function isTreadmillRecord(row: TreadmillRecord) {
  return /cinta|trotadora/i.test(row.machine??'') || asProtocol(row.protocol)?.type==='cinta_real'
}

export function hasSavedTreadmillSteps(row: TreadmillRecord) {
  return isTreadmillRecord(row) && !!savedStepField(asProtocol(row.protocol))
}

export function readManualTreadmill(protocol: unknown): RealTreadmillStep[] {
  const values=asProtocol(protocol)
  const field=savedStepField(values)
  const rows=field ? values![field] as unknown[] : []
  return rows.filter((step): step is RealTreadmillStep=>{
    const row=asProtocol(step)
    return !!row && Number.isSafeInteger(row.start_seconds) && Number.isSafeInteger(row.end_seconds)
      && Number(row.end_seconds)>Number(row.start_seconds) && (row.speed_kmh===null || Number.isFinite(row.speed_kmh))
      && (row.incline_pct===null || Number.isFinite(row.incline_pct))
  })
}

const formatStepLines = (steps: RealTreadmillStep[]) => {
  const measure = (value: number | null) => value==null ? '?' : String(value).replace('.',',')
  return steps.map(s=>`${formatTreadmillTimestamp(s.start_seconds)}-${formatTreadmillTimestamp(s.end_seconds)}; ${measure(s.speed_kmh)}; ${measure(s.incline_pct)}`).join('\n')
}

/** Only open an edit form when every stored field round-trips safely. Unknown legacy step metadata stays read-only. */
export function treadmillSegmentDraft(row: TreadmillRecord) {
  const protocol=asProtocol(row.protocol)
  const field=savedStepField(protocol)
  if(!isTreadmillRecord(row))return null
  if(!field) {
    // A real treadmill record can predate segment tracking. Keep any planned
    // stages and original metadata; never interpret them as realized stages.
    if(row.protocol != null && !protocol) return null
    if(protocol && (('actual_steps' in protocol && !Array.isArray(protocol.actual_steps))
      || (protocol.type==='cinta_real' && 'steps' in protocol && !Array.isArray(protocol.steps)))) return null
    const seconds=recordedCardioSeconds(row)
    if(seconds<=0 || seconds>6*3600) return null
    return {protocol:protocol??{},field:'actual_steps' as const,lines:'',fixedSeconds:seconds}
  }
  if(!protocol)return null
  const raw=protocol[field] as unknown[]
  const steps=readManualTreadmill(protocol)
  if(steps.length!==raw.length || steps.some(step=>Object.keys(step).length!==4))return null
  const lines=formatStepLines(steps)
  if(parseRealTreadmill(lines).error)return null
  return {protocol, field, lines, fixedSeconds:null}
}

export function treadmillSegmentCorrection(row: TreadmillRecord, input: string) {
  const original=treadmillSegmentDraft(row)
  if(!original)return {error:'Estos tramos no se pueden editar sin perder datos.'} as const
  const edited=parseRealTreadmill(input)
  if(!edited.seconds || edited.error)return {error:edited.error??'Añade los tramos realizados.'} as const
  if(original.fixedSeconds!=null){
    if(edited.seconds!==original.fixedSeconds) return {
      error:'Los tramos deben sumar la duración ya guardada: '+formatTreadmillTimestamp(original.fixedSeconds)+'.',
    } as const
    if(!edited.steps.some(step=>step.speed_kmh!=null || step.incline_pct!=null))
      return {error:'Añade al menos una medida conocida.'} as const
    return {patch:{protocol:{...original.protocol,actual_steps:edited.steps}}} as const
  }
  if(formatStepLines(edited.steps)===original.lines)return {unchanged:true} as const
  return {patch:{
    minutes:original.protocol.elapsed_seconds===edited.seconds ? row.minutes : Math.round(edited.seconds/0.6)/100,
    protocol:{...original.protocol,[original.field]:edited.steps,elapsed_seconds:edited.seconds},
  }} as const
}
