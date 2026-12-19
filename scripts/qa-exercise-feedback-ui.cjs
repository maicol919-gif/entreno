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
 const unilateral=/Extensión unilateral de cuádriceps/;
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   await button('Preparar entrenamiento').click();
   await button('90 min').click();
   await p.getByRole('button',{name:/Probar sin guardar/}).click();
   const trial=p.getByRole('region',{name:'Modo prueba'});
   await trial.getByRole('button',{name:'Fuerza',exact:true}).click();
   await trial.getByRole('button',{name:unilateral}).click();
   const feedback=p.getByRole('region',{name:'Tu opinión del ejercicio'});
   await feedback.getByRole('button',{name:/Valorar/}).click();
   await button('4 estrellas').click();
   await feedback.getByRole('button',{name:/Me molestó/}).click();
   await p.getByText('Añadir detalles (opcional)',{exact:true}).click();
   await p.getByLabel('¿Con qué lo relacionas?').selectOption({label:'Posición'});
   await button('Guardar molestia').click();
   await feedback.getByRole('button',{name:/4\/5/}).waitFor();
   await feedback.getByRole('button',{name:/Molestia anotada/}).waitFor();
   await button('Primer lado hecho').first().click();
   assert.match(await p.getByRole('timer').innerText(),/CAMBIO DE LADO/);
   assert.equal(await p.locator('.set.done').count(),0);
   await button('Segundo lado hecho').click();
   await p.getByText('Indica el RIR', {exact:false}).waitFor();
   assert.equal(await p.locator('.set.done').count(),0);
   await p.locator('.set select').first().selectOption('2');
   await button('Segundo lado hecho').click();
   assert.equal(await p.locator('.set.done').count(),1);
   assert.match(await p.getByRole('timer').innerText(),/DESCANSO/);
   await button('Salir de la prueba').click();
   assert.deepEqual(writes,[]);
   assert.deepEqual(errors,[]);
   console.log('PASS mobile: inline feedback, first/second side, separate timers, and no writes in practice');
   await p.evaluate(()=>localStorage.setItem('entreno.equipment.v1.push','Respaldo 2'));
   await button('Preparar entrenamiento').click();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.getByRole('button',{name:unilateral}).click();
   const equipment=p.getByRole('region',{name:'Ajustes del equipo'});
   const pick=equipment.getByLabel('Equipo que estás usando');
   const add=equipment.getByRole('button',{name:'Añadir equipo'});
   assert.equal(await equipment.getByText('Respaldo 2',{exact:true}).isVisible(),false);
   await equipment.getByText('Ajuste anterior sin equipo asignado').click();
   await equipment.getByText('Respaldo 2',{exact:true}).waitFor();
   await equipment.getByRole('button',{name:'Copiar a un equipo'}).click();
   assert.equal(await equipment.getByLabel('Posición o ajuste').inputValue(),'Respaldo 2');
   await equipment.getByLabel('Nombre de la máquina').fill('Darko · Matrix 1');
   await equipment.getByRole('button',{name:'Guardar ajuste'}).click();
   await equipment.getByText('Respaldo 2',{exact:true}).first().waitFor();
   assert.equal(await pick.count(),0);
   await p.reload();
   await plan.getByRole('button',{name:unilateral}).click();
   await equipment.getByText('Respaldo 2',{exact:true}).first().waitFor();
   assert.equal(await pick.count(),0);
   await add.click();
   await equipment.getByLabel('Nombre de la máquina').fill('Synergym · Matrix 2');
   await equipment.getByLabel('Posición o ajuste').fill('Asiento 7');
   await equipment.getByRole('button',{name:'Guardar ajuste'}).click();
   await equipment.getByText('Asiento 7',{exact:true}).waitFor();
   await pick.selectOption({label:'Darko · Matrix 1'});
   await equipment.getByRole('button',{name:'Editar ajuste'}).click();
   await equipment.getByLabel('Posición o ajuste').fill('Respaldo 3');
   await equipment.getByRole('button',{name:'Guardar ajuste'}).click();
   await equipment.getByText('Respaldo 3',{exact:true}).waitFor();
   await p.getByLabel('Nota de hoy',{exact:true}).waitFor();
   assert.equal(await p.evaluate(()=>localStorage.getItem('entreno.equipment.v1.push')),'Respaldo 2');
   assert.equal(writes.some(([table])=>table==='session_exercise_notes'),false);
   await p.reload();
   await plan.getByRole('button',{name:unilateral}).click();
   assert.equal(await pick.inputValue(),'');
   assert.equal(await equipment.getByText('Asiento 7',{exact:true}).isVisible(),false);
   await pick.selectOption({label:'Synergym · Matrix 2'});
   await equipment.getByText('Asiento 7',{exact:true}).waitFor();
   if(process.env.ENTRENO_QA_EQUIPMENT_SCREENSHOT) {
     await equipment.evaluate(el=>el.scrollIntoView({block:'center'}));
     await equipment.screenshot({path:process.env.ENTRENO_QA_EQUIPMENT_SCREENSHOT});
   }
   await pick.selectOption({label:'Darko · Matrix 1'});
   await equipment.getByText('Respaldo 3',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   await button('← Sesión').click();
   await plan.getByRole('button',{name:/Press banca inclinado mancuernas/}).click();
   assert.equal(await equipment.getByRole('option',{name:'Darko · Matrix 1'}).count(),0);
   assert.equal(await equipment.getByText('Ajuste anterior sin equipo asignado').count(),0);
   console.log('PASS mobile: separate exercises and gym/machine settings, explicit legacy copy, edit, reload and local-only storage');
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
