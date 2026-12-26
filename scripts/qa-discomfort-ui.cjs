const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Extensión unilateral de cuádriceps','Cuádriceps'],['incl','Press banca inclinado mancuernas','Pecho'],
['press','Press militar mancuernas','Hombros'],['lateral','Elevación lateral polea baja','Hombros'],
['rear','Elevación posterior sentado','Hombros'],['tri','Curl martillo','Bíceps'],
['wrist','Flexión de muñeca mancuerna sentado','Antebrazo'],['apertura','Apertura con mancuernas','Pecho'],['trap','Encogimiento de hombros mancuernas','Trapecio'],
['elevy','Elevación en Y con mancuernas','Trapecio'],['pull','Pullover con mancuerna','Pecho'],
['pressc','Press cerrado con mancuernas','Tríceps'],['rot','Rotación externa en polea','Hombros'],
['machine','Crunch abdominal máquina','Abdomen'],['crunch','Crunch','Abdomen'],
['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['dead','Dead Bug','Abdomen'],
['goblet','Sentadilla goblet sin banco','Cuádriceps'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:id==='plank' ? 'Peso corporal' : id==='tri' ? 'Mancuernas' : 'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=exercises.slice(0,6).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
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
      result=rows.map(x=>{
        if(name==='session_exercise_notes'){
          const existing=table.find(r=>r.session_id===x.session_id&&r.exercise_id===x.exercise_id);
          if(existing)return Object.assign(existing,x);
        }
        const row=name==='sessions'?{id:'s'+(++serial),source:'app',day_id:null,status:'in_progress',started_at:mockStart,ended_at:null,...x}:name==='sets'?{id:'set'+(++serial),done:false,rir:null,is_warmup:false,...x}:{id:'row'+(++serial),...x};
        table.push(row);return row;
      });
      writes.push([name,method,rows]);
   } else if(method==='DELETE'){
      writes.push([name,method,result]);
   } else if(method==='PATCH'){
      const data=q.postDataJSON();writes.push([name,method,data]); const ids=result.map(x=>x.id);
      result=table.filter(x=>ids.includes(x.id)).map(x=>Object.assign(x,data));
   }
   const one=(q.headers().accept??'').includes('application/vnd.pgrst.object');
   return respond(method==='POST'?201:200,one?(result[0]??null):result);
 });
 const qaUrl = process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/';
 const qaOrigin = new URL(qaUrl).origin;
 assert.match(qaOrigin, /^http:\/\/127\.0\.0\.1:\d+$/);
 await ctx.route('**/*',route=>{
   const origin=new URL(route.request().url()).origin;
   return origin==='https://entreno-qa.invalid' ? route.fallback() : origin===qaOrigin ? route.continue() : route.abort();
 });
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));
 const button=(name) => p.getByRole('button',{name,exact:true});
 const unilateral=/Extensión unilateral de cuádriceps/;
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   await button('Preparar entrenamiento').click();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.getByRole('button',{name:unilateral}).click();
   const normalNote=p.getByLabel('Nota de hoy',{exact:true});
   await normalNote.fill('Nota normal independiente');
   await Promise.all([
     p.waitForResponse(r=>r.url().includes('/session_exercise_notes') && r.request().method()==='POST' && r.ok()),
     normalNote.blur(),
   ]);
   assert.equal(await normalNote.inputValue(),'Nota normal independiente');
   await p.getByRole('button',{name:/Me molestó/}).click();
   await p.getByLabel('¿Dónde?').fill('Rodilla');
   assert.equal(await p.getByLabel('Lado',{exact:true}).isVisible(),false);
   await button('Al bajar').tap();
   await button('Guardar molestia').tap();
   await p.getByRole('button',{name:/Molestia anotada/}).waitFor();
   let data=db.session_exercise_notes.find(r=>r.exercise_id==='push');
   assert.equal(data.note,'Nota normal independiente');
   assert.match(data.discomfort_reason,/Rodilla.*Al bajar/);
   await p.getByRole('button',{name:/Molestia anotada/}).tap();
   assert.equal(await p.getByLabel('¿En qué momento?').inputValue(),'Al bajar');
   await p.getByText('Añadir detalles (opcional)',{exact:true}).tap();
   await p.getByLabel('Lado',{exact:true}).selectOption('Izquierda');
   await p.getByLabel('¿Qué sentiste?').fill('Pinchazo');
   await p.getByLabel('¿En qué momento?').fill('Al extender');
   await p.getByLabel('Intensidad',{exact:true}).selectOption('Moderada');
   await p.getByLabel('Ajuste para la próxima vez (opcional)',{exact:true}).fill('Revisar altura del asiento');
   await p.getByLabel('Ajuste para la próxima vez (opcional)',{exact:true}).blur();
   const save=button('Guardar molestia');
   await save.scrollIntoViewIfNeeded();
   await save.tap();
   await p.getByRole('button',{name:/Molestia anotada/}).waitFor();
   data=db.session_exercise_notes.find(r=>r.exercise_id==='push');
   assert.equal(data.note,'Nota normal independiente');
   assert.equal(data.uncomfortable,true);
   assert.match(data.discomfort_reason,/Rodilla.*Izquierda.*Pinchazo.*Al extender.*Moderada.*Revisar altura/);
   await p.reload();
   await plan.getByRole('button',{name:unilateral}).click();
   await p.getByRole('button',{name:/Molestia anotada/}).click();
   assert.equal(await p.getByLabel('¿Dónde?').inputValue(),'Rodilla');
   assert.equal(await p.getByLabel('¿En qué momento?').inputValue(),'Al extender');
   assert.equal(await p.getByLabel('Lado',{exact:true}).isVisible(),false);
   await p.getByText('Añadir detalles (opcional)',{exact:true}).tap();
   assert.equal(await p.getByLabel('Lado',{exact:true}).inputValue(),'Izquierda');
   await button('← Volver a la sesión').click();
   await button('Terminar sesión').click();
   await button('Guardar sesión').click();
   await p.getByRole('button',{name:/Evolución/}).click();
   await button('Historial').click();
   await p.getByRole('button',{name:unilateral}).click();
   const history=p.getByRole('region',{name:'Molestias registradas'});
   assert.match(await history.innerText(),/Rodilla.*Izquierda.*Pinchazo.*Al extender.*Moderada/s);
   assert.match(await history.innerText(),/Revisar altura del asiento/);
   const closed=db.sessions.find(r=>r.id===data.session_id);
   assert.notEqual(closed.status,'in_progress');
   closed.date='2026-11-28';
   closed.started_at='2026-11-28T13:00:00Z';
   await p.reload();
   await button('Preparar entrenamiento').click();
   await button('Empezar sesión').click();
   await plan.getByRole('button',{name:unilateral}).click();
   const prior=p.getByRole('region',{name:'Molestia anterior'});
   assert.match(await prior.innerText(),/Revisar altura del asiento/);
   assert.equal(await prior.getByRole('button',{name:'Ver alternativas para hoy'}).isVisible(),true);
   assert.equal(await p.getByLabel('Nota de hoy',{exact:true}).inputValue(),'');
   assert.deepEqual(errors,[]);
   console.log('PASS mobile: structured discomfort preserved separately from note, visible after reload, session close without sets, and displayed next session');
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
