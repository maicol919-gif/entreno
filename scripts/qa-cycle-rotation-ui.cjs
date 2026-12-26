const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const reset=process.argv.includes('reset');
const exercises=[
['push','Press plano con mancuernas','Pecho'],['pressMachine','Press de pecho máquina horizontal','Pecho'],['incl','Press banca inclinado mancuernas','Pecho'],
['row','Remo Hammer máquina','Espalda'],['machine','Crunch abdominal máquina','Abdomen'],['cable','Crunch en polea con cuerda','Abdomen'],
['raise','Elevaciones de piernas colgado','Abdomen'],['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['side','Plancha lateral','Abdomen'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Banco y mancuernas',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[1,2,3,4,5].map((n,i)=>({id:i===4?dayId:'history-'+n,weekday:n,name:'Rutina '+n,calendar_weekday:i===4?6:i+1,is_active:true}));
const items=['push','cable','pallof'].map((id,i)=>({id:'i'+i,day_id:dayId,exercise_id:id,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const completed=[['history-1',['push','push','machine']],['history-2',['row']],['history-2',['pressMachine','cable']],['history-3',['row']],['history-4',['push','machine']],...(reset?[[dayId,['row']]]:[])];
 for(const [i,[day_id,ids]] of completed.entries()){
   const date='2026-11-'+String(i+20),id='past-'+i;
   db.sessions.push({id,date,day_id,status:'done',source:'app',started_at:date+'T12:00:00Z',ended_at:date+'T13:00:00Z',workout_plan:i===4?{version:1,items:[],exerciseSwaps:[{from:'cable',to:'machine'}]}:null});
   for(const [j,exercise_id] of ids.entries())db.sets.push({id:id+'-'+j,session_id:id,exercise_id,done:true,is_warmup:false,set_number:j+1,reps:9,rir:2,load_kg:15});
 }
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
  if(op==='lte') return row[k]<=val;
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
   if(reset){
     await button('Elegir otra rutina').click();
     await p.getByRole('button',{name:/Rutina 5/}).last().click();
   }
   await button('Preparar entrenamiento').click();
   // Core is now opt-in; explicitly request it for this rotation regression.
   await p.getByLabel('Añadir abdomen opcional al final').check();
   await button('Empezar sesión').click();
   const plan=p.locator('#training-plan');
   await plan.waitFor();
   const active=db.sessions.find(r=>r.status==='in_progress');
   assert(active&&active.workout_plan);
   const ids=active.workout_plan.items.map(item=>item.exercise_id);
   assert.equal(ids.includes('pallof'),false);
   if(reset){
      assert(ids.includes('machine'),JSON.stringify(ids));
      assert(!ids.includes('cable'),JSON.stringify(ids));
   }else{
      assert(!ids.includes('push')&&!ids.includes('pressMachine')&&!ids.includes('machine')&&!ids.includes('cable'),JSON.stringify(ids));
      assert(ids.includes('incl')&&ids.includes('raise'),JSON.stringify(ids));
      await button('+ Añadir ejercicio / abdomen opcional').tap();
      const dlg=p.getByRole('dialog',{name:'Añadir ejercicio'});
      await dlg.getByRole('searchbox').fill('crunch máquina');
      assert.equal(await dlg.getByRole('option',{name:'Crunch abdominal máquina',exact:true}).count(),1);
   }
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({cycleReset:reset,ids,pallofExcluded:true,machineManualAvailable:!reset}));
 } catch(e) {console.log((await p.locator('body').innerText()).slice(0,4000));throw e} finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
