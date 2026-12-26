const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const focus=process.env.QA_FOCUS;
const qaComparison=process.env.QA_COMPARISON==='1';
const qaTrend=process.env.QA_TREND==='1';
const qaVolume=process.env.QA_VOLUME==='1';
const qaGym=process.env.QA_GYM==='1';
const qaCycle=process.env.QA_CYCLE==='1';
const qaSmith=process.env.QA_SMITH==='1';
const qaBlock=process.env.QA_BLOCK==='1';
const qaLegRegression=process.env.QA_LEG_REGRESSION==='1';
const qaLegB=process.env.QA_LEG_B==='1';
const qaLegacyBug=process.env.QA_LEG_REPRODUCE==='1';
const qaLegSuggested=process.env.QA_LEG_SUGGESTED==='1';
const qaLegReduced=process.env.QA_LEG_REDUCED==='1';
const qaCore=process.env.QA_CORE==='1';
const day=focus==='B'?'2026-12-12':'2026-12-05';
const dayId='d1', baseDate=day+'T13:00:00Z';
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
...(qaCore?[['side','Plancha lateral','Abdomen'],['bird','Bird dog','Abdomen'],['hanging','Elevaciones de piernas colgado','Abdomen']]:[]),
...(focus?[
 ['row','Remo Hammer máquina','Espalda'],['rowB','Remo a una mano con mancuerna','Espalda'],
 ['lat','Jalón al pecho','Espalda'],['latB','Jalón al pecho agarre neutro','Espalda'],
 ['curl','Curl martillo','Bíceps'],['curlB','Curl martillo alterno de pie','Bíceps'],
 ['trapB','Encogimiento de hombros polea baja','Trapecio'],
 ['extend','Extensión de muñeca polea baja','Antebrazo'],
]:[]),
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const optionalNames=['Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Extensión de muñeca con barra Z','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado'];
for(const [i,name] of optionalNames.entries())if(!exercises.some(e=>e.name===name))exercises.push({...exercises[0],id:'optional-'+i,name,muscle_primary:i<9?'Antebrazo':'Abdomen'});
if(qaBlock) for(const [id,name,muscle_primary] of (qaLegB?[['curlleg','Curl femoral sentado','Isquiotibiales'],['hip','Hip thrust','Glúteos'],['adduct','Encogimiento aductor','Aductores'],['calf','Elevación gemelo máquina','Gemelos'],['abduct','Abductor máquina','Abductores']]:[['legp','Prensa de piernas','Cuádriceps'],['legs','Sentadilla Smith','Cuádriceps'],['lege','Extensión de cuádriceps','Cuádriceps'],['calf','Elevación gemelo máquina','Gemelos']])) exercises.push({id,name,muscle_primary,muscles_secondary:[],equipment:'máquina',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:120,fixed_note:null,available:true});
const days=[{id:dayId,weekday:qaBlock?(qaLegB?4:1):focus?2:3,name:qaBlock?(qaLegB?'Pierna B':'Pierna A'):focus?'Espalda y bíceps':'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=(qaBlock?exercises.filter(e=>(qaLegB?['curlleg','hip','adduct','calf','abduct']:['legp','legs','lege','calf']).includes(e.id)):focus?exercises.filter(e=>['row','lat','curl'].includes(e.id)):exercises.slice(0,6)).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={health_daily_metrics:[],exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:qaLegRegression?6:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[],gym_photos:qaGym?[{id:'photo-1',path:'test/photo.jpg',note:'Referencia de prueba',created_at:baseDate}]:[]};
 if(qaGym)db.exercises.find(e=>e.id==='rear').available=false;
 const blockStage=qaBlock && process.env.QA_BLOCK_STAGE==='1';
 const priorItems=items.map(x=>({...x,sets:3}));
 if(blockStage){db.sessions.push({id:'historic-leg',date:'2026-12-03',day_id:dayId,status:'done',source:'app',started_at:'2026-12-03T13:00:00Z',ended_at:'2026-12-03T14:00:00Z',soreness:0,workout_plan:{version:1,variant:'A',items:priorItems,trainingBlock:{index:0,legStage:0,anchors:Object.fromEntries(priorItems.slice(0,3).map(i=>[i.id,i.exercise_id]))},week:1,maxMinutes:null,cardioMinutes:10,cardioOptional:true,restSeconds:120}});db.sets.push(...priorItems.flatMap(i=>[1,2,3].map(set_number=>({id:'old-'+i.exercise_id+set_number,session_id:'historic-leg',exercise_id:i.exercise_id,set_number,reps:10,load_kg:50,rir:2,is_warmup:false,done:true}))));}
 const historic=JSON.stringify(db.sessions);
 const writes=[];const reads=[];const credentialCalls=[];let syntheticCredentials=[];let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k.startsWith('sessions.')){
    const field=k.split('.')[1]; const val=v.slice(v.indexOf('.')+1);
    return v.startsWith('neq.') ? String(row.sessions?.[field])!==val : String(row.sessions?.[field])===val;
  }
  if(k==='sets.done')return (row.sets??[]).some(z=>z.done===true);
  if(k==='workout_plan->>special')return v==='eq.'+row.workout_plan?.special;
  if(k==='workout_plan->>guidedCoreEnabled')return v==='eq.true'&&row.workout_plan?.guidedCoreEnabled===true;
  if(k==='workout_plan->>guidedCore')return v==='is.null'?!row.workout_plan?.guidedCore:!!row.workout_plan?.guidedCore;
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
   if(u.pathname.startsWith('/storage/'))return respond(200,[]);
   if(u.pathname.startsWith('/auth/'))return respond(200,authUser);
   if(u.pathname.startsWith('/rest/v1/rpc/')){
     const rpc=u.pathname.split('/').at(-1),payload=q.postDataJSON();credentialCalls.push([rpc,payload]);
     if(rpc==='list_health_sync_credentials')return respond(200,syntheticCredentials);
     if(rpc==='issue_health_sync_credential'){assert.match(payload.p_token_hash,/^[0-9a-f]{64}$/);assert.deepEqual(payload.p_metrics,['steps']);const c={id:'synthetic-credential',metrics:['steps'],created_at:baseDate,expires_at:'2027-03-05T00:00:00Z',revoked_at:null,last_used_at:null};syntheticCredentials=[c,...syntheticCredentials];return respond(200,c)}
     if(rpc==='revoke_health_sync_credential'){const c=syntheticCredentials.find(c=>c.id===payload.p_id);if(c)c.revoked_at=baseDate;return respond(200,!!c)}
     return respond(404,{message:'unknown RPC'});
   }

   const name=u.pathname.split('/')[3], table=db[name]??[];
   if(method==='GET')reads.push(name);
   const selected=u.searchParams.get('select')??'';
   const rawFilters=[...u.searchParams].filter(([key])=>!['select','order','limit','offset','on_conflict'].includes(key));
   let result=table.map(r=>name==='sessions'?{...r,sets:db.sets.filter(s=>s.session_id===r.id&&rawFilters.every(([k,v])=>!k.startsWith('sets.')||compare(s,k.slice(5),v)))}:selected.includes('sessions!inner')?{...r,sessions:db.sessions.find(s=>s.id===r.session_id)??null}:r)
     .filter(r=>rawFilters.every(([k,v])=>k.startsWith('sets.')||compare(r,k,v)));
   if(selected.includes('sets!inner'))result=result.filter(r=>r.sets.length);
   if(u.searchParams.has('limit'))result=result.slice(0,Number(u.searchParams.get('limit')));
   if(method==='HEAD')return respond(200,undefined,{'content-range':result.length?'0-'+(result.length-1)+'/'+result.length:'*/0'});
   if(method==='POST'){
      const input=q.postDataJSON(), rows=Array.isArray(input)?input:[input];
      result=rows.map(x=>name==='sessions'?{id:'s'+(++serial),source:'app',day_id:null,status:'in_progress',started_at:mockStart,ended_at:null,...x}:name==='sets'?{id:'set'+(++serial),done:false,rir:null,is_warmup:false,...x}:name==='exercises'?{id:'row'+(++serial),available:true,...x}:{id:'row'+(++serial),...x});
      writes.push([name,method,rows]); if(name==='health_daily_metrics'){for(const row of rows){const pos=table.findIndex(r=>['user_id','day','metric','source'].every(k=>r[k]===row[k]));if(pos===-1)table.push(row);else table[pos]=row;}}else table.push(...result);
   } else if(method==='DELETE'){
      writes.push([name,method,result]);if(name==='health_daily_metrics')table.splice(0,table.length);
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
   if(process.env.QA_HEALTH!=='1')await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   if(process.env.QA_HEALTH==='1'){
     const xml='<HealthData><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Merge - private name" unit="count" value="200" startDate="2026-12-05 10:00:00 +0100" endDate="2026-12-05 10:05:00 +0100"/><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Merge - private name" unit="count" value="200" startDate="2026-12-05 10:00:00 +0100" endDate="2026-12-05 10:05:00 +0100"/><Record type="HKQuantityTypeIdentifierHeartRate" sourceName="Merge - private name" unit="count/min" value="73" startDate="2026-12-05 10:00:00 +0100" endDate="2026-12-05 10:00:00 +0100"/><Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" value="400" startDate="2026-12-05 10:00:00 +0100" endDate="2026-12-05 10:05:00 +0100"/></HealthData>';
     const z=require('fflate').zipSync({'apple_health_export/exportación.xml':Buffer.from(xml),'apple_health_export/exportación_cda.xml':Buffer.from('<ClinicalDocument/>'),'other.xml':Buffer.from('ignored')});
     await p.getByRole('navigation').getByRole('button',{name:'Salud',exact:true}).click();
     await p.getByRole('heading',{name:'Salud',exact:true}).waitFor();await p.getByText('No hay métricas guardadas en este período.').waitFor();
     const beforeHealthWrites=writes.length; const prepare=async(format)=>{await p.getByLabel('Pasos',{exact:true}).check();await p.locator('input[type=file]').setInputFiles({name:format==='zip'?'exportación.zip':'export.xml',mimeType:format==='zip'?'application/zip':'application/xml',buffer:format==='zip'?Buffer.from(z):Buffer.from(xml)});await button('Preparar vista previa').scrollIntoViewIfNeeded();await button('Preparar vista previa').press('Enter');await p.getByText('0 métricas diarias seleccionadas.',{exact:true}).waitFor();await p.getByRole('checkbox',{name:/Merge ·/}).check();await p.getByText('1 métricas diarias seleccionadas.',{exact:true}).waitFor();assert.equal(await button('Guardar métricas seleccionadas').isEnabled(),false);await p.getByLabel(/Autorizo guardar/).check();await button('Guardar métricas seleccionadas').press('Enter');await p.getByText(/1 métricas diarias guardadas/).waitFor();await p.getByText('Procesando…',{exact:true}).waitFor({state:'hidden'});};
     await prepare('zip');assert.equal(db.health_daily_metrics.length,1);assert.equal(db.health_daily_metrics[0].value,200);assert.equal(db.health_daily_metrics[0].metric,'steps');assert(!JSON.stringify(db.health_daily_metrics).includes('private name'));
     await prepare('xml');await p.getByRole('button',{name:/Pasos.*200 pasos/}).waitFor();await p.getByRole('img',{name:/Gráfica de Pasos con 1 días registrados/}).waitFor();await p.getByText('Aún no hay suficientes días para observar una tendencia.',{exact:false}).waitFor();await p.getByRole('button',{name:/Sueño registrado.*Sin datos/}).tap();await p.getByText('No hay registros de esta métrica en la fuente y fechas seleccionadas.').waitFor();assert.equal(db.health_daily_metrics.length,1);assert.equal(db.health_daily_metrics[0].value,200);
     await p.getByRole('button',{name:'Privacidad y eliminación',exact:true}).tap();await p.getByLabel(/Confirmo que quiero borrar/).check();assert.equal(await button('Eliminar datos de Salud').isEnabled(),true);await button('Eliminar datos de Salud').scrollIntoViewIfNeeded();await button('Eliminar datos de Salud').press('Enter');await p.getByText(/Se eliminaron las métricas importadas/).waitFor();assert.equal(db.health_daily_metrics.length,0);assert(writes.slice(beforeHealthWrites).every(([name])=>name==='health_daily_metrics'));await p.getByRole('button',{name:'Sincronización automática · Atajos de iPhone',exact:true}).tap();await p.getByText('Sin credencial activa',{exact:true}).waitFor();await p.getByText(/Cuerpo JSON con solo dos campos/).waitFor();await p.getByRole('button',{name:'Ver siguientes métricas y reglas de cálculo',exact:true}).tap();await p.getByText('Solo manual por ahora',{exact:true}).first().waitFor();
     assert.equal(await button('Crear credencial de sincronización').isEnabled(),false);await p.getByLabel(/Autorizo una credencial de escritura/).check();await button('Crear credencial de sincronización').press('Enter');await p.getByLabel('Credencial de escritura',{exact:true}).waitFor();const fakeSecret=await p.getByLabel('Credencial de escritura',{exact:true}).inputValue();assert.match(fakeSecret,/^eh1_[0-9a-f]{64}$/);assert(!JSON.stringify(credentialCalls).includes(fakeSecret));await button('Ocultar definitivamente').tap();assert.equal(await p.getByLabel('Credencial de escritura',{exact:true}).count(),0);
     syntheticCredentials[0].last_attempt_at=baseDate;
     await button('Comprobar conexión').press('Enter');await p.getByText(/Último intento autorizado sin recepción confirmada/).waitFor();
     const beforeDelete=writes.filter(([table,method])=>table==='health_daily_metrics'&&method==='DELETE').length;
     await p.getByLabel(/Confirmo que quiero borrar/).check();await button('Eliminar datos de Salud').press('Enter');await p.getByText(/Revoca primero la credencial de sincronización activa/).waitFor();assert.equal(writes.filter(([table,method])=>table==='health_daily_metrics'&&method==='DELETE').length,beforeDelete);

     await p.getByLabel(/Confirmo que quiero detener/).check();await button('Revocar credencial').press('Enter');await p.getByText('Conexión revocada. Se conservan las métricas ya importadas.').waitFor();assert.deepEqual(errors,[]);console.log('PASS health mobile localized ZIP/XML, dashboard missing data + chart, explicit consent, dedup, delete only health, issue hash-only and revoke synthetic credential');return;
   }
   if(process.env.QA_ROMAN_CHAIR==='1'){
     await button('Preparar entrenamiento').click();await button('120 min').click();await button('Empezar sesión').click();
     await p.getByRole('button',{name:'+ Añadir ejercicio / abdomen opcional'}).click();await p.locator('dialog.hoy-add-exercise select').selectOption('hanging');await p.getByLabel('Series',{exact:true}).fill('1');await p.getByRole('button',{name:'Añadir a esta sesión'}).click();await p.getByRole('heading',{name:'Elevaciones de piernas colgado',exact:true}).waitFor();await p.getByLabel('Repeticiones de la serie 1',{exact:true}).waitFor();
     await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await p.getByRole('button',{name:/Cambiar a elevaciones en silla romana/}).waitFor();
     const old=JSON.parse(JSON.stringify(db.sessions[0].workout_plan)),oldSets=JSON.stringify(db.sets);
     await p.getByRole('button',{name:/Cambiar a elevaciones en silla romana/}).click();await p.locator('#training-plan').getByRole('button',{name:/^Elevaciones de piernas estiradas en silla romana/}).waitFor();
     const newEx=db.exercises.find(e=>e.name==='Elevaciones de piernas estiradas en silla romana');const current=db.sessions[0].workout_plan;const previousRow=old.items.find(i=>i.exercise_id==='hanging'),next=current.items.find(i=>i.exercise_id===newEx.id);
     assert.equal(newEx.preference,1);assert.equal(newEx.load_type,'bodyweight');assert.equal(next.sets,1);assert.equal(next.rep_min,previousRow.rep_min);assert.equal(next.rep_max,previousRow.rep_max);assert.deepEqual(current.exerciseSwaps.at(-1),{from:'hanging',to:newEx.id});assert.deepEqual(current.items.filter(i=>i.exercise_id!==newEx.id),old.items.filter(i=>i.exercise_id!=='hanging'));assert.equal(JSON.stringify(db.sets),oldSets);assert.deepEqual(errors,[]);console.log('PASS supported straight-leg raise: replace only unstarted, preserve sets and range, explicit future preference');return;
   }
   if(process.env.QA_EFFORT_CLOCK==='1'){
     await button('Preparar entrenamiento').click();await button('120 min').click();await button('Empezar sesión').click();
     const add=async(id)=>{await p.getByRole('button',{name:'+ Añadir ejercicio / abdomen opcional'}).click();await p.locator('dialog.hoy-add-exercise select').selectOption(id);await p.getByRole('button',{name:'Añadir a esta sesión'}).click();await p.getByRole('heading',{name:id==='plank'?'Plancha frontal':'Plancha lateral',exact:true}).waitFor();};
     await add('plank');
     const timer=p.getByRole('timer',{name:'Tiempo de esfuerzo'});await timer.waitFor();
     await button('Iniciar cronómetro').click();await p.clock.fastForward(11000);await button('Pausar cronómetro').click();const measured=await timer.innerText();await p.clock.fastForward(6000);assert.equal(await timer.innerText(),measured);
     await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await p.locator('#training-plan').getByRole('button',{name:/^Plancha frontal/}).click();await timer.waitFor();assert.equal(await timer.innerText(),measured);
     await button('Reanudar cronómetro').click();await p.clock.fastForward(4000);await button('Detener y usar tiempo').click();
     const input=p.getByLabel('Segundos de la serie 1',{exact:true});const seconds=Number(await input.inputValue());assert(seconds>=15&&seconds<=20);assert.equal(db.sets.filter(s=>s.done).length,0);
     await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await p.locator('#training-plan').getByRole('button',{name:/^Plancha frontal/}).click();await input.waitFor();assert.equal(Number(await input.inputValue()),seconds);
     await p.getByRole('button',{name:'Serie hecha'}).first().click();await p.waitForTimeout(300);assert.equal(db.sets.find(s=>s.exercise_id==='plank'&&s.done).reps,seconds);assert.equal(db.sets.find(s=>s.exercise_id==='plank'&&s.done).rir,null);assert(await p.getByRole('timer').filter({hasText:'DESCANSO'}).isVisible());
     await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await add('side');
     await button('Iniciar cronómetro').click();await p.clock.fastForward(12000);await button('Detener y usar tiempo').click();const first=Number(await input.inputValue());
     await p.getByRole('button',{name:'Primer lado hecho'}).first().click();assert.equal(db.sets.filter(s=>s.exercise_id==='side'&&s.done).length,0);assert.equal(await button('Iniciar cronómetro').isEnabled(),false);
     await p.clock.fastForward(16000);await button('Iniciar cronómetro').click();await p.clock.fastForward(8000);await button('Detener y usar tiempo').click();const lower=Number(await input.inputValue());assert(lower<first&&lower>=8);
     await p.getByRole('button',{name:'Segundo lado hecho'}).click();await p.waitForTimeout(300);assert.equal(db.sets.find(s=>s.exercise_id==='side'&&s.done).reps,lower);assert.equal(db.sets.find(s=>s.exercise_id==='side'&&s.done).rir,null);
     await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await p.locator('#training-plan').getByRole('button',{name:/^Press de pecho máquina horizontal/}).click();await p.getByLabel('Carga de la serie 1',{exact:true}).waitFor();assert.equal(await timer.count(),0);assert.deepEqual(errors,[]);console.log('PASS effort clock: frontal pause/continue/navigation, confirm measured sec only, lateral sides separated, rep exercise no clock');return;
   }
   if(process.env.QA_WORKOUT_NAV==='1'){
     await button('Preparar entrenamiento').click();await button('120 min').click();await button('Empezar sesión').click();
     await p.getByRole('button',{name:/Iniciar descanso/}).click();await p.getByRole('timer').waitFor();
     assert.equal(db.sets.length,0);await p.clock.fastForward(10000);
     await p.locator('#training-plan').getByRole('button',{name:/^Press de pecho máquina horizontal/}).click();
     const jump=p.getByLabel('Ir a cualquier ejercicio');await jump.waitFor();
     assert.match(await p.getByRole('timer').innerText(),/1:[45][0-9]/);
     const id1=await jump.inputValue();const options=await jump.locator('option').allTextContents();assert(options.length>=2);
     const id2=await jump.locator('option').nth(1).getAttribute('value');
     await jump.selectOption(id2);await p.getByLabel('Ir a cualquier ejercicio').waitFor();assert.equal(await p.getByLabel('Ir a cualquier ejercicio').inputValue(),id2);assert.match(await p.getByRole('timer').innerText(),/1:[45][0-9]/);
     await p.getByLabel('Ir a cualquier ejercicio').selectOption(id1);await p.getByLabel('Carga de la serie 1',{exact:true}).fill('30');await p.getByLabel('Repeticiones de la serie 1',{exact:true}).fill('11');await p.locator('.set select').first().selectOption('2');await p.getByRole('button',{name:'Serie hecha'}).first().click();await p.waitForTimeout(300);
     assert(db.sets.some(s=>s.exercise_id==='push'&&s.done&&s.load_kg===30&&s.reps===11&&s.rir===2));
     const recorded=db.sets.filter(s=>s.exercise_id==='push').length;
     await p.getByLabel('Ir a cualquier ejercicio').selectOption(id2);await p.getByRole('navigation').getByRole('button',{name:'Hoy',exact:true}).click();await p.locator('#training-plan').waitFor();assert(await p.getByRole('timer').isVisible());
     await p.locator('#training-plan').getByRole('button',{name:/^Press de pecho máquina horizontal/}).click();await p.getByLabel('Carga de la serie 1',{exact:true}).waitFor();
     assert.equal(await p.getByLabel('Carga de la serie 1',{exact:true}).inputValue(),'30');assert.equal(await p.getByLabel('Repeticiones de la serie 1',{exact:true}).inputValue(),'11');assert.equal(db.sets.filter(s=>s.exercise_id==='push').length,recorded);
     assert.equal(db.sets.filter(s=>s.done).length,1);assert.deepEqual(errors,[]);console.log('PASS manual rest, direct exercise navigation, Hoy immediate return, retained record, no duplicate sets');return;
   }
   if(process.env.QA_LINEAR_PRESS==='1'){
     await button('Preparar entrenamiento').click();await button('120 min').click();await button('Empezar sesión').click();
     const old=JSON.parse(JSON.stringify(db.sessions[0].workout_plan));
     await p.getByRole('button',{name:'Cambiar a prensa lineal inclinada de discos'}).click();
     await p.getByRole('button',{name:/Prensa lineal inclinada de discos/}).waitFor();
     const current=db.sessions[0].workout_plan, newEx=db.exercises.find(e=>e.name==='Prensa lineal inclinada de discos (Linear Leg Press)');
     assert.equal(newEx.load_type,'per_side');assert.equal(current.items.find(i=>i.exercise_id===newEx.id).sets,3);
     assert.deepEqual(current.items.filter(i=>i.exercise_id!==newEx.id),old.items.filter(i=>i.exercise_id!=='legp'));
     assert.equal(db.sets.length,0);
     await p.getByRole('button',{name:/Prensa lineal inclinada de discos/}).click();
     const input=p.getByLabel('Carga de la serie 1',{exact:true});await input.fill('25');await input.blur();
     await p.getByText('97 kg nominales (base 47 kg)',{exact:true}).first().waitFor();
     await p.locator('.set select').first().selectOption('2');await p.getByRole('button',{name:'Serie hecha'}).first().click();await p.waitForTimeout(300);
     assert.equal(db.sets.find(s=>s.exercise_id===newEx.id&&s.done===true).load_kg,25);
     assert.deepEqual(errors,[]);console.log('PASS linear press 0/3 replacement, nominal 97, 25/kg side stored, no other plan changes');return;
   }
   if(process.env.QA_SEATED_CALF==='1'){
     await button('Preparar entrenamiento').click();await button('120 min').click();await button('Empezar sesión').click();
     await p.getByRole('button',{name:'Cambiar a gemelo sentado en máquina de discos'}).waitFor();
     const old=JSON.parse(JSON.stringify(db.sessions[0].workout_plan));
     await p.getByRole('button',{name:'Cambiar a gemelo sentado en máquina de discos'}).click();
     await p.getByRole('button',{name:/Gemelo sentado en máquina de discos/}).waitFor();
     const current=db.sessions[0].workout_plan, newEx=db.exercises.find(e=>e.name==='Gemelo sentado en máquina de discos (Calf Raise)');
     assert.equal(newEx.load_type,'per_side');assert.equal(current.items.find(i=>i.exercise_id===newEx.id).sets,3);
     assert.deepEqual(current.items.filter(i=>i.exercise_id!==newEx.id),old.items.filter(i=>i.exercise_id!=='calf'));
     assert.equal(db.sets.length,0); assert.deepEqual(errors,[]);
     if(process.env.QA_NOMINAL_CALF==='1'){
       await p.getByRole('button',{name:/Gemelo sentado en máquina de discos/}).click();
       const input=p.getByLabel('Carga de la serie 1',{exact:true});await input.fill('15');await input.blur();
       await p.getByText('73 kg nominales (base 43 kg)',{exact:true}).first().waitFor();
       await p.locator('.set select').first().selectOption('2');await p.getByRole('button',{name:'Serie hecha'}).first().click();
       await p.waitForTimeout(300);
       const saved=db.sets.find(s=>s.exercise_id===newEx.id&&s.done===true);assert.equal(saved.load_kg,15);assert.equal(saved.rir,2);
       assert.deepEqual(errors,[]);console.log('PASS nominal visual: 15 kg per side stored, 73 nominal displayed, no base added to historical value');
     }
     console.log('PASS seated calf: replace only 0/3, preserve remaining rows/sets, no invented series');return;
   }
   if(qaLegRegression){
     await button('Preparar entrenamiento').waitFor();
     if(!qaLegacyBug){await button('Elegir otra rutina').click();await p.getByRole('button',{name:qaLegB?'Pierna B':'Pierna A',exact:false}).first().click();}
     const expected=qaLegacyBug?(qaLegB?7:8):qaLegReduced?(qaLegB?7:8):12;
     const calf=qaLegacyBug||qaLegReduced?(qaLegB?1:2):(qaLegB?2:3);
     assert.match(await p.locator('.hoy-metrics').innerText(),new RegExp(`^${qaLegReduced?12:expected} series de fuerza`));
     await button('Preparar entrenamiento').click();
     if(qaLegReduced){await button('No, hay molestias o fatiga').click();await p.getByText(/Descarga por recuperación: se reduce el volumen/).waitFor();}
     if(!qaLegacyBug && !qaLegSuggested){await button('45 min').click();assert.match(await p.getByText('Fuerza · con descansos',{exact:true}).locator('..').innerText(),/Fuerza/);}
     await button('Empezar sesión').click();
     const snapshot=db.sessions[0].workout_plan;
     assert.equal(snapshot.items.reduce((s,x)=>s+x.sets,0),expected);
     assert.equal(snapshot.items.find(x=>x.exercise_id==='calf').sets,calf);
     await p.locator('#training-plan').getByRole('button',{name:/^Elevación gemelo máquina/}).waitFor();
     assert.match(await p.locator('#training-plan').getByRole('button',{name:/^Elevación gemelo máquina/}).innerText(),new RegExp(`${calf} ×`));
     assert.deepEqual(errors,[]);
     console.log(`${qaLegacyBug?'REPRODUCED 4.0.39':'PASS 4.0.40'} Pierna ${qaLegB?'B':'A'}: ${expected} fuerza, ${calf} gemelos, ciclo 7, ${qaLegacyBug||qaLegSuggested?'sugerido':'45 min'}${qaLegReduced?' · mala recuperación explícita':''}`);return;
   }
   if(qaBlock){
     await button('Preparar entrenamiento').click();
     await button('120 min').click();
     if(blockStage){await p.getByRole('button',{name:'Sí, recuperado y sin molestias'}).click();await p.getByLabel('Añadir abdomen opcional al final').check();}
     await button(blockStage?'Repetir rutina':'Empezar sesión').click();
     await p.getByRole('heading',{name:'Principales · última vez'}).waitFor();
     const snapshot=db.sessions.find(s=>s.id!=='historic-leg').workout_plan;
     assert.equal(snapshot.items.filter(x=>!x.manuallyAdded).reduce((s,x)=>s+x.sets,0),blockStage?13:12);
     assert.equal(snapshot.items.some(x=>['machine','plank','pallof','goblet'].includes(x.exercise_id)&&!x.manuallyAdded),false);
     if(blockStage){assert(snapshot.items.some(x=>x.optionalCore));assert.equal(JSON.stringify(db.sessions.filter(x=>x.id==='historic-leg')),historic);}
     assert.equal(Object.keys(snapshot.trainingBlock.anchors).length,3);
     assert.equal(snapshot.trainingBlock.legStage,blockStage?1:0);
     assert.equal(snapshot.variant,blockStage?'B':'A');
     await p.locator('#training-plan').getByRole('button',{name:/^Prensa de piernas/}).click();
     await p.locator('.set select').first().waitFor();
     assert.equal(await p.locator('.set select').first().inputValue(),'');
     await p.getByRole('button',{name:'Serie hecha'}).first().click();
     await button('No sé · guardar sin RIR').click();
     await p.waitForTimeout(300);
     assert.equal(db.sets.find(s=>s.exercise_id==='legp'&&s.done===true&&s.session_id!=='historic-leg').rir,null);
     assert.deepEqual(errors,[]);
     console.log('PASS block fixture: 12 force, anchors, no mandatory abdomen, explicit unknown RIR');return;
   }
   if(process.env.QA_EFFORT_REST==='1'){
     db.sessions.push({id:'historic-effort',date:'2026-12-03',day_id:dayId,status:'done',source:'app',started_at:'2026-12-03T13:00:00Z',ended_at:'2026-12-03T14:00:00Z'});
     db.sets.push(...[1,2,3].map(set_number=>({id:'historic-'+set_number,session_id:'historic-effort',exercise_id:'push',set_number,reps:10,load_kg:50,rir:1,is_warmup:false,done:true})));
     const previous=JSON.stringify(db.sets);
     await button('Preparar entrenamiento').click();
     await button('120 min').click();
     await button('Repetir rutina').click();
     await p.locator('#training-plan').getByRole('button',{name:/^Press de pecho máquina horizontal/}).click();
     await p.getByText('Recupera margen:',{exact:false}).waitFor();
     assert.equal(await p.getByLabel('Repeticiones de la serie 1',{exact:true}).inputValue(),'9');
     assert.equal(await p.getByLabel('Carga de la serie 1',{exact:true}).inputValue(),'50');
     assert.equal(await p.getByLabel('Series objetivo').count(),0);
     await p.locator('.set select').first().selectOption('2');
     await p.getByRole('button',{name:'Serie hecha'}).first().click();
     await p.getByRole('timer').waitFor();
     await p.clock.fastForward(180000);
     await p.getByText('¿Listo para la siguiente serie?',{exact:true}).waitFor();
     assert.equal(await p.getByRole('timer').evaluate(e=>e.scrollWidth>e.clientWidth),false);
     const count=db.sets.filter(s=>s.done).length;
     await p.getByRole('button',{name:'Descansar 30 segundos más'}).click();
     assert.match(await p.getByRole('timer').innerText(),/0:30|0:29/);
     await p.clock.fastForward(31000);
     await p.getByRole('button',{name:'Descansar 30 segundos más'}).waitFor();
     await button('Cerrar').click();
     assert.equal(db.sets.filter(s=>s.done).length,count);
     assert.equal(JSON.stringify(db.sets.filter(s=>s.session_id==='historic-effort')),previous);
     assert.deepEqual(errors,[]);
     console.log('OK: RIR insuficiente conserva carga, reduce reps, extensión voluntaria sin duplicar registros ni cambiar historial');
     return;
   }
   if(process.env.QA_TWO_HILLS==='1' || process.env.QA_CARDIO_CHOICE==='1'){
     if(process.env.QA_CARDIO_CHOICE==='1') db.cardio_logs.push({id:'historic-pain',session_id:null,date:'2026-12-01',kind:'media',minutes:20,rpe:6,speech_test:null,discomfort:true,discomfort_severity:'moderada',resolved_at:null,created_at:'2026-12-01T10:00:00Z',protocol:{phase:0}});
     await button('Preparar entrenamiento').click();
     await button('Empezar sesión').click();
     await p.getByRole('button',{name:/Cardio en cinta/}).click();
     await p.getByRole('button',{name:/Normales/i}).click();
     if(process.env.QA_CARDIO_CHOICE==='1'){
       await p.getByText(/Hay una molestia registrada anteriormente/).waitFor();
       assert.equal(await button('Baja').getAttribute('aria-pressed'),'true');
       const peak=async()=>Math.max(...(await p.locator('ol.seglist .inc').allTextContents()).map(s=>parseInt(s)));
       const peaks=[];
       for(const intensity of ['Baja','Media','Alta']){
         await button(intensity).click();
         assert.equal(await button(intensity).getAttribute('aria-pressed'),'true');
         peaks.push(await peak());
       }
       assert(peaks[0]<peaks[1]&&peaks[1]<peaks[2]);
       await button('30 min').click();
       await button('Dos cuestas').click();
       const hillsHigh=await peak();
       await button('Media').click();
       assert(await peak()<hillsHigh);
       assert.equal(await button('30 min').getAttribute('aria-pressed'),'true');
       await button('Cambiar ejercicio').click();
       await button('Cambiar estado de piernas').click();
       assert.equal(await p.getByText(/partido/i).count(),0);
       await p.getByRole('button',{name:/Cargadas/i}).click();
       assert.equal(await button('Media').getAttribute('aria-pressed'),'true');
       const heavyMedium=await peak();
       await button('Alta').click();
       assert(await peak()>heavyMedium);
       await button('Cambiar estado de piernas').click();
       await p.getByRole('button',{name:/Normales/i}).click();
       await button('Media').click();
       await button('Continua').click();
       await button('Cambiar ejercicio').click();
       assert.equal(await p.getByText(/partido/i).count(),0);
       await button('Correr en cinta').click();
       assert.equal(await p.getByText(/partido/i).count(),0);
       await p.locator('.levels button').filter({hasText:'Alta'}).click();
       assert.equal(await p.locator('.levels button').filter({hasText:'Alta'}).getAttribute('aria-pressed'),'true');
       await p.locator('.levels button').filter({hasText:'Media'}).click();
       assert.equal(await p.locator('.levels button').filter({hasText:'Media'}).getAttribute('aria-pressed'),'true');
       await button('← Opciones de cardio').click();
       await p.getByRole('button',{name:/Intervalos 4×4 en cinta/}).click();
       assert.equal(await p.getByText(/partido/i).count(),0);
       await button('Alta').click();
       assert.equal(await button('Alta').getAttribute('aria-pressed'),'true');
       await button('Media').click();
       assert.equal(await button('Media').getAttribute('aria-pressed'),'true');
       await button('← Opciones de cardio').click();
       await button('← Cardio recomendado').click();
       console.log('PASS historical discomfort: all intensities selectable, actual distinct peak, duration retained, changing legs retains choice; no match question');
     }
     await button('25 min').click();
     await p.getByRole('heading',{name:'Caminata inclinada · 25 min',exact:true}).waitFor();
     const labels=()=>p.locator('ol.seglist .lbl').allTextContents();
     const toSeconds=s=>s.split(':').reduce((n,x)=>n*60+Number(x),0);
     const preview=async()=> (await p.locator('ol.seglist .dur').allTextContents()).map(toSeconds).reduce((a,b)=>a+b,0);
     const continuous=await labels();
     await button('Cambiar ejercicio').click();
     assert.equal(await button('Continua').getAttribute('aria-pressed'),'true');
     await button('Dos cuestas').click();
     await p.getByRole('heading',{name:'Dos cuestas · 25 min',exact:true}).waitFor();
     for(const minutes of [10,15,20,25,30,35,40,45]){
       await button(minutes+' min').click();
       assert.equal(await preview(),minutes*60);
     }
     await button('25 min').click();
     await button('Media').click();
     const hills=await labels();
     assert(hills.includes('Primera cuesta')&&hills.includes('Recuperación entre cuestas')&&hills.includes('Segunda cuesta'));
     assert(hills.indexOf('Primera cuesta')<hills.indexOf('Recuperación entre cuestas'));
     assert(hills.indexOf('Recuperación entre cuestas')<hills.indexOf('Segunda cuesta'));
     await button('Continua').click();
     assert.deepEqual(await labels(),continuous);
     await button('Dos cuestas').click();
     const previewRows=await labels();
     if (process.env.QA_SCREENSHOT) await p.screenshot({path:process.env.QA_SCREENSHOT,fullPage:true});
     await button('Iniciar cardio').click();
     assert.match(await p.getByText('Cardio total:',{exact:false}).innerText(),/de 25:00$/);
     assert.deepEqual(await labels(),previewRows);
     const initial=await p.evaluate(()=>JSON.parse(localStorage.getItem('entreno.cardio.run')));
     assert.equal(initial.protocolId,'recommended_walk');
     assert.equal(initial.protocolTitle,'Dos cuestas · 25 min');
     assert.equal(initial.walkVariant,undefined);
     assert.equal(initial.walkEffort,'media');
     await p.clock.fastForward(5000);
     await button('Pausar').click();
     await button('Ajustar tramo').click();
     await p.getByRole('textbox',{name:'Velocidad real (km/h)'}).fill('3,4');
     await p.getByRole('textbox',{name:'Inclinación real (%)'}).fill('1');
     await button('Guardar ajuste desde ahora').click();
     await p.getByText('Valores anotados por ti',{exact:true}).waitFor();
     await p.reload();
     await button('Reanudar').waitFor();
     const restored=await p.evaluate(()=>JSON.parse(localStorage.getItem('entreno.cardio.run')));
     assert.equal(restored.saveId,initial.saveId);
     assert.deepEqual(restored.customSegments,initial.customSegments);
     assert.equal(restored.treadmillAdjustments.length,1);
     await p.clock.fastForward(15000);
     await button('Reanudar').click();
     await p.clock.fastForward(8000);
     await button('Terminar antes').click();
     await p.getByRole('heading',{name:/Cardio parcial · Dos cuestas/}).waitFor();
     await button('Guardar cardio').click();
     await p.getByText('Guardado',{exact:false}).first().waitFor();
     assert.equal(db.cardio_logs.length,process.env.QA_CARDIO_CHOICE==='1'?2:1);
     const log=db.cardio_logs.at(-1).protocol;
     assert.equal(log.protocol_id,'recommended_walk');
     assert.equal(log.title,'Dos cuestas · 25 min');
     assert.equal(log.walk_variant,undefined);
     assert.equal(log.walk_complete,undefined);
     assert.equal(log.save_id,initial.saveId);
     assert.equal(log.actual_steps.length,2);
     assert.equal(log.actual_steps[1].speed_kmh,3.4);
     assert.equal(log.actual_steps[1].incline_pct,1);
     assert(log.elapsed_seconds>=12&&log.elapsed_seconds<22);
     assert.equal(log.actual_steps[1].end_seconds,log.elapsed_seconds);
     assert.equal(await p.evaluate(()=>localStorage.getItem('entreno.cardio.run')),null);
     await p.reload();
     await p.getByRole('button',{name:/Cardio en cinta/}).waitFor();
     assert.equal(db.cardio_logs.length,process.env.QA_CARDIO_CHOICE==='1'?2:1);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile two hills: optional selection, every duration, same preview, pause/reload/adjustment, partial save once');
     return;
   }
   if(process.env.QA_LIVE_TREADMILL==='1'){
     await button('Preparar entrenamiento').click();
     await button('Empezar sesión').click();
     await p.getByRole('button',{name:/Cardio en cinta/}).click();
     await button('Correr en cinta').click();
     await p.getByRole('heading',{name:'Correr en cinta',exact:true}).waitFor();
     await p.getByRole('button',{name:/Normales/i}).click();
     await button('Empezar cardio').click();
     await p.clock.fastForward(5000);
     await button('Pausar').click();
     await button('Ajustar tramo').click();
     await p.getByRole('textbox',{name:'Velocidad real (km/h)'}).fill('4,7');
     await p.getByRole('textbox',{name:'Inclinación real (%)'}).fill('6');
     await button('Guardar ajuste desde ahora').click();
     await p.getByText('Valores anotados por ti',{exact:true}).waitFor();
     await p.clock.fastForward(15000);
     await button('Reanudar').click();
     await p.clock.fastForward(8000);
     await button('Terminar antes').click();
     await button('Guardar cardio').click();
     await p.getByText('Guardado',{exact:false}).first().waitFor();
     assert.equal(db.cardio_logs.length,1);
     const log = db.cardio_logs[0].protocol;
     assert.equal(log.short,true);
     assert.equal(log.actual_steps.length,2);
     assert.equal(log.actual_steps[0].speed_kmh,null);
     assert.equal(log.actual_steps[1].speed_kmh,4.7);
     assert.equal(log.actual_steps[1].incline_pct,6);
     assert(log.elapsed_seconds>=12 && log.elapsed_seconds<20,'pause is not counted');
     assert.equal(log.actual_steps[1].end_seconds,log.elapsed_seconds);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile: running shortcut, decimal adjustment, pause exclusion and actual history payload');
     return;
   }
   if(qaComparison){
     const machine='["pecho matrix (darko)","asiento 4"]', different='["pecho matrix (synergym)","asiento 4"]';
     function seed(id,date,reps){
       db.sessions.push({id,date,day_id:dayId,status:'done',source:'app',started_at:date+'T12:00:00Z'});
       db.sets.push({id:id+'-1',exercise_id:'push',session_id:id,set_number:1,done:true,is_warmup:false,load_kg:80,reps,rir:2});
     }
     seed('p1','2026-12-01',10);seed('p2','2026-12-03',11);seed('p3','2026-12-05',12);
     await p.evaluate(([machine,different])=>{localStorage.setItem('entreno.comparison.set.p1-1',machine);localStorage.setItem('entreno.comparison.set.p2-1',different)},[machine,different]);
     await button('Evolución').click();
     const card=p.getByRole('complementary',{name:'Comparación de rendimiento'});
     await p.getByText('3 sesiones registradas',{exact:true}).waitFor();
     await card.getByText('Mejor registro con esfuerzo similar',{exact:true}).waitFor();
     await card.getByText(/80 kg × 11 · RIR 2/).waitFor();
     await card.getByText(/80 kg × 12 · RIR 2/).waitFor();
     assert.equal(await card.getByText(/Darko|Synergym|Elige la misma máquina/i).count(),0);
     assert.equal(await card.getByText(/80 kg × 10/).count(),0);
     assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
     console.log('PASS mobile comparison: 80 × 11 → 80 × 12 across old station tags and without new tag, no writes');
     return;
   }
   if(qaTrend){
     const stages=[['2026-11-09','2026-11-11','2026-11-13'],['2026-11-16','2026-11-18','2026-11-20'],['2026-11-23','2026-11-25','2026-11-27']];
     const add=(date, exercise_id, count)=>{
       const id='week_'+date;
       if(!db.sessions.some(x=>x.id===id)) db.sessions.push({id,date,day_id:dayId,status:'done',source:'app'});
       for(let j=0;j<count;j++) db.sets.push({id:id+exercise_id+j,session_id:id,exercise_id,done:true,is_warmup:false,set_number:j+1});
     };
     stages.forEach(([mon,wed,fri],i)=>{add(mon,'push',7);add(wed,'push',7);add(fri,'wrist',i+3);add(fri,'lateral',9)});
     const muscles=['Espalda','Trapecio','Bíceps','Tríceps','Cuádriceps','Isquiotibiales','Glúteos','Aductores','Gemelos','Abdomen'];
     muscles.forEach((m,i)=>{
       const id='steady'+i;
       db.exercises.push({...db.exercises[0],id,name:m,muscle_primary:m});
       stages.forEach(([,wed])=>add(wed,id,9));
     });
     await p.reload();
     await button('Evolución').click();
     const card=p.getByRole('complementary',{name:'Volumen a revisar'});
     await card.getByText('Antebrazo · 3 / 4 / 5 series equivalentes',{exact:true}).waitFor();
     await card.getByText('No añadas series.',{exact:false}).waitFor();
     assert.equal(await card.locator('.evolution-review-item').count(),1);
     const box=await card.boundingBox(); assert(box.x>=0&&box.x+box.width<=390);
     const wrist={...items[0],id:'wrist-slot',exercise_id:'wrist',sets:2};
     db.sessions.push({id:'goal-current',date:day,day_id:dayId,status:'in_progress',source:'app',workout_plan:{version:1,items:[wrist]}});
     await button('Historial').click();
     await button('Progreso').click();
     await p.getByText('Sesión en curso · Pecho, hombros y tríceps',{exact:true}).waitFor();
     assert.equal(await card.count(),0);
     assert.deepEqual(writes,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile recurring volume: 3 completed weeks, swap not add, no alert when the active routine already covers it, no writes');
     return;
   }
   if(qaVolume){
     db.exercises.find(e=>e.id==='push').muscles_secondary=['Tríceps','Tríceps'];
     const goalOpen={id:'goal-open',date:day,status:'in_progress',source:'app',day_id:dayId,workout_plan:{version:1,items:items.filter(i=>['push','tri'].includes(i.exercise_id)).map(i=>({...i,sets:4}))}};
     db.sessions.push({id:'goal-week',date:day,status:'done',source:'app',day_id:dayId},goalOpen,{id:'goal-old',date:'2026-11-25',status:'done',source:'app',day_id:dayId});
     function add(session_id,exercise_id,n,is_warmup=false){
       for(let i=0;i<n;i++)db.sets.push({id:session_id+'-'+exercise_id+'-'+is_warmup+'-'+i,session_id,exercise_id,done:true,is_warmup,set_number:i+1,reps:9,rir:2,load_kg:5});
     }
     add('goal-week','push',6);
     add('goal-week','tri',9);
     add('goal-week','tri',2,true);
     add('goal-open','tri',2);
     add('goal-open','push',2,true);
     add('goal-old','tri',1);
     await button('Evolución').click();
     await p.getByRole('heading',{name:'Objetivo de masa muscular'}).waitFor();
     await p.getByText('Sesión en curso · Pecho, hombros y tríceps',{exact:true}).waitFor();
     const muscle=(label) => p.locator('.evolution-muscle').filter({has:p.getByRole('button',{name:new RegExp('^'+label+' ')})});
     assert.equal(await muscle('Pecho').locator('.evolution-active-sets').innerText(),'0 equivalentes hechas · 4 pendientes en esta sesión');
     assert.equal(await muscle('Tríceps').locator('.evolution-active-sets').innerText(),'2 equivalentes hechas · 4 pendientes en esta sesión');
     assert.equal(await muscle('Antebrazo').locator('.evolution-active-sets').count(),0);
     await p.getByRole('button',{name:'Tríceps: 12 de 12'}).click();
     await p.getByText('0 directas · 6 indirectas',{exact:true}).waitFor();
     await p.getByText('9 directas · 0 indirectas',{exact:true}).waitFor();
     await p.getByRole('button',{name:'Pecho: 6 de 12'}).waitFor();
     await p.getByRole('button',{name:'Antebrazo: 0 de 12'}).waitFor();
     await button('30 días').click();
     await p.getByRole('button',{name:'Tríceps: 3,03 de 12'}).waitFor();
     assert.equal(await muscle('Tríceps').locator('.evolution-active-sets').innerText(),'2 equivalentes hechas · 4 pendientes en esta sesión');
     goalOpen.status='done';
     await button('Historial').click();
     await button('Progreso').click();
     await p.getByText('Inicia una rutina en Hoy para ver aquí sus series pendientes.',{exact:true}).waitFor();
     await p.getByRole('button',{name:'Tríceps: 14 de 12'}).waitFor();
     assert.equal(await p.locator('.evolution-active-sets').count(),0);
     assert.deepEqual(writes,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile muscular goal: direct + indirect, separate started/done and remaining, tracks closed only, period and no writes');
     return;
   }
   if(qaGym){
     const nav=p.getByRole('navigation');
     await nav.getByRole('button',{name:'Ajustes'}).waitFor();
     assert.deepEqual(await nav.getByRole('button').allTextContents(),['Hoy','Evolución','Ajustes']);
     await nav.getByRole('button',{name:'Ajustes'}).click();
     await p.getByText('Equipo y fotos',{exact:true}).waitFor();
     assert.equal(reads.includes('gym_photos'),false);
     await p.getByText('Equipo y fotos',{exact:true}).click();
     await p.getByRole('heading',{name:'Disponibilidad de ejercicios'}).waitFor();
     await p.getByText('Sin vista previa',{exact:true}).waitFor();
     assert.equal(await p.locator('input[type=file]').count(),1);
     assert.match(await p.getByText('Son privadas',{exact:false}).innerText(),/no se borran automáticamente/);
     assert.equal(writes.length,0);
     await button('Volver a habilitar Elevación posterior sentado').click();
     await p.getByText('Elevación posterior sentado: vuelve a estar disponible.').waitFor();
     assert.equal(db.exercises.find(e=>e.id==='rear').available,true);
     assert.deepEqual(writes,[['exercises','PATCH',{available:true}]]);
     assert.equal(db.gym_photos.length,1);
     assert.equal(await button('Volver a habilitar Elevación posterior sentado').count(),0);
     await nav.getByRole('button',{name:'Evolución'}).click();
     await button('Ejercicios').click();
     await p.getByRole('checkbox',{name:'Solo ejercicios disponibles'}).waitFor();
     assert.deepEqual(errors,[]);
     console.log('PASS mobile navigation, lazy private photos read, per-exercise restore, and catalog');
     return;
   }
   if(qaCycle){
     const seed=(date,id,day_id,countsForCycle,status='done')=>{
       db.sessions.push({id,date,day_id,started_at:date+'T10:00:00Z',ended_at:date+'T11:00:00Z',status,source:'app',workout_plan:{countsForCycle}});
       for(let i=0;i<2;i++)db.sets.push({id:id+'-'+i,session_id:id,exercise_id:'push',done:true,is_warmup:false,set_number:i+1});
     };
     days.push({id:'d2',weekday:2,name:'Espalda',is_active:true});
     seed('2026-11-26','a','d1',true);
     seed('2026-11-27','b','d1',true);
     seed('2026-11-28','c','d1',true);
     seed('2026-11-29','d','d2',true);
     seed('2026-11-30','e','d2',true);
     seed('2026-12-01','incomplete','d1',false);
     seed('2026-12-02','smith',null,false);
     await p.reload();
     const cycle=p.getByRole('region',{name:'Tu constancia'});
     await cycle.getByText('2 de 5',{exact:true}).waitFor();
     const tiles=cycle.locator('li.filled');
     assert.equal(await tiles.count(),2);
     assert.equal(await tiles.nth(0).getByText('×3',{exact:true}).count(),1);
     assert.equal(await tiles.nth(1).getByText('×2',{exact:true}).count(),1);
     assert.match(await tiles.nth(0).getAttribute('aria-label'),/3 veces/);
     const box=await cycle.boundingBox();
     assert(box.width<=390 && box.x>=0);
     assert.deepEqual(writes,[]);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile cycle: ×3 and ×2 once per routine, 2/5, excludes non-credit and Smith, no writes');
     return;
   }
   if(qaSmith){
     await button('Elegir otra rutina').click();
     await p.getByRole('button',{name:/Solo Smith/}).click();
     assert.equal(await p.getByText('45–55 min aprox.',{exact:false}).count(),1);
     assert.equal(writes.length,0);
     await button('Empezar Solo Smith').click();
     await p.locator('#training-plan').getByRole('button',{name:/Remo inclinado Smith/}).waitFor();
     assert.equal(db.exercises.filter(x=>x.equipment==='Smith').length,6);
     assert.equal(db.sessions.length,1);
     assert.equal(db.sessions[0].day_id,null);
     assert.equal(db.sessions[0].workout_plan.items.length,6);
     assert.equal(db.sessions[0].workout_plan.countsForCycle,false);
     assert.equal(await p.locator('#training-plan').getByRole('button',{name:/Cardio/}).count(),0);
     await p.reload();
     const training=p.locator('#training-plan');
     await training.getByRole('button',{name:/Peso muerto rumano Smith/}).waitFor();
     await training.getByRole('button',{name:/Gemelo en Smith/}).waitFor();
     await training.getByRole('button',{name:/Press inclinado Smith/}).click();
     await p.getByRole('heading',{name:'Press inclinado Smith',exact:true}).waitFor();
     const firstId = db.sessions[0].id;
     const liftId=db.exercises.find(x=>x.name==='Press inclinado Smith').id;
     db.sets.push({id:'sim-done',session_id:firstId,exercise_id:liftId,done:true,is_warmup:false,set_number:1,reps:9,rir:3,load_kg:5});
     await p.reload();
     await training.getByRole('button',{name:/Press inclinado Smith/}).getByText('1/3').waitFor();
     await button('Terminar sesión').click();
     const finish=p.getByRole('button',{name:/Guardar sesión/});
     if(await finish.count())await finish.first().click();
     await p.getByRole('heading',{name:'Resumen de la sesión'}).waitFor();
     assert.equal(db.sessions[0].status,'done');
     assert.equal(db.sessions[0].workout_plan.countsForCycle,false);
     assert.equal(db.sets.filter(r=>r.done).length,1);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile Solo Smith preview, lazy catalog, active guard, reload, real series reading and closing without cycle credit');
     return;
   }
   await button('Preparar entrenamiento').click();
   const details = async(target) => {
     await button(target+' min').click();
     const mins = async (label, optional=false) => {
       const row=p.locator('dl.whole-time dt').filter({hasText:label}).locator('xpath=following-sibling::dd[1]');
       if(optional && await row.count()===0) return 0;
       return parseInt(await row.innerText());
     };
     return { target,total:await mins('Total estimado'),warmup:await mins('Calentamiento'),strength:await mins('Fuerza'),core:await mins('Core',true),cardio:await mins('Cardio · al final') };
   };
   if(qaCore){
     await p.getByLabel('Añadir abdomen opcional al final').check();
     await button('90 min').click();
     await button('Empezar sesión').click();
     await button('Cambiar a core guiado').click();
     const entry=p.getByRole('button',{name:/Ver bloque guiado/});
     await entry.click();
     const original=db.sessions[0].workout_plan;
     const timer=p.getByRole('timer',{name:'Tiempo de la fase'});
     assert.equal(await timer.textContent(),'0:15');
     await ctx.route('https://music.amazon.es/**',route=>route.fulfill({body:'Página de música simulada'}));
     const music=p.getByRole('link',{name:/Amazon Music/});
     assert.equal(await music.getAttribute('href'),'https://music.amazon.es/tracks/B09VRHSQY5');
     const [pop]=await Promise.all([p.waitForEvent('popup'),music.click()]);
     assert.equal(await timer.textContent(),'0:15');
     await pop.close();
     assert.equal(writes.length,1);
     await button('‹ Volver al entreno').click();
     assert.equal(writes.length,1);
     await entry.click();
     await button('Empezar core').click();
     await p.clock.fastForward(5000);
     await button('Pausar').click();
     const paused=await timer.textContent();
     assert(!['0:15','0:00'].includes(paused));
     await p.clock.fastForward(17000);
     assert.equal(await timer.textContent(),paused);
     await button('Reanudar').click();
     await p.clock.fastForward(10500);
     assert.match(await p.locator('#guided-core-title').textContent(),/Cambio/);
     await p.clock.fastForward(200000);
     await button('Guardar core guiado').click();
     await p.getByText('✓ Core guiado',{exact:false}).waitFor();
     assert.equal(db.sessions[0].workout_plan.guidedCore.seconds,165);
     assert.deepEqual(db.sessions[0].workout_plan.items,original.items);
     assert.equal(db.sessions[0].workout_plan.cardioMinutes,original.cardioMinutes);
     assert.equal(db.sets.length,0);
     assert.equal(db.cardio_logs.length,0);
     assert.equal(writes.length,2);
     await p.reload();
     await p.getByText('✓ Core guiado',{exact:false}).waitFor();
     assert.equal(await entry.count(),0);
     assert.equal(writes.length,2);
     await p.getByRole('button',{name:/Cardio en cinta/}).click();
     await p.getByRole('heading',{name:'Cardio de hoy',exact:true}).waitFor();
     await p.getByRole('button',{name:/Correr en cinta/}).waitFor();
     assert.deepEqual(errors,[]);
     console.log('PASS mobile core guided: external music alone, timer, pause, transitions, saved plan, reload and cardio isolation');
     return;
   }
   if (focus) {
     const totals=[];
     for (const duration of [45,60]) {
       const plan=await details(duration);
       assert(plan.total<=duration,JSON.stringify(plan));
       totals.push(plan.total);
     }
     await details(45);
     assert.deepEqual(writes,[]);
     await button('Empezar sesión').click();
     await p.locator('#training-plan').waitFor();
     const snap=db.sessions[0].workout_plan;
     const planned=snap.items.filter(i=>i.sets>0).map(i=>i.exercise_id);
     assert.equal(snap.targetMinutes,45);
     assert.equal(planned.filter(id=>['trap','trapB'].includes(id)).length,1);
     assert.equal(planned.filter(id=>['extend','wrist'].includes(id)).length,1);
     assert(planned.includes(focus==='A'?'trap':'trapB'));
     assert(planned.includes(focus==='A'?'wrist':'extend'));
     assert.equal(writes.length,1);
     assert.equal(writes[0][0],'sessions');
     const saved=JSON.stringify(snap);
     await p.reload();
     await p.locator('#training-plan').waitFor();
     assert.equal(JSON.stringify(db.sessions[0].workout_plan),saved);
     assert.equal(writes.length,1);
     assert.deepEqual(errors,[]);
     console.log('PASS mobile upper-body '+focus+'; 45/60 budgets '+totals.join('/')+'; saved plan preserved on reload');
     return;
   }
   const suggested=p.getByRole('button',{name:/^Sugerido · \d+ min$/});
   assert.equal(await suggested.getAttribute('aria-pressed'),'true');
   assert.equal(await button('75 min').count(),0);
   assert.equal(await button('Sin objetivo').count(),0);
   assert.equal(await p.getByRole('checkbox',{name:/agarre/i}).count(),0);
   await button('45 min').click();
   assert.equal(await suggested.getAttribute('aria-pressed'),'false');
   await suggested.click();
   assert.equal(await suggested.getAttribute('aria-pressed'),'true');
   const rows=[];
   assert.equal(await p.getByLabel('Añadir abdomen opcional al final').isChecked(),false);
   for (const target of [45,60,90,105,120]) rows.push(await details(target));
   for (let i=0;i<rows.length;i++) {
     assert(Math.abs(rows[i].target-rows[i].total)<=4,JSON.stringify(rows[i]));
     assert(rows[i].strength>0);
     if (i>0) assert(rows[i].total>rows[i-1].total);
   }
   assert.deepEqual(rows.map(x=>x.warmup),[3,3,5,5,5]);
   // Optional abdomen is off: no fictitious core minutes fill the target.
   assert(rows.every(row=>row.core===0));
   // Long targets use the allowed cardio maximum and increase strength instead.
   assert.equal(rows[3].cardio,25);
   assert.equal(rows[4].cardio,rows[3].cardio);
   assert(rows[4].strength>rows[3].strength);
   assert(rows[4].cardio <= 25 && rows[3].cardio <= 25);
   assert.equal(writes.length,0);
   const storageBefore=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
   await p.getByRole('button',{name:/Probar sin guardar/}).click();
   const trial=p.getByRole('region',{name:'Modo prueba'});
   await trial.waitFor();
   const warm=trial.getByRole('region',{name:'Calentamiento dinámico'});
   await warm.locator('summary').first().click();
   const trialMoves=await warm.locator('li strong').allTextContents();
   assert.equal(trialMoves.length,5);
   await trial.getByRole('button',{name:'Fuerza',exact:true}).click();
   await trial.locator('button.choice').first().click();
   await trial.locator('details.warmup-context summary').waitFor();
   if(await trial.locator('details.warmup-context').getAttribute('open')===null)await trial.locator('details.warmup-context summary').click();
   await trial.locator('details.warmup-context').getByText(/Son orientativas y no se guardan/).waitFor();
   await trial.locator('.set select').first().selectOption('2');
   await trial.getByRole('button',{name:'Serie hecha'}).first().click();
   await p.getByRole('timer').waitFor();
   // Simulate a backgrounded tab: the rest timer should honor wall clock when it returns.
   await p.evaluate(()=>window.qaVisibility(true));
   await p.clock.fastForward(180000);
   await p.evaluate(()=>window.qaVisibility(false));
   await p.getByText('¿Listo para la siguiente serie?',{exact:true}).waitFor();

   await button('← Volver a la sesión').click();
   assert.match(await trial.locator('button.choice').first().innerText(),/1\//);
   await trial.getByRole('button',{name:'Cardio',exact:true}).click();
   await p.getByRole('button',{name:/Correr en cinta/}).click();
   await p.getByRole('button',{name:/Cargadas/i}).click();
   const previewSeconds=async()=> (await p.locator('ol.seglist .dur').allTextContents()).map(s=>s.split(':').reduce((n,x)=>n*60+Number(x),0)).reduce((a,b)=>a+b,0);
   for (const duration of [10,15,20]) {
     await button(duration+' min').click();
     assert.equal(await previewSeconds(),duration*60);
   }
   await button('← Opciones de cardio').click();
   await button('← Cardio recomendado').click();
   const feel=p.getByRole('button',{name:/Cargadas/i});
   if(await feel.count()) await feel.first().click();
   for (const duration of [10,15,20]) {
     await button(duration+' min').click();
     assert.equal(await previewSeconds(),duration*60);
   }
   await button('10 min').click();
   await button('Iniciar cardio').click();
   assert.match(await p.getByText('Cardio total:',{exact:false}).innerText(),/de 10:00$/);
   await button('Terminar antes').click();
   await button('Volver a la prueba').click();
   await trial.getByRole('button',{name:'Cardio',exact:true}).click();
   await p.getByRole('button',{name:/Normales/i}).click();
   await button('Cambiar ejercicio').click();
   await button('Ver otros protocolos o máquinas').click();
   await p.getByRole('button',{name:/Intervalos 4×4 en cinta/}).click();
   await button('Normales').click();
   await button('Alta').click();
   for (const [duration, label] of [[10,'10 min · 2×2'],[15,'15 min · 3×2'],[20,'20 min · 3×3'],[38,'4×4 Completo · 38 min']]) {
     await button(label).click();
     assert.equal(await previewSeconds(),duration*60);
   }
   await button('20 min · 3×3').click();
   await button('Baja').click();
   const treadmillSettings=async()=> p.locator('ol.seglist li').allTextContents();
   const normalLow=await treadmillSettings();
   assert.match(normalLow.join(' '),/4.2 km\/h/);
   assert.equal(await p.locator('ol.seglist .fast').count(),0);
   await button('Frescas').click();
   assert.notDeepEqual(await treadmillSettings(),normalLow);
   assert.match((await treadmillSettings()).join(' '),/4.5 km\/h/);
   assert.equal(await button('4×4 Completo · 38 min').isDisabled(),true);
   assert.equal(await button('Empezar caminata por tramos').isDisabled(),false);
   await button('Alta').click();
   await button('4×4 Completo · 38 min').click();
   assert.equal(await p.locator('ol.seglist .fast').count(),4);
   assert.match((await treadmillSettings()).join(' '),/10 %/);
   await button('Normales').click();
   assert.match((await treadmillSettings()).join(' '),/8 %/);
   await button('Cargadas').click();
   assert.equal(await button('Alta').isDisabled(),false);
   assert.equal(await button('Alta').getAttribute('aria-pressed'),'true');
   // The recommendation is visible but does not silently override an explicit choice.
   await p.getByText(/Recomendada: Baja/).waitFor();
   assert.equal(await button('Empezar intervalos').isDisabled(),false);
   await button('Frescas').click();
   await button('10 min · 2×2').click();
   await button('Empezar intervalos').click();
   assert.match(await p.getByText('Cardio total:',{exact:false}).innerText(),/de 10:00$/);
   await button('Terminar antes').click();
   await button('Volver a la prueba').click();
   await trial.getByRole('button',{name:'Cardio',exact:true}).click();
   await p.getByRole('button',{name:/Correr en cinta/}).click();
   await p.getByRole('button',{name:/Cargadas/i}).click();
   await button('Empezar cardio').click();
   await button('Saltar tramo').click();
   await button('Terminar antes').click();
   await button('Volver a la prueba').click();
   await button('Salir de la prueba').click();
   assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),storageBefore);
   assert.deepEqual(writes,[]);
   assert.equal(db.sessions.length+db.sets.length+db.cardio_logs.length+db.session_exercise_notes.length,0);
   console.log('PASS practice: zero database writes, browser storage unchanged');
   await button('Preparar entrenamiento').click();
   await button('Empezar sesión').click();
   await p.locator('#training-plan').waitFor();
   const snap=db.sessions[0].workout_plan;
   assert.deepEqual(snap.preparation.general.steps.map(x=>x.label),trialMoves);
   assert.equal(snap.targetMinutes,120); assert.equal(snap.maxMinutes,null);
   assert.equal(snap.cardioMinutes,rows[4].cardio);
   assert(snap.items.every(i=>db.exercises.find(ex=>ex.id===i.exercise_id)?.muscle_primary!=='Abdomen'));
   assert(snap.items.filter(i=>db.exercises.find(ex=>ex.id===i.exercise_id)?.muscle_primary==='Antebrazo').length>=3);
   assert(snap.items.some(i=>i.id.includes('-extra-')));
   assert(snap.items.some(i=>i.exercise_id==='wrist'));
   assert.equal(snap.items.filter(i=>i.exercise_id==='wrist').length,1);
   assert.equal(snap.preparation.general.minutes,5);
   assert.equal(snap.preparation.general.steps.reduce((n,x)=>n+x.seconds,0),300);
   assert.equal(snap.preparation.approach.plan.betweenSeconds,60);
   const card=p.getByRole('region',{name:'Calentamiento dinámico'});
   await card.waitFor();
   const moves=await card.locator('li strong').allTextContents();
   assert.deepEqual(moves,snap.preparation.general.steps.map(x=>x.label));
   await card.locator('summary').first().click();
   await card.locator('li details summary').first().click();
   assert.match(await card.locator('li details[open] p').first().innerText(),/\. .+\. .+/);

   assert.equal(await p.evaluate(()=>localStorage.getItem('entreno.warmupRotation.d1')),'1');
   await p.reload();
   await card.waitFor();
   assert.deepEqual(await card.locator('li strong').allTextContents(),moves);
   await p.locator('#training-plan button.exrow').first().click();
   const approach=p.locator('details.warmup-context');
   await approach.waitFor();
   if(await approach.getAttribute('open')===null)await approach.locator('summary').click();
   assert.match(await approach.innerText(),/Descansa 1 min/);
   assert.match(await approach.innerText(),/2 min antes de empezar las series de trabajo/);
   assert.equal(snap.items[0].sets,3);
   await button('← Volver a la sesión').click();
   await p.clock.fastForward(123*60000);
   await p.getByRole('button',{name:/Cardio en cinta/}).click();
   await p.getByRole('button',{name:/Correr en cinta/}).click();
   await p.getByRole('button',{name:/Cargadas/i}).click();
   const toSeconds=s=>s.split(':').reduce((n,x)=>n*60+Number(x),0);
   const preview=(await p.locator('ol.seglist .dur').allTextContents()).map(toSeconds).reduce((a,b)=>a+b,0);
   assert.equal(preview,snap.cardioMinutes*60);
   assert.equal(await button('Del plan · ' + snap.cardioMinutes + ' min').count(),1);
   const beforeRun=await p.evaluate(()=>window.qaScreenLocks().length);
   await button('Empezar cardio').click();
   await p.waitForFunction(n=>window.qaScreenLocks().length>n,beforeRun);
   const cardioLock=(await p.evaluate(()=>window.qaScreenLocks().length))-1;
   await p.evaluate(()=>window.qaVisibility(true));
   await p.waitForFunction(i=>window.qaScreenLocks()[i]===true,cardioLock);
   await p.evaluate(()=>window.qaVisibility(false));
   await p.waitForFunction(i=>window.qaScreenLocks().length>i+1,cardioLock);
   const recovered=(await p.evaluate(()=>window.qaScreenLocks().length))-1;
   await button('Pausar').click();
   await p.waitForFunction(i=>window.qaScreenLocks()[i]===true,recovered);
   await button('Reanudar').click();
   await p.waitForFunction(i=>window.qaScreenLocks().length>i+1,recovered);
   assert.match(await p.locator('.runcard').innerText(),/Tiempo de este tramo/);
   console.log('PASS foreground recovery: rest timer and cardio screen lock, including pause and resume');
   const full = String(snap.cardioMinutes).padStart(2, '0') + ':00';
   const countdown=p.getByText('Cardio total:', {exact:false});
   assert.match(await countdown.innerText(),new RegExp('de ' + full + '$'));
   await p.clock.fastForward(1000);
   assert.match(await countdown.innerText(),new RegExp('de ' + full + '$'));
   const run=await p.evaluate(()=>Object.keys(localStorage).map(k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}).find(row=>row?.guided?.length));
   assert(run,'saved guided run exists');
   assert.equal(run.guided.reduce((acc,s)=>acc+s.sec,0),preview);
   assert.equal(writes.filter(([table,method])=>table==='sessions' && method==='POST').length,1);
   assert(db.sets.every(row=>!row.done && !row.is_warmup));
   console.table(rows);
   console.log('PASS mobile preview and saved cardio agree after the workout target has passed');
   assert.deepEqual(errors,[]);
 } catch(e) { if(qaSmith||process.env.QA_HEALTH==='1')console.error(await p.locator('body').innerText(),{writes,errors});throw e } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
