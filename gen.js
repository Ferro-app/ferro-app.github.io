'use strict';
/* ===== Generador d'entrenaments: segons el temps, l'objectiu (músculs o esport) i el material ===== */
// patrons de moviment: per a cada material, candidats (nom anglès de la biblioteca)
const GEN_POOL={
  squat:{gym:['Squat (Barbell)','Goblet Squat','Leg Press (Machine)','Hack Squat (Machine)'],db:['Goblet Squat','Squat (Dumbbell)','Bulgarian Split Squat (Dumbbell)'],bw:['Squat (Bodyweight)','Bulgarian Split Squat','Jump Squat']},
  hinge:{gym:['Romanian Deadlift (Barbell)','Hip Thrust (Barbell)','Deadlift (Barbell)','Romanian Deadlift (Dumbbell)'],db:['Romanian Deadlift (Dumbbell)','Single Leg Romanian Deadlift (Dumbbell)','Hip Thrust (Dumbbell)'],bw:['Glute Bridge','Single Leg Glute Bridge','Hip Thrust']},
  lunge:{gym:['Walking Lunge (Dumbbell)','Bulgarian Split Squat (Dumbbell)','Step Up (Dumbbell)'],db:['Walking Lunge (Dumbbell)','Lunge (Dumbbell)','Step Up (Dumbbell)'],bw:['Lunge','Step Up','Bulgarian Split Squat']},
  hams:{gym:['Lying Leg Curl (Machine)','Seated Leg Curl (Machine)'],db:['Single Leg Romanian Deadlift (Dumbbell)'],bw:['Nordic Hamstrings Curls','Single Leg Glute Bridge']},
  quadiso:{gym:['Leg Extension (Machine)'],db:['Goblet Squat'],bw:['Wall Sit']},
  hpush:{gym:['Bench Press (Barbell)','Chest Press (Machine)','Incline Bench Press (Dumbbell)','Bench Press (Dumbbell)','Floor Press (Dumbbell)','Push Up'],db:['Bench Press (Dumbbell)','Floor Press (Dumbbell)','Incline Bench Press (Dumbbell)'],bw:['Push Up','Incline Push Ups','Decline Push Up']},
  vpush:{gym:['Overhead Press (Dumbbell)','Shoulder Press (Machine Plates)','Landmine Press'],db:['Overhead Press (Dumbbell)','Seated Overhead Press (Dumbbell)','Arnold Press (Dumbbell)'],bw:['Pike Pushup']},
  hpull:{gym:['Seated Cable Row - V Grip (Cable)','Dumbbell Row','Seated Row (Machine)','Chest Supported Incline Row (Dumbbell)'],db:['Dumbbell Row','Bent Over Row (Dumbbell)','Renegade Row (Dumbbell)'],bw:['Inverted Row','Superman']},
  vpull:{gym:['Lat Pulldown (Cable)','Pull Up (Assisted)','Pull Up (Band)'],db:['Pullover (Dumbbell)','Dumbbell Row'],bw:['Pull Up','Chin Up','Negative Pull Up']},
  delts:{gym:['Lateral Raise (Dumbbell)','Face Pull','Reverse Fly (Dumbbell)'],db:['Lateral Raise (Dumbbell)','Reverse Fly (Dumbbell)'],bw:['Band Pullaparts']},
  rotator:{gym:['Band External Rotation','Face Pull'],db:['Band External Rotation'],bw:['Band External Rotation']},
  biceps:{gym:['Bicep Curl (Dumbbell)','Hammer Curl (Dumbbell)','Bicep Curl (Cable)'],db:['Bicep Curl (Dumbbell)','Hammer Curl (Dumbbell)'],bw:['Chin Up']},
  triceps:{gym:['Triceps Rope Pushdown','Triceps Extension (Dumbbell)'],db:['Triceps Extension (Dumbbell)'],bw:['Diamond Push Up','Bench Dip']},
  calves:{gym:['Standing Calf Raise (Machine)','Calf Press on Leg Press'],db:['Standing Calf Raise (Dumbbell)'],bw:['Single Leg Standing Calf Raise','Standing Calf Raise']},
  core:{gym:['Plank','Hanging Knee Raise','Cable Crunch','Dead Bug'],db:['Plank','Dead Bug','Russian Twist (Weighted)'],bw:['Plank','Dead Bug','Side Plank','Hollow Body Hold','Bird Dog']},
  antirot:{gym:['Cable Core Pallof Press','Woodchopper (Cable)','Side Plank'],db:['Russian Twist (Weighted)','Side Plank'],bw:['Side Plank','Bird Dog']},
  hipabd:{gym:['Hip Abduction (Machine)','Lateral Band Walks'],db:['Lateral Band Walks','Clamshell'],bw:['Clamshell','Lateral Band Walks']},
  adduct:{gym:['Copenhagen Plank','Hip Adduction (Machine)'],db:['Copenhagen Plank'],bw:['Copenhagen Plank']},
  plyo:{gym:['Box Jump','Kettlebell Swing','Jump Squat'],db:['Jump Squat','Broad Jump'],bw:['Jump Squat','Broad Jump','Mountain Climber']},
  grip:{gym:['Dead Hang','Wrist Curl (Barbell)'],db:['Farmers Walk'],bw:['Dead Hang']},
  lowback:{gym:['Back Extension (Hyperextension)','Bird Dog'],db:['Bird Dog','Superman'],bw:['Superman','Bird Dog']},
};
const GEN_FOCUS={
  full:{n:'Cos sencer',s:['squat','hpush','hinge','hpull','lunge','vpush','vpull','core','delts','biceps','triceps']},
  upper:{n:'Tren superior',s:['hpush','hpull','vpush','vpull','delts','biceps','triceps','core']},
  lower:{n:'Tren inferior',s:['squat','hinge','lunge','hams','quadiso','calves','core','hipabd']},
  push:{n:'Empènyer',s:['hpush','vpush','hpush','delts','triceps','core']},
  pull:{n:'Estirar',s:['vpull','hpull','hpull','delts','biceps','core']},
  core:{n:'Abdominals i core',s:['core','antirot','core','lowback','antirot','core']},
};
const GEN_SPORT={
  run:{n:'Córrer',s:['lunge','hinge','squat','calves','hipabd','core','plyo','hams']},
  bike:{n:'Bicicleta',s:['squat','hinge','lunge','core','lowback','hams','calves']},
  padel:{n:'Pàdel / tennis',s:['lunge','hpull','rotator','antirot','squat','plyo','calves','delts']},
  swim:{n:'Natació',s:['vpull','hpull','rotator','core','hinge','delts','triceps']},
  climb:{n:'Escalada',s:['vpull','hpull','grip','rotator','core','hpush','delts']},
  foot:{n:'Futbol / bàsquet',s:['squat','hams','lunge','adduct','plyo','core','calves','hipabd']},
  ski:{n:'Esquí / muntanya',s:['squat','lunge','quadiso','hinge','core','plyo','calves']},
};
const GEN_EQ={gym:'🏋️ Gimnàs',home:'🏠 Casa'};
// material de casa: el pes corporal sempre hi és
const GEN_MAT=[['db','Manuelles'],['bar','Barra i discos'],['kb','Kettlebell'],['band','Gomes'],['pull','Barra de dominades'],['bench','Banc'],['susp','TRX']];
const GEN_LVL={nov:'Novell',mid:'Intermedi',exp:'Expert'};
const GEN_INT={low:'Suau',mid:'Moderada',high:'Alta'};
const GEN_CARDIO={no:'Sense cardio',end:'Cardio al final',hiit:'HIIT al final'};
const GEN_HARD=/pistol|nordic|muscle up|dragon|front lever|handstand|clap|snatch|clean|jerk|one arm push|l-sit|planche|kipping/i;
const GEN_COMPOUND=new Set(['squat','hinge','lunge','hpush','vpush','hpull','vpull']);
function genAllowed(e,o){
  if(o.eq==='gym'){const g=typeof gymById==='function'&&gymById(o.gymId||S.settings.gymId);return !g||gymAllows(e,g.eq)}
  const m=new Set(o.mat||[]);const n=(e.en||e.name||'');
  const eqOk={bw:1,none:1,other:1,db:m.has('db'),bar:m.has('bar'),ez:m.has('bar'),plate:m.has('bar'),kb:m.has('kb'),band:m.has('band'),susp:m.has('susp')}[e.equip];
  if(!eqOk)return false;
  if(/pull ?up|chin ?up|hang|muscle up|toes to bar|knee raise|^dips?\b|chest dip|triceps dip/i.test(n)&&!m.has('pull'))return false;
  if(/bench|incline|decline|step up|chest supported|seated|bulgarian|hip thrust/i.test(n)&&!/floor/i.test(n)&&!m.has('bench'))return false;
  return true}
function genWorkout(o,seed=Math.random()){
  let rnd=seed*9301+49297;const R=()=>{rnd=(rnd*9301+49297)%233280;return rnd/233280};
  const plan=o.focus==='sport'?GEN_SPORT[o.sport]||GEN_SPORT.run:GEN_FOCUS[o.focus]||GEN_FOCUS.full;
  const lvl=o.lvl||'mid',int=o.int||'mid',cardio=o.cardio||'no';
  const cMin=cardio==='end'?(o.min>=45?12:8):cardio==='hiit'?5:0;
  const work=Math.max(8,o.min-cMin);
  let nEx=Math.max(2,Math.min(9,Math.round((work-(work>=30?6:3))/7)+(lvl==='exp'?1:0)));
  const sets=lvl==='nov'?(work<=15?2:3):lvl==='exp'&&work>=40?4:(work<=15?2:3);
  // que càpiga en el temps: cada sèrie amb el seu descans són uns 2 minuts
  nEx=Math.max(2,Math.min(nEx,Math.floor(work/(sets*2.1))));
  const sore=o.avoidSore!==false?soreSet():new Set();
  const cnt=usageCount();const used=new Set();const out=[];
  const okEx=id=>{const e=exOf(id);if(!genAllowed(e,o))return false;if(lvl==='nov'&&GEN_HARD.test(e.en||e.name))return false;
    if(sore.size&&soreHit(e).length)return false;if(sore.has('shoulders')&&SHOULDER_RISK.test(e.en||e.name))return false;return true};
  const pickFrom=(slot,free)=>{const P=GEN_POOL[slot];if(!P)return null;
    // per ordre: primer el material preferit; només si no hi ha cap opció vàlida es passa al següent
    const order=o.eq==='gym'?['gym','db','bw']:['db','bw','gym'];let c=[];
    for(const k of order){c=(P[k]||[]).map(en=>tplExId(en)).filter(id=>id&&!used.has(id)&&(free?genAllowed(exOf(id),o):okEx(id)));if(c.length)break}
    if(!c.length)return null;c.sort((a,b)=>((cnt[b]?1.5:0)+R())-((cnt[a]?1.5:0)+R()));return {id:c[0],slot}};
  for(const slot of plan.s){if(out.length>=nEx)break;let r=pickFrom(slot);
    if(!r&&sore.has('shoulders')&&(slot==='vpush'||slot==='delts'))r=pickFrom('rotator',true);   // rehab suau d'espatlla
    if(r){used.add(r.id);out.push(r)}}
  const restF=int==='low'?1.3:int==='high'?.65:1;
  const note=int==='low'?t('Còmode: deixa 3-4 repeticions a la recambra'):int==='high'?t('Intens: acaba a 1-2 repeticions del fallo'):'';
  const mk=({id,slot})=>{const e=exOf(id);const dur=e.type==='dur';const core=['abs','obliques'].includes(e.muscle)||dur;const comp=GEN_COMPOUND.has(slot);
    let [r1,r2]=core?[10,15]:comp?(lvl==='exp'?[6,10]:lvl==='nov'?[10,12]:[8,12]):[10,15];
    if(int==='low'&&!core){r1+=2;r2+=2}
    // els bàsics pesats mantenen el descans; la intensitat només escurça el dels accessoris
    const rest=dur?45:Math.round((comp?(lvl==='exp'?120:90)*Math.max(1,restF):60*restF)/5)*5;
    return {exId:id,notes:note,rest,ss:null,timer:null,sets:Array.from({length:sets},()=>({type:'n',w:null,r:dur?null:r1,r2:dur?null:r2,t:dur?(int==='high'?45:30):null,d:null}))}};
  const ex=out.map(mk);
  // omple el temps que has triat: les sèries curtes (planxes, abdominals) duren molt menys que els 2 minuts estimats.
  // Temps d'una sèrie = treball (o ~3,5 s per repetició) + descans, i ~40 s per canviar d'exercici (Arnau, 19/12: 15 min en sortien 5)
  // mateix càlcul que routineMins (comprovat amb 40 entrenaments reals: error típic 13 %; l'anterior sobreestimava uns 20 min)
  const est=()=>ex.reduce((a,x)=>a+x.sets.length*45+Math.max(0,x.sets.length-1)*x.rest+x.sets.reduce((b,z)=>b+(+z.t||0),0),0);
  const target=work*60*0.95;let guard=0;
  while(est()<target&&guard++<30){let added=false;
    if(ex.length<9)for(const slot of plan.s){const r=pickFrom(slot);if(r){used.add(r.id);out.push(r);ex.push(mk(r));added=true;break}}
    if(!added){const x=ex.filter(x=>x.sets.length<(o.min>=75?5:4)).sort((a,b)=>a.sets.length-b.sets.length)[0];if(!x)break;x.sets.push({...x.sets[0]})}}
  if(o.min>=30){const wu=['Jumping Jacks (Warm Up)',"World's Greatest Stretch"].map(tplExId).filter(Boolean);
    wu.reverse().forEach(id=>{const e=exOf(id);ex.unshift({exId:id,notes:'',rest:0,ss:null,timer:null,sets:[{type:'w',w:null,r:e.type==='dur'?null:5,t:e.type==='dur'?60:null,d:null}]})})}
  if(cardio==='end'){const C=(o.eq==='gym'?['Treadmill','Indoor Cycling','Rowing Machine','Elliptical Trainer','Stair Machine (Steps)']:['Run Interval','Brisk Walk','Jump Rope']).map(tplExId).filter(Boolean)
      .filter(id=>!(sore.size&&soreHit(exOf(id)).length));
    const id=C.length?C[Math.floor(R()*C.length)]:null;
    if(id)ex.push({exId:id,notes:int==='high'?t('Ritme exigent'):int==='low'?t('Ritme suau, que puguis parlar'):'',rest:0,ss:null,timer:null,sets:[{type:'n',w:null,r:null,t:cMin*60,d:null}]})}
  if(cardio==='hiit'){const C=(o.eq==='gym'?['Air Bike','Spinning','Burpee','Mountain Climber']:['Burpee','Mountain Climber','Jumping Jack','Jump Squat']).map(tplExId).filter(Boolean)
      .filter(id=>okEx(id));
    const id=C.length?C[Math.floor(R()*C.length)]:null;const [w,rs]=int==='low'?[20,20]:int==='high'?[30,10]:[20,10];
    if(id)ex.push({exId:id,tmode:'dur',notes:'',rest:0,ss:null,timer:{mode:'int',rounds:8,work:w,rest:rs},sets:Array.from({length:8},()=>({type:'n',w:null,r:null,t:w,d:null}))})}
  return {name:`⚡ ${t(plan.n)} · ${o.min} min`,exercises:ex};
}
function genSheet(){
  const o=Object.assign({min:45,focus:'full',sport:'run',eq:'gym',mat:[],lvl:'mid',int:'mid',cardio:'no',avoidSore:true},S.settings.gen||{});if(o.eq==='bw'){o.eq='home';o.mat=[]}else if(o.eq==='db'){o.eq='home';o.mat=['db']}delete o.shoulder;let seed=Math.random();let W=null;
  const seg=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([k,l])=>`<button data-v="${k}" class="${String(cur)===String(k)?'on':''}">${l}</button>`).join('')}</div>`;
  const L=openSheet({title:'⚡ Genera un entrenament',full:true,body:`<div id="gform"></div><div id="gprev" style="margin-top:14px"></div>
    <div class="col" style="margin-top:12px"><button class="btn pri block" id="ggo">${ic('play')} Comença</button><div class="row"><button class="btn grow" id="gnew">🔀 Un altre</button><button class="btn grow" id="gsave">${ic('list')} Desa com a rutina</button></div></div>`});
  const B=L.body;
  const form=()=>{B.querySelector('#gform').innerHTML=`<div class="field"><label>On entrenes?</label><div class="chips" id="geq" style="flex-wrap:wrap">${Object.entries(GEN_EQ).map(([k,l])=>`<button class="chip ${o.eq===k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${o.eq==='gym'&&gymList().length?`<div class="field"><label>${t('Quin gimnàs?')}</label><div class="chips" id="ggym" style="flex-wrap:wrap">${gymList().map(g=>`<button class="chip ${(o.gymId||S.settings.gymId)===g.id?'on':''}" data-v="${g.id}">🏋️ ${esc(g.name)}</button>`).join('')}</div></div>`:''}
    ${o.eq==='home'?`<div class="field"><label>Quin material tens?</label><div class="chips" id="gmat" style="flex-wrap:wrap">${GEN_MAT.map(([k,l])=>`<button class="chip ${(o.mat||[]).includes(k)?'on':''}" data-v="${k}">${l}</button>`).join('')}</div><div class="tiny dim" style="margin-top:4px">${t('Si no en marques cap, només pes corporal.')}</div></div>`:''}
    <div class="field"><label>Temps que tens</label>${seg('gmin',[[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'60 min']],o.min)}</div>
    <div class="field"><label>Què vols treballar?</label><div class="chips" id="gfoc">${[...Object.entries(GEN_FOCUS).map(([k,v])=>[k,v.n]),['sport','🏅 Per a un esport']].map(([k,l])=>`<button class="chip ${o.focus===k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${o.focus==='sport'?`<div class="field"><label>Quin esport?</label><div class="chips" id="gsp">${Object.entries(GEN_SPORT).map(([k,v])=>`<button class="chip ${o.sport===k?'on':''}" data-v="${k}">${v.n}</button>`).join('')}</div></div>`:''}
    <div class="field"><label>Nivell</label>${seg('glvl',Object.entries(GEN_LVL),o.lvl)}</div>
    <div class="field"><label>Intensitat</label>${seg('gint',Object.entries(GEN_INT),o.int)}</div>
    <div class="field"><label>Cardio</label>${seg('gcar',Object.entries(GEN_CARDIO),o.cardio)}</div>
    ${soreSet().size?`<label class="row" style="gap:10px;margin:4px 0"><input type="checkbox" id="gsore" ${o.avoidSore!==false?'checked':''}> <span class="small">${t('Evita els músculs amb molèsties')}: ${[...soreSet()].map(m=>typeof soreLbl==="function"?soreLbl(m):esc(t(MUSCLES[m]||m))).join(', ')}</span></label>`:''}
    <button class="btn ghost sm" id="gsoreed" style="padding-left:0">🩹 ${soreSet().size?t('Canvia les molèsties'):t('Tens molèsties? Marca-les')}</button>`};
  const draw=()=>{if(!W.exercises.some(x=>x.sets.some(z=>z.type!=='w'))){B.querySelector('#gprev').innerHTML=`<div class="card small muted">${t('No hi ha prou exercicis amb aquest material i aquestes molèsties. Afegeix material o canvia què vols treballar.')}</div>`;return}
    B.querySelector('#gprev').innerHTML=`<div class="card"><b>${esc(W.name)}</b>${W.exercises.map((x,i)=>{const e=exOf(x.exId);const s=x.sets[0];
      return `<div class="row" style="margin-top:8px">${avatar(e)}<div class="grow"><div class="small"><b>${esc(e.name)}</b></div><div class="tiny muted">${x.sets.length} × ${s.t?fDur(s.t):s.r2?s.r+'-'+s.r2:s.r||''}${s.type==='w'?' · '+t('escalfament'):''}</div></div>${s.type==='w'?'':`<button class="ibtn" data-swap="${i}" aria-label="${t('Canvia aquest exercici')}">🔀</button>`}</div>`}).join('')}</div>`};
  const prev=()=>{W=genWorkout(o,seed);draw();save()};
  // canvia només un exercici per un altre del mateix múscul i material permès
  B.addEventListener('click',e=>{const b=e.target.closest('[data-swap]');if(!b||!W)return;const i=+b.dataset.swap,x=W.exercises[i],cur=exOf(x.exId);const used=new Set(W.exercises.map(y=>y.exId));
    const sore=o.avoidSore!==false?soreSet():new Set();
    const c=[...S.ex.values()].filter(e2=>!e2.hidden&&e2.muscle===cur.muscle&&e2.type===cur.type&&!used.has(e2.id)&&genAllowed(e2,o)&&!(sore.size&&soreHit(e2).length));
    if(!c.length){toast(t('No hi ha cap alternativa amb aquest material'));return}const cnt=usageCount();c.sort((a,b2)=>((cnt[b2.id]?1:0)+Math.random())-((cnt[a.id]?1:0)+Math.random()));
    x.exId=c[0].id;draw()});
  const save=()=>{S.settings.gen={...o};saveSettings()};
  B.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const p=b.parentElement.id;const v=b.dataset.v;
    if(p==='gmin')o.min=+v;else if(p==='gfoc')o.focus=v;else if(p==='gsp')o.sport=v;else if(p==='geq')o.eq=v;else if(p==='glvl')o.lvl=v;else if(p==='gint')o.int=v;else if(p==='gcar')o.cardio=v;else if(p==='ggym')o.gymId=v;
    else if(p==='gmat'){const m=new Set(o.mat||[]);m.has(v)?m.delete(v):m.add(v);o.mat=[...m]}else return;seed=Math.random();form();prev()});
  B.addEventListener('change',e=>{if(e.target.id==='gsore'){o.avoidSore=e.target.checked;prev()}});
  B.addEventListener('click',e=>{if(e.target.closest('#gsoreed'))soreSheet(()=>{seed=Math.random();form();prev()})});
  B.querySelector('#gnew').onclick=()=>{seed=Math.random();prev()};
  const noEx=()=>{if(W&&W.exercises.some(x=>x.sets.some(z=>z.type!=='w')))return false;toast(t('No hi ha prou exercicis amb aquest material i aquestes molèsties. Afegeix material o canvia què vols treballar.'));return true};
  B.querySelector('#ggo').onclick=()=>{if(noEx())return;save();closeSheet(L);startWorkout({kind:'routine',gym:o.eq==='gym'?(o.gymId||S.settings.gymId||null):null,r:{id:null,name:W.name,exercises:clone(W.exercises)}})};
  B.querySelector('#gsave').onclick=async()=>{if(noEx())return;save();const r={id:'r_'+uid(),name:W.name.replace(/^⚡ /,''),folderId:null,order:S.routines.length,notes:'',exercises:clone(W.exercises)};S.routines.push(r);await DB.put('routines',r);toast('Rutina desada ✓');render(true)};
  form();prev();
}
