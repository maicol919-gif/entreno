const assert=require('node:assert/strict');
const { join }=require('node:path');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mod=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null; const runtime=mod?.default ?? mod;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Curl de pie polea a dos manos','Bíceps','Polea baja'],['incl','Press banca inclinado mancuernas','Pecho','Mancuernas y banco'],
['machine','Crunch abdominal máquina','Abdomen','Máquina'],['crunch','Crunch','Abdomen','Peso corporal'],
['plank','Plancha frontal','Abdomen','Peso corporal'],['pallof','Pallof press de pie','Abdomen','Polea de pie'],
['dead','Dead Bug','Abdomen','Peso corporal'],['wrist','Flexión de muñeca mancuerna sentado','Antebrazo','Mancuerna']
].map(([id,name,muscle_primary,equipment])=>({id,name,muscle_primary,muscles_secondary:[],equipment,load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:2,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=['push','machine','crunch','dead','wrist'].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:60,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0,mockStart=baseDate;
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
   if(u.pathname.endsWith('/rpc/start_curl37')) {
      const {p_session,p_exercise}=q.postDataJSON();
      const session=db.sessions.find(x=>x.id===p_session);
      assert.equal(p_exercise,'push');
      assert.equal(session.status,'in_progress');
      db.sets=db.sets.filter(x=>x.session_id!==p_session||x.exercise_id!==p_exercise);
      const rows=[3,4,5,6,7,3,4,5,6,7].map((reps,i)=>({id:'set'+(++serial),user_id:authUser.id,session_id:p_session,exercise_id:p_exercise,set_number:i+1,reps,is_warmup:false,load_kg:null,rir:null,done:false}));
      db.sets.push(...rows);session.workout_plan.curl37ExerciseId=p_exercise;
      session.workout_plan.items.find(i=>i.exercise_id===p_exercise).sets=10;
      return respond(200,rows);
   }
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

  await run('3/7 starts only by choice, registers sets and restores clock',async()=>{
    await btn('Preparar entrenamiento').click();
    await btn('120 min').click();
    await btn('Empezar sesión').click();
    const exercise=p.locator('#training-plan button.exrow').filter({hasText:'Curl de pie polea a dos manos'});
    await exercise.click();
    assert.equal(await p.getByRole('button',{name:'Series normales',exact:true}).getAttribute('aria-pressed'),'true');
    await p.getByRole('button',{name:'3/7',exact:true}).click();
    await btn('Iniciar 3/7').click();
    await p.getByRole('status').filter({hasText:'0/10 miniseries'}).waitFor();
    // The test clock advances 15 s instantly, unlike a real rest. Wait for
    // each actual acknowledgement before advancing to the next miniserie.
    // The separate outbox test covers failed writes and reload mid-sync.
    const waitPersisted=async(i,done)=>{
      for(let attempt=0;attempt<200;attempt++){
        const row=db.sets.find(r=>r.exercise_id==='push'&&r.set_number===i);
        if(row?.load_kg===12.5 && (!done||row.done===true)) return;
        await new Promise(resolve=>setTimeout(resolve,25));
      }
      assert.fail('No se confirmó en el servidor ficticio la miniserie '+i+(done?' completada':' con carga'));
    };
    const complete=async(i)=>{
      const load=p.getByRole('textbox',{name:'Carga de la serie '+i,exact:true});
      await load.fill('12,5');
      await load.blur();
      await waitPersisted(i,false);
      await p.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith('entreno.set-outbox.v1:')));
      await p.getByRole('button',{name:'Guardar miniserie '+i,exact:true}).click();
      await p.waitForFunction((i)=>document.body.innerText.includes(i+'/10 miniseries'),i);
      if(i===1) await p.getByRole('status').filter({hasText:/0:1[45]/}).waitFor();
      await waitPersisted(i,true);
      await p.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith('entreno.set-outbox.v1:')));
    };
    await complete(1);
    const rest=await p.getByRole('button',{name:'Guardar miniserie 2',exact:true}).isDisabled();
    assert(rest);
    assert.equal(db.sets.find(r=>r.exercise_id==='push'&&r.set_number===1).load_kg,12.5);
    await p.reload();
    await exercise.click();
    await p.getByRole('status').filter({hasText:/1\/10 miniseries · Descanso/}).waitFor();
    for(let i=2;i<=10;i++){
      await p.clock.fastForward(i===6 ? 151000 : 16000);
      await complete(i);
      if(i===5) await p.getByRole('status').filter({hasText:/2:([23]\d)/}).waitFor();
    }
    // La última miniserie se refleja optimistamente; espera confirmación de persistencia.
    for(let i=0;i<100 && db.sets.filter(r=>r.exercise_id==='push'&&r.done).length<10;i++) await new Promise(resolve=>setTimeout(resolve,25));
    const completed=db.sets.filter(r=>r.exercise_id==='push'&&r.done).sort((a,b)=>a.set_number-b.set_number);
    assert.equal(completed.length,10);
    assert.equal(new Set(completed.map(r=>r.id)).size,10);
    assert.deepEqual(completed.map(r=>r.reps),[3,4,5,6,7,3,4,5,6,7]);
    assert(completed.every(r=>r.load_kg===12.5));
    await p.getByRole('status').filter({hasText:'10/10 miniseries'}).waitFor();
    assert.equal(await p.getByRole('status').filter({hasText:/10\/10 miniseries · Descanso/}).count(),0);
    assert.deepEqual(errors,[]);
  });
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
