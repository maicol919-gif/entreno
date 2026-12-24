import { healthSyncHandler } from './handler.ts'
const base=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
// Supabase injects these only into the function environment, never the PWA or Shortcut.
Deno.serve(request=>healthSyncHandler(request,async(hash,payload)=>{
  if(!base||!key)throw Error('not configured')
  const response=await fetch(base+'/rest/v1/rpc/ingest_health_sync',{
    method:'POST',headers:{'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+key},
    body:JSON.stringify({p_token_hash:hash,p_payload:payload}),
  })
  if(!response.ok)throw Error('database unavailable')
  return await response.json()
}))
