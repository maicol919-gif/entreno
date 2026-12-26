import { beforeEach, describe, expect, it, vi } from 'vitest'
const fake = vi.hoisted(()=> ({
  account:'owner-a', data: {} as Record<string, Array<Record<string,unknown>>>,
  failTable:'', swapAfter:'', writes: [] as string[],
}))
vi.mock('./supabase',()=>({
  supabase:{
    auth:{getSession:async()=>({data:{session:{user:{id:fake.account}}},error:null})},
    from(table:string) {
      let filters:(row:Record<string,unknown>)=>boolean=()=>true
      let head=false, maybe=false
      const query={
        select(_columns:string,options?:{head?:boolean}){head=!!options?.head;return query},
        eq(key:string,value:unknown){const before=filters;filters=row=>before(row)&&row[key]===value;return query},
        in(key:string,values:unknown[]){const before=filters;filters=row=>before(row)&&values.includes(row[key]);return query},
        maybeSingle(){maybe=true;return query},
        then(resolve:(value:unknown)=>unknown){const rows=(fake.data[table]??[]).filter(filters);return Promise.resolve(resolve({data:head?null:maybe?rows[0]??null:rows,count:head?rows.length:null,error:null}))},
        async upsert(input:Array<Record<string,unknown>>|Record<string,unknown>){
          fake.writes.push(table)
          if(fake.failTable===table) return {error:{message:'simulated outage'}}
          const dest=fake.data[table]??(fake.data[table]=[])
          for(const row of Array.isArray(input)?input:[input]){
            if(row.user_id!==fake.account) return {error:{message:'wrong owner'}}
            if(!dest.some(existing=>table==='settings'?existing.user_id===row.user_id:existing.id===row.id))dest.push({...row})
          }
          if(fake.swapAfter===table)fake.account='owner-b'
          return {error:null}
        },
      }
      return query
    },
  },
}))
import { bootstrapDate, bootstrapId, initialTemplate, isUnchangedBootstrap, seedIfEmpty } from './seed'
describe('first run retries are deterministic and account scoped',()=>{
  beforeEach(()=>{fake.account='owner-a';fake.data={};fake.failTable='';fake.swapAfter='';fake.writes=[]})
  it('creates stable owner-specific UUIDs and current local date, never legacy calendar date',async()=>{
    const id=await bootstrapId('owner-a','exercise:goblet')
    expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-8[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
    expect(await bootstrapId('owner-a','exercise:goblet')).toBe(id)
    expect(await bootstrapId('owner-b','exercise:goblet')).not.toBe(id)
    expect(bootstrapDate(new Date(2027,0,9,23,59))).toBe('2027-01-09')
  })
  it('recovers after a network failure between tables without duplicate inserts',async()=>{
    fake.failTable='routine_days'
    await expect(seedIfEmpty('owner-a')).rejects.toThrow('Reintentar')
    const existing = fake.data.exercises.length
    expect(existing).toBeGreaterThan(40)
    expect(fake.data.settings).toBeUndefined()
    fake.failTable=''
    expect(await seedIfEmpty('owner-a')).toBe(true)
    const template=await initialTemplate('owner-a')
    expect(fake.data.exercises).toHaveLength(existing)
    expect(fake.data.routine_days).toHaveLength(template.days.length)
    expect(fake.data.routine_items).toHaveLength(template.items.length)
    expect(fake.data.settings).toHaveLength(1)
    expect(fake.data.settings[0].mesocycle_start).toBe(bootstrapDate())
    const before=JSON.stringify(fake.data)
    expect(await seedIfEmpty('owner-a')).toBe(false)
    expect(JSON.stringify(fake.data)).toBe(before)
  })
  it('coalesces concurrent initializations in one client',async()=>{
    const one=seedIfEmpty('owner-a');const two=seedIfEmpty('owner-a')
    expect(one).toBe(two)
    await one
    expect(fake.writes).toEqual(['exercises','routine_days','routine_items','settings'])
  })
  it('does not insert under a switched account or mutate an established/legacy account',async()=>{
    fake.swapAfter='exercises'
    await expect(seedIfEmpty('owner-a')).rejects.toThrow('cuenta cambió')
    expect(fake.writes).toEqual(['exercises'])
    expect(fake.data.exercises.every(row=>row.user_id==='owner-a')).toBe(true)
    fake.account='owner-a';fake.swapAfter=''
    fake.data.exercises[0].name='edited legacy preference'
    const before=JSON.stringify(fake.data)
    expect(await seedIfEmpty('owner-a')).toBe(false)
    expect(JSON.stringify(fake.data)).toBe(before)
    expect(isUnchangedBootstrap([{id:'random',name:'Custom'}],[{id:'template',name:'Default'}],['name'])).toBe(false)
    fake.data={exercises:[{id:'old',user_id:'owner-a',name:'Legacy'}]};fake.writes=[]
    expect(await seedIfEmpty('owner-a')).toBe(false)
    expect(fake.writes).toHaveLength(0)
  })
  it('initializes an empty Entreno account with existing sister-app settings and resumes without rewriting them',async()=>{
    fake.data.settings=[{user_id:'owner-a',mesocycle_start:'2026-03-10',rest_seconds:99,week_offset:4}]
    const originalSettings=JSON.stringify(fake.data.settings)
    fake.failTable='routine_items'
    await expect(seedIfEmpty('owner-a')).rejects.toThrow('Reintentar')
    expect(JSON.stringify(fake.data.settings)).toBe(originalSettings)
    fake.failTable=''
    expect(await seedIfEmpty('owner-a')).toBe(true)
    expect(JSON.stringify(fake.data.settings)).toBe(originalSettings)
    const writes=[...fake.writes]
    expect(await seedIfEmpty('owner-a')).toBe(false)
    expect(fake.writes).toEqual(writes)
    expect(fake.writes).not.toContain('settings')
  })
  it('protects completely empty catalogs with prior sessions even with settings',async()=>{
    fake.data.settings=[{user_id:'owner-a'}]
    fake.data.sessions=[{id:'past',user_id:'owner-a'}]
    expect(await seedIfEmpty('owner-a')).toBe(false)
    expect(fake.writes).toEqual([])
  })
  it('never reseeds a first-run-shaped account with real sessions',async()=>{
    const template=await initialTemplate('owner-a')
    fake.data.exercises=template.exercises
    fake.data.sessions=[{id:'existing',user_id:'owner-a'}]
    expect(await seedIfEmpty('owner-a')).toBe(false);expect(fake.writes).toHaveLength(0)
  })
})
