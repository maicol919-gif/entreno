const { readFile } = require('node:fs/promises')
const { createServer } = require('node:http')
const { join, resolve, extname, sep } = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null
const runtime=runtimeModule?.default ?? runtimeModule
const dist = resolve(__dirname, '../dist')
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
  let writes=0
  await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));},{jwt,user})
  await ctx.route('https://entreno-qa.invalid/**', async r=>{
    const p=new URL(r.request().url()), method=r.request().method()
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','content-type':'application/json'}
    if(method==='OPTIONS')return r.fulfill({status:204,headers})
    if(method==='HEAD')return r.fulfill({status:200,headers:{...headers,'content-range':'0-0/1'},body:''})
    if(p.pathname.startsWith('/auth/'))return r.fulfill({status:200,headers,json:{user}})
    if(!['GET','HEAD'].includes(method)) writes++
    const obj=(r.request().headers().accept||'').includes('vnd.pgrst.object')
    return r.fulfill({status:200,headers,json:obj ? (p.pathname.endsWith('/settings') ? {user_id:account,mesocycle_start:'2026-12-01',rest_seconds:60,week_offset:0} : null) : []})
  })
  const p=await ctx.newPage(); p.on('pageerror', e=>console.error('pageerror',e.message))
  p.setDefaultTimeout(7000)
  const day=new Date('2026-12-19T13:00:00+01:00')
  await p.clock.install({time:day})
  await p.goto(url)
  const button=n=>p.getByRole('button',{name:n,exact:true})
  const open=async()=>{await button('Evolución').click();await button('Radar personal').click()}
  await open()
  const grip=()=>p.locator('section[aria-label="Agarre"]')
  assert.equal(await p.getByRole('heading',{name:'Radar personal'}).count(),1)
  assert.equal(await p.getByText('Sin marcas todavía.',{exact:true}).count(),6)
  await p.waitForTimeout(300)
  const initialWrites=writes
  for(const [date,value] of [['2026-12-12','25'],['2026-12-19','27,5']]){
    await grip().getByRole('button',{name:'Añadir marca'}).click()
    await grip().getByLabel('Prueba o ejercicio').fill('Agarre derecha')
    await grip().getByLabel('Marca',{exact:true}).fill(value)
    await grip().getByLabel('Fecha').fill(date)
    const fields=await grip().locator('input').evaluateAll(ns=>ns.map(n=>[n.name,n.value,n.validationMessage])); assert.deepEqual(fields.filter(x=>x[2]),[],JSON.stringify(fields)); await grip().getByLabel('Prueba o ejercicio').focus(); await grip().getByRole('button',{name:'Guardar marca'}).press('Enter'); await p.getByRole('status').filter({hasText:'Marca guardada.'}).waitFor();
  }
  await grip().getByText('27,5 kg',{exact:true}).waitFor()
  await grip().getByText('+10 %',{exact:true}).waitFor()
  await button('Avisar en 4 semanas').click()
  await p.getByText('Próximo aviso: 16/01/2027',{exact:true}).waitFor()
  assert.equal(writes,initialWrites,'radar must not change server workout data')
  await p.clock.setSystemTime(new Date('2027-01-16T13:00:00+01:00'))
  await p.reload()
  await button('Revisar marcas del radar').click()
  await grip().getByText('27,5 kg',{exact:true}).waitFor()
  await button('Posponer 7 días').click()
  await p.getByText('Próximo aviso: 23/01/2027',{exact:true}).waitFor()
  await button('Hoy').click()
  assert.equal(await button('Revisar marcas del radar').count(),0)
  assert.equal(await p.locator('body').evaluate(el=>el.scrollWidth <= window.innerWidth),true)
  console.log('Radar: seis áreas, guardar, recarga, comparación, aviso en Hoy y posposición verificados en móvil ficticio.')
 } catch(e) { for(const p of browser.contexts()[0]?.pages() ?? []) console.error((await p.locator('main').innerText()).slice(0,3500)); throw e }
 finally { await browser.close(); server.close() }
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1})
