const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const isB=process.argv.includes('B');
const exercises=[
['press','Prensa de piernas','Cuádriceps'],['squat','Sentadilla Smith','Cuádriceps'],['ext','Extensión de cuádriceps','Cuádriceps'],
['calf','Elevación gemelo máquina','Gemelos'],['bulgarian','Sentadilla búlgara','Cuádriceps'],
['curl','Curl femoral sentado','Isquiotibiales'],['hip','Hip thrust','Glúteos'],['adduct','Encogimiento aductor','Aductores'],
['abduct','Abductor máquina','Abductores'],['romanian','Peso muerto rumano barra','Isquiotibiales'],
['machine','Crunch abdominal máquina','Abdomen'],['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['dead','Dead Bug','Abdomen'],
['goblet','Sentadilla goblet sin banco','Cuádriceps'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Máquina',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:isB?4:1,name:isB?'Pierna B':'Pierna A',calendar_weekday:6,is_active:true}];
const items=(isB?['curl','hip','adduct','abduct','calf','romanian','plank']:['press','squat','ext','calf','bulgarian','plank']).map((id,i)=>({id:'i'+i,day_id:dayId,exercise_id:id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0, failSoreness=false, failReopen=false; const mockStart=baseDate;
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
      const data=q.postDataJSON();if(name==='sessions'&&((failSoreness&&data.soreness!=null)||(failReopen&&data.status==='in_progress')))return respond(503,{message:'QA temporary failure'});writes.push([name,method,data]); const ids=result.map(x=>x.id);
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
   await button('120 min').click();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.waitFor();
   const active=db.sessions.find(row=>row.status==='in_progress');
   assert(active?.workout_plan);
   const items=active.workout_plan.items;
   assert.equal(items.reduce((sum,row)=>sum+row.sets,0),12,JSON.stringify(items));
   assert.equal(items.find(row=>row.exercise_id==='calf')?.sets,isB?2:3);
   assert(!items.some(row=>['plank','machine','pallof','bulgarian','romanian'].includes(row.exercise_id)));
   assert.equal(active.workout_plan.variant,'A');
   const expected=isB?['curl','hip','adduct','abduct','calf']:['press','squat','ext','calf'];
   assert.deepEqual(items.map(row=>row.exercise_id).sort(),expected.sort());
   const frozen=JSON.stringify(active.workout_plan);
   await p.reload();
   await plan.waitFor();
   assert.equal(JSON.stringify(active.workout_plan),frozen);
   if(!isB){
     // Synthetic closed session + previous unanswered soreness; a rejected
     // write must leave the visible question/summary intact, then retry once.
     active.status='done';active.ended_at='2026-12-05T14:00:00Z';
     db.sessions.push({id:'sore-history',date:'2026-12-04',day_id:dayId,source:'app',status:'done',started_at:'2026-12-04T13:00:00Z',ended_at:'2026-12-04T14:00:00Z',soreness:null});
     db.sets.push({id:'qa-soreness-set',session_id:'sore-history',exercise_id:'press',done:true,is_warmup:false,reps:10,load_kg:50,rir:2},{id:'qa-closed-set',session_id:active.id,exercise_id:'press',done:true,is_warmup:false,reps:10,load_kg:50,rir:2});
     await p.reload();const reopen=button('Reabrir entrenamiento');await reopen.waitFor();
     const soreness=p.getByRole('button',{name:/^Leves/});await soreness.waitFor();
     failSoreness=true;await soreness.click();await p.getByRole('alert').filter({hasText:'No se pudo guardar tu respuesta'}).waitFor();assert.equal(db.sessions.find(r=>r.id==='sore-history').soreness,null);assert(await soreness.isVisible());
     failSoreness=false;await soreness.click();await soreness.waitFor({state:'hidden'});assert.equal(db.sessions.find(r=>r.id==='sore-history').soreness,2);
     failReopen=true;await reopen.click();await p.getByRole('alert').filter({hasText:'No se pudo confirmar la reapertura'}).waitFor();assert.equal(active.status,'done');assert(await reopen.isVisible());
     failReopen=false;await reopen.click();await plan.waitFor();assert.equal(active.status,'in_progress');
     console.log('PASS: failed soreness/reopen writes preserve UI and mock data; retry confirmed');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS mobile leg '+(isB?'B':'A')+': 12 sets, calf count correct, no core/filler, snapshot preserved after reload');
 } finally { await br.close(); }
}
main().catch(e=>{console.error(e);process.exit(1)});
