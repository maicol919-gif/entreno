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
exercises.push(...[ ['wrist-ext','Extensión de muñeca mancuerna sentado'], ['wrist-rotate','Rotación de antebrazo con mancuerna a una mano'], ['wrist-neutral','Curl de muñeca neutro con mancuernas'] ].map(([id,name])=>({...exercises[6],id,name,equipment:'Mancuernas y banco'})));
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=exercises.slice(0,6).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const curlStand={...exercises[0],id:'curl-stand',name:'Curl martillo de pie',muscle_primary:'Bíceps',equipment:'Mancuernas',load_type:'per_hand'};
const curlSeat={...curlStand,id:'curl-seat',name:'Curl martillo sentado',preference:1};
const low=exercises.find(e=>e.id==='lateral');
low.equipment='Polea';
exercises.find(e=>e.id==='push').equipment='Máquina';
exercises.push(curlStand,curlSeat,
 {...low,id:'lateral-alias',name:'Elevación lateral en polea'},
 {...low,id:'lateral-machine',name:'Elevación lateral máquina',equipment:'Máquina'});
items.push(...[curlStand,curlSeat].map((e,i)=>({...items[0],id:'icurl'+i,position:7+i,exercise_id:e.id})));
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
  if(k==='workout_plan' && v.startsWith('eq.')) return JSON.stringify(row[k])===v.slice(3);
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
   await button('Preparar entrenamiento').click();
   await button('45 min').click();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.getByRole('button',{name:/^Flexión de muñeca/}).waitFor();
   const isWrist = i=>exercises.find(e=>e.id===i.exercise_id)?.muscle_primary==='Antebrazo';
   const live=db.sessions.find(s=>s.status==='in_progress');
   assert.equal(live.workout_plan.items.filter(isWrist).length,3);
   assert.equal(await plan.getByRole('button',{name:'Completar muñeca',exact:true}).count(),0);
   // Simulate a previous-version saved plan (mock database only).
   const original=structuredClone(live.workout_plan);
   const one=live.workout_plan.items.find(isWrist);
   live.workout_plan={...live.workout_plan,items:live.workout_plan.items.filter(i=>!isWrist(i)||i.id===one.id)};
   const prior=structuredClone(live.workout_plan);
   const exerciseId=one.exercise_id;
   const existingSet={id:'prev-set',session_id:live.id,exercise_id:exerciseId,set_number:1,reps:12,load_kg:5,rir:2,is_warmup:false,done:true};
   db.sets.push(existingSet);
   await p.reload();
   await plan.getByRole('button',{name:'Completar muñeca',exact:true}).waitFor();
   const before=writes.length;
   await plan.getByRole('button',{name:'Completar muñeca',exact:true}).click();
   await plan.getByRole('button',{name:/^Extensión de muñeca/}).waitFor();
   assert.equal(live.workout_plan.items.filter(isWrist).length,3);
   assert.deepEqual(live.workout_plan.items.slice(0,prior.items.length),prior.items);
   assert.equal(live.workout_plan.cardioMinutes,original.cardioMinutes);
   assert.deepEqual(db.sets.find(s=>s.id==='prev-set'),existingSet);
   assert.deepEqual(writes.slice(before).map(([table,method])=>[table,method]),[['sessions','PATCH']]);
   await p.reload();
   await plan.getByRole('button',{name:/^Flexión de muñeca/}).waitFor();
   assert.equal(await plan.getByRole('button',{name:'Completar muñeca',exact:true}).count(),0);
   assert.equal(live.workout_plan.items.filter(isWrist).length,3);
   assert.deepEqual(errors,[]);
   console.log('PASS mobile: new routine has 3 direct wrist exercises, old saved plan completed exactly once, existing sets preserved');
 } finally { await br.close(); }
}
main().catch(e=>{console.error(e);process.exit(1)});
