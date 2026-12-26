const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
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
['bench-core','Rodilla al codo en banco','Abdomen'],
['preacher','Curl predicador a un brazo con mancuerna','Bíceps'],
['decline','Crunch en banco declinado con pies sujetos','Abdomen'],
['hammer','Curl martillo','Bíceps'],
['seed-0','Rotación de antebrazo con mancuerna a una mano','Antebrazo'],
['seed-1','Curl inverso con barra Z','Antebrazo'],
['seed-2','Curl de muñeca neutro con mancuernas','Antebrazo'],
['seed-3','Extensión de muñeca con barra Z','Antebrazo'],
['seed-4','Flexión de muñeca con barra Z','Antebrazo'],
['seed-5','Flexión de muñeca con barra en polea de pie','Antebrazo'],
['seed-6','Extensión de muñeca con barra en polea de pie','Antebrazo'],
['seed-7','Rotación de antebrazo con barra en polea baja','Antebrazo'],
['seed-8','Flexión de muñeca con barra detrás del cuerpo en polea baja','Antebrazo'],
['seed-9','Plancha lateral','Abdomen'],
['seed-10','Giro ruso con kettlebell','Abdomen'],
['seed-11','Rueda abdominal','Abdomen'],
['seed-12','Elevaciones de piernas colgado','Abdomen'],
['assisted-dip','Fondos libres','Pecho'],['adduction','Encogimiento aductor','Aductores'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
Object.assign(exercises.find(e=>e.id==='assisted-dip'),{equipment:'Fondos asistidos',load_type:'assistance'});
Object.assign(exercises.find(e=>e.id==='adduction'),{equipment:'Máquina'});
Object.assign(exercises.find(e=>e.id==='seed-7'),{equipment:'Polea con barra'});
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=[...exercises.slice(0,6),exercises.find(x=>x.id==='machine')].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 // Existing history keyed only by legacy IDs; all values are synthetic.
 db.sessions.push({id:'historic',date:'2026-12-01',day_id:dayId,status:'done',source:'app',started_at:'2026-12-01T14:00:00Z',ended_at:'2026-12-01T15:00:00Z'});
 for(const [exercise_id,load_kg,reps] of [['assisted-dip',20,10],['adduction',70,12],['seed-7',5,15]]) db.sets.push({id:'history-'+exercise_id,session_id:'historic',exercise_id,load_kg,reps,rir:2,set_number:1,done:true,is_warmup:false});
 const original=JSON.stringify(db);
 const writes=[];let serial=0; const mockStart=baseDate;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k==='sessions.status')return String(row.sessions?.status)===v.replace(/^eq\./,'');
  if(k==='sessions.source')return String(row.sessions?.source)!==v.replace(/^neq\./,'');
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
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');
   await button('Evolución').click();
   await button('Ejercicios').click();
   const search=p.getByRole('textbox',{name:'Buscar ejercicio'});
   // Both old and corrected names resolve one card and the same guide; a
   // cosmetic correction cannot silently select a different exercise.
   for(const [old,label,video] of [
      ['Fondos libres','Fondos asistidos','fondos-asistidos-maquina-v2.mp4'],
      ['Encogimiento aductor','Aducción en máquina','aduccion-maquina-almohadillas-internas-v3.mp4'],
      ['Rotación de antebrazo con barra en polea baja','Giro de barra con dedos y muñecas','giro-barra-polea-baja-v1.mp4'],
   ]) {
      for(const q of [old,label]){
        await search.fill(q);
        const card=p.locator('.exercise-library-card');
        assert.equal(await card.count(),1,q);
        assert.equal(await card.locator('.exercise-library-heading strong').innerText(),label);
        const heading=card.locator('.exercise-library-heading');
        if(await heading.getAttribute('aria-expanded')==='false') await heading.click();
        await card.locator('video[src$="'+video+'"]').waitFor();
        assert.equal(await card.getByRole('heading',{name:'Ejecución paso a paso'}).count(),1);
      }
   }
   await search.fill('Rotación de antebrazo con barra en polea baja');
   assert.equal(await p.locator('.exercise-library-card').count(),1);
   const card=p.locator('.exercise-library-card');
   if(await card.locator('.exercise-library-heading').getAttribute('aria-expanded')==='false')await card.locator('.exercise-library-heading').click();
   const el=card.locator('video[src$="giro-barra-polea-baja-v1.mp4"]');
   await el.waitFor();
   assert.equal(await el.getAttribute('width'),'576');
   assert.equal(await el.getAttribute('height'),'824');
   assert(/palmas.*arriba/i.test(await card.innerText()));
   await verifyLoop(el);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false);
   const response=await p.request.get(new URL('exercise-guides/giro-barra-polea-baja-v1.mp4',await p.url()).href);
   assert.equal(response.status(),200);
   await button('Historial').click();
   for(const [label,old,load,reps] of [['Fondos asistidos','Fondos libres','20 kg de ayuda',10],['Aducción en máquina','Encogimiento aductor','70 kg',12],['Giro de barra con dedos y muñecas','Rotación de antebrazo con barra en polea baja','5 kg',15]]) {
      await p.locator('button.exrow').filter({has:p.locator('strong').filter({hasText:new RegExp('^'+label+'$')})}).click();
      await p.getByRole('heading',{name:label,exact:true}).waitFor();
      assert.equal(await p.getByText('Antes: '+old+'. Mismo ejercicio y registros.',{exact:true}).count(),1);
      const last=p.locator('section.card').filter({has:p.getByRole('heading',{name:'Última vez',exact:true})});
      await last.waitFor();
      assert((await last.innerText()).includes(load),label+' '+await last.innerText());
      assert((await last.innerText()).includes(String(reps)),label);
      if(label==='Fondos asistidos') await p.getByText('Menor asistencia registrada',{exact:true}).waitFor();
      await button('← Historial').click();
   }
   assert.equal(JSON.stringify(db),original);
   assert.deepEqual(writes,[]);
   assert.deepEqual(errors,[]);
   console.log('PASS: corrected names, legacy and new searches, exact 3D guides, historical values/assistance unchanged, mobile loop, no database writes');
 } finally {await br.close()}
}
async function verifyLoop(video){
 const result=await video.evaluate(async el=>{
   await el.play();
   const allFlags=el.loop && el.muted && el.playsInline && el.controls;
   el.currentTime=Math.max(0,el.duration-.1);
   const started=Date.now();
   while(el.currentTime>1 && Date.now()-started<3500) await new Promise(r=>setTimeout(r,30));
   const wrapped=el.currentTime<1 && !el.ended;
   el.pause();
   return {allFlags,wrapped,videoWidth:el.videoWidth,videoHeight:el.videoHeight,duration:el.duration};
 });
 assert(result.allFlags && result.wrapped && result.videoWidth>0 && result.videoHeight>0 && result.duration>1,JSON.stringify(result));
}
main().catch(e=>{console.error(e);process.exitCode=1});
