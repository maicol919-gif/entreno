const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const runtimeModule = process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null
const runtime = runtimeModule?.default ?? runtimeModule
const account = '11111111-1111-4111-8111-111111111111'
const user = { id:account,email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:'2026-12-01T10:00:00Z' }
const authToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:account,exp:2070000000})).toString('base64url')+'.dummy'
const tables = ['exercises','routine_days','routine_items','sessions','sets','session_exercise_notes','cardio_logs','body_weight','settings','exercise_feedback']
const rows = Object.fromEntries(tables.map(t=>[t,[]]))
const seedNames = ['Sentadilla goblet sin banco','Flexión de muñeca mancuerna sentado','Extensión de muñeca mancuerna sentado','Flexión de muñeca polea baja','Extensión de muñeca polea baja','Curl de muñeca con barra Z','Extensión de muñeca con barra Z','Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado']
rows.exercises = seedNames.map((name,i)=>({id:'ex-'+i,user_id:account,name,muscle_primary:'Antebrazo',muscles_secondary:[],equipment:'Mancuernas',load_type:'total',rep_min:8,rep_max:12,min_increment_kg:1,available:true}))
rows.settings = [{user_id:account,mesocycle_start:'2026-12-01',rest_seconds:120,week_offset:0}]
rows.sessions = [{id:'active',user_id:account,status:'in_progress',source:'app',date:'2026-12-05',started_at:'2026-12-05T13:00:00Z'},{id:'legacy-open',user_id:account,status:'in_progress',source:'legacy',date:'2026-11-05',started_at:'2026-11-05T13:00:00Z'}]
rows.sets = Array.from({length:1203},(_,i)=>({id:'set-'+String(i).padStart(4,'0'),user_id:account,session_id:'historic',exercise_id:'ex-0',done:true,is_warmup:false,reps:12,load_kg:20,rir:2}))
let initialFailure=true, backupFailure=false, backupReading=false
const writes=[]
async function main(){
  const browser=await chromium.launch(runtime?{headless:true,executablePath:await runtime.executablePath(),args:runtime.args}:{headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']})
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',acceptDownloads:true,timezoneId:'Europe/Madrid'})
    await ctx.addInitScript(({token,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:token,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false')},{token:authToken,user})
    await ctx.route('https://entreno-qa.invalid/**',async route=>{
      const req=route.request(),method=req.method(),u=new URL(req.url()),t=u.pathname.split('/')[3]
      const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'}
      const respond=(status,data,extras={})=>route.fulfill({status,headers:{...cors,...extras},body:data===undefined?undefined:JSON.stringify(data)})
      if(method==='OPTIONS')return respond(204)
      if(u.pathname.startsWith('/auth/'))return respond(200,user)
      if(!(t in rows)) return respond(200,[])
      if(initialFailure && method==='HEAD'&&t==='exercises')return respond(503,{message:'QA network unavailable'})
      let data=rows[t].filter(row=>[...u.searchParams].every(([k,v])=>{
        if(v.startsWith('eq.'))return String(row[k])===v.slice(3)
        if(v.startsWith('neq.'))return String(row[k])!==v.slice(4)
        return true
      }))
      let count=data.length,offset=Number(u.searchParams.get('offset')||0),limit=Number(u.searchParams.get('limit')||data.length)
      if(backupReading && t==='sets'&&offset>0&&backupFailure) return respond(503,{message:'QA page failed'})
      if(method==='POST'){
        const inputs=Array.isArray(req.postDataJSON())?req.postDataJSON():[req.postDataJSON()]
        writes.push(t);for(const input of inputs){if(!rows[t].some(row=>row.name&&row.name===input.name)) rows[t].push({id:'optional-'+rows[t].length,...input})}
        data=rows[t].filter(row=>inputs.some(input=>row.name===input.name))
      }
      const one=(req.headers().accept||'').includes('vnd.pgrst.object')
      data=data.slice(offset,offset+limit)
      const range=count===0?'*/0':data.length===0?'*/'+count:offset+'-'+(offset+data.length-1)+'/'+count
      if(method==='HEAD')return respond(200,undefined,{'content-range':range})
      return respond(method==='POST'?201:200,one?data[0]??null:data,{'content-range':range})
    })
    await ctx.route('**/version.json?*',r=>r.fulfill({json:{version:'99.0.0',build:'qa-other-build'}}))
    const page=await ctx.newPage();page.setDefaultTimeout(12000)
    await page.clock.install({time:new Date('2026-12-05T13:00:00Z')})
    await page.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4197/entreno/')
    await page.getByRole('alert').filter({hasText:'No se pudieron cargar o actualizar los datos'}).waitFor()
    initialFailure=false
    await page.getByRole('button',{name:'Reintentar',exact:true}).click()
    await page.getByRole('button',{name:'Ajustes',exact:true}).click()
    await page.getByRole('heading',{name:'Ajustes',exact:true}).waitFor()
    // Prove the old destructive button has become a read-only update check.
    await page.evaluate(async()=>{await caches.open('nutricion-qa-cache');window.qaNoReload=true})
    await page.getByRole('button',{name:'Buscar actualización',exact:true}).click()
    await page.getByText('Hay una actualización. Usa el aviso de la parte superior cuando sea seguro.',{exact:true}).waitFor()
    await page.getByText(/Puedes actualizar cuando termines el entreno/).waitFor()
    const updateButton=page.getByRole('button',{name:'Actualizar ahora',exact:true})
    await updateButton.waitFor()
    await updateButton.click()
    await page.getByText(/Puedes actualizar cuando termines el entreno/).waitFor()
    assert.equal(await updateButton.count(),1,'update button remains visible even when an actual workout prevents reload')
    assert.equal(await page.evaluate(async()=>window.qaNoReload&&await caches.has('nutricion-qa-cache')),true)
    // A genuinely active session today blocks, even when a legacy open
    // session exists. After today's synthetic session completes, the old
    // session must no longer prevent a safe manual update.
    rows.sessions[0].status='done'
    await page.clock.fastForward(5500)
    await page.getByRole('button',{name:'Actualizar ahora',exact:true}).waitFor()
    await page.getByText(/Lista para instalar/).waitFor()
    assert.equal(rows.sessions[1].status,'in_progress','legacy history unchanged')
    assert.equal(await page.evaluate(async()=>window.qaNoReload&&await caches.has('nutricion-qa-cache')),true)
    // Complete export across >1000 rows and failed-page rejection.
    backupReading=true
    const downloadPromise=page.waitForEvent('download')
    await page.getByRole('button',{name:'Exportar entrenamientos (JSON)',exact:true}).click()
    const download=await downloadPromise
    const stream=await download.createReadStream(),parts=[]
    for await(const part of stream)parts.push(part)
    const result=JSON.parse(Buffer.concat(parts).toString())
    assert.equal(result.sets.length,1203)
    assert.deepEqual(result.sets.map(row=>row.id),rows.sets.map(row=>row.id))
    assert(!('health_daily_metrics' in result) && !('gym_photos' in result))
    let unexpected=0;page.on('download',()=>unexpected++)
    backupFailure=true
    await page.getByRole('button',{name:'Exportar entrenamientos (JSON)',exact:true}).click()
    await page.getByText(/No se pudo descargar el respaldo completo/).waitFor()
    assert.equal(unexpected,0)
    assert(!writes.includes('sets')&&!writes.includes('sessions')&&!writes.includes('settings'))
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
    console.log('PASS plataforma: recuperación tras conexión fallida, actualización protegida hoy sin bloqueo por sesión antigua ni cambios de historial, respaldo >1000 registros y rechazo de página fallida')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
