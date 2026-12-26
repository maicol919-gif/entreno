import { describe, expect, it } from 'vitest'
import { collectTrainingBackup, TRAINING_BACKUP_TABLES, type BackupRow, type TrainingBackupTable } from './trainingBackup'
const owner = 'owner'
const rows: BackupRow[] = Array.from({length: 1203}, (_,i)=>({id:String(i),user_id:owner,reps:12}))
const pages = async (table: TrainingBackupTable, _keys: readonly string[], start: number, end:number) => {
  const values = table === 'sets' ? rows : []
  return {rows:values.slice(start,Math.min(end+1,start+173)),count:values.length,error:null}
}
describe('complete, owner-scoped training export',()=>{
  it('paginates even when the server enforces a smaller limit than requested',async()=>{
    const result = await collectTrainingBackup(owner,pages,async()=>true)
    expect(result.sets).toEqual(rows)
    expect(Object.keys(result)).toEqual(TRAINING_BACKUP_TABLES.map(([t])=>t))
    expect(result).not.toHaveProperty('health_daily_metrics')
    expect(result).not.toHaveProperty('gym_photos')
  })
  it('never returns partial success after a network error or truncated result',async()=>{
    await expect(collectTrainingBackup(owner,async(t,k,s,e)=>t==='sets'&&s>0?{rows:null,count:null,error:{message:'failure'}}:pages(t,k,s,e),async()=>true)).rejects.toThrow('sets')
    await expect(collectTrainingBackup(owner,async(t,k,s,e)=>t==='sets'&&s>0?{rows:[],count:1203,error:null}:pages(t,k,s,e),async()=>true)).rejects.toThrow('no está completo')
  })
  it('fails closed on account switching, mixed owners, duplicate keys and changing counts',async()=>{
    let checks=0
    await expect(collectTrainingBackup(owner,pages,async()=>++checks<5)).rejects.toThrow('cuenta cambió')
    await expect(collectTrainingBackup(owner,async(t,k,s,e)=>t==='sets'?{rows:[{id:'xx',user_id:'other'}],count:1,error:null}:pages(t,k,s,e),async()=>true)).rejects.toThrow('propiedad')
    await expect(collectTrainingBackup(owner,async(t,k,s,e)=>t==='sets'&&s>0?{rows:rows.slice(0,173),count:1203,error:null}:pages(t,k,s,e),async()=>true)).rejects.toThrow('cambiaron')
    await expect(collectTrainingBackup(owner,async(t,k,s,e)=>t==='sets'&&s>0?{rows:rows.slice(s,e+1),count:1204,error:null}:pages(t,k,s,e),async()=>true)).rejects.toThrow('cambiaron')
  })
})
