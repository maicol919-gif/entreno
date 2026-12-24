// Synthetic HTTP fixtures only; no real health data or credentials.
import {describe,it,expect,vi} from 'vitest'
import {healthSyncHandler} from '../../supabase/functions/health-sync/handler'
const token='eh1_'+'ab'.repeat(32)
const valid={version:1,days:[{day:'2001-01-03',metrics:{steps:4}}]}
const request=(body:unknown=valid,secret=token,method='POST',contentType='application/json')=>new Request('https://example.invalid/functions/v1/health-sync',{method,headers:{Authorization:'Bearer '+secret,'Content-Type':contentType},...(method==='POST'?{body:JSON.stringify(body)}:{})})
describe('health sync endpoint security',()=>{
  it('passes hash only and never returns token or payload',async()=>{
    const send=vi.fn(async()=>({status:200,accepted:1}))
    const response=await healthSyncHandler(request(),send)
    expect(await response.json()).toEqual({accepted:1})
    const [hash,payload]=(send.mock.calls as unknown as [string,unknown][])[0]
    expect(hash).toMatch(/^[a-f0-9]{64}$/);expect(hash).not.toContain(token);expect(payload).toEqual(valid)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
  it('normalizes flat single-day steps and heart samples, no duplicated source or owner',async()=>{
    const send=vi.fn(async()=>({status:200,accepted:2}))
    const response=await healthSyncHandler(request({day:'2001-01-03',steps:4,average_heart_rate:62}),send)
    expect(await response.json()).toEqual({accepted:2})
    const [,payload]=(send.mock.calls as unknown as [string,unknown][])[0]
    expect(payload).toEqual({version:1,days:[{day:'2001-01-03',metrics:{steps:4,average_heart_rate:62}}]})
  })
  it.each([{day:'2001-01-03',steps:1,user_id:'synthetic'},{day:'2001-01-03',steps:2,source:'fake'},{day:'2001-01-03',steps:'4'},{day:'2001-01-03'},{day:'2001-01-03',unknown:1},{day:'invalid',steps:1}])('rejects unexpected flat fields or malformed values without database calls',async body=>{
    const send=vi.fn();expect((await healthSyncHandler(request(body),send)).status).toBe(400);expect(send).not.toHaveBeenCalled()
  })
  it('rejects invalid bearer without invoking database',async()=>{const send=vi.fn();expect((await healthSyncHandler(request(valid,'bad'),send)).status).toBe(401);expect(send).not.toHaveBeenCalled()})
  it('accepts write only and JSON only',async()=>{const send=vi.fn();expect((await healthSyncHandler(request(valid,token,'GET'),send)).status).toBe(405);expect((await healthSyncHandler(request(valid,token,'POST','text/plain'),send)).status).toBe(415);expect(send).not.toHaveBeenCalled()})
  it('bounds actual body bytes',async()=>{const send=vi.fn();expect((await healthSyncHandler(request({overflow:'a'.repeat(16500)}),send)).status).toBe(400);expect(send).not.toHaveBeenCalled()})
  it.each([400,401,429])('maps database status %s without disclosure',async status=>{const response=await healthSyncHandler(request(),async()=>({status}));expect(response.status).toBe(status);expect(JSON.stringify(await response.json())).not.toContain('steps')})
  it('fails closed without leaking error text',async()=>{const response=await healthSyncHandler(request(),async()=>{throw Error('sensitive')});expect(response.status).toBe(503);expect(JSON.stringify(await response.json())).not.toContain('sensitive')})
})
