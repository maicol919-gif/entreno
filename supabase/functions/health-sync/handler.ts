type IngestResult={status:number;accepted?:number}
type Ingest=(hash:string,payload:unknown)=>Promise<IngestResult>
const MAX_BODY=16*1024
const reply=(status:number,body:Record<string,unknown>,headers:Record<string,string>={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}})
async function limitedJson(request:Request):Promise<unknown>{
  const length=request.headers.get('content-length')
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))throw new Error('size')
  if(!request.body)throw new Error('body')
  const reader=request.body.getReader(), chunks:Uint8Array[]=[];let total=0
  try{
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      total+=value.length
      if(total>MAX_BODY){await reader.cancel();throw new Error('size')}
      chunks.push(value)
    }
  }finally{reader.releaseLock()}
  const bytes=new Uint8Array(total);let offset=0
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
}
export async function healthSyncHandler(request:Request,ingest:Ingest):Promise<Response>{
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'},{Allow:'POST'})
  const auth=request.headers.get('authorization')??''
  const token=/^Bearer (eh1_[0-9a-f]{64})$/.exec(auth)?.[1]
  if(!token)return reply(401,{error:'invalid_credential'})
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return reply(415,{error:'json_required'})
  let payload:unknown
  try{payload=await limitedJson(request)}catch{return reply(400,{error:'invalid_payload'})}
  // Token is never logged, returned, or persisted. Hash full bearer; only server uses RPC.
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,'0')).join('')
  try{
    const result=await ingest(hash,payload)
    if(result.status===200&&Number.isInteger(result.accepted)&&result.accepted!>=0&&result.accepted!<=49)return reply(200,{accepted:result.accepted})
    if(result.status===401)return reply(401,{error:'invalid_credential'})
    if(result.status===400)return reply(400,{error:'invalid_payload'})
    if(result.status===429)return reply(429,{error:'rate_limited'},{'Retry-After':'30'})
  }catch{ /* no secrets or payloads in logs */ }
  return reply(503,{error:'temporarily_unavailable'})
}
