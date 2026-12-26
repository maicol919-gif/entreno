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
['bench-core','Rodilla al codo en banco','Abdomen'],
['preacher','Curl predicador a un brazo con mancuerna','Bíceps'],
['decline','Crunch en banco declinado con pies sujetos','Abdomen'],
['hammer','Curl martillo','Bíceps'],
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
['assisted-dip','Fondos libres','Pecho'],['adduction','Encogimiento aductor','Aductores'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
Object.assign(exercises.find(e=>e.id==='assisted-dip'),{equipment:'Fondos asistidos',load_type:'assistance'});
Object.assign(exercises.find(e=>e.id==='adduction'),{equipment:'Máquina',available:false});
Object.assign(exercises.find(e=>e.id==='seed-7'),{equipment:'Polea con barra'});
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=[...exercises.slice(0,6),exercises.find(x=>x.id==='machine')].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function run(width){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 // Existing history keyed only by legacy IDs; all values are synthetic.
 db.sessions.push({id:'historic',date:'2026-12-01',day_id:dayId,status:'done',source:'app',started_at:'2026-12-01T14:00:00Z',ended_at:'2026-12-01T15:00:00Z'});
 for(const [exercise_id,load_kg,reps] of [['assisted-dip',20,10],['adduction',70,12],['seed-7',5,15]]) db.sets.push({id:'history-'+exercise_id,session_id:'historic',exercise_id,load_kg,reps,rir:2,set_number:1,done:true,is_warmup:false});
 for(const rows of Object.values(db)) for(const row of rows) row.user_id=authUser.id;
 db.gym_photos=[{id:'gym-photo1',user_id:authUser.id,path:authUser.id+'/synthetic.jpg',note:'Foto de prueba',tags:[],created_at:'2026-12-01T12:00:00Z'}];
 const original=JSON.stringify(db);
 const writes=[];const uploadedPaths=[], removedPaths=[], failedMetadata=[];let allowStorageDelete=false, rejectPhotoInsert=false, rejectPhotoDelete=false;let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  if(k==='sessions.status')return String(row.sessions?.status)===v.replace(/^eq\./,'');
  if(k==='sessions.source')return String(row.sessions?.source)!==v.replace(/^neq\./,'');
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
   if(u.pathname.startsWith('/storage/')){
     const decoded=decodeURIComponent(u.pathname);
     if(method==='DELETE'){
       if(!allowStorageDelete)return respond(503,{message:'Synthetic storage failure'});
       const paths=q.postDataJSON().prefixes??[]; removedPaths.push(...paths);return respond(200,paths.map(name=>({name})));
     }
     if(method==='POST'&&decoded.startsWith('/storage/v1/object/gym-photos/')){
       const path=decoded.slice('/storage/v1/object/gym-photos/'.length);
       uploadedPaths.push(path);return respond(200,{Key:'gym-photos/'+path,Id:'fake-storage-object'});
     }
     return respond(200,[]);
   }
   const name=u.pathname.split('/')[3], table=db[name]??[];
   const selected=u.searchParams.get('select')??'';
   const rawFilters=[...u.searchParams].filter(([key])=>!['select','order','limit','offset','on_conflict'].includes(key));
   let result=table.map(r=>name==='sessions'?{...r,sets:db.sets.filter(s=>s.session_id===r.id)}:selected.includes('sessions!inner')?{...r,sessions:db.sessions.find(s=>s.id===r.session_id)??null}:r)
     .filter(r=>rawFilters.every(([k,v])=>compare(r,k,v)));
   if(selected.includes('sets!inner'))result=result.filter(r=>r.sets.length);
   if(u.searchParams.has('limit'))result=result.slice(0,Number(u.searchParams.get('limit')));
   if(method==='HEAD')return respond(200,undefined,{'content-range':result.length?'0-'+(result.length-1)+'/'+result.length:'*/0'});
   if(name==='gym_photos'&&method==='POST'&&rejectPhotoInsert){failedMetadata.push('INSERT');return respond(409,{code:'23505',message:'Synthetic metadata insert failure'});}
   if(name==='gym_photos'&&method==='DELETE'&&rejectPhotoDelete){failedMetadata.push('DELETE');return respond(503,{message:'Synthetic metadata delete failure'});}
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

 const p=await ctx.newPage(); p.setDefaultTimeout(7500); const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 const button=n=>p.getByRole('button',{name:n,exact:true});
 const axeFile=process.env.AXE_CORE || require.resolve('axe-core/axe.min.js');
 const inspect=async name=>{
   await p.waitForTimeout(140);
   await p.addScriptTag({path:axeFile});
   const audit=await p.evaluate(async()=>{
     const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
     const visible=e=>(e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none');
     const over=[...document.querySelectorAll('button,input,select,textarea,summary,h1,h2,h3,h4,label,video')].filter(visible).map(e=>({tag:e.tagName,text:e.innerText?.trim().slice(0,85)||e.getAttribute('aria-label')||e.name||'',l:Math.round(e.getBoundingClientRect().left),r:Math.round(e.getBoundingClientRect().right)})).filter(e=>e.l< -1||e.r>innerWidth+1);
     return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,over,violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,8),count:v.nodes.length}))};
   });
   console.log(JSON.stringify({name,...audit})); assert.equal(audit.scrollWidth,width,name+' document overflow'); assert.deepEqual(audit.over,[],name+' controls outside viewport'); assert.deepEqual(audit.violations,[],name+' WCAG axe violations');
   if(process.env.QA_SHOT_DIR)await p.screenshot({path:process.env.QA_SHOT_DIR+'/'+width+'-'+name+'.png',fullPage:false});
   return audit;
 };
 try {
  await p.clock.install({time:new Date(baseDate)});
  const url=process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4189/entreno/';
  await p.goto(url); await button('Hoy').waitFor();
  if(width===320) {
    await p.evaluate(({userId})=>{localStorage.setItem('entreno.rest.endsAt',String(Date.now()+120000));localStorage.setItem('entreno.rest.endsAt:other-synthetic-user',String(Date.now()+120000))},{userId:authUser.id});
    await p.reload();await button('Hoy').waitFor();
    assert.equal(await p.locator('.restbar').count(),0,'legacy and other user rest timers must not appear');
    await p.evaluate(({userId})=>localStorage.setItem('entreno.rest.endsAt:'+userId,String(Date.now()+120000)),{userId:authUser.id});
    await p.reload();await p.locator('.restbar').waitFor(); await inspect('Descanso');
    await p.getByRole('button',{name:'Terminar',exact:true}).click();
    assert.equal(await p.evaluate(({userId})=>localStorage.getItem('entreno.rest.endsAt:'+userId),{userId:authUser.id}),null,'only current account timer cleared');
    assert(await p.evaluate(()=>localStorage.getItem('entreno.rest.endsAt:other-synthetic-user')),'other account timer preserved');
  }
  await inspect('Hoy');
  await button('Preparar entrenamiento').click(); await inspect('Preparar');
  const practice=p.getByRole('button',{name:/Probar sin guardar/});
  if(await practice.count() && await practice.isEnabled()){
    await practice.click(); await inspect('Practica'); await button('Fuerza').click(); await inspect('Fuerza');
    const exercise=p.locator('.practice-mode button.choice').first();
    if(await exercise.count()){ await exercise.click();await inspect('Ejercicio'); const field=p.locator('.set input').first(); await field.focus(); await p.waitForTimeout(300); const geometry=await field.evaluate(el=>{const r=el.getBoundingClientRect();const nav=document.querySelector('.tabs').getBoundingClientRect();return {top:r.top,bottom:r.bottom,nav:nav.top,scrollY:window.scrollY,active:document.activeElement===el}}); console.log('FOCUS',JSON.stringify({width,geometry})); assert(geometry.active&&geometry.top>=0&&geometry.bottom<=geometry.nav,'focused field visible above bottom navigation'); await p.getByRole('button',{name:'Cómo hacerlo'}).click();await inspect('EjercicioGuia'); }
    await button('Cardio').click(); await inspect('Cardio'); await button('Salir de la prueba').click();
  }
  await button('Evolución').click(); await inspect('Progreso');
  const volume=p.locator('.evolution-muscle-row').first();
  const accessibleName=await volume.ariaSnapshot();
  assert.match(accessibleName,/button .*\/ 12/,'visible volume and goal included in accessible name');
  assert.equal(await volume.getAttribute('aria-describedby'),'muscle-equivalent-description');
  assert.match(await p.locator('#muscle-equivalent-description').innerText(),/series equivalentes por músculo y semana/);
  console.log('VOLUME LABEL',accessibleName.trim().split('\n')[0]);
  await button('Historial').click(); await inspect('Historial');
  const historySearch=p.getByRole('searchbox',{name:'Buscar en el historial'});await historySearch.fill('noexisteqa');await p.getByText('No hay coincidencias',{exact:true}).waitFor();await (width<600?button('Limpiar búsqueda').tap():button('Limpiar búsqueda').click());await p.waitForFunction(()=>document.querySelector('.history-search input')?.value==='');assert.equal(await historySearch.inputValue(),'');await p.locator('button.exrow').first().waitFor();
  await p.locator('button.exrow').first().click(); await inspect('DetalleHistorial');
  await button('Ejercicios').click();
  await p.getByRole('textbox',{name:'Buscar ejercicio'}).fill('Rotación de antebrazo con barra en polea baja');
  const availability=p.getByRole('checkbox',{name:'Solo ejercicios disponibles'});await availability.uncheck();await (width<600?button('Limpiar filtros').tap():button('Limpiar filtros').click());await p.waitForFunction(()=>document.querySelector('.exercise-library-toggle input')?.checked===true);assert.equal(await availability.isChecked(),true);await p.getByRole('textbox',{name:'Buscar ejercicio'}).fill('Rotación de antebrazo con barra en polea baja');
  const card=p.locator('.exercise-library-card'); await card.locator('.exercise-library-heading').click(); await inspect('BibliotecaGuia');
  await button('Salud').click();await inspect('Salud');
  await button('Ajustes').click();await inspect('Ajustes');
  await p.locator('.settings-advanced > summary').click();const cycleInput=p.getByLabel('Corrección del número de ciclo');assert.equal(await button('Revisar y guardar').isEnabled(),false);await p.getByRole('button',{name:'−1 ciclo',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#cycle-adjustment')?.value==='-1');assert.equal(await cycleInput.inputValue(),'-1');await p.getByRole('button',{name:'Volver al cálculo automático',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#cycle-adjustment')?.value==='0');assert.equal(await cycleInput.inputValue(),'0');await p.locator('.settings-advanced > summary').click();
  await p.getByText('Equipo y fotos',{exact:true}).click(); await p.getByRole('button',{name:'Borrar',exact:true}).waitFor(); await inspect('EquipoFotos');
  const upload=p.getByLabel('Subir fotos del gimnasio',{exact:true});
  await upload.focus(); assert.equal(await upload.evaluate(el=>document.activeElement===el),true,'photo upload focusable');
  p.once('dialog',d=>d.accept());await button('Borrar').click();await p.getByRole('alert').filter({hasText:'No se pudo borrar el archivo'}).waitFor();
  assert.equal(await button('Borrar').count(),1,'photo metadata preserved after storage failure');
  assert.equal(writes.filter(([table,method])=>table==='gym_photos'&&method==='DELETE').length,0);
  if(width===320){
    // Confirm an upload rejected by metadata storage cleans up ONLY the new
    // generated path after readback proves no row points to it.
    allowStorageDelete=true; rejectPhotoInsert=true;
    const png=await p.evaluate(()=>{
      const c=document.createElement('canvas');c.width=2;c.height=2;
      const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,2,2);
      return c.toDataURL('image/png').split(',')[1];
    });
    await upload.setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await p.getByRole('alert').filter({hasText:'La foto no se registró. Puedes volver a intentarlo.'}).waitFor();
    assert.equal(uploadedPaths.length,1);
    assert(uploadedPaths[0].startsWith(authUser.id+'/')&&uploadedPaths[0].endsWith('.jpg'));
    assert.deepEqual(removedPaths,[uploadedPaths[0]]);
    assert.equal(db.gym_photos.length,1);
    assert.equal(db.gym_photos[0].path,authUser.id+'/synthetic.jpg');
    rejectPhotoInsert=false; rejectPhotoDelete=true;
    p.once('dialog',d=>d.accept());await button('Borrar').click();
    await p.getByRole('alert').filter({hasText:'No se pudo confirmar la eliminación de la ficha'}).waitFor();
    assert.deepEqual(failedMetadata,['INSERT','DELETE']);
    assert.equal(db.gym_photos.length,1);
    console.log('PHOTO FAILURE PASS: failed insert readback + generated-path cleanup; failed storage/metadata deletions leave row and show alert.');
  }
  await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight)); await button('Evolución').click(); await p.waitForFunction(()=>window.scrollY===0);
  await button('Ajustes').click();
  await ctx.setOffline(true);
  await inspect('AjustesOffline'); await p.getByRole('status').filter({hasText:'Sin conexión. Comprueba el estado de guardado'}).waitFor(); assert.equal(await p.getByText('DATOS AL DÍA',{exact:true}).count(),0);
  await ctx.setOffline(false); await p.locator('.connection-notice').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('WRITES',JSON.stringify(writes.map(x=>[x[0],x[1]])));
 } finally {await br.close()}
}
async function authAudit(width){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const ctx=await br.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
  await ctx.route('https://entreno-qa.invalid/**',r=>r.fulfill({status:503,body:'{}'}));
  const p=await ctx.newPage(); await p.goto(process.env.ENTRENO_QA_URL||'http://127.0.0.1:4189/entreno/');
  await p.getByRole('button',{name:'Entrar',exact:true}).waitFor();
  await p.addScriptTag({path:process.env.AXE_CORE || require.resolve('axe-core/axe.min.js')});
  for(const name of ['Login','Recuperar','Registro']){
   let report=await p.evaluate(async()=>{let r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {scrollWidth:document.documentElement.scrollWidth,violations:r.violations.map(v=>({id:v.id,count:v.nodes.length,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,7)}))}});
   if(process.env.QA_SHOT_DIR)await p.screenshot({path:process.env.QA_SHOT_DIR+'/'+width+'-'+name+'.png',fullPage:false});console.log(JSON.stringify({width,name,...report})); assert.equal(report.scrollWidth,width,name+' document overflow'); assert.deepEqual(report.violations,[],name+' WCAG axe violations');
   if(name==='Login'){
    await p.getByLabel('Correo').fill('qa@example.invalid');
    await p.getByLabel('Contraseña').fill('synthetic');
    await p.getByRole('button',{name:'Entrar',exact:true}).click();
    await p.getByRole('alert').waitFor();
    assert.equal(await p.getByRole('button',{name:'Entrar',exact:true}).isEnabled(),true);
    await p.getByRole('button',{name:'Olvidé mi contraseña'}).click();
   }
   else if(name==='Recuperar'){ await p.getByRole('button',{name:'Volver a iniciar sesión'}).click();await p.getByRole('button',{name:'Primera vez: crear cuenta'}).click() }
  }
 }finally{await br.close()}
}
async function main(){for(const w of (process.argv[2]?[Number(process.argv[2])]:[320,390,430])){await authAudit(w);await run(w)}}
main().catch(e=>{console.error(e);process.exit(1)});
