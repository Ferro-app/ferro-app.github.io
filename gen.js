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
const GEN_EQ={gym:'🏋️ Gimnàs',bw:'🏠 Casa (pes corporal)',db:'🏠 Casa amb manuelles'};
function genWorkout(o,seed=Math.random()){
  let rnd=seed*9301+49297;const R=()=>{rnd=(rnd*9301+49297)%233280;return rnd/233280};
  const plan=o.focus==='sport'?GEN_SPORT[o.sport]||GEN_SPORT.run:GEN_FOCUS[o.focus]||GEN_FOCUS.full;
  const nEx=Math.max(2,Math.min(8,Math.round((o.min-(o.min>=30?6:3))/7)));const sets=o.min<=15?2:3;
  const cnt=usageCount();const used=new Set();const out=[];
  const pickFrom=slot=>{const P=GEN_POOL[slot];if(!P)return null;let c=(P[o.eq]||P.bw).map(en=>tplExId(en)).filter(id=>id&&!used.has(id));
    if(o.shoulder)c=c.filter(id=>!SHOULDER_RISK.test(exOf(id).en||exOf(id).name));
    if(!c.length)return null;c.sort((a,b)=>((cnt[b]?1.5:0)+R())-((cnt[a]?1.5:0)+R()));return c[0]};
  for(const slot of plan.s){if(out.length>=nEx)break;let id=pickFrom(slot);if(!id&&o.shoulder&&(slot==='vpush'||slot==='delts'))id=pickFrom('rotator');if(id){used.add(id);out.push(id)}}
  const ex=out.map(id=>{const e=exOf(id);const dur=e.type==='dur';const core=['abs','obliques'].includes(e.muscle)||dur;
    return {exId:id,notes:'',rest:dur?45:(o.min<=20?60:90),ss:null,timer:null,sets:Array.from({length:sets},()=>({type:'n',w:null,r:dur?null:(core?10:8),r2:dur?null:(core?15:12),t:dur?30:null,d:null}))}});
  if(o.min>=30){const wu=['Jumping Jacks (Warm Up)',"World's Greatest Stretch"].map(tplExId).filter(Boolean);
    wu.reverse().forEach(id=>{const e=exOf(id);ex.unshift({exId:id,notes:'',rest:0,ss:null,timer:null,sets:[{type:'w',w:null,r:e.type==='dur'?null:5,t:e.type==='dur'?60:null,d:null}]})})}
  return {name:`⚡ ${plan.n} · ${o.min} min`,exercises:ex};
}
function genSheet(){
  const o=Object.assign({min:45,focus:'full',sport:'run',eq:'gym',shoulder:false},S.settings.gen||{});let seed=Math.random();let W=null;
  const seg=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([k,l])=>`<button data-v="${k}" class="${String(cur)===String(k)?'on':''}">${l}</button>`).join('')}</div>`;
  const L=openSheet({title:'⚡ Genera un entrenament',full:true,body:`<div id="gform"></div><div id="gprev" style="margin-top:14px"></div>
    <div class="col" style="margin-top:12px"><button class="btn pri block" id="ggo">${ic('play')} Comença</button><div class="row"><button class="btn grow" id="gnew">🔀 Un altre</button><button class="btn grow" id="gsave">${ic('list')} Desa com a rutina</button></div></div>`});
  const B=L.body;
  const form=()=>{B.querySelector('#gform').innerHTML=`<div class="field"><label>On entrenes?</label><div class="chips" id="geq" style="flex-wrap:wrap">${Object.entries(GEN_EQ).map(([k,l])=>`<button class="chip ${o.eq===k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="field"><label>Temps que tens</label>${seg('gmin',[[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'60 min']],o.min)}</div>
    <div class="field"><label>Què vols treballar?</label><div class="chips" id="gfoc">${[...Object.entries(GEN_FOCUS).map(([k,v])=>[k,v.n]),['sport','🏅 Per a un esport']].map(([k,l])=>`<button class="chip ${o.focus===k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${o.focus==='sport'?`<div class="field"><label>Quin esport?</label><div class="chips" id="gsp">${Object.entries(GEN_SPORT).map(([k,v])=>`<button class="chip ${o.sport===k?'on':''}" data-v="${k}">${v.n}</button>`).join('')}</div></div>`:''}
    <label class="row" style="gap:10px;margin:4px 0"><input type="checkbox" id="gsh" ${o.shoulder?'checked':''}> <span class="small">Espatlla delicada: evita exercicis per sobre del cap i fondos</span></label>`};
  const prev=()=>{W=genWorkout(o,seed);B.querySelector('#gprev').innerHTML=`<div class="card"><b>${esc(W.name)}</b>${W.exercises.map(x=>{const e=exOf(x.exId);const s=x.sets[0];
      return `<div class="row" style="margin-top:8px">${avatar(e)}<div class="grow"><div class="small"><b>${esc(e.name)}</b></div><div class="tiny muted">${x.sets.length} × ${s.t?fDur(s.t):s.r2?s.r+'-'+s.r2:s.r||''}${s.type==='w'?' · '+t('escalfament'):''}</div></div></div>`}).join('')}</div>`};
  const save=()=>{S.settings.gen={...o};saveSettings()};
  B.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const p=b.parentElement.id;const v=b.dataset.v;
    if(p==='gmin')o.min=+v;else if(p==='gfoc')o.focus=v;else if(p==='gsp')o.sport=v;else if(p==='geq')o.eq=v;else return;seed=Math.random();form();prev()});
  B.addEventListener('change',e=>{if(e.target.id==='gsh'){o.shoulder=e.target.checked;prev()}});
  B.querySelector('#gnew').onclick=()=>{seed=Math.random();prev()};
  B.querySelector('#ggo').onclick=()=>{if(!W||!W.exercises.length)return;save();closeSheet(L);startWorkout({kind:'routine',r:{id:null,name:W.name,exercises:clone(W.exercises)}})};
  B.querySelector('#gsave').onclick=async()=>{if(!W||!W.exercises.length)return;save();const r={id:'r_'+uid(),name:W.name.replace(/^⚡ /,''),folderId:null,order:S.routines.length,notes:'',exercises:clone(W.exercises)};S.routines.push(r);await DB.put('routines',r);toast('Rutina desada ✓');render(true)};
  form();prev();
}
