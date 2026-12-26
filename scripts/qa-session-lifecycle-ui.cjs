const assert=require('node:assert/strict');
const { chromium, webkit }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const [phase='hand', season='spring', port=process.env.QA_PORT||'4192']=process.argv.slice(2);
const apiOrigin=process.env.QA_ROUTE_ORIGIN || 'https://entreno-qa.invalid';
const storageKey='sb-'+new URL(apiOrigin).hostname.split('.')[0]+'-auth-token';

const autumn=season==='autumn';
const day='2026-12-05';
const baseDate='2026-12-05T13:00:00Z';
const dayId='d1';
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
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const bench=exercises.find(e=>e.id==='push');
bench.muscles_secondary=['Pecho','Tríceps','Tríceps'];
const seed=['Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Extensión de muñeca con barra Z','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado'];
exercises.push(...seed.map((name,i)=>({...exercises[0],id:'optional-'+i,name,muscle_primary:i<9?'Antebrazo':'Abdomen'})));
const benchNow={...bench,load_type:'per_hand',min_increment_kg:2};
exercises[exercises.findIndex(e=>e.id===bench.id)]=benchNow;
const direct={...bench,id:'neutral',name:'Jalón al pecho agarre neutro',muscle_primary:'Espalda',muscles_secondary:['Bíceps'],equipment:'Polea',min_increment_kg:5};
const comparable={...direct,id:'pronado',name:'Jalón al pecho'};
exercises.push(direct,comparable);
const activeEx=phase==='hand'?benchNow:direct;
const days=[{id:dayId,weekday:3,name:phase==='hand'?'Pecho':'Espalda',calendar_weekday:6,is_active:true}];
const items=[activeEx, exercises.find(ex=>ex.id==='rear')].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const [boundary,interior,old,future]=autumn?['2026-10-20','2026-10-22','2026-10-19','2026-10-27']:['2026-03-25','2026-03-28','2026-03-24','2026-04-01'];
const session=(id,date,gym)=>({id,date,day_id:dayId,user_id:'11111111-1111-4111-8111-111111111111',status:'done',source:'app',started_at:date+'T12:00:00Z',ended_at:date+'T13:00:00Z',gym_id:gym});
const fixtureSessions=[session('boundary',boundary,'gym-A'),session('interior',interior,'gym-B'),session('old',old,'gym-B'),session('future',future,'gym-A'),{...session('incomplete',interior,'gym-A'),source:'app_incomplete'}];
const make=(session_id,exercise_id,n,properties={})=>Array.from({length:n},(_,i)=>({id:session_id+'-'+exercise_id+'-'+n+'-'+i,session_id,exercise_id,set_number:i+1,reps:12,load_kg:35,rir:2,is_warmup:false,done:true,...properties}));
const fixtureSets=[
 ...make('boundary','push',2),...make('boundary','tri',1),
 ...make('interior','push',4),...make('interior','tri',8),
 ...make('old','push',2),...make('old','tri',3),
 ...make('future','push',8),...make('incomplete','tri',7),
 ...make('interior','push',5,{is_warmup:true}),...make('interior','tri',6,{done:false}),
];
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=process.env.QA_WEBKIT==='1' ? await webkit.launch() : await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:fixtureSessions,sets:fixtureSets,cardio_logs:[],session_exercise_notes:[]};
 db.sessions=[session('past','2026-12-02','gym-B')]; db.sets=[];
 const sample = phase==='hand' ? [[24,10,2],[22,12,1],[24,8,2]] : [[50,12,2],[50,10,2],[50,8,2]];
 const histId=phase.startsWith('ref')?'pronado':activeEx.id;
 db.sets.push(...sample.map(([load_kg,reps,rir],i)=>({id:'h'+i,session_id:'past',exercise_id:histId,set_number:i+1,load_kg,reps,rir,done:true,is_warmup:false})));
 db.sets.push({id:'warm',session_id:'past',exercise_id:histId,set_number:4,load_kg:100,reps:15,rir:2,done:true,is_warmup:true});
 db.session_exercise_notes=[{session_id:'past',exercise_id:histId,note:'Nota ficticia de control.',uncomfortable:false}];
 db.sessions.push({...session('active',day,'gym-A'),status:'in_progress',started_at:baseDate,ended_at:null,workout_plan:{version:1,variant:'A',items,maxMinutes:null,cardioMinutes:0,cardioOptional:true,restSeconds:120,week:1}});
 db.sets.push(...[1,2].map(n=>({id:'s'+n,session_id:'active',exercise_id:activeEx.id,set_number:n,
   load_kg:n===1?40:45,reps:8+n,rir:1,done:false,is_warmup:false})));
 db.sets.push({id:'s-done',session_id:'active',exercise_id:activeEx.id,set_number:3,load_kg:55,reps:11,rir:3,done:false,is_warmup:true});
 db.sets.push({id:'s-warm',session_id:'active',exercise_id:activeEx.id,set_number:0,load_kg:20,reps:6,rir:3,done:false,is_warmup:true});
 db.session_exercise_notes.push({session_id:'active',exercise_id:activeEx.id,note:'Nota actual ficticia',note_type:'otra',rating:4,uncomfortable:false});
 for(const set of db.sets)set.user_id=authUser.id;
 const frozen=JSON.stringify([db.sets.find(x=>x.id==='s-done'),db.sets.find(x=>x.id==='s-warm'),db.session_exercise_notes]);
 const writes=[],volumeReads=[],attempts=[];
 let readSeen=false, holdRead=false, serverRelease, readRelease;
 const serverGate=new Promise(r=>serverRelease=r), readGate=new Promise(r=>readRelease=r);

 let firstFailure=false, releaseFirst, holdCompletion, closeGate, noConnection=phase==='offline';
 const completionGate=new Promise(r=>closeGate=r);
 const firstHeld=new Promise(resolve=>{releaseFirst=resolve});let serial=0; const mockStart=baseDate;
 const narrow=process.env.QA_WEBKIT==='1';
 const ctx=await br.newContext({viewport:{width:narrow?375:390,height:narrow?667:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(({jwt,user,storageKey})=>{if(location.protocol!=='http:')return;localStorage.setItem(storageKey,JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser,storageKey});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k==='sets.done')return (row.sets??[]).some(z=>z.done===true);
  if(k==='workout_plan->>freeStyle')return v==='not.is.null'?!!row.workout_plan?.freeStyle:true;
  const [op,...rest]=v.split('.'), val=rest.join('.');
  if(k.startsWith('sessions.')) return compare(row.sessions||{},k.slice(9),v);
  if(op==='eq') return String(row[k])===val;
  if(op==='neq') return String(row[k])!==val;
  if(op==='lt') return row[k]<val;
  if(op==='not'&&val==='is.null')return row[k]!=null;
  if(op==='is'&&val==='null')return row[k]==null;
  if(op==='in')return val.slice(1,-1).split(',').map(s=>s.replace(/^"|"$/g,'')).includes(String(row[k]));
  return true;
 }
 await ctx.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:'+port+'/') ? route.continue() : route.abort());
 await ctx.route(apiOrigin+'/**',async(route)=>{
   const q=route.request(), u=new URL(q.url()), method=q.method();
   const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,HEAD,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'};
   const respond=(status,obj,extras={})=>route.fulfill({status,headers:{...cors,...extras},body:obj===undefined?undefined:JSON.stringify(obj)});
   if(method==='OPTIONS')return respond(204);
   if(u.pathname.startsWith('/auth/'))return respond(200,authUser);
   const name=u.pathname.split('/')[3], table=db[name]??[];
   const selected=u.searchParams.get('select')??'';
   if(name==='sets'&&selected.includes('sessions!inner')&&selected.startsWith('id,set_number,exercise_id,reps'))volumeReads.push([...u.searchParams]);
   const rawFilters=[...u.searchParams].filter(([key])=>!['select','order','limit','offset','on_conflict'].includes(key));
   let result=table.map(r=>name==='sessions'?{...r,sets:db.sets.filter(s=>s.session_id===r.id)}:selected.includes('sessions!inner')?{...r,sessions:db.sessions.find(s=>s.id===r.session_id)??null}:r)
     .filter(r=>rawFilters.every(([k,v])=>compare(r,k,v)));
   if(selected.includes('sets!inner'))result=result.filter(r=>r.sets.length);
   const offset=Number(u.searchParams.get('offset')||0);if(u.searchParams.has('limit'))result=result.slice(offset,offset+Number(u.searchParams.get('limit')));else if(offset)result=result.slice(offset);
   if(method==='GET' && holdRead && name==='sets' && rawFilters.some(([k,v])=>k==='session_id'&&v==='eq.active') && rawFilters.some(([k,v])=>k==='exercise_id'&&v==='eq.'+activeEx.id)){
      holdRead=false; const stale=JSON.parse(JSON.stringify(result));readSeen=true;
      await readGate;return respond(200,stale);
   }
   if(method==='HEAD')return respond(200,undefined,{'content-range':result.length?'0-'+(result.length-1)+'/'+result.length:'*/0'});
   if(method==='POST'){
      const input=q.postDataJSON(), rows=Array.isArray(input)?input:[input];
      result=rows.map(x=>name==='sessions'?{id:'s'+(++serial),source:'app',day_id:null,status:'in_progress',started_at:mockStart,ended_at:null,...x}:name==='sets'?{id:'set'+(++serial),user_id:authUser.id,done:false,rir:null,is_warmup:false,...x}:{id:'row'+(++serial),...x});
      writes.push([name,method,rows]); table.push(...result);
   } else if(method==='DELETE'){
      writes.push([name,method,result]);
   } else if(method==='PATCH'){
      const data=q.postDataJSON(); const ids=result.map(x=>x.id);
      if(name==='sets'){
        if(data.done===true && ids[0]==='s1' && noConnection)return respond(503,{message:'QA temporary offline'});
        if(data.done===true && ids[0]==='s1' && holdCompletion)await completionGate;
        attempts.push({id:ids[0],...data}); if(ids[0]==='s1' && attempts.length===1)await serverGate;
        if(phase==='ref-retry'&&ids[0]==='s1'&&!firstFailure){firstFailure=true;return respond(503,{message:'QA temporary offline'});}
        if(phase==='ref-parallel'&&ids[0]==='s1'&&attempts.filter(x=>x.id==='s1').length===1)await firstHeld;
      }
      writes.push([name,method,data]);result=table.filter(x=>ids.includes(x.id)).map(x=>Object.assign(x,data));
   }
   const one=(q.headers().accept??'').includes('application/vnd.pgrst.object');
   return respond(method==='POST'?201:200,one?(result[0]??null):result);
 });
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));
 const button=(name) => p.getByRole('button',{name,exact:true});
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto('http://127.0.0.1:'+port+'/entreno/');
   await p.getByRole('button',{name:new RegExp('^'+activeEx.name)}).first().click();
   const field=p.getByRole('textbox',{name:'Carga de la serie 1',exact:true});
   const waitFor=async pred=>{for(let n=0;n<100&&!pred();n++)await new Promise(r=>setTimeout(r,50));assert(pred())};
   const open=()=>p.getByRole('button',{name:new RegExp('^'+activeEx.name)}).first().tap();
   await field.waitFor();assert.equal(await field.inputValue(),'40');
   await field.fill('47.5');await field.blur();
   await waitFor(()=>attempts.length===1);
   await p.getByRole('button',{name:/Más tarde/}).tap();
   await p.getByRole('heading',{name:exercises.find(ex=>ex.id==='rear').name,exact:true}).waitFor();
   await button('← Volver a la sesión').tap();
   await p.locator('.exrow').filter({hasText:activeEx.name}).getByText(/Pendiente/).waitFor();
   holdRead=true;
   await open();await waitFor(()=>readSeen);
   if(phase==='ack-first'){serverRelease();await waitFor(()=>db.sets.find(x=>x.id==='s1').load_kg===47.5);await p.waitForTimeout(150);}
   readRelease();
   await field.waitFor();assert.equal(await field.inputValue(),'47.5');
   const row=p.locator('.set').filter({has:field});
   await row.getByRole('combobox').selectOption('2');
   serverRelease();releaseFirst?.();
   if(phase==='ref-retry'){await p.waitForTimeout(300);if(await button('Reintentar sincronización').count())await button('Reintentar sincronización').tap()}
   await waitFor(()=>db.sets.find(x=>x.id==='s1').rir===2);
   await button('← Volver a la sesión').tap();await open();
   await field.waitFor();assert.equal(await field.inputValue(),'47.5');
   await p.reload();
   await open();await field.waitFor();assert.equal(await field.inputValue(),'47.5');
   assert.equal(await p.locator('.set').filter({has:field}).getByRole('combobox').inputValue(),'2');
   assert(attempts.length>=2);assert(attempts.every(x=>x.id==='s1'&&x.load_kg===47.5&&x.reps===9));assert.equal(attempts[0].rir,1);assert.equal(attempts.at(-1).rir,2);
   assert.equal(JSON.stringify([db.sets.find(x=>x.id==='s-done'),db.sets.find(x=>x.id==='s-warm'),db.session_exercise_notes]),frozen);
   holdCompletion=phase!=='offline';
   const check=p.locator('.set').filter({has:field}).getByRole('button',{name:'Serie hecha'});
   await check.tap();
   const rest=p.getByRole('timer');
   await rest.waitFor();
   const bars=await p.evaluate(()=>{const timer=document.querySelector('.restbar').getBoundingClientRect(),nav=document.querySelector('.tabs').getBoundingClientRect();return {timerBottom:timer.bottom,navTop:nav.top,scrollWidth:document.documentElement.scrollWidth,width:innerWidth};});
   assert(bars.timerBottom<=bars.navTop+1,JSON.stringify(bars));
   assert(bars.scrollWidth<=bars.width+1,JSON.stringify(bars));
   await button('← Volver a la sesión').tap();
   const finish=button('Terminar sesión');
   await finish.tap();
   const save=button('Guardar sesión');
   await save.tap();
   await p.waitForTimeout(170);
   const wroteBeforeSynced=writes.some(([table,method])=>table==='sessions'&&method==='PATCH');
   assert.equal(wroteBeforeSynced,false,'session closed before pending set was confirmed');
   closeGate();
   if(phase==='offline'){
     await p.getByText('Aún hay series por guardar.',{exact:false}).waitFor();
     assert.equal(db.sessions.find(x=>x.id==='active').status,'in_progress');
     assert.equal(db.sets.find(x=>x.id==='s1').done,false);
     noConnection=false;
     await save.tap();
   }
   await waitFor(()=>db.sets.find(x=>x.id==='s1').done);
   await waitFor(()=>db.sessions.find(x=>x.id==='active').status==='done');
   assert.equal(writes.filter(([table,method])=>table==='sessions'&&method==='PATCH').length,1);
   assert.equal(db.sets.filter(x=>x.id==='s1').length,1);
   await p.reload();
   assert.equal(db.sessions.find(x=>x.id==='active').status,'done');
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({phase,engine:narrow?'webkit':'chromium',resumedLoad:47.5,repCount:9,newRIR:2,singleClose:true,layout:bars,wroteBeforeSynced}));
 } catch(e) {console.log((await p.locator('body').innerText()).slice(0,6000));console.log(errors);throw e} finally {serverRelease();readRelease();releaseFirst?.();closeGate();await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
