/** Real service-worker regression: keep the previous app open, publish the next
 * build into the same local origin, then open the uncached recovery entry.
 * Usage: node scripts/qa-update-recovery-ui.cjs OLD_DIST NEW_DIST
 * Both builds must use the synthetic, unreachable QA Supabase origin.
 */
const assert=require('node:assert/strict')
const http=require('node:http')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const runtimeModule=process.env.QA_CHROMIUM_MODULE?require(process.env.QA_CHROMIUM_MODULE):null
const runtime=runtimeModule?.default??runtimeModule
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'}
async function main(){
  const [oldDir,newDir]=process.argv.slice(2).map(p=>path.resolve(p))
  assert(oldDir&&newDir,'provide old and new synthetic dist directories')
  const oldHTML=await fs.readFile(path.join(oldDir,'index.html'),'utf8'), newHTML=await fs.readFile(path.join(newDir,'index.html'),'utf8')
  const mainScript=html=>html.match(/<script type="module"[^>]+src="([^"]+)"/)?.[1]
  assert(mainScript(oldHTML)&&mainScript(newHTML)&&mainScript(oldHTML)!==mainScript(newHTML),'different builds')
  assert.equal(await fs.readFile(path.join(newDir,'demos/actualizar.html'),'utf8'),newHTML)
  assert(!(await fs.readFile(path.join(newDir,'sw.js'),'utf8')).includes('demos/actualizar.html'),'recovery must not be precached')
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'entreno-recovery-qa-'))
  await fs.cp(oldDir,path.join(root,'entreno'),{recursive:true})
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname))
      if(!file.startsWith(root+path.sep))throw Error('outside test root')
      const body=await fs.readFile(file)
      res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'})
      res.end(body)
    }catch{res.writeHead(404);res.end('Not found')}
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch(runtime?{headless:true,executablePath:await runtime.executablePath(),args:runtime.args}:{headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']})
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'})
    await ctx.route('https://entreno-qa.invalid/**',route=>route.abort())
    const oldPage=await ctx.newPage()
    await oldPage.goto(origin+'/entreno/')
    await oldPage.waitForFunction(()=>navigator.serviceWorker?.ready.then(()=>true))
    await oldPage.reload()
    await oldPage.waitForFunction(()=>!!navigator.serviceWorker?.controller)
    const oldScript=await oldPage.locator('script[type=module][src]').getAttribute('src')
    assert.equal(oldScript,mainScript(oldHTML))
    await oldPage.evaluate(async()=>{localStorage.setItem('entreno-qa-sentinel','unchanged');await caches.open('other-app-qa-cache')})
    // Keep the old controlled page alive; the new worker cannot normally activate
    // while old clients remain. Overlay new assets, retaining old hashed files.
    await fs.cp(newDir,path.join(root,'entreno'),{recursive:true,force:true})
    const fresh=await ctx.newPage()
    const result=await fresh.goto(origin+'/entreno/demos/actualizar.html')
    assert.equal(result.status(),200)
    assert.equal(await fresh.locator('script[type=module][src]').getAttribute('src'),mainScript(newHTML))
    await fresh.waitForFunction(()=>document.querySelector('#root')?.textContent?.trim().length>0)
    assert.equal(await fresh.evaluate(()=>localStorage.getItem('entreno-qa-sentinel')),'unchanged')
    assert.equal(await fresh.evaluate(()=>caches.has('other-app-qa-cache')),true)
    assert.equal(await oldPage.locator('script[type=module][src]').getAttribute('src'),oldScript)
    assert.equal(await oldPage.evaluate(()=>!!navigator.serviceWorker.controller),true)
    console.log('PASS real service worker: old controlled app remains open, recovery loads new hashed build, localStorage and unrelated cache preserved.')
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));await fs.rm(root,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
