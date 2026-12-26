const assert=require('node:assert/strict');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const runtimeModule=process.env.QA_CHROMIUM_MODULE ? require(process.env.QA_CHROMIUM_MODULE) : null;
const runtime=runtimeModule?.default ?? runtimeModule;
const day='2026-12-05';
const dayId='d1', baseDate='2026-12-05T13:00:00Z';
const exercises=[
['push','Extensión unilateral de cuádriceps','Cuádriceps'],['incl','Press banca inclinado mancuernas','Pecho'],
['press','Press militar mancuernas','Hombros'],['lateral','Elevación lateral polea baja','Hombros'],
['rear','Elevación posterior sentado','Hombros'],['tri','Curl martillo','Bíceps'],
['wrist','Flexión de muñeca mancuerna sentado','Antebrazo'],['apertura','Apertura con mancuernas','Pecho'],['trap','Encogimiento de hombros mancuernas','Trapecio'],
['elevy','Elevación en Y con mancuernas','Trapecio'],['pull','Pullover con mancuerna','Pecho'],
['pressc','Press cerrado con mancuernas','Tríceps'],['rot','Rotación externa en polea','Hombros'],
['machine','Crunch abdominal máquina','Abdomen'],['crunch','Crunch','Abdomen'],
['plank','Plancha frontal','Abdomen'],['pallof','Pallof press de pie','Abdomen'],['dead','Dead Bug','Abdomen'],
['goblet','Sentadilla goblet sin banco','Cuádriceps'],
].map(([id,name,muscle_primary])=>({id,name,muscle_primary,muscles_secondary:[],equipment:id==='plank' ? 'Peso corporal' : id==='tri' ? 'Mancuernas' : 'Mancuernas y banco',load_type:'total',bar_kg:0,min_increment_kg:2.5,rep_min:8,rep_max:12,rest_seconds:null,fixed_note:null,available:true}));
// Mirror the account's existing optional catalog so this test isolates cardio writes.
const optionalNames=['Rotación de antebrazo con mancuerna a una mano','Curl inverso con barra Z','Curl de muñeca neutro con mancuernas','Extensión de muñeca con barra Z','Flexión de muñeca con barra Z','Flexión de muñeca con barra en polea de pie','Extensión de muñeca con barra en polea de pie','Rotación de antebrazo con barra en polea baja','Flexión de muñeca con barra detrás del cuerpo en polea baja','Plancha lateral','Giro ruso con kettlebell','Rueda abdominal','Elevaciones de piernas colgado'];
exercises.push(...optionalNames.map((name,i)=>({...exercises[0],id:'optional-'+i,name,muscle_primary:i<9?'Antebrazo':'Abdomen'})));
const days=[{id:dayId,weekday:3,name:'Pecho, hombros y tríceps',calendar_weekday:6,is_active:true}];
const items=exercises.slice(0,6).map((ex,i)=>({id:'i'+i,day_id:dayId,exercise_id:ex.id,position:i+1,start_week:1,sets:2,rep_min:8,rep_max:12,rir_target:2}));
const authUser={id:'11111111-1111-4111-8111-111111111111',email:'qa@example.invalid',aud:'authenticated',user_metadata:{},app_metadata:{},created_at:baseDate};
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:authUser.id,exp:2070000000})).toString('base64url')+'.dummy';
async function main(){
 const br=await chromium.launch(runtime ? {executablePath:await runtime.executablePath(),args:runtime.args,headless:true} : {headless:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const db={exercises,routine_days:days,routine_items:items,settings:[{mesocycle_start:day,rest_seconds:120,week_offset:0}],sessions:[],sets:[],cardio_logs:[],session_exercise_notes:[]};
 const writes=[];let serial=0; const mockStart=baseDate;
 const draft={id:'open',date:day,user_id:authUser.id,status:'in_progress',source:'app',started_at:baseDate,workout_plan:null};
 const owner=authUser.id;
 db.sessions.push({id:'s1',date:day,user_id:owner,status:'done',source:'app',started_at:baseDate,workout_plan:{countsForCycle:true}}, {...draft,id:'s2',status:'done',started_at:'2026-12-05T06:00:00Z'},draft,{...draft,id:'foreign',user_id:'not-owner',status:'done'});
 db.cardio_logs.push({id:'c1',user_id:owner,session_id:'s1',date:'2026-12-04',kind:'intervalos',machine:'Trotadora',minutes:15,protocol:{elapsed_seconds:900,save_id:'c1'},rpe:8,avg_hr:151,distance_km:2,speech_test:'dos',note:'Nota de prueba', discomfort:false}, {id:'c2',user_id:owner,session_id:'s2',date:day,kind:'liss',machine:'Bicicleta',minutes:20,protocol:null}, {id:'c3',user_id:owner,session_id:'open',date:day,kind:'media',machine:'Elíptica',minutes:30}, {id:'c4',user_id:'not-owner',session_id:'foreign',date:day,kind:'liss',machine:'Remo',minutes:6});
 db.sets.push({id:'force1',session_id:'s1',exercise_id:'pull',done:true,set_number:1, reps:12, load_kg:35});
 Object.assign(db.cardio_logs[0],{kind:'media',minutes:20,protocol:{type:'protocolo_personalizado',title:'Caminata inclinada · 20 min',elapsed_seconds:1200,steps:[{label:'Plan anterior'}],save_id:'c1'}});
 const snapshot=structuredClone({sessions:db.sessions,sets:db.sets,cardio:db.cardio_logs});
 let rejectDuplicate=false;
 const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'Europe/Madrid',serviceWorkers:'block'});
 await ctx.addInitScript(({jwt,user})=>{localStorage.setItem('sb-entreno-qa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'mock-refresh',expires_at:2070000000,token_type:'bearer',user}));localStorage.setItem('entreno.sound.enabled','false');},{jwt,user:authUser});
 function compare(row,k,v){
  // One-account synthetic fixtures: omitted legacy owner fields belong to the mock account only.
  if(k==='user_id' && row.user_id===undefined)return v==='eq.'+authUser.id;
  if(k.startsWith('sessions.'))return !!row.sessions && compare(row.sessions,k.split('.')[1],v);
  if(k==='sets.done')return (row.sets??[]).some(z=>z.done===true);
  if(k==='workout_plan->>freeStyle')return v==='not.is.null'?!!row.workout_plan?.freeStyle:true;
  const [op,...rest]=v.split('.'), val=rest.join('.');
  if(op==='eq'&&k==='protocol') return JSON.stringify(row[k])===val;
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
      const data=q.postDataJSON();writes.push([name,method,data,rawFilters]); const ids=result.map(x=>x.id);
      if (rejectDuplicate) return respond(409,{code:'23505',message:'Duplicate'});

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
   await button('Historial').click();
   const panel=p.locator('.history-cardio');
   await panel.locator('summary').click();
   await panel.getByText('Caminata inclinada · 20 min · 20 min',{exact:true}).waitFor();
   const target=panel.locator('.history-cardio-session').filter({hasText:'14:00'});
   assert.equal(await panel.locator('.history-cardio-session').filter({hasText:'07:00'}).getByRole('button',{name:'Añadir tramos de cinta'}).count(),0);
   await target.getByRole('button',{name:'Añadir tramos de cinta'}).click();
   const editor=target.getByRole('region',{name:'Añadir tramos de cinta'});
   await editor.getByLabel('Tramos realizados').fill('0-19; 4; 4');
   await editor.getByRole('alert').getByText(/duración ya guardada: 20:00/).waitFor();
   assert.equal(await editor.getByRole('button',{name:'Guardar cambios'}).isEnabled(),false);
   await editor.getByLabel('Tramos realizados').fill('0-1; ?; ?\n1-19; 4; 4\n19-20; 3,5; 0');
   await editor.getByLabel('Tramos realizados').blur();
   await editor.getByRole('status').getByText('Duración real: 20:00').waitFor();
   assert.deepEqual(writes,[]);
   await editor.getByRole('button',{name:'Cancelar'}).click();
   assert.equal(await editor.count(),0);
   await target.getByRole('button',{name:'Añadir tramos de cinta'}).click();
   await editor.getByLabel('Tramos realizados').fill('0-1; ?; ?\n1-19; 4; 4\n19-20; 3,5; 0');
   await editor.getByLabel('Tramos realizados').blur();
   db.sessions[0].status = 'in_progress';
   await editor.getByRole('button',{name:'Guardar cambios'}).click();
   await editor.getByRole('alert').getByText(/ya no aparece como completada/).waitFor();
   assert.deepEqual(writes,[]);
   db.sessions[0].status = 'done';
   await editor.getByRole('button',{name:'Guardar cambios'}).click();
   await panel.getByRole('status').getByText('Tramos de cinta corregidos.').waitFor();
   const measured=[
     {start_seconds:0,end_seconds:60,speed_kmh:null,incline_pct:null},
     {start_seconds:60,end_seconds:1140,speed_kmh:4,incline_pct:4},
     {start_seconds:1140,end_seconds:1200,speed_kmh:3.5,incline_pct:0},
   ];
   assert.deepEqual(writes,[['cardio_logs','PATCH',{protocol:{...snapshot.cardio[0].protocol,actual_steps:measured}},
     [['id','eq.c1'],['session_id','eq.s1'],['user_id','eq.'+owner],['date','eq.2026-12-04'],['minutes','eq.20'],['kind','eq.media'],['machine','eq.Trotadora'],['protocol','eq.'+JSON.stringify(snapshot.cardio[0].protocol)]]]]);
   assert.deepEqual(db.sessions,snapshot.sessions);
   assert.deepEqual(db.sets,snapshot.sets);
   assert.deepEqual(db.cardio_logs.slice(1),snapshot.cardio.slice(1));
   assert.deepEqual(db.cardio_logs[0],{...snapshot.cardio[0],protocol:{...snapshot.cardio[0].protocol,actual_steps:measured}});
   await p.reload();
   await button('Evolución').click();
   await button('Historial').click();
   await panel.locator('summary').first().click();
   const restored=panel.locator('.history-cardio-session').filter({hasText:'14:00'});
   await restored.getByText('Ver tramos de cinta',{exact:true}).click();
   await restored.getByText(/Velocidad no anotada.*Inclinación no anotada/).waitFor();
   await restored.getByText(/19:00–20:00.*3,5 km/).waitFor();
   assert.equal(await restored.getByRole('button',{name:'Editar tramos de cinta'}).count(),1);
   assert.deepEqual(errors,[]);
   console.log('PASS mobile: add only actual steps, reject changed duration and open sessions, preserve all original data and check persistence');
 } finally {await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
