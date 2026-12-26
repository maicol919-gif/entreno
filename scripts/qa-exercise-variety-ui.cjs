const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Press de pecho máquina horizontal','Pecho'],['incl','Press banca inclinado mancuernas','Pecho'],
['press','Press militar mancuernas','Hombros'],['lateral','Elevación lateral polea baja','Hombros'],
['rear','Elevación posterior sentado','Hombros'],['tri','Extensión tríceps polea alta (una mano)','Tríceps'],
['wrist','Flexión de muñeca mancuerna sentado','Antebrazo'],['apertura','Apertura con mancuernas','Pecho'],['trap','Encogimiento de hombros mancuernas','Trapecio'],
['elevy','Elevación en Y con mancuernas','Trapecio'],['pull','Pullover con mancuerna','Pecho'],
['pressc','Press cerrado con mancuernas','Tríceps'],['rot','Rotación externa en polea','Hombros'],
['machine','Crunch abdominal máquina','Abdomen'],['crunch','Crunch','Abdomen'],
['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['dead','Dead Bug','Abdomen'],
['goblet','Sentadilla goblet sin banco','Cuádriceps'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
if(process.env.QA_ADD_EXERCISE==='1') exercises.push({...exercises[0],id:'twist',name:'Giro ruso con kettlebell',equipment:'Kettlebell',muscle_primary:'Abdomen',rep_min:12,rep_max:12});
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=exercises.slice(0,6).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const curlStand={...exercises[0],id:'curl-stand',name:'Curl martillo de pie',muscle_primary:'Bíceps',equipment:'Mancuernas',load_type:'per_hand'};
const curlSeat={...curlStand,id:'curl-seat',name:'Curl martillo sentado',preference:1};
exercises.push(curlStand,curlSeat);
items.push(...[curlStand,curlSeat].map((e,i)=>({...items[0],id:'icurl'+i,position:7+i,exercise_id:e.id})));
const alternateFlat={...exercises[0],id:'flat-duplicate',name:'Press plano con mancuernas'};
const wristCable={...exercises.find(e=>e.id==='wrist'),id:'wrist-cable',name:'Flexión de muñeca polea baja',equipment:'Polea'};
exercises.push(alternateFlat,wristCable);
const inclinePlank={...exercises.find(e=>e.id==='plank'),id:'plank-inclined',name:'Plancha frontal inclinada'};
const selectedPress={...exercises.find(e=>e.id==='press'),id:'press-chosen',name:'Press militar Smith'};
exercises.push(inclinePlank,selectedPress);
if(process.env.QA_LIBRARY==='1'){
 exercises.push({...inclinePlank,name:'Plancha',id:'plank-alias'});
 const row={...selectedPress,muscle_primary:'Espalda',equipment:'Polea baja'};
 exercises.push(
 {...row,name:'Remo sentado a dos manos en polea baja',id:'row-primary'},
 {...row,name:'Remo sentado en polea baja',id:'row-alias',equipment:'Polea'},
 {...row,name:'Remo sentado polea agarre neutro',id:'row-neutral',equipment:'Polea + agarre neutro'});
}

items.push({...items[0],id:'duplicate-flat',position:9,exercise_id:alternateFlat.id});
items.push({...items[0],id:'prescribed-cable',position:10,exercise_id:wristCable.id,sets:2});

const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const historical={id:'old',date:'2026-12-04',day_id:dayId,source:'app',status:'done',started_at:'2026-12-04T13:00:00Z',ended_at:'2026-12-04T14:00:00Z',
  workout_plan:{version:1,variant:'A',items:[],countsForCycle:false,exerciseSwaps:[{from:'press',to:'press-chosen'}]}};
 db.sessions.push(historical);
 db.sets.push({id:'old-set',session_id:'old',exercise_id:'press-chosen',done:true,is_warmup:false});
 if(process.env.QA_EDIT_CLOSED==='1'){
   historical.workout_plan.countsForCycle=true;
   Object.assign(db.sets[0],{set_number:1,reps:9,load_kg:35,rir:2});
   db.sets.push({id:'core-fixture',session_id:'old',exercise_id:'machine',done:true,is_warmup:false,set_number:1,reps:12,load_kg:20,rir:2});
   db.cardio_logs.push({id:'cardio-fixture',session_id:'old',date:historical.date,kind:'intervalos',machine:'Trotadora',minutes:18,protocol:{elapsed_seconds:1080}});
 }
 const frozenHistory=JSON.stringify(historical);
 const writes=[];let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k==='sets.done')return (row.sets??[]).some(z=>z.done===true);
  if(k==='workout_plan->>freeStyle')return v==='not.is.null'?!!row.workout_plan?.freeStyle:true;
  const [op,...rest]=v.split('.'), val=rest.join('.');
  if(op==='eq') return (k==='workout_plan' ? JSON.stringify(row[k]) : String(row[k]))===val;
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
 await ctx.addInitScript(()=>{
   let hidden=false;
   const locks=[];
   Object.defineProperties(document,{visibilityState:{get:()=>hidden?'hidden':'visible'},hidden:{get:()=>hidden}});
   Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{const l={released:false,release:async()=>{l.released=true;}};locks.push(l);return l;}}});
   window.qaVisibility=(value)=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'));};
   window.qaScreenLocks=()=>locks.map(l=>l.released);
 });
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));
 const button=(name) => p.getByRole('button',{name,exact:true});
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   if(process.env.QA_LIBRARY==='1'){
     await button('Evolución').click();
     await button('Ejercicios').click();
     const plank=p.getByRole('button',{name:/^Plancha frontal /});
     await plank.click();
     const details=plank.locator('..');
     const picker=details.getByLabel('Ver técnica de');
     assert.deepEqual(await picker.locator('option').evaluateAll(o=>o.map(x=>x.value)),['plank','plank-inclined']);
     await picker.selectOption('plank-inclined');
     assert.equal(await picker.inputValue(),'plank-inclined');
     const search=p.getByRole('textbox',{name:'Buscar ejercicio'});
     await search.fill('agarre neutro');
     await p.getByRole('button',{name:/^Remo sentado polea agarre neutro/}).waitFor();
     assert.equal(await p.getByRole('button',{name:/^Remo sentado a dos manos/}).count(),0);
     await search.fill('remo sentado');
     const row=p.getByRole('button',{name:/^Remo sentado a dos manos/});
     await row.press("Enter");
     const rowPicker=row.locator('..').getByLabel('Ver técnica de');
     await rowPicker.waitFor();
     assert.deepEqual(await rowPicker.locator('option').evaluateAll(o=>o.map(x=>x.value)),['row-primary','row-neutral']);
     assert.equal(writes.length,0);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile library: one frontal plank card, selectable incline, equivalent seated rows grouped, neutral grip searchable, no data writes.');
     return;
   }
   if(process.env.QA_EDIT_CLOSED==='1'){
     await p.getByRole('button',{name:/Editar última sesión de Pecho, hombros y tríceps/}).click();
     await p.getByText('Sesión cerrada',{exact:false}).waitFor();
     await p.getByRole('region',{name:'Core',exact:true}).getByText('Crunch abdominal máquina · 1 series',{exact:true}).waitFor();
     await p.getByRole('region',{name:'Cardio',exact:true}).getByText('Intervalos · 18 min',{exact:true}).waitFor();
     const blocks=await p.locator('.closed-workout-section').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('aria-label')));
     assert.deepEqual(blocks,['Fuerza','Core','Cardio']);
     assert.equal(await p.getByRole('region',{name:'Fuerza',exact:true}).getByText('Crunch abdominal máquina · 1 series',{exact:true}).count(),0);
     await p.getByRole('region',{name:'Fuerza',exact:true}).getByText('Press militar Smith · 1 series',{exact:true}).click();
     await button('Editar Press militar Smith, serie 1').click();
     await p.getByLabel('Repeticiones',{exact:true}).fill('10');
     await button('Guardar serie').press('Enter');
     await p.getByText('Serie corregida.',{exact:true}).waitFor();
     assert.equal(db.sets[0].reps,10);
     assert.equal(db.sets[0].load_kg,35);
     assert.equal(db.sets[0].rir,2);
     await button('+ Añadir series hechas').click();
     await p.getByRole('searchbox').fill('curl martillo sentado');
     await p.getByRole('combobox').selectOption({label:'Curl martillo sentado'});
     await p.getByLabel('Series',{exact:true}).fill('2');
     await p.getByLabel('Repeticiones',{exact:true}).fill('12');
     await p.getByLabel('Carga (kg por mano)',{exact:true}).fill('7,5');
     await p.getByLabel('RIR',{exact:true}).fill('3');
     await button('Guardar series hechas').press('Enter');
     await p.getByText('Series añadidas al historial.',{exact:true}).waitFor();
     assert.deepEqual(db.sets.filter(s=>s.exercise_id==='curl-seat').map(s=>[s.session_id,s.reps,s.load_kg,s.rir,s.done]),Array(2).fill(['old',12,7.5,3,true]));
     assert.equal(JSON.stringify(historical),frozenHistory);
     assert.equal(db.sessions.length,1);
     assert.equal(writes.filter(([table])=>table==='sessions').length,0);
     await p.reload();
     await p.getByRole('button',{name:/Editar última sesión de Pecho, hombros y tríceps/}).click();
     await p.getByText('Curl martillo sentado · 2 series',{exact:true}).waitFor();
     assert.deepEqual(errors,[]);
     console.log('PASS mobile: routine icon opens closed workout, edits a set, adds real sets, survives reload and never writes to the session row');
     return;
   }
   await button('Preparar entrenamiento').click();
   await button('120 min').click();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.waitFor();
   if(process.env.QA_MANUAL_TREADMILL==='1') {
     const session=db.sessions.find(s=>s.id!=='old');
     const savedPlan=JSON.stringify(session.workout_plan);
     await plan.getByRole('button',{name:/^Cardio en cinta/}).click();
     await button('Registrar cinta ya realizada').click();
     await p.getByLabel('Tramos realizados').fill('0-01:30; 4; 0\n1:30-4; 5,5; 2\n4-12; 6; 2');
     await p.getByLabel('Hubo molestia').check();
     await p.getByLabel('Observaciones').fill('Observación de prueba.');
     const save=button('Guardar cinta realizada');
     await p.getByLabel('Observaciones').press('Tab');
     await save.tap();
     try{await plan.getByRole('button',{name:/Cardio en cinta.*12 min/}).waitFor();}catch(e){console.error((await p.locator('body').innerText()).slice(-2500), db.cardio_logs, errors, writes.slice(-4));throw e;}
     assert.equal(db.cardio_logs.length,1);
     const log=db.cardio_logs[0];
     assert.equal(log.minutes,12);
     assert.equal(log.machine,'Trotadora');
     assert.equal(log.session_id,session.id);
     assert.equal(log.date,session.date);
     assert.equal(log.discomfort,true);
     assert.equal(log.rpe,undefined);
     assert.equal(log.speech_test,undefined);
     assert.equal(log.protocol.elapsed_seconds,720);
     assert.deepEqual(log.protocol.steps.map(s=>s.speed_kmh),[4,5.5,6]);
     assert.equal(session.status,'in_progress');
     assert.equal(JSON.stringify(session.workout_plan),savedPlan);
     await plan.getByRole('button',{name:/^Cardio en cinta/}).click();
     await p.getByText('Ver tramos de cinta',{exact:true}).waitFor();
     assert.equal(db.cardio_logs.length,1);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile: recorded exact completed treadmill steps without a timer or rewriting the session');
     return;
   }
   if(process.env.QA_ADD_EXERCISE==='1') {
     const session=db.sessions.find(s=>s.id!=='old');
     const before=structuredClone(session.workout_plan.items);
     const original={id:'existing-set',session_id:session.id,exercise_id:before[0].exercise_id,done:true,is_warmup:false,set_number:1,reps:9,load_kg:35,rir:2};
     db.sets.push(original);
     await button('+ Añadir ejercicio').click();
     const dialog=p.getByRole('dialog',{name:'Añadir ejercicio'});
     await dialog.getByLabel('Buscar ejercicio').fill('giro rúsó');
     const picker=dialog.getByRole('combobox');
     assert.equal(await picker.locator('option').count(),2);
     await picker.selectOption('twist');
     assert.equal(await dialog.getByLabel('Series').inputValue(),'3');
     await button('Añadir a esta sesión').click();
     await p.getByRole('heading',{name:'Giro ruso con kettlebell',exact:true}).waitFor();
     for(const i of [1,2,3]){
       await p.getByLabel('Repeticiones de la serie '+i).fill('12');
       await p.getByLabel('Carga de la serie '+i).fill('8');
       await p.locator('.set').filter({has:p.getByLabel('Carga de la serie '+i)}).getByRole('combobox').selectOption('2');
       await button('Serie hecha').nth(i-1).click();
       await p.waitForFunction(expected=>document.querySelectorAll('.set.done').length===expected,i);
     }
     await button('← Volver a la sesión').click();
     const card=plan.getByRole('button',{name:/Giro ruso con kettlebell.*3\/3/});
     await card.waitFor();
     await p.reload();
     await card.waitFor();
     assert.deepEqual(session.workout_plan.items.slice(0,-1),before);
     assert.deepEqual(db.sets.filter(s=>s.exercise_id==='twist').map(s=>[s.reps,s.load_kg,s.rir,s.done]),Array(3).fill([12,8,2,true]));
     assert.equal(original.load_kg,35);
     assert.equal(session.status,'in_progress');
     assert.equal(JSON.stringify(historical),frozenHistory);
     assert.deepEqual(errors,[]);
     if(process.env.QA_REMOVE_EXERCISE==='1') {
       const target=before.find(x=>x.exercise_id==='curl-seat');
       const label=/^Curl martillo sentado/;
       await plan.getByRole('button',{name:label}).click();
       await button('Quitar del entreno').click();
       await button('Cancelar').click();
       assert(session.workout_plan.items.some(x=>x.id===target.id));
       await button('Quitar del entreno').click();
       await button('Sí, quitar').click();
       await plan.waitFor();
       assert(!session.workout_plan.items.some(x=>x.id===target.id));
       assert.equal(await plan.getByRole('button',{name:label}).count(),0);
       await p.reload();
       await card.waitFor();
       assert.equal(await plan.getByRole('button',{name:label}).count(),0);
       const originalLabel=exercises.find(e=>e.id===original.exercise_id).name;
       await plan.getByRole('button',{name:new RegExp('^'+originalLabel)}).click();
       await button('Quitar series pendientes').click();
       await button('Sí, quitar').click();
       await plan.waitFor();
       assert.equal(session.workout_plan.items.find(x=>x.id===before[0].id).sets,1);
       assert.equal(original.done,true);
       assert.equal(original.load_kg,35);
       assert.equal(writes.filter(([table])=>table==='session_exercise_notes').length,0);
       assert.equal(session.status,'in_progress');
       assert.deepEqual(errors,[]);
       console.log('PASS mobile: cancel, omit one unperformed exercise and retain completed series in a partial one');
     }
     console.log('PASS mobile: add, register 3 sets, reload, preserve prior work and leave session open');
     return;
   }
   await plan.getByRole('button',{name:/^Curl martillo sentado/}).waitFor();
   assert.equal(await plan.getByRole('button',{name:/^Curl martillo de pie/}).count(),0);
   const actual=db.sessions.find(s=>s.id!=='old').workout_plan;
   assert.equal(actual.items.filter(x=>/^curl-/.test(x.exercise_id)).length,1);
   assert.equal(actual.items.find(x=>/^curl-/.test(x.exercise_id)).exercise_id,'curl-seat');
   assert(actual.items.some(x=>x.exercise_id==='push'));
   assert(actual.items.some(x=>x.exercise_id==='incl'));
   assert(!actual.items.some(x=>x.exercise_id==='flat-duplicate'));
   assert(!actual.items.some(x=>x.exercise_id==='wrist-cable'));
   assert(!actual.items.some(x=>x.exercise_id==='plank-inclined'));
   assert(!actual.items.some(x=>x.exercise_id==='press'));
   await plan.getByRole('button',{name:/^Press militar Smith/}).waitFor();
   await plan.getByRole('button',{name:/^Flexión de muñeca mancuerna sentado/}).waitFor();
   // An existing session can contain a manual change. Reload with a saved
   // alternative in the other position; no plan refresh may discard that row.
   actual.items.push({...items[6],id:'saved-manual-entry',sets:1});
   await p.reload();
   await plan.getByRole('button',{name:/^Curl martillo de pie/}).waitFor();
   await plan.getByRole('button',{name:/^Curl martillo sentado/}).waitFor();
   assert.equal(db.sessions.find(s=>s.id!=='old').workout_plan.items.find(x=>x.id==='saved-manual-entry').exercise_id,'curl-stand');
   assert.equal(writes.filter(([table,method])=>table==='sessions'&&method==='PATCH').length,0);
   assert.equal(JSON.stringify(historical),frozenHistory);
   assert.deepEqual(errors,[]);
   console.log('PASS mobile: a new plan picks one preferred variant, retains distinct presses, and preserves an existing manual addition after reload.');
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
