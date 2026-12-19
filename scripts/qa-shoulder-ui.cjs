const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const focus=undefined; const scenario=process.argv[2]||'press'; const turn=Number(process.argv[3]||0); const duration=Number(process.argv[4]||45);
const qaComparison=process.env.QA_COMPARISON==='1';
const qaTrend=process.env.QA_TREND==='1';
const qaVolume=process.env.QA_VOLUME==='1';
const qaGym=process.env.QA_GYM==='1';
const qaCycle=process.env.QA_CYCLE==='1';
const qaSmith=process.env.QA_SMITH==='1';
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
...(qaCore?[['side','Plancha lateral','Abdomen'],['bird','Bird dog','Abdomen']]:[]),
...(focus?[
 ['row','Remo Hammer máquina','Espalda'],['rowB','Remo a una mano con mancuerna','Espalda'],
 ['lat','Jalón al pecho','Espalda'],['latB','Jalón al pecho agarre neutro','Espalda'],
 ['curl','Curl martillo','Bíceps'],['curlB','Curl martillo alterno de pie','Bíceps'],
 ['trapB','Encogimiento de hombros polea baja','Trapecio'],
 ['extend','Extensión de muñeca polea baja','Antebrazo'],
]:[]),
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const seededNames=['Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Extensión de muñeca con barra Z','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado'];
exercises.push(...seededNames.map((name,i)=>({...exercises[0],id:'optional-'+i,name,muscle_primary:i<9?'Antebrazo':'Abdomen',avoid_in_plans:i<9})));
const days=[{id:dayId,weekday:focus?2:3,name:scenario==='leg'?'Pierna':scenario==='chest'?'Pecho':'Hombros',calendar_weekday:6,is_active:true}];
const items=(focus?exercises.filter(e=>['row','lat','curl'].includes(e.id)):[scenario==='raises'?'lateral':scenario==='leg'?'goblet':scenario==='chest'?'push':'press'].map(id=>exercises.find(e=>e.id===id))).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[],gym_photos:qaGym?[{id:'photo-1',path:'test/photo.jpg',note:'Referencia de prueba',created_at:baseDate}]:[]};
 if(qaGym)db.exercises.find(e=>e.id==='rear').available=false;
 const writes=[];const reads=[];let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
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
  if(op==='eq') return String(row[k])===val;
  if(op==='neq') return String(row[k])!==val;
  if(op==='lt') return row[k]<val;
  if(op==='not'&&val==='is.null')return row[k]!=null;
  if(op==='is'&&val==='null')return row[k]==null;
  if(op==='in')return val.slice(1,-1).split(',').map(s=>s.replace(/^"|"$/g,'')).includes(String(row[k]));
  return true;
 }
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4179/')?r.continue():r.abort());
 await ctx.route('https://entreno-qa.invalid/**',async(route)=>{
   const q=route.request(), u=new URL(q.url()), method=q.method();
   const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'};
   const respond=(status,obj,extras={})=>route.fulfill({status,headers:{...cors,...extras},body:obj===undefined?undefined:JSON.stringify(obj)});
   if(method==='OPTIONS')return respond(204);
   if(u.pathname.startsWith('/storage/'))return respond(200,[]);
   if(u.pathname.startsWith('/auth/'))return respond(200,authUser);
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
   await ctx.addInitScript(n=>{if(location.hostname==='127.0.0.1' && localStorage.getItem('entreno.warmupRotation.d1')===null) localStorage.setItem('entreno.warmupRotation.d1',String(n))},turn);
 await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');

   await button('Preparar entrenamiento').tap();
   await button(duration+' min').tap();
   const beforePracticeWrites=writes.length;
   await button('▷ Probar sin guardar').tap();
   const trial=p.getByRole('region',{name:'Modo prueba'});
   const card=trial.getByRole('region',{name:'Calentamiento dinámico'});
   await card.waitFor();
   const plannedTitle=await card.locator('summary').first().innerText();
   const minutes=duration<90?3:5;
   assert.equal(plannedTitle, `Calentamiento${scenario==='leg'?' · Movilidad de pierna':scenario==='chest'?'':' · Hombros'} · ${minutes} min`);
   assert.equal(await card.count(),1);
   await card.locator('summary').first().tap();
   const steps=await card.locator('li strong').allTextContents();
   assert.equal(steps.length,minutes);
   assert.equal(new Set(steps).size,minutes);
   assert.equal(await card.getByRole('radio').count(),0);
   assert.equal(await card.getByRole('combobox').count(),0);
   if(scenario==='press'||scenario==='raises'){
      assert.equal(steps[1],turn%2?'Rotación interna de hombro ligera':'Rotación externa de hombro ligera');
      await card.locator('li').nth(1).locator('summary').tap();
      assert.match(await card.locator('li').nth(1).locator('p').innerText(),/altura del codo/);
      assert.equal(await card.locator('li details[open]').count(),1);
   }
   assert.deepEqual(writes.slice(beforePracticeWrites),[]);
   assert.equal(db.sessions.length+db.sets.length+db.cardio_logs.length+db.session_exercise_notes.length,0);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
   await button('Salir de la prueba').tap();
   await button('Preparar entrenamiento').tap();
   await button(duration+' min').tap();
   await button('Empezar sesión').tap();
   const live=p.getByRole('region',{name:'Calentamiento dinámico'});
   await live.waitFor();
   assert.deepEqual(await live.locator('li strong').allTextContents(),steps);
   const posts=writes.filter(([table,method])=>table==='sessions' && method==='POST');
   assert.equal(posts.length,1);
   assert.equal(db.sessions[0].workout_plan.preparation.rotationIndex,turn);
   assert.equal(await p.evaluate(()=>localStorage.getItem('entreno.warmupRotation.d1')),String(turn+1));
   await p.reload();
   await live.waitFor();
   assert.deepEqual(await live.locator('li strong').allTextContents(),steps);
   assert.equal(writes.filter(([table,method])=>table==='sessions' && method==='POST').length,1);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({scenario,turn,duration,minutes,steps,practiceWrites:0,livePersists:true,overflow:false}));
 } catch(e) {console.error((await p.locator('body').innerText()).slice(0,4000),{errors});throw e} finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
