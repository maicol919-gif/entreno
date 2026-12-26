const { readFile } = require('node:fs/promises')
const { createServer } = require('node:http')
const { join, resolve, extname, sep } = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null
const runtime=runtimeModule?.default ?? runtimeModule
const dist = resolve(process.env.QA_BUILD_DIR || resolve(__dirname, '../dist'))
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json' }
const server = createServer(async (req,res) => {
  const part = new URL(req.url, 'http://localhost').pathname.replace(/^\/entreno\/?/, '')
  const path = resolve(dist, part || 'index.html')
  if (!path.startsWith(dist + sep)) return res.writeHead(404).end()
  try { res.writeHead(200, {'content-type':mime[extname(path)] || 'application/octet-stream'}).end(await readFile(path)) }
  catch {res.end()}
})
async function run(){
 const account = '11111111-1111-4111-8111-111111111111'
 const user={id:account,email:'qa@example.invalid',aud:'authenticated',user_metadata:{}, app_metadata:{}}
 const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + Buffer.from(JSON.stringify({sub:account,exp:2070000000})).toString('base64url') + '.dummy'
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
 const url = 'http://127.0.0.1:' + server.address().port + '/entreno/'
 const browser = await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {channel:process.env.QA_BROWSER_CHANNEL || 'chrome',headless:true})
 try {
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',timezoneId:'Europe/Madrid'})
  let writes=0; const cardio=[],tries=[]
  await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));},{jwt,user})
  await ctx.route('https://entreno-qa.invalid/**', async r=>{
    const p=new URL(r.request().url()), method=r.request().method()
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','content-type':'application/json'}
    if(method==='OPTIONS')return r.fulfill({status:204,headers})
    if(method==='HEAD')return r.fulfill({status:200,headers:{...headers,'content-range':'0-0/1'},body:''})

    if(p.pathname.endsWith('/cardio_logs')){
      if(method==='POST'){
        const incoming=r.request().postDataJSON()
        const row=Array.isArray(incoming)?incoming[0]:incoming
        tries.push(row)
        if (!cardio.length) { cardio.push(row); return r.fulfill({status:503,headers,json:{message:'Interrupción ficticia'}}) }
        return r.fulfill({status:409,headers,json:{code:'23505',message:'Registro ya guardado'}})
      }
      if(method==='PATCH'){
        assert.equal(p.searchParams.get('id'),'eq.'+cardio[0].id)
        assert.equal(p.searchParams.get('kind'),'eq.otra')
        assert.equal(p.searchParams.get('session_id'),'is.null')
        assert.equal(p.searchParams.get('protocol->>activity_source'),'eq.outdoor_manual')
        const changes=r.request().postDataJSON()
        assert.deepEqual(Object.keys(changes).sort(),['date','distance_km','machine','minutes','note'])
        Object.assign(cardio[0],changes)
        const data = (r.request().headers().accept||'').includes('vnd.pgrst.object') ? {id:cardio[0].id} : [{id:cardio[0].id}]
        return r.fulfill({status:200,headers,json:data})
      }
      return r.fulfill({status:200,headers,json:cardio})
    }
    if(p.pathname.startsWith('/auth/'))return r.fulfill({status:200,headers,json:{user}})
    if(!['GET','HEAD'].includes(method)) writes++
    const obj=(r.request().headers().accept||'').includes('vnd.pgrst.object')
    return r.fulfill({status:200,headers,json:obj ? (p.pathname.endsWith('/settings') ? {user_id:account,mesocycle_start:'2026-12-01',rest_seconds:60,week_offset:0} : null) : []})
  })

  const p=await ctx.newPage()
  p.setDefaultTimeout(7500)
  const day=new Date('2026-12-19T13:00:00+01:00')
  await p.clock.install({time:day})
  await p.goto(url)
  const button=n=>p.getByRole('button',{name:n,exact:true})
  await button('Evolución').click()
  await button('7 días').click()
  await button('Registrar cardio fuera del gym').click()
  const form=p.getByRole('form',{name:'Registrar actividad al aire libre'})
  await form.getByLabel('Actividad').selectOption({label:'Fútbol'})
  await form.getByLabel('Minutos',{exact:true}).fill('55')
  await form.getByLabel('Distancia (km, opcional)',{exact:true}).fill('4,5')
  await form.getByRole('button',{name:'Guardar actividad',exact:true}).press('Enter')
  await form.getByRole('alert').waitFor()
  await form.getByRole('button',{name:'Guardar actividad',exact:true}).press('Enter')
  await p.getByText('Actividad guardada.',{exact:true}).waitFor()
  const summary=await p.getByRole('button',{name:'55 min 19 dic',exact:true})
  await summary.click()
  await p.getByText(/4,5 km/).waitFor()
  assert.equal(tries.length,2)
  assert.equal(tries[0].id,tries[1].id)
  assert.equal(tries[0].session_id,null)
  assert.equal(tries[0].kind,'otra')
  assert.equal(tries[0].machine,'Fútbol')
  assert.equal(tries[0].minutes,55)
  assert.equal(tries[0].distance_km,4.5)
  assert.equal(tries[0].protocol.activity_source,'outdoor_manual')
  assert.equal(tries[0].protocol.actual_steps,undefined)
  await button('Editar actividad').click()
  const edit=p.getByRole('form',{name:'Editar actividad al aire libre'})
  assert.equal(await edit.getByLabel('Minutos',{exact:true}).inputValue(),'55')
  await edit.getByLabel('Minutos',{exact:true}).fill('52')
  await edit.getByLabel('Nota (opcional)',{exact:true}).fill('Partido de prueba')
  await edit.getByRole('button',{name:'Guardar corrección',exact:true}).press('Enter')
  await p.getByText('Actividad corregida.',{exact:true}).waitFor()
  await button('52 min 19 dic').waitFor()
  assert.equal(cardio.length,1)
  assert.equal(cardio[0].id,tries[0].id)
  assert.equal(cardio[0].note,'Partido de prueba')
  await p.reload()
  await button('Evolución').click()
  await button('7 días').click()
  await p.getByRole('button',{name:'52 min 19 dic',exact:true}).waitFor()
  console.log('Cardio exterior: registro sin sesión, reintento sin duplicado e historial móvil verificados con datos ficticios.')
 } catch(e) { for(const p of browser.contexts()[0]?.pages() ?? []) console.error((await p.locator('main').innerText()).slice(0,3500)); throw e }
 finally { await browser.close(); server.close() }
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1})
