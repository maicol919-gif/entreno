const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Press plano con mancuernas','Pecho'],['incl','Press banca inclinado mancuernas','Pecho'],
['press','Press militar mancuernas','Hombros'],['lateral','Elevación lateral polea baja','Hombros'],
['rear','Elevación posterior sentado','Hombros'],['tri','Extensión tríceps polea alta (una mano)','Tríceps'],
['wrist','Flexión de muñeca mancuerna sentado','Antebrazo'],['apertura','Apertura con mancuernas','Pecho'],['trap','Encogimiento de hombros mancuernas','Trapecio'],
['elevy','Elevación en Y con mancuernas','Trapecio'],['pull','Pullover con mancuerna','Pecho'],
['pressc','Press cerrado con mancuernas','Tríceps'],['rot','Rotación externa en polea','Hombros'],
['machine','Crunch abdominal máquina','Abdomen'],['crunch','Crunch','Abdomen'],
['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['dead','Dead Bug','Abdomen'],
['goblet','Sentadilla goblet sin banco','Cuádriceps'],
['seed-0','Rotación de antebrazo con mancuerna a una mano','Antebrazo'],
['seed-1','Curl inverso con barra Z','Antebrazo'],
['seed-2','Curl de muñeca neutro con mancuernas','Antebrazo'],
['seed-3','Extensión de muñeca con barra Z','Antebrazo'],
['seed-4','Flexión de muñeca con barra Z','Antebrazo'],
['seed-5','Flexión de muñeca con barra en polea de pie','Antebrazo'],
['seed-6','Extensión de muñeca con barra en polea de pie','Antebrazo'],
['seed-7','Rotación de antebrazo con barra en polea baja','Antebrazo'],
['seed-8','Flexión de muñeca con barra detrás del cuerpo en polea baja','Antebrazo'],
['seed-9','Plancha lateral','Abdomen'],
['seed-10','Giro ruso con kettlebell','Abdomen'],
['seed-11','Rueda abdominal','Abdomen'],
['seed-12','Elevaciones de piernas colgado','Abdomen'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=[...exercises.slice(0,6),exercises.find(x=>x.id==='machine')].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k==='sets.done')return (row.sets??[]).some(z=>z.done===true);
  if(k==='workout_plan->>freeStyle')return v==='not.is.null'?!!row.workout_plan?.freeStyle:true;
  const [op,...rest]=v.split('.'), val=rest.join('.');
  if(op==='eq') return String(row[k])===val;
  if(op==='neq') return String(row[k])!==val;
  if(op==='lt') return row[k]<val;
  if(op==='not'&&val==='is.null')return row[k]!=null;
  if(op==='is'&&val==='null')return row[k]==null;
  if(op==='in')return val.slice(1,-1).split(',').map(s=>s.replace(/^"|"$/g,'')).includes(String(row[k]));
  return true;
 }
 await ctx.route('https://entreno-qa.invalid/**',async(route)=>{
   const q=route.request(), u=new URL(q.url()), method=q.method();
   const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'};
   const respond=(status,obj,extras={})=>route.fulfill({status,headers:{...cors,...extras},body:obj===undefined?undefined:JSON.stringify(obj)});
   if(method==='OPTIONS')return respond(204);
   if(u.pathname.startsWith('/auth/'))return respond(200,authUser);
   const name=u.pathname.split('/')[3], table=db[name]??[];
   const selected=u.searchParams.get('select')??'';
   const rawFilters=[...u.searchParams].filter(([key])=>!['select','order','limit','offset','on_conflict'].includes(key));
   let result=table.map(r=>name==='sessions'?{...r,sets:db.sets.filter(s=>s.session_id===r.id)}:selected.includes('sessions!inner')?{...r,sessions:db.sessions.find(s=>s.id===r.session_id)??null}:r)
     .filter(r=>rawFilters.every(([k,v])=>compare(r,k,v)));
   if(selected.includes('sets!inner'))result=result.filter(r=>r.sets.length);
   if(u.searchParams.has('limit'))result=result.slice(0,Number(u.searchParams.get('limit')));
   if(method==='HEAD')return respond(200,undefined,{'content-range':result.length?'0-'+(result.length-1)+'/'+result.length:'*/0'});
   if(method==='POST'){
      const input=q.postDataJSON(), rows=Array.isArray(input)?input:[input];
      result=rows.map(x=>name==='sessions'?{id:'s'+(++serial),source:'app',day_id:null,status:'in_progress',started_at:mockStart,ended_at:null,...x}:name==='sets'?{id:'set'+(++serial),done:false,rir:null,is_warmup:false,...x}:{id:'row'+(++serial),...x});
      writes.push([name,method,rows]); table.push(...result);
   } else if(method==='DELETE'){
      writes.push([name,method,result]);
   } else if(method==='PATCH'){
      const data=q.postDataJSON();writes.push([name,method,data]); const ids=result.map(x=>x.id);
      result=table.filter(x=>ids.includes(x.id)).map(x=>Object.assign(x,data));
   }
   const one=(q.headers().accept??'').includes('application/vnd.pgrst.object');
   return respond(method==='POST'?201:200,one?(result[0]??null):result);
 });
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));
 const button=(name) => p.getByRole('button',{name,exact:true});
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   await button('Preparar entrenamiento').click();
   await button('90 min').click();
   // Core is now optional; explicitly enable it to verify the machine guide.
   await p.getByLabel('Añadir abdomen opcional al final').check();
   const before=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
   await p.getByRole('button',{name:/Probar sin guardar/}).click();
   const trial=p.getByRole('region',{name:'Modo prueba'});
   const warm=trial.getByRole('region',{name:'Calentamiento dinámico'});
   await warm.waitFor();
   assert.equal(await warm.locator('video').count(),0);
   await warm.locator('summary').first().click();
   const detail=warm.locator('li details').first();
   await detail.locator('summary').click();
   const warmVideo=detail.locator('video');
   await warmVideo.waitFor();
   assert.match(await warmVideo.getAttribute('src'),/exercise-guides\/warmup-v1\/.+\.mp4$/);
   await verifyLoop(warmVideo);
   await detail.locator('summary').click();
   await warmVideo.waitFor({state:'detached'});
   await detail.locator('summary').click();
   await warmVideo.waitFor();
   // Switching cues tears down the old clip instead of leaving two videos mounted.
   const second = warm.locator('li details').nth(1);
   const nextVideo = second.locator('video');
   const nextMove = await second.locator('..').locator('strong').innerText();
   await second.locator('summary').click();
   await nextVideo.waitFor();
   await warmVideo.waitFor({state:'detached'});
   assert.equal(await warm.locator('li details[open]').count(),1);
   assert.equal(await nextVideo.getAttribute('aria-label'),'Demostración: ' + nextMove);
   await warm.locator('summary').first().click();
   await nextVideo.waitFor({state:'detached'});
   // Reopening a collapsed routine never starts a stale guide.
   await warm.locator('summary').first().click();
   assert.equal(await warm.locator('li details[open]').count(),0);
   assert.equal(await warm.locator('video').count(),0);
   await warm.locator('summary').first().click();
   await warmVideo.waitFor({state:'detached'});
   await trial.getByRole('button',{name:'Fuerza',exact:true}).click();
   for (const [label,slug] of [
       ['Press plano con mancuernas','press-plano-mancuernas-v3'],
       ['Press banca inclinado mancuernas','press-inclinado-mancuernas-v3'],
       ['Crunch abdominal máquina','crunch-abdominal-maquina-v4'],
   ]) {
      const row=trial.getByRole('button',{name:new RegExp(label)});
      await row.click();
      await trial.getByRole('button',{name:'Cómo hacerlo',exact:true}).click();
      const video=trial.locator('.exercise-short-guide video');
      await video.waitFor();
      assert.equal((await video.getAttribute('src')).split('/').pop(),slug+'.mp4');
      await verifyLoop(video);
      await button('← Volver a la sesión').click();
   }
   await button('Salir de la prueba').click();
   assert.deepEqual(writes,[]);
   assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before);
   assert.deepEqual(errors,[]);
   console.log('PASS: warmup lazy load, one exact guide at a time and reset on close; 3 exercise variants; video loops and no data/storage writes');
 } finally {await br.close()}
}
async function verifyLoop(video){
 const result=await video.evaluate(async el=>{
   await el.play();
   const allFlags=el.loop && el.muted && el.playsInline && el.controls;
   el.currentTime=Math.max(0,el.duration-.1);
   const started=Date.now();
   while(el.currentTime>1 && Date.now()-started<3500) await new Promise(r=>setTimeout(r,30));
   const wrapped=el.currentTime<1 && !el.ended;
   el.pause();
   return {allFlags,wrapped,videoWidth:el.videoWidth,videoHeight:el.videoHeight,duration:el.duration};
 });
 assert(result.allFlags && result.wrapped && result.videoWidth>0 && result.videoHeight>0 && result.duration>1,JSON.stringify(result));
}
main().catch(e=>{console.error(e);process.exitCode=1});
