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
["new-7", "Ejercicio de prueba sin guía", "Antebrazo"],
["new-6", "Pedaleo sentado con apoyo", "Abdomen"],
["new-5", "Tijeras verticales tumbado", "Abdomen"],
["new-4", "Crunch inverso", "Abdomen"],
["new-2", "Gemelo sentado en máquina de discos (Calf Raise)", "Gemelos"],
["new-0", "Elevaciones de piernas estiradas en silla romana", "Abdomen"],
['legpress','Prensa lineal inclinada de discos (Linear Leg Press)','Cuádriceps',['Glúteos']],
['open-squat','Sentadilla abierta Smith','Cuádriceps',['Glúteos','Isquiotibiales']],
['thrust','Hip thrust Technogym de discos','Glúteos',['Isquiotibiales']],
['hamcurl','Curl femoral sentado','Isquiotibiales'],
['adductor','Encogimiento aductor','Aductores'],
].map(([id,name,muscle_primary,muscles_secondary=[]])=>({id,name,muscle_primary,muscles_secondary,equipment:'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=[...exercises.slice(0,6),exercises.find(x=>x.id==='machine')].map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const activePlan={version:1,variant:'A',items:['legpress','thrust','hamcurl'].map((exercise_id,i)=>({id:'i-active-'+i,day_id:dayId,exercise_id,position:i+1,start_week:1,sets:3,rep_min:8,rep_max:12,rir_target:2})),maxMinutes:null,cardioMinutes:0,cardioOptional:true,restSeconds:120,week:1};
 db.sessions.push({id:'past',date:'2026-12-04',source:'app',day_id:dayId,status:'done',started_at:'2026-12-04T13:00:00Z'},{id:'active',date:day,source:'app',day_id:dayId,status:'in_progress',started_at:baseDate,workout_plan:activePlan});
 let counter=0;
 function addSets(session_id,exercise_id,n,attrs={}){
   for(let i=0;i<n;i++)db.sets.push({id:'s'+(++counter),session_id,exercise_id,set_number:i+1,done:true,is_warmup:false,load_kg:20,reps:12,rir:2,...attrs});
 }
 addSets('past','legpress',3); addSets('past','open-squat',3); addSets('past','thrust',3); addSets('past','hamcurl',3); addSets('past','adductor',2);
 addSets('past','legpress',2,{is_warmup:true}); addSets('past','hamcurl',1,{done:false});
 addSets('active','legpress',1); addSets('active','thrust',1); addSets('active','thrust',1,{is_warmup:true}); addSets('active','hamcurl',1,{done:false});
 Object.assign(exercises.find(e=>e.id==='legpress'),{load_type:'per_side',fixed_note:'resistencia inicial 47 kg'});
 Object.assign(exercises.find(e=>e.id==='push'),{load_type:'per_hand'});
 addSets('past','push',1,{load_kg:12.5}); addSets('past','plank',2,{load_kg:null,reps:50,rir:null});
 db.body_weight=[{date:'2026-12-05',kg:72},{date:'2026-12-01',kg:74},{date:'2026-11-28',kg:76},{date:'2026-10-25',kg:90},{date:'2026-12-06',kg:99}];
 db.cardio_logs=[{id:'one',date:day,kind:'media',machine:'Trotadora',minutes:0.3,protocol:{elapsed_seconds:17}},{id:'future',date:'2026-12-06',kind:'media',minutes:30}];
 const original=JSON.stringify(db);let failedSave=0;
 const writes=[];let serial=0; const mockStart=baseDate;
 const width=Number(process.env.PROGRESS_QA_WIDTH||390);
 const ctx=await br.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k.startsWith('sets.'))return true; // embedded filters applied below
  if(k.startsWith('sessions.'))return !!row.sessions&&compare(row.sessions,k.slice('sessions.'.length),v);
  if(k==='workout_plan->>freeStyle')return v==='not.is.null'?!!row.workout_plan?.freeStyle:true;
  const [op,...rest]=v.split('.'), val=rest.join('.');
  if(op==='eq') return String(row[k])===val;
  if(op==='neq') return String(row[k])!==val;
  if(op==='lt') return row[k]<val;
  if(op==='lte') return row[k]<=val;
  if(op==='gte') return row[k]>=val;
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
   let result=table.map(r=>name==='sessions'?{...r,sets:db.sets.filter(s=>s.session_id===r.id&&[...u.searchParams].filter(([k])=>k.startsWith('sets.')).every(([k,v])=>compare(s,k.slice('sets.'.length),v)))}:selected.includes('sessions!inner')?{...r,sessions:db.sessions.find(s=>s.id===r.session_id)??null}:r)
     .filter(r=>rawFilters.every(([k,v])=>compare(r,k,v)));
   if(selected.includes('sets!inner'))result=result.filter(r=>r.sets.length);
   if(u.searchParams.has('limit'))result=result.slice(0,Number(u.searchParams.get('limit')));
   if(method==='HEAD')return respond(200,undefined,{'content-range':result.length?'0-'+(result.length-1)+'/'+result.length:'*/0'});
   if(method==='POST'){
      if(name==='body_weight'){failedSave++;return respond(503,{message:'Synthetic connection failure'});}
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
 const p=await ctx.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(e.stack??e.message));p.on('request',req=>{if(/youtube|youtu\.be/i.test(req.url()))errors.push('External video request')});
 const button=(name) => p.getByRole('button',{name,exact:true});
 try {
   await p.clock.install({time:new Date(baseDate)});
   await p.goto(process.env.ENTRENO_QA_URL || 'http://127.0.0.1:4179/entreno/');

   await button('Evolución').click();
   const panel=p.locator('.training-overview');await panel.waitFor();
   await panel.getByText('17 s',{exact:true}).waitFor();
   await panel.getByText('72 kg',{exact:true}).waitFor();
   assert.match(await panel.innerText(),/0\/15/,'RIR denominator counts reported completed series only');
   assert.deepEqual(await panel.locator('.overview-day>span').allTextContents(),['0','0','0','0','0','17','0'],'only completed work, not warm-up, unfinished or active sets');
   await p.getByRole('button',{name:'7 días',exact:true}).click();
   await panel.getByText('Cardio · 7 días',{exact:true}).waitFor();await panel.getByText('17 s',{exact:true}).waitFor();
   assert.match(await panel.innerText(),/Cuádriceps/);
   await p.getByRole('button',{name:'14 días',exact:true}).click();
   await panel.getByText('Cardio · 14 días',{exact:true}).waitFor();await panel.getByText('17 s',{exact:true}).waitFor();
   if(process.env.AXE_CORE){await p.addScriptTag({path:process.env.AXE_CORE});const errors=await p.evaluate(async()=>{const result=await axe.run(document.querySelector('.training-overview'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});assert.deepEqual(errors,[],'dashboard accessibility');}
   if(process.env.QA_SHOT_DIR){await p.evaluate(()=>window.scrollTo(0,0)); await p.screenshot({path:process.env.QA_SHOT_DIR+'/'+width+'-overview.png',fullPage:false});}
   const trend=p.locator('.exercise-progress-card');await trend.waitFor();
   const choose=trend.getByRole('combobox',{name:'Ejercicio'});
   await choose.selectOption('legpress');await trend.locator('.progress-chart-insight').getByText('20 kg por lado',{exact:true}).waitFor();
   await choose.selectOption('push');await trend.locator('.progress-chart-insight').getByText('12,5 kg por mano',{exact:true}).waitFor();
   await choose.selectOption('plank');await trend.getByRole('button',{name:'Duración',exact:true}).waitFor();await trend.locator('.progress-chart-insight').getByText('50 s',{exact:true}).waitFor();
   assert.equal(await trend.getByRole('button',{name:'Carga',exact:true}).count(),0);
   const weight=p.locator('section.card').filter({has:p.getByRole('heading',{name:'Peso corporal'})});
   await weight.getByText('73,0 kg',{exact:true}).waitFor();
   const graph=weight.locator('.recorded-chart');const calendarX=await graph.locator('circle').evaluateAll(nodes=>nodes.map(n=>Number(n.getAttribute('cx'))));assert.equal(calendarX.length,4);assert(calendarX[1]-calendarX[0]>calendarX[3]-calendarX[2], 'actual calendar intervals differ');await graph.getByText('Ver valores del gráfico (4)',{exact:true}).click();await graph.getByText('72 kg',{exact:true}).waitFor();await graph.getByText('Ver valores del gráfico (4)',{exact:true}).click();
   if(process.env.QA_SHOT_DIR){await weight.scrollIntoViewIfNeeded();await weight.screenshot({path:process.env.QA_SHOT_DIR+'/'+width+'-PesoGrafico.png'});await trend.scrollIntoViewIfNeeded();await trend.screenshot({path:process.env.QA_SHOT_DIR+'/'+width+'-EjercicioGrafico.png'});}assert.match(await weight.innerText(),/2 registros/);assert.match(await weight.innerText(),/-3,00 kg vs. 7 días anteriores/);
   const input=weight.getByRole('textbox',{name:'Peso corporal de hoy en kg'});await input.fill('-7');await weight.getByRole('button',{name:'Guardar',exact:true}).click();
   await weight.getByRole('alert').filter({hasText:'peso positivo'}).waitFor();assert.equal(failedSave,0);assert.equal(await input.inputValue(),'-7');
   await input.fill('72,5');await weight.getByRole('button',{name:'Guardar',exact:true}).click();await weight.getByRole('alert').filter({hasText:'No se guardó'}).waitFor();assert.equal(await input.inputValue(),'72,5');assert.equal(failedSave,1);
   assert.match(await p.locator('.cardio-kpis').innerText(),/17 s\s+duración total/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert.equal(JSON.stringify(db),original);
   console.log('PASS mobile Progress: correct recorded kg units, timed seconds, sparse-calendar average, rejecting invalid weight, retaining failed input and exact 17s cardio; no actual writes.');
 } catch(e) {console.error(String(e));console.error((await p.locator('body').innerText().catch(()=>'' )).slice(0,5000));throw e}
 finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
