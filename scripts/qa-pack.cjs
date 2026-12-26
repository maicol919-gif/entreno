// LEGACY (pre-continuous-cycle UX): kept as historical reference, not a release gate.
// The current regression suite splits these flows across qa-wrist-block-ui.cjs,
// qa-leg-baseline-ui.cjs, qa-session-lifecycle-ui.cjs, qa-history-cardio-ui.cjs,
// qa-duration-ui.cjs and qa-exercise-sides-ui.cjs. The older optional-wrist,
// football-cardio and closure labels below do not describe the current product.
// Do not interpret executing this legacy script as current coverage.
const assert=require('node:assert/strict');
const { join }=require('node:path');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Press de pecho máquina horizontal','Pecho','Máquina'],['incl','Press banca inclinado mancuernas','Pecho','Mancuernas y banco'],
['machine','Crunch abdominal máquina','Abdomen','Máquina'],['crunch','Crunch','Abdomen','Peso corporal'],
['plank','Plancha frontal','Abdomen','Peso corporal'],['pallof','Pallof press de pie','Abdomen','Polea de pie'],
['dead','Dead Bug','Abdomen','Peso corporal'],['wrist','Flexión de muñeca mancuerna sentado','Antebrazo','Mancuerna']
].map(([id,name,muscle_primary,equipment])=>({id,name,muscle_primary,muscles_secondary:[],equipment,load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:2,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=['push','machine','crunch','dead','wrist'].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:60,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0,mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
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
   } else if(method==='PATCH'){
      const data=q.postDataJSON();writes.push([name,method,data]); const ids=result.map(x=>x.id);
      result=table.filter(x=>ids.includes(x.id)).map(x=>Object.assign(x,data));
   }
   const one=(q.headers().accept??'').includes('application/vnd.pgrst.object');
   return respond(method==='POST'?201:200,one?(result[0]??null):result);
 });
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));
 const shot=(name)=>process.env.QA_SCREENSHOT_DIR?p.screenshot({path:join(process.env.QA_SCREENSHOT_DIR,name+'.png'),animations:'disabled'}):Promise.resolve();
 const txt=(s)=>p.getByText(s,{exact:false}).first();
 const btn=(s)=>p.getByRole('button',{name:s,exact:false}).first();
 async function run(label,fn){try{await fn();console.log('PASS',label);}catch(e){console.error('FAIL',label,e.message);console.error((await p.locator('body').innerText()).slice(0,2000));throw e;}}
 try{
  await p.clock.install({time:new Date(baseDate)});
  await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
  await run('normal: selector 105/120, misma duración y muñeca opt-in',async()=>{
    await btn('Preparar entrenamiento').click();
    await btn('105 min').click();
    const before=await p.locator('.whole-time').innerText();
    await btn('120 min').click();
    assert.equal(await p.locator('.whole-time').innerText(),before);
    await shot('01-tiempo');
    const grip=p.getByRole('checkbox',{name:/agarre/i});
    if(await grip.count())assert.equal(await grip.isChecked(),false);
    await btn('Empezar sesión').click();
    await txt('Cardio en cinta').waitFor();
    assert.equal(db.sessions.length,1);
    assert(!db.sessions[0].workout_plan.items.some(x=>x.exercise_id==='dead'||x.exercise_id==='wrist'));
    assert(db.sessions[0].workout_plan.items.filter(x=>['crunch','machine'].includes(x.exercise_id)).length<=1);
  });
  await run('registro: Más tarde antes, serie guardada, descanso recuperado al volver',async()=>{
    await p.locator('#training-plan button.exrow').first().click();
    await btn('Más tarde').waitFor();
    await p.locator('.set select').first().selectOption('2');
    await btn('Serie hecha').click();
    await p.locator('.restbar').waitFor();
    assert.equal(await p.getByRole('button',{name:/más tarde/i}).count(),0);
    assert.equal(db.sets.filter(s=>s.done).length,1);
    await p.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await p.clock.fastForward(65_000);
    await p.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await txt('¿Listo para la siguiente serie?').waitFor();
    await btn('Cerrar').click();
  });
  await run('cardio: 13:00 ajusta con confirmación, registra los segundos reales',async()=>{
    await p.clock.fastForward(105*60000+38000);
    await p.getByRole('button',{name:/^←/}).first().click();
    await btn('Cardio en cinta').click();
    await btn('Resistencia para fútbol').click();
    await btn('Cargadas').click();
    await btn('Empezar cardio').waitFor();
    await txt('Cardio de hoy · 13:00').waitFor();
    assert.equal(await btn('Terminar antes').count(),0);
    await p.clock.fastForward(25_000);
    await btn('Empezar cardio').click();
    await txt('Queda menos tiempo').waitFor();
    await txt('Cardio de hoy · 12:00').waitFor();
    await shot('02-cardio');
    assert.equal(await btn('Terminar antes').count(),0);
    await btn('Empezar cardio').click();
    await btn('Terminar antes').waitFor();
    await p.clock.fastForward(18_000);
    await btn('Terminar antes').click();
    await btn('Guardar cardio').click();
    await p.waitForTimeout(100);
    assert.equal(db.cardio_logs.length,1);
    assert(db.cardio_logs[0].minutes>0);
    assert(db.cardio_logs[0].protocol.elapsed_seconds>=18 && db.cardio_logs[0].protocol.elapsed_seconds<20);
    await p.clock.fastForward(800);
  });
  await run('interrumpida: conserva exactamente las series y no rellena registros',async()=>{
    await btn('Terminar sesión').click();
    await btn('Guardar sesión incompleta').click();
    await txt('Sesión incompleta guardada').waitFor();
    await shot('03-cierre');
    assert.equal(db.sessions[0].status,'incomplete');
    assert.equal(db.sets.filter(s=>s.done).length,1);
  });
  await run('libre: calistenia, guarda y muestra su icono sin llenar otra plaza',async()=>{
    await btn('Elegir otra rutina').click();
    await btn('Sesión libre').click();
    await btn('Calistenia').click();
    mockStart=await p.evaluate(()=>new Date().toISOString());
    await p.getByRole('button',{name:'Empezar',exact:true}).click();
    await btn('Pausar').waitFor();
    await p.clock.fastForward(35*60000+1000);
    await btn('Marcar completada').click();
    await txt('Calistenia').waitFor();
    assert.equal(db.sessions[1].workout_plan.freeStyle,'calisthenics');
    assert.equal(db.sessions[1].status,'done');
    assert.match(await p.locator('.routine-cycle').innerText(),/0 de 5/);
  });
  assert.deepEqual(errors,[]);
  console.log('Mock writes only:',writes.length);
 }catch(e){console.error(e);process.exitCode=1;}finally{await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
