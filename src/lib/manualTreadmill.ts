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
export function readManualTreadmill(protocol: unknown): RealTreadmillStep[] {
  if(!protocol || typeof protocol!=='object')return []
  const rows = 'actual_steps' in protocol && Array.isArray(protocol.actual_steps) ? protocol.actual_steps
    : 'type' in protocol && protocol.type==='cinta_real' && 'steps' in protocol && Array.isArray(protocol.steps) ? protocol.steps : []
  return rows.filter((step): step is RealTreadmillStep=>step && Number.isSafeInteger(step.start_seconds) && Number.isSafeInteger(step.end_seconds)
    && step.end_seconds>step.start_seconds && (step.speed_kmh===null || Number.isFinite(step.speed_kmh))
    && (step.incline_pct===null || Number.isFinite(step.incline_pct)))
}
