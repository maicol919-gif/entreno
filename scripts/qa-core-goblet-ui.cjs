const assert=require('node:assert/strict');
const { join }=require('node:path');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mod=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null; const runtime=mod?.default ?? mod;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Sentadilla Smith','Cuádriceps','Smith'],['bench-squat','Sentadilla a banco con mancuerna','Cuádriceps','Mancuerna y banco'],['press','Prensa de piernas','Cuádriceps','Máquina'],['ext','Extensión de cuádriceps','Cuádriceps','Máquina'],['calf','Elevación gemelo máquina','Gemelos','Máquina'],['incl','Press banca inclinado mancuernas','Pecho','Mancuernas y banco'],
['machine','Crunch abdominal máquina','Abdomen','Máquina'],['crunch','Crunch','Abdomen','Peso corporal'],
['plank','Plancha frontal','Abdomen','Peso corporal'],['pallof','Pallof press de pie','Abdomen','Polea de pie'],
['dead','Dead Bug','Abdomen','Peso corporal'],['wrist','Crunch en polea con cuerda','Abdomen','Polea baja']
].map(([id,name,muscle_primary,equipment])=>({id,name,muscle_primary,muscles_secondary:[],equipment,load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const optionalNames=['Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Extensión de muñeca con barra Z','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado'];
exercises.push(...optionalNames.map((name,i)=>({...exercises[0],id:'optional-'+i,name,muscle_primary:i<9?'Antebrazo':'Abdomen'})));
const days=[{id:dayId,weekday:1,name:'Pierna A',calendar_weekday:6,is_active:true}];
const items=['push','press','ext','calf','machine','crunch','dead'].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:60,week_offset:0}],sessions:[{id:'prev',date:'2026-12-03',day_id:'older-day',soreness:0,source:'app',status:'done',started_at:'2026-12-03T13:00:00Z',ended_at:'2026-12-03T14:00:00Z',workout_plan:null}],sets:[{id:'past',exercise_id:'machine',session_id:'prev',done:true,is_warmup:false}],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0,mockStart=baseDate;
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
      if (name==='exercises') {
        assert.equal(u.searchParams.get('on_conflict'),'user_id,name');
        assert.match(q.headers().prefer??'',/resolution=ignore-duplicates/);
        if(table.some(ex=>ex.name===rows[0].name)) return respond(201,[]);
      }
      result=rows.map(x=>name==='sessions'?{id:'s'+(++serial),source:'app',day_id:null,status:'in_progress',started_at:mockStart,ended_at:null,...x}:name==='sets'?{id:'set'+(++serial),done:false,rir:null,is_warmup:false,...x}:{id:'row'+(++serial),...(name==='exercises'?{available:true,bar_kg:0,rest_seconds:null}:{}),...x});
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


  await run('Existing catalog: add goblet, keep abdomen out of leg training unless explicitly selected',async()=>{
    await btn('Preparar entrenamiento').click();
    await btn('120 min').click();
    const abdomen=p.getByLabel('Añadir abdomen opcional al final');
    assert.equal(await abdomen.isChecked(),false);
    await btn('Empezar sesión').click();
    const rows=p.locator('#training-plan button.exrow');
    await rows.filter({hasText:'Sentadilla Smith'}).waitFor();
    assert(db.sessions.find(r=>r.status==='in_progress').workout_plan.items.every(item=>db.exercises.find(ex=>ex.id===item.exercise_id).muscle_primary!=='Abdomen'));
    assert.equal(await rows.filter({hasText:/Crunch|Plancha|Pallof|Dead Bug/}).count(),0);
    assert.equal(writes.filter(([table,command])=>table==='exercises'&&command==='POST').length,1);
    await rows.filter({hasText:'Sentadilla Smith'}).click();
    await p.getByRole('button',{name:'Cambiar ejercicio',exact:true}).click();
    const gobletGuide=p.getByRole('button',{name:'Guía de Sentadilla goblet sin banco',exact:true});
    if(await gobletGuide.count()===0) await p.getByText('Más variantes de este movimiento',{exact:true}).click();
    await gobletGuide.click();
    await txt('Sostén una mancuerna junto al pecho. Sin banco').waitFor();
    const video=p.getByRole('dialog').locator('video');
    await video.waitFor();
    assert.match(await video.getAttribute('src'),/exercise-guides\/sentadilla-goblet[^/]*\.mp4$/);
    assert.equal(await p.getByRole('dialog').locator('iframe').count(),0);
    await shot('goblet-guide-mobile');
    await p.getByRole('button',{name:'Sentadilla goblet sin banco Una mancuerna',exact:true}).click();
    await btn('Usar Sentadilla goblet sin banco').click();
    await rows.filter({hasText:'Sentadilla goblet sin banco'}).waitFor();
    assert.equal(db.routine_items[0].exercise_id,'push');
    assert.equal(db.sets.find(set=>set.id==='past').exercise_id,'machine');
    assert.deepEqual(errors,[]);
  });
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
