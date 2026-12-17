'use strict';
/* ===== Mode guiat: encadena sèries i descansos sense tocar el mòbil (ideal per a escalfaments, mobilitat i estiraments) ===== */
let GD=null;
function gdSay(t){speak(window.t?window.t(t):t,true,1.05)}
function gdQueue(){const w=S.active;const q=[];if(!w)return q;const X=w.exercises;const add=(xi,si)=>{const x=X[xi];if(si<x.sets.length&&!x.sets[si].done&&!(GD&&GD.skip&&GD.skip.has(xi+':'+si)))q.push([xi,si])};
  // supersèries: alterna els exercicis del grup sèrie a sèrie (A1, B1, A2, B2…)
  for(let i=0;i<X.length;){let j=i+1;if(X[i].ss!=null)while(j<X.length&&X[j].ss===X[i].ss)j++;
    const n=Math.max(...X.slice(i,j).map(x=>x.sets.length));for(let si=0;si<n;si++)for(let xi=i;xi<j;xi++)add(xi,si);i=j}
  return q}
function gdSecs(x,s){const p=(x._prev||[])[x.sets.indexOf(s)];return s.t||(p&&p.t)||30}
function guidedStart(){
  if(!S.active)return;if(!gdQueue().length){toast('Ja has fet totes les sèries 💪');return}
  unlockAudio();if(S.active.started===false)wkBegin();
  GD={phase:'ready',end:0,paused:0,cur:null,timer:null,skip:new Set()};
  GD.L=openSheet({full:true,cls:'gdsheet',head:`<div class="sh-head"><button class="ibtn" data-close aria-label="Tanca el mode guiat">${ic('x')}</button><h2>Mode guiat</h2><span></span></div>`,body:'<div id="gd"></div>',
    onClose:()=>{clearInterval(GD&&GD.timer);GD=null;try{speechSynthesis.cancel()}catch(e){};renderWorkoutBody()}});
  GD.L.body.addEventListener('click',gdClick);
  gdNext(true);GD.timer=setInterval(gdTick,250);
}
function gdNext(first){if(!GD)return;const q=gdQueue();
  if(!q.length){GD.phase='end';gdRender();gdSay('Fet! Has acabat totes les sèries.');return}
  const [xi,si]=q[0];const x=S.active.exercises[xi],e=exOf(x.exId),s=x.sets[si];GD.cur=[xi,si];
  const dur=e.type==='dur'||e.type==='wt';
  GD.phase='prep';GD.end=Date.now()+(first?5000:4000);GD.dur=dur;GD.secs=dur?gdSecs(x,s):0;
  gdSay(`${t(first?'Comencem':'Següent')}: ${e.name}${dur?`, ${GD.secs} ${t('segons')}`:s.r?`, ${s.r} ${t('repeticions')}`:''}`);gdRender()}
function gdGo(){const [xi,si]=GD.cur;const x=S.active.exercises[xi],s=x.sets[si];
  if(GD.dur){if(s.t==null)s.t=GD.secs;GD.phase='work';GD.end=Date.now()+GD.secs*1000;gdSay('Ara')}else{GD.phase='reps';gdSay('Endavant')}gdRender()}
function gdDone(){if(!GD||!GD.cur)return;const [xi,si]=GD.cur;const s=S.active.exercises[xi].sets[si];
  if(!s.done)checkSet(xi,si);if(!s.done){GD.phase='reps';gdRender();return}// faltaven dades
  if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate(200);
  if(restEnd&&restEnd>Date.now()&&gdQueue().length){GD.phase='rest';gdSay('Descans');gdRender()}else gdNext()}
function gdTick(){if(!GD||GD.paused)return;const left=Math.ceil((GD.end-Date.now())/1000);
  if(GD.phase==='prep'||GD.phase==='work'){if(left<=3&&left>0&&left!==GD.lastBeep){GD.lastBeep=left;beep(660,.08)}
    if(Date.now()>=GD.end){GD.lastBeep=null;if(GD.phase==='prep')gdGo();else{beep(880,.2);gdDone()}return}}
  if(GD.phase==='rest'&&!restEnd){gdNext();return}
  const el=GD.L&&GD.L.body.querySelector('#gdt');if(el){const v=GD.phase==='rest'?Math.max(0,Math.ceil((restEnd-Date.now())/1000)):Math.max(0,left);el.textContent=fDur(v);
    const tot=GD.phase==='work'?GD.secs:GD.phase==='rest'?restTotal:4;const ring=GD.L.body.querySelector('#gdr');if(ring)ring.style.setProperty('--p',Math.min(1,v/Math.max(1,tot)))}}
function gdRender(){if(!GD)return;const el=GD.L.body.querySelector('#gd');
  if(GD.phase==='end'){el.innerHTML=`<div class="gd"><div class="gdemo">🎉</div><h2>Fet!</h2><p class="muted">Has completat totes les sèries.</p><button class="btn pri block" data-gd="close">Torna a l'entrenament</button></div>`;return}
  const [xi,si]=GD.cur;const x=S.active.exercises[xi],e=exOf(x.exId),s=x.sets[si];const q=gdQueue();
  if(GD.phase==='rest'){const n=q[0]?exOf(S.active.exercises[q[0][0]].exId):null;
    el.innerHTML=`<div class="gd rest"><div class="small muted">Descans</div><h2 style="margin:6px 0 10px">Respira 😮‍💨</h2><div class="gdring" id="gdr"><b id="gdt">${fDur(Math.max(0,Math.ceil((restEnd-Date.now())/1000)))}</b></div>
      <button class="btn block" data-gd="skiprest">Salta el descans</button>${n?`<p class="small muted" style="margin-top:14px">Ara ve: <b>${esc(n.name)}</b></p>`:''}</div>`;gdTick();return}
  const nx=q[1]?exOf(S.active.exercises[q[1][0]].exId):null;
  const ph={prep:'Prepara\'t',work:'Ara!',reps:e.type==='dist'?'Endavant':'Fes les repeticions',rest:'Descans'}[GD.phase];
  el.innerHTML=`<div class="gd ${GD.phase}">
    <div class="small muted">${esc(ph)} · sèrie ${si+1} de ${x.sets.length}</div>
    <h2 style="margin:6px 0 10px">${esc(e.name)}</h2>
    ${e.img?`<div class="gdimg"><img src="${imgSrc(e,0)}" alt=""><img class="b" src="${imgSrc(e,1)}" alt="" data-rmerr></div>`:''}
    ${GD.phase==='reps'?`<div class="gdbig">${s.d&&e.type==='dist'?(s.d<1000?s.d+' m':fKm(s.d)):s.r?`${s.r} reps`:s.rr?`${s.rr} reps`:'Repeticions'}${s.w?` · ${fW(s.w)}`:''}</div><button class="btn pri block big" data-gd="done">✓ Fet</button>`
      :`<div class="gdring" id="gdr"><b id="gdt">${fDur(GD.phase==='work'?GD.secs:4)}</b></div>`}
    ${GD.phase==='rest'?`<button class="btn block" data-gd="skiprest">Salta el descans</button>`:''}
    <div class="row" style="gap:8px;margin-top:12px">${GD.phase!=='reps'?`<button class="btn grow" data-gd="pause">${GD.paused?'▶ Continua':'⏸ Pausa'}</button>`:''}<button class="btn grow" data-gd="skip">Salta la sèrie</button></div>
    ${nx?`<p class="small muted" style="margin-top:14px">${t('Després:')} ${esc(nx.name)}</p>`:''}
    ${(typeof EX_HOW!=='undefined'&&EX_HOW[e.en])?`<p class="small" style="margin-top:8px;opacity:.85">${esc(EX_HOW[e.en])}</p>`:''}</div>`;
  gdTick()}
function gdClick(ev){const b=ev.target.closest('[data-gd]');if(!b||!GD)return;const a=b.dataset.gd;
  if(a==='close')closeSheet(GD.L);
  else if(a==='done')gdDone();
  else if(a==='pause'){if(GD.paused){GD.end+=Date.now()-GD.paused;GD.paused=0}else GD.paused=Date.now();gdRender()}
  else if(a==='skiprest'){restEnd=0;swRest();renderRest();gdNext()}
  else if(a==='skip'){const [xi,si]=GD.cur;GD.skip.add(xi+':'+si);gdNext()}}
