'use strict';
/* ===== capes (fulls inferiors) i botó enrere d'Android ===== */
const layers=[]; // {kind:'sheet'|'view'|'wk', el?, onClose?}
let trap=false;
function ensureTrap(){if(!trap){history.pushState({t:Date.now()},'');trap=true}}
window.addEventListener('popstate',()=>{trap=false;if(closeTop(true)&&layers.length)ensureTrap()});
function closeTop(fromBack){
  const L=layers[layers.length-1];if(!L)return false;
  if(L.kind==='sheet'){if(L.guard&&fromBack&&!L.guard()){return true}closeSheet(L)}
  else if(L.kind==='view'){layers.pop();S.ui.stack.pop();render()}
  else if(L.kind==='wk'){layers.pop();minimizeWorkout(true)}
  return true;
}
function pushLayer(L){layers.push(L);ensureTrap()}

function openSheet({title='',body='',full=false,cls='',onClose=null,head=null,guard=null}){
  const el=document.createElement('div');el.className='layer';
  const lid='sh'+Math.random().toString(36).slice(2,8);
  el.innerHTML=`<div class="scrim"></div><div class="sheet ${full?'full':''} ${cls}" role="dialog" aria-modal="true" tabindex="-1" ${title?`aria-labelledby="${lid}"`:''}><div class="sh-grab"></div>
    ${head??(title?`<div class="sh-head"><h2 id="${lid}">${title}</h2><button class="ibtn" data-close aria-label="${t('Tanca')}">${ic('x')}</button></div>`:'')}
    <div class="sh-body">${body}</div></div>`;
  $('#ov').appendChild(el);
  const L={kind:'sheet',el,onClose,guard};pushLayer(L);
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('open')));
  el.querySelector('.scrim').onclick=()=>{if(!guard||guard())closeSheet(L)};
  el.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet(L)});
  L.body=el.querySelector('.sh-body');L.sheet=el.querySelector('.sheet');
  if(!title){const h=el.querySelector('.sh-head h2');if(h){h.id=lid;L.sheet.setAttribute('aria-labelledby',lid)}else L.sheet.setAttribute('aria-label','Ferro')}
  // accessibilitat: el focus va al full i en tancar torna on era
  L.prevFocus=document.activeElement;setTimeout(()=>{if(L.sheet.isConnected&&!L.sheet.contains(document.activeElement))L.sheet.focus({preventScroll:true})},60);
  return L;
}
function closeSheet(L){
  if(!L)L=[...layers].reverse().find(x=>x.kind==='sheet');if(!L)return;
  const i=layers.indexOf(L);if(i<0)return;layers.splice(i,1);
  L.el.classList.remove('open');setTimeout(()=>L.el.remove(),280);
  try{if(L.prevFocus&&L.prevFocus.isConnected&&L.prevFocus.focus)L.prevFocus.focus({preventScroll:true})}catch(e){}
  L.onClose&&L.onClose();
}
const topSheet=()=>[...layers].reverse().find(x=>x.kind==='sheet');
function menuSheet(title,items){
  return new Promise(res=>{let done=false;
    const L=openSheet({title,body:`<div class="menu">${items.filter(Boolean).map((it,i)=>`<button data-i="${i}" class="${it.bad?'bad':''}">${it.icon?ic(it.icon):''}<span class="grow">${it.label}</span>${it.right||''}</button>`).join('')}</div>`,onClose:()=>{if(!done)res(null)}});
    const its=items.filter(Boolean);
    L.body.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;done=true;closeSheet(L);res(its[+b.dataset.i].v??+b.dataset.i)}});
}
function confirmSheet(title,text,ok='D\'acord',danger=false){
  return new Promise(res=>{let done=false;
    const L=openSheet({title,body:`<p class="muted" style="margin:0 0 18px">${text}</p><div class="col"><button class="btn block ${danger?'bad':'pri'}" data-ok>${ok}</button><button class="btn block" data-close>Cancel·la</button></div>`,onClose:()=>{if(!done)res(false)}});
    L.body.querySelector('[data-ok]').onclick=()=>{done=true;closeSheet(L);res(true)}});
}
function promptSheet(title,value='',ph='',label='Desa'){
  return new Promise(res=>{let done=false;
    const L=openSheet({title,body:`<input class="inp" id="pin" value="${esc(value)}" placeholder="${esc(ph)}" autocomplete="off"><div class="row" style="margin-top:14px"><button class="btn grow" data-close>Cancel·la</button><button class="btn pri grow" data-ok>${label}</button></div>`,onClose:()=>{if(!done)res(null)}});
    const i=L.body.querySelector('#pin');setTimeout(()=>{i.focus();i.select()},300);
    const ok=()=>{done=true;const v=i.value.trim();closeSheet(L);res(v)};
    L.body.querySelector('[data-ok]').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()}});
}
let _toastT;
function toast(msg,cls=''){const t=$('#toast');t.className=cls;t.innerHTML=msg;requestAnimationFrame(()=>t.classList.add('show'));clearTimeout(_toastT);_toastT=setTimeout(()=>t.classList.remove('show'),cls==='pr'?3200:2200)}
/* esborrar sense preguntar: es fa a l'acte i es pot desfer uns segons */
function undoToast(msg,fn){toast(`${msg} <button class="tundo" type="button">${window.t('Desfés')}</button>`,'undo');const el=$('#toast');clearTimeout(_toastT);
  const b=el.querySelector('.tundo');if(b)b.onclick=async()=>{b.onclick=null;clearTimeout(_toastT);el.classList.remove('show');try{await fn()}catch(e){logErr&&logErr('undo: '+e.message)}};
  _toastT=setTimeout(()=>el.classList.remove('show'),6000)}
const isDiada=()=>{const d=new Date();return d.getMonth()===8&&d.getDate()===11};
function confetti(){
  const c=document.createElement('canvas');c.className='confetti';document.body.appendChild(c);
  const W=c.width=innerWidth*devicePixelRatio,H=c.height=innerHeight*devicePixelRatio;const x=c.getContext('2d');
  const cols=isDiada()?['#FCDD09','#DA121A','#FCDD09','#DA121A','#fff']:['#ff6b2c','#ffc83d','#2fc46b','#3b82f6','#ec4899','#fff'];
  const P=Array.from({length:140},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*26,vy:-Math.random()*28-8,r:Math.random()*6+4,c:cols[Math.random()*cols.length|0],a:Math.random()*6,s:(Math.random()-.5)*.4}));
  let f=0;(function tick(){x.clearRect(0,0,W,H);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.9;p.vx*=.985;p.a+=p.s;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});
    if(++f<110)requestAnimationFrame(tick);else c.remove()})();
}

/* ===== gràfics ===== */
const CH=[];
function lineChart(pts,{fmt=v=>fmtN(v),xfmt=fDateS,h=190,bars=false,col,yfmt=null}={}){
  if(!pts.length)return `<div class="empty small">Encara no hi ha dades</div>`;
  // un punt per dia (el millor): dues sessions el mateix dia feien línies verticals
  if(!bars){const by=new Map();for(const p of pts){const k=new Date(p.x).toDateString();const o=by.get(k);if(!o||p.y>o.y)by.set(k,p)}pts=[...by.values()].sort((a,b)=>a.x-b.x)}
  if(pts.length===1&&!bars)return `<div class="center" style="padding:18px 0"><div style="font-size:28px;font-weight:800">${fmt(pts[0].y)}</div><div class="small muted">${xfmt(pts[0].x)}${pts[0].lbl?' · '+esc(pts[0].lbl):''}</div><div class="tiny dim" style="margin-top:6px">${t('Quan hi hagi més sessions, aquí veuràs la gràfica.')}</div></div>`;
  const yf=yfmt||fmtShort;
  const id=CH.length;CH.push({pts,fmt,xfmt});
  const W=340,H=h,pl=38,pr=10,pt=12,pb=22;
  const ys=pts.map(p=>p.y);let mn=Math.min(...ys),mx=Math.max(...ys);
  if(bars)mn=0;if(mx===mn){mx+=1;mn=Math.max(0,mn-1)}const pad=(mx-mn)*.08;if(!bars)mn-=pad;mx+=pad;
  const xs=pts.map(p=>p.x);const x0=Math.min(...xs),x1=Math.max(...xs)||1;
  const X=v=>pts.length===1?(pl+W-pr)/2:pl+(v-x0)/((x1-x0)||1)*(W-pl-pr);
  const Y=v=>pt+(1-(v-mn)/(mx-mn))*(H-pt-pb);
  let g='';for(let i=0;i<=3;i++){const v=mn+(mx-mn)*i/3;const y=Y(v);g+=`<line class="gl" x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}"/><text x="${pl-5}" y="${y+3}" text-anchor="end">${yf(v)}</text>`}
  // etiquetes de data sense trepitjar-se: primera, última i la del mig només si hi cap
  const lbls=[0,Math.floor((pts.length-1)/2),pts.length-1].filter((v,i,a)=>a.indexOf(v)===i).filter((i,_,a)=>i===0||i===pts.length-1||(X(pts[i].x)-X(pts[0].x)>60&&X(pts[pts.length-1].x)-X(pts[i].x)>60)).filter((i,k,a)=>!k||xfmt(pts[i].x)!==xfmt(pts[a[k-1]].x));
  lbls.forEach(i=>{g+=`<text x="${X(pts[i].x)}" y="${H-5}" text-anchor="${i===0?'start':i===pts.length-1?'end':'middle'}">${xfmt(pts[i].x)}</text>`});
  let body='';
  if(bars){const bw=Math.max(3,Math.min(22,(W-pl-pr)/pts.length*.7));
    body=pts.map(p=>`<rect x="${X(p.x)-bw/2}" y="${Y(p.y)}" width="${bw}" height="${Math.max(0,Y(mn)-Y(p.y))}" rx="3" fill="${col||'var(--ac)'}" opacity=".9"/>`).join('');
  }else{
    const d=pts.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1)).join(' ');
    body=`<defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${acc()}" stop-opacity=".35"/><stop offset="1" stop-color="${acc()}" stop-opacity="0"/></linearGradient></defs>
    <path class="ar" d="${d} L${X(pts[pts.length-1].x)} ${Y(mn)} L${X(pts[0].x)} ${Y(mn)}Z"/><path class="ln" d="${d}"/>`+
    (pts.length<=40?pts.map(p=>`<circle class="pt" cx="${X(p.x)}" cy="${Y(p.y)}" r="3.2"/>`).join(''):'');
  }
  const best=pts.reduce((a,b)=>b.y>a.y?b:a);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-ch="${id}" data-x0="${x0}" data-x1="${x1}" data-pl="${pl}" data-pr="${pr}" data-w="${W}">${g}${body}<line class="cur" y1="${pt}" y2="${H-pb}" stroke="var(--tx3)" stroke-dasharray="3 3" opacity="0"/></svg>
  <div class="tip" id="tip${id}">Màxim: <b>${fmt(best.y)}</b> · ${fDateS(best.x)}</div>`;
}
function fmtShort(v){const a=Math.abs(v);return a>=10000?Math.round(v/1000)+'k':a>=1000?(v/1000).toFixed(1)+'k':a>=100?Math.round(v):round(v,1)}
document.addEventListener('pointermove',chartTouch,{passive:true});
document.addEventListener('pointerdown',chartTouch,{passive:true});
function chartTouch(e){
  const svg=e.target.closest&&e.target.closest('svg.chart');if(!svg)return;
  const c=CH[+svg.dataset.ch];if(!c)return;const r=svg.getBoundingClientRect();
  const W=+svg.dataset.w,pl=+svg.dataset.pl,pr=+svg.dataset.pr,x0=+svg.dataset.x0,x1=+svg.dataset.x1;
  const vx=(e.clientX-r.left)/r.width*W;const tx=x0+(vx-pl)/(W-pl-pr)*((x1-x0)||1);
  let b=c.pts[0];c.pts.forEach(p=>{if(Math.abs(p.x-tx)<Math.abs(b.x-tx))b=p});
  const px=c.pts.length===1?(pl+W-pr)/2:pl+(b.x-x0)/((x1-x0)||1)*(W-pl-pr);
  const l=svg.querySelector('.cur');l.setAttribute('x1',px);l.setAttribute('x2',px);l.setAttribute('opacity',1);
  const tip=document.getElementById('tip'+svg.dataset.ch);if(tip)tip.innerHTML=`<b>${c.fmt(b.y)}</b> · ${c.xfmt===fDateS?fDate(b.x):c.xfmt(b.x)}${b.lbl?' · '+esc(b.lbl):''}`;
}

/* ===== navegació ===== */
const TABS=[['home','Inici','home'],['routines','Rutines','list'],['social','Social','users'],['history','Historial','clock'],['profile','Progrés','chart']];
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,l,i])=>`<button data-tab="${k}" class="${S.ui.tab===k?'on':''}"${S.ui.tab===k?' aria-current="page"':''}>${ic(i)}<span>${l}</span></button>`).join('')}
// anima l'entrada sense forçar un càlcul de pàgina (alterna dues classes)
function vinAnim(v){const a=v.classList.contains('vin');v.classList.toggle('vin',!a);v.classList.toggle('vin2',a)}
function goTab(t){
  // treu les vistes apilades
  while(layers.length&&layers[layers.length-1].kind==='view')layers.pop();
  // cada pestanya recorda on eres; tocar la mateixa pestanya torna a dalt
  const v=$('#view'),sc=S.ui.scr||(S.ui.scr={});const same=S.ui.tab===t&&!S.ui.stack.length;if(v&&!S.ui.stack.length)sc[S.ui.tab]=v.scrollTop;
  S.ui.stack=[];S.ui.tab=t;render();if(!v)return;
  if(same)v.scrollTo({top:0,behavior:'smooth'});else{v.scrollTop=sc[t]||0;vinAnim(v)}
}
function pushView(v){S.ui.stack.push(v);pushLayer({kind:'view'});render();const e=$('#view');e.scrollTop=0;vinAnim(e)}
function popView(){const i=layers.map(l=>l.kind).lastIndexOf('view');if(i>=0)layers.splice(i,1);S.ui.stack.pop();render()}
let _scrollKeep=null;
function render(keepScroll=false){
  CH.length=0;const v=$('#view');const st=v.scrollTop;
  const top=S.ui.stack[S.ui.stack.length-1];
  let html;
  if(top)html=VIEWS[top.v](top);else html=VIEWS[S.ui.tab]();
  v.innerHTML=html;renderTabs();renderMini();
  if(keepScroll)v.scrollTop=st;
  const t=top||{v:S.ui.tab};AFTER[t.v]&&AFTER[t.v](t);
}
const backBtn=()=>`<button class="back" data-a="back">${ic('back')}</button>`;

/* ===== VISTES ===== */
const VIEWS={},AFTER={};

/* --- Inici --- */
VIEWS.home=()=>{
  const now=Date.now(),ws=weekStart(now);
  const thisW=S.workouts.filter(w=>w.start>=ws);
  const lastW=S.workouts.filter(w=>w.start>=weekAgo(ws,1)&&w.start<ws);
  const volT=thisW.reduce((a,w)=>a+wkStats(w).vol,0),volL=lastW.reduce((a,w)=>a+wkStats(w).vol,0);
  const goal=S.settings.weekGoal||3;const pct=Math.min(1,thisW.length/goal);
  const C=2*Math.PI*33;
  const h=new Date().getHours();const hi=holidayGreet(new Date())||(h<6?'Bona nit':h<13?'Bon dia':h<20?'Bona tarda':'Bona nit');
  const sug=(typeof calTodayRoutine==='function'&&calTodayRoutine())||suggestRoutine();
  const streak=weekStreak();
  const rec=recentPRs(30).slice(0,5);
  return `<div class="vhead"><div class="grow"><div class="muted small">${fDate(now)}</div><h1>${hi}${S.settings.name?', '+esc(String(S.settings.name).trim().split(/\s+/)[0]):''}</h1></div>
    ${typeof syncBadge==='function'?syncBadge():''}<button class="ibtn" data-a="exList" aria-label="Exercicis">${ic('dumb')}</button><button class="ibtn" data-a="settings">${ic('gear')}</button></div>
  ${isDiada()?`<div class="senyera" role="img" aria-label="${esc(t('Senyera'))}"><span>11 ${esc(t('de setembre'))}</span></div>`:''}
  ${progState()?programBanner():''}
  ${typeof remindBanner==='function'?remindBanner():''}
  ${typeof apkBanner==='function'?apkBanner():''}
  ${typeof wrappedBanner==='function'?wrappedBanner():''}
  ${typeof monthBanner==='function'?monthBanner():''}
  ${S.active?'':`<div class="hero">${isBirthday()?`<h2 data-notr>${esc(t('Per molts anys'))}${S.settings.name?', '+esc(S.settings.name.split(' ')[0]):''}! 🎂</h2><p class="dq open" data-notr>${esc(t('Avui fas'))} ${userAge()} ${esc(t('anys'))}. ${esc(t('El millor regal: un bon entrenament 💪'))}</p>`:`<h2>${esc(t('SOM-HI!'))} 🔥</h2>`}<p style="margin:0 0 14px;opacity:.85">${sug?`Et toca <b>${esc(sug.name)}</b>`:'Comença un entrenament nou o crea la primera rutina.'}</p>
    <button class="btn" style="width:100%;font-size:17px;padding:14px" data-a="startMenu">${ic('play')} ${t('Comença')}</button></div>`}
  ${typeof todayCard==='function'?todayCard():''}
  ${onboardHTML()}
  <div class="card"><div class="row">
    <div class="ring"><svg width="78" height="78"><circle cx="39" cy="39" r="33" stroke="var(--card2)" stroke-width="8" fill="none"/><circle cx="39" cy="39" r="33" stroke="var(--ac)" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/></svg><b>${thisW.length}/${goal}</b></div>
    <div class="grow"><h3>Aquesta setmana</h3><div class="muted small">${thisW.length>=goal?'Objectiu complert! 💪':(goal-thisW.length===1?t('Et falta 1 entrenament'):`Et falten ${goal-thisW.length} entrenaments`)}</div>
    <div class="row pills" style="margin-top:8px;gap:6px;flex-wrap:wrap"><span class="pill ac">${ic('fire')} ${streak} ${streak===1?'setmana':'setmanes'} seguides</span>${(()=>{const I=weekStreakInfo();return streak?`<button class="pill" data-a="freezeInfo" style="border:0">❄️ ${I.ready?'✓':I.toNext}</button>`:''})()}<span class="pill">${t('Nivell')} ${myLvl().lvl}</span></div>${typeof questLine==='function'?questLine():''}</div></div>
    <div class="stats" style="margin-top:12px">
      <div class="stat"><b>${fVol(volT)}</b><span>Volum ${volL?`<span style="color:${volT>=volL?'var(--ok)':'var(--tx3)'}">${volT>=volL?'▲':'▼'}${Math.abs(Math.round((volT-volL)/volL*100))}%</span>`:''}</span></div>
      <div class="stat"><b>${fDurLong(thisW.reduce((a,w)=>a+wkStats(w).dur,0))}</b><span>Temps</span></div>
      <div class="stat"><b>${thisW.reduce((a,w)=>a+wkStats(w).sets,0)}</b><span>Sèries</span></div></div></div>
  ${typeof soreHomeCard==='function'?soreHomeCard():''}
  ${hcFold([['rec',typeof recoveryCard==='function'?recoveryCard():''],['last',S.workouts.length?`<div class="sec"><h2>Últim entrenament</h2><button data-a="tab" data-t="history">Tot l'historial</button></div>${workoutCard(S.workouts[0])}`:`${onboardHTML()?'':`<div class="card empty"><div class="big">🏋️</div><b>Benvingut a Ferro</b><p class="small">Sense límits de rutines ni d'historial. Si vens de Hevy, pots importar tot el teu historial a <a href="#" data-a="tab" data-t="profile" style="color:var(--ac)">Progrés → Dades</a>.</p></div>`}`]])}`
};
/* inici que s'adapta (Arnau, 23/12): les targetes que no toques en 2 setmanes es pleguen a «Més» (un toc les torna a obrir) */
function hcGet(){try{return JSON.parse(localStorage.getItem('ferro-hc'))||{}}catch(e){return {}}}
function hcFold(cards){const H=hcGet(),now=Date.now();let ch=false;const show=[],fold=[];
  for(const [k,html] of cards){if(!html||!html.trim())continue;if(!H[k]){H[k]=now;ch=true}
    (S.workouts.length>5&&now-H[k]>14*DAY?fold:show).push(`<div data-hc="${k}">${html}</div>`)}
  if(ch)try{localStorage.setItem('ferro-hc',JSON.stringify(H))}catch(e){}
  return show.join('')+(fold.length?`<details class="hcmore"><summary class="small muted">${t('Més')} (${fold.length})</summary>${fold.join('')}</details>`:'')}
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-hc],details.hcmore');if(!c)return;const H=hcGet();
  if(c.dataset&&c.dataset.hc)H[c.dataset.hc]=Date.now();else c.querySelectorAll('[data-hc]').forEach(x=>H[x.dataset.hc]=Date.now());try{localStorage.setItem('ferro-hc',JSON.stringify(H))}catch(e){}},true);
function suggestRoutine(){
  if(!S.routines.length)return null;
  const last=id=>{const w=S.workouts.find(w=>w.routineId===id);return w?w.start:0};
  // si l'última rutina feta és dins d'una carpeta (un programa: A, B, C…), toca la següent de la mateixa carpeta
  const lw=S.workouts.find(w=>w.routineId&&S.routines.some(r=>r.id===w.routineId));
  if(lw&&lw.start>Date.now()-35*DAY){const lr=S.routines.find(r=>r.id===lw.routineId);
    if(lr.folderId&&S.folders.some(f=>f.id===lr.folderId)){const grp=S.routines.filter(r=>r.folderId===lr.folderId);
      if(grp.length>=2)return grp[(grp.indexOf(lr)+1)%grp.length]}}
  const recent=S.routines.filter(r=>last(r.id)>Date.now()-35*DAY);
  const pool=recent.length>=2?recent:S.routines;
  return pool.slice().sort((a,b)=>last(a.id)-last(b.id))[0];
}
/* Ratxa de setmanes actives amb pausa ❄️: cada 4 setmanes actives guanyes una setmana de pausa
   (vacances, malaltia) que no trenca la ratxa. La setmana actual no la trenca mai mentre no s'acaba. */
let _wsC={n:-1,v:null};
function weekStreakInfo(){
  if(_wsC.n===S.workouts.length&&_wsC.v&&_wsC.d===weekStart(Date.now()))return _wsC.v;
  const now=weekStart(Date.now());const act=new Set(S.workouts.map(w=>weekStart(w.start)));
  let n=0,credit=0,frozen=0,lastFreeze=0;
  if(S.workouts.length){let ws=weekStart(Math.min(...S.workouts.map(w=>w.start)));let guard=0;
    for(;ws<=now&&guard<1100;ws=weekStart(ws+8*DAY),guard++){
      if(act.has(ws)){n++;credit++}
      else if(ws===now){}
      else if(n>0&&credit>=4){credit=0;frozen++;lastFreeze=ws}
      else{n=0;credit=0;frozen=0}}}
  const v={n,ready:credit>=4,toNext:Math.max(0,4-credit),frozen,lastFreeze};
  _wsC={n:S.workouts.length,d:now,v};return v;
}
function weekStreak(){return weekStreakInfo().n}
function calendarHTML(){
  const ref=S.ui.calRef||Date.now();const d=new Date(ref);d.setDate(1);d.setHours(0,0,0,0);
  const y=d.getFullYear(),m=d.getMonth();const first=(d.getDay()+6)%7;const days=new Date(y,m+1,0).getDate();
  const set=new Set(S.workouts.map(w=>dayKey(w.start)));const tk=dayKey(Date.now());
  const cnt=S.workouts.filter(w=>{const x=new Date(w.start);return x.getFullYear()===y&&x.getMonth()===m}).length;
  let c='';(LANG==='en'?['Mo','Tu','We','Th','Fr','Sa','Su']:LANG==='es'?['L','M','X','J','V','S','D']:['dl','dt','dc','dj','dv','ds','dg']).forEach(x=>c+=`<div class="dh" data-notr>${x}</div>`);
  for(let i=0;i<first;i++)c+='<div></div>';
  for(let i=1;i<=days;i++){const k=y*10000+(m+1)*100+i;c+=`<div class="d ${set.has(k)?'x':''} ${k===tk?'today':''}" ${set.has(k)?`data-a="calDay" data-k="${k}"`:''}>${i}</div>`}
  return `<div class="row between" style="margin-bottom:10px"><button class="ibtn" data-a="calNav" data-d="-1">${ic('back')}</button><div class="center"><b>${cap(MES[m])} ${y}</b><div class="small muted">${cnt===1?t("1 entrenament"):cnt+" entrenaments"}</div></div><button class="ibtn" data-a="calNav" data-d="1">${ic('right')}</button></div><div class="cal">${c}</div>`;
}
function weeklyBars(metric,weeks=12){
  const ws=weekStart(Date.now());const arr=[];
  for(let i=weeks-1;i>=0;i--){const s=weekAgo(ws,i),e=weekAgo(ws,i-1);const W=S.workouts.filter(w=>w.start>=s&&w.start<e);
    const v=metric==='n'?W.length:metric==='v'?W.reduce((a,w)=>a+wkStats(w).vol,0):W.reduce((a,w)=>a+wkStats(w).dur,0)/3600;arr.push({s,v})}
  const mx=Math.max(...arr.map(a=>a.v),metric==='n'?S.settings.weekGoal:0.0001);
  const lab=v=>metric==='n'?v:metric==='v'?fmtShort(toDisp(v)):fmtN(v,1)+'h';
  return `<div class="bars">${arr.map((a,i)=>`<div><span style="color:var(--tx2);font-weight:700">${a.v&&weeks<=12?lab(a.v):''}</span><i class="${a.v?'':'zero'}" style="height:${a.v?Math.max(4,a.v/mx*80):3}px"></i><span>${(weeks<=12||i%2===(weeks-1)%2)?new Date(a.s).getDate()+'/'+(new Date(a.s).getMonth()+1):'&nbsp;'}</span></div>`).join('')}</div>`;
}
function muscleCard(days){
  const m=muscleSets(Date.now()-days*DAY);const arr=Object.entries(m).sort((a,b)=>b[1]-a[1]);
  if(!arr.length)return'';const mx=arr[0][1];
  return `<div class="sec"><h2>Músculs (${days} dies)</h2><span class="small muted">sèries efectives</span></div><div class="card">${arr.slice(0,12).map(([k,v])=>`<div class="mbar"><span class="nm">${MUSCLES[k]||k}</span><div class="tr"><i style="width:${v/mx*100}%;background:${MUSCLE_COL[k]}"></i></div><b>${fmtN(v,1)}</b></div>`).join('')}</div>`;
}
const _prCache=new Map();
/* tots els rècords de l'historial d'una passada (abans: un recompte sencer per cada entrenament, molt lent amb anys de dades) */
function prAll(){const R=new Map(),T=[...S.workouts].sort((a,b)=>a.start-b.start);let i=0;
  while(i<T.length){let j=i;while(j<T.length&&T[j].start===T[i].start)j++;const grp=T.slice(i,j);
    for(const w of grp){if(_prCache.has(w.id))continue;const out=[];
      w.exercises.forEach(x=>{const r=R.get(x.exId);if(!r)return;const t=xType(x);
        let best=null;x.sets.forEach(s=>{const p=setPRs(s,t,r.R);if(p.length&&(!best||p.length>best.p.length))best={s,p}});
        if(best)out.push({exId:x.exId,at:w.start,wid:w.id,kinds:best.p,txt:`${fmtSet(best.s,t)} · ${best.p.join(', ')}`})});
      _prCache.set(w.id,out)}
    for(const w of grp)w.exercises.forEach(x=>{let r=R.get(x.exId);if(!r){r={R:recNew()};R.set(x.exId,r)}recAdd(r.R,w,x,exOf(x.exId).type)});
    i=j}}
function workoutPRs(w){
  if(_prCache.has(w.id))return _prCache.get(w.id);
  if(S.workouts.includes(w)&&S.workouts.length>30){prAll();if(_prCache.has(w.id))return _prCache.get(w.id)}
  const out=[];w.exercises.forEach(x=>{const t=xType(x);const R=records(x.exId,w.start,w.id);
    if(!exHistory(x.exId).some(h=>h.w.start<w.start))return; // primera vegada: no compta
    let best=null;x.sets.forEach(s=>{const p=setPRs(s,t,R);if(p.length&&(!best||p.length>best.p.length))best={s,p}});
    if(best)out.push({exId:x.exId,at:w.start,wid:w.id,kinds:best.p,txt:`${fmtSet(best.s,t)} · ${best.p.join(', ')}`})});
  _prCache.set(w.id,out);return out;
}
function recentPRs(days){const from=Date.now()-days*DAY;return S.workouts.filter(w=>w.start>=from).flatMap(workoutPRs)}
function workoutCard(w){
  if(w.gps)return gpsCard(w);
  const st=wkStats(w);const prs=workoutPRs(w).length;
  const exs=w.exercises.slice(0,4).map(x=>{const e=exOf(x.exId);const n=x.sets.length;return `<div class="row small" style="gap:8px;margin:3px 0"><span class="dim" style="width:26px">${n}×</span><span class="ell">${esc(e.name)}</span></div>`}).join('');
  return `<div class="card tap" data-a="openWorkout" data-id="${w.id}"><div class="row between"><div class="grow"><h3 class="ell">${esc(w.name||'Entrenament')}</h3><div class="small muted">${fDate(w.start)} · ${fTime(w.start)}</div></div>${prs?`<span class="pill gold">${ic('trophy')} ${prs}</span>`:''}</div>
  <div class="row small" style="gap:16px;margin:10px 0 8px"><span>${ic('clock','dim')} ${fDurLong(st.dur)}</span><span>${ic('dumb','dim')} ${fVol(st.vol)}</span><span class="muted">${st.sets} sèries</span></div>${exs}${w.exercises.length>4?`<div class="small dim" style="margin-top:4px">i ${w.exercises.length-4} més…</div>`:''}</div>`;
}

/* --- Rutines --- */
VIEWS.routines=()=>{
  const groups=[...S.folders.map(f=>({f,rs:S.routines.filter(r=>r.folderId===f.id)})),{f:null,rs:S.routines.filter(r=>!r.folderId||!S.folders.some(f=>f.id===r.folderId))}];
  const closed=S.ui.closedF||{};
  return `<div class="vhead"><h1 class="grow">Rutines</h1><button class="ibtn" data-a="exList" aria-label="Exercicis">${ic('dumb')}</button><button class="ibtn" data-a="newFolder" title="Nova carpeta">${ic('folder')}</button></div>
  ${programBanner()}
  <div class="row" style="margin-bottom:14px"><button class="btn pri grow" data-a="newRoutine">${ic('plus')} Nova rutina</button><button class="btn grow" data-a="startEmpty">${ic('play')} Entrenament buit</button></div>
  <button class="btn" style="width:100%;margin:-4px 0 10px" data-a="genWorkout">⚡ Genera un entrenament</button>
  <button class="btn" style="width:100%;margin:-4px 0 14px;white-space:normal;line-height:1.3;height:auto;min-height:44px;padding:10px 14px" data-a="routineTemplates">🌱 Programes per començar i rutines fetes</button>
  ${!S.routines.length?`<div class="card empty"><div class="big">📋</div><b>Encara no tens rutines</b><p class="small">Crea'n tantes com vulguis, organitzades en carpetes. Aquí no hi ha límits.</p></div>`:''}
  ${groups.map(({f,rs})=>(!f&&!rs.length)?'':`<div class="folder ${closed[f?f.id:'_']?'closed':''}">
    <div class="fhead" data-a="toggleFolder" data-id="${f?f.id:'_'}">${ic('chev','chev')}<span class="grow">${f?esc(f.name):(S.folders.length?'Sense carpeta':'Les meves rutines')} <span class="dim">(${rs.length})</span></span>${f?`<button class="ibtn" data-a="folderMenu" data-id="${f.id}">${ic('dots')}</button>`:''}</div>
    <div class="fbody">${rs.map(routineCard).join('')||'<div class="small dim" style="padding:0 4px 12px">Carpeta buida</div>'}</div></div>`).join('')}`;
};
/* durada estimada: la de l'última vegada si n'hi ha; si no, ~45 s per sèrie + descansos */
function routineMins(r){
  // mediana dels últims cops, sense els entrenaments que es van quedar oberts hores
  const ds=S.workouts.filter(w=>w.routineId===r.id&&w.end>w.start&&w.end-w.start<3*3600e3).slice(0,5).map(w=>w.end-w.start).sort((a,b)=>a-b);
  if(ds.length)return Math.max(5,Math.round(ds[ds.length>>1]/60000/5)*5);
  let s=0;r.exercises.forEach(x=>{const n=(x.sets||[]).length||3;s+=n*45+Math.max(0,n-1)*restFor(x)+(x.sets||[]).reduce((a,z)=>a+(+z.t||0),0)});return Math.max(5,Math.round(s/60/5)*5)}
function routineCard(r){
  const last=S.workouts.find(w=>w.routineId===r.id);
  return `<div class="card rcard"><div class="row"><h3 class="grow ell" data-a="editRoutine" data-id="${r.id}" style="cursor:pointer">${esc(r.name)}</h3><button class="ibtn" data-a="routineMenu" data-id="${r.id}">${ic('dots')}</button></div>
  <div class="ex">${r.exercises.map(x=>esc(exOf(x.exId).name)).join(' · ')||'<i>Sense exercicis</i>'}</div>
  <div class="row"><span class="small dim grow">${r.exercises.length} exercicis${r.exercises.length?' · ~'+routineMins(r)+' min':''}${last?' · '+t('fet')+' '+relDay(last.start):''}</span><button class="btn pri sm" data-a="startRoutine" data-id="${r.id}">${ic('play')} Comença</button></div></div>`;
}

/* --- Exercicis --- */
VIEWS.exercises=()=>{
  const inStack=S.ui.stack.length>0;
  return `<div class="vhead">${inStack?backBtn():''}<h1 class="grow">Exercicis</h1><button class="ibtn" data-a="newExercise">${ic('plus')}</button></div>
  <div class="search">${ic('search')}<input class="inp" id="exq" placeholder="Cerca en català, castellà o anglès…" value="${esc(S.ui.exq||'')}" autocomplete="off"></div>
  <div class="chips" style="margin-top:10px" id="exm">${['',...Object.keys(MUSCLES)].map(k=>`<button class="chip ${(S.ui.exm||'')===k?'on':''}" data-a="exMuscle" data-k="${k}">${k?MUSCLES[k]:'Tots'}</button>`).join('')}</div>
  <div class="chips" id="exe">${['',...Object.keys(EQUIP)].map(k=>`<button class="chip ${(S.ui.exe||'')===k?'on':''}" data-a="exEquip" data-k="${k}">${k?EQUIP[k]:'Tot el material'}</button>`).join('')}</div>
  <div class="chips" id="exo">${EX_ORIG.map(([k,l])=>`<button class="chip ${(S.ui.exo||'')===k?'on':''}" data-a="exOrigin" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="small muted" id="excount" style="margin:8px 4px 0"></div>
  <div class="card list" id="exlist" style="padding:4px 12px"></div>`;
};
AFTER.home=()=>{if(isDiada()&&localStorage.getItem('ferro-diada')!==String(new Date().getFullYear())){localStorage.setItem('ferro-diada',String(new Date().getFullYear()));setTimeout(confetti,500)}if(typeof xpCheckLevelUp==='function')setTimeout(xpCheckLevelUp,600);if(isBirthday()&&localStorage.getItem('ferro-bday')!==String(new Date().getFullYear())){localStorage.setItem('ferro-bday',String(new Date().getFullYear()));setTimeout(confetti,400)}};
AFTER.exercises=()=>{const i=$('#exq');let t=null;i.oninput=()=>{S.ui.exq=i.value;clearTimeout(t);t=setTimeout(fillExList,140)};fillExList()};
const _coll=new Intl.Collator(LOC);const _sk=new WeakMap();
const exKey=x=>{let k=_sk.get(x);if(!k||k.n!==x.name){k={n:x.name,s:norm(x.name+' '+(x.en||'')+' '+(x.es||'')+' '+(x.ca||''))};_sk.set(x,k)}return k.s};
function filterEx(q,m,e){
  const qs=norm(q).split(' ').filter(Boolean);const cnt=usageCount();
  return [...S.ex.values()].filter(x=>!x.hidden&&(!m||x.muscle===m)&&(!e||x.equip===e)&&(!qs.length||qs.every(w=>exKey(x).includes(w))))
    .sort((a,b)=>(cnt[b.id]||0)-(cnt[a.id]||0)||_coll.compare(a.name,b.name));
}
const EX_ORIG=[['','Tots'],['used','Els que he fet'],['custom','Personalitzats'],['mob','🧘 Mobilitat i estiraments'],['lib','De la biblioteca']];
function exOrigin(x,o,cnt){return !o||(o==='custom'?x.custom:o==='lib'?!x.custom:o==='mob'?x.cat==='mob':!!cnt[x.id])}
// pinta llistes llargues a trossos: primer el que es veu, la resta quan t'hi acostes
function renderChunked(el,items,row,first=60,step=120){if(!el)return;
  if(el._io){el._io.disconnect();el._io=null}
  el.innerHTML=items.slice(0,first).map(row).join('');let n=first;
  if(items.length<=n)return;
  const sent=document.createElement('div');sent.className='small dim center';sent.style.padding='14px';sent.textContent='Carregant…';el.appendChild(sent);
  const io=new IntersectionObserver(es=>{if(!es.some(x=>x.isIntersecting))return;sent.insertAdjacentHTML('beforebegin',items.slice(n,n+step).map(row).join(''));n+=step;
    if(n>=items.length){io.disconnect();sent.remove();el._io=null}},{rootMargin:'600px'});io.observe(sent);el._io=io;
}
let _cnt=null;function usageCount(){if(_cnt&&_cnt.n===S.workouts.length)return _cnt.c;const c={};hist().forEach((v,k)=>c[k]=v.length);_cnt={n:S.workouts.length,c};return c}
function exRow(x,extra=''){const c=usageCount()[x.id];return `${avatar(x)}<div class="grow" style="min-width:0"><b class="ell" style="display:block">${esc(x.name)}</b><span class="small muted ell" style="display:block">${MUSCLES[x.muscle]||''} · ${EQUIP[x.equip]||''}${c?` · ${c}×`:''}${x.custom?' · personalitzat':''}${x.cat==='mob'?' · mobilitat':''}${soreHit(x).length?' · <span style="color:var(--warm)">⚠️ '+t('molèstia')+'</span>':''}</span></div>${extra}`}
function fillExList(){if(!$('#exlist'))return;
  const o=S.ui.exo||'',cnt=usageCount();
  const L=filterEx(S.ui.exq,S.ui.exm,S.ui.exe).filter(x=>exOrigin(x,o,cnt));
  const c=$('#excount');if(c)c.textContent=`${L.length} ${L.length===1?'exercici':'exercicis'}`;
  if(L.length){renderChunked($('#exlist'),L,x=>`<div class="li" data-a="openEx" data-id="${esc(x.id)}" style="cursor:pointer">${exRow(x,ic('right','dim'))}</div>`);return}
  $('#exlist').innerHTML=S.ui.exo==='custom'&&!S.ui.exq?`<div class="empty">No tens cap exercici personalitzat.<br><button class="btn sm pri" style="margin-top:10px" data-a="newExercise">Crea'n un</button></div>`:`<div class="empty">Cap resultat.<br><button class="btn sm pri" style="margin-top:10px" data-a="newExercise">Crea "${esc(S.ui.exq||'')}"</button></div>`;
}

/* --- Detall d'exercici --- */
VIEWS.exercise=({id,tab='sum',metric,range})=>{const t2=window.t;
  const e=exOf(id);const H=exHistory(id);const R=records(id);const t=e.type;
  const tabs=[['sum','Resum'],['hist','Historial'],['rec','Rècords'],['info','Info']];
  let body='';
  if(tab==='sum'){
    const M=exMetrics(t);metric=metric||M[0][0];range=range||'all';
    const from=range==='all'?0:Date.now()-{'3m':91,'6m':182,'1y':365}[range]*DAY;
    const pts=H.filter(h=>h.w.start>=from).map(h=>({x:h.w.start,y:metricVal(metric,h.x.sets,t),lbl:h.w.name})).filter(p=>p.y).reverse();
    const mm=M.find(m=>m[0]===metric)||M[0];
    body=`${H.length?'':exMediaCard(e)}<div class="card"><div class="chips">${M.map(([k,l])=>`<button class="chip ${k===metric?'on':''}" data-a="exMetric" data-k="${k}">${l}</button>`).join('')}</div>
      ${lineChart(pts,{fmt:mm[2],yfmt:['maxt','tt','pace'].includes(mm[0])?v=>fDur(Math.round(v)):mm[0]==='dd'?v=>fmtN(v/1000,v<10000?1:0)+'k':null})}
      <div class="seg" style="margin-top:10px">${[['3m','3 mesos'],['6m','6 mesos'],['1y','1 any'],['all','Tot']].map(([k,l])=>`<button class="${k===range?'on':''}" data-a="exRange" data-k="${k}">${l}</button>`).join('')}</div></div>
      <div class="rec">${recTiles(R,t)}</div>
      ${H.length?`<div class="sec"><h2>${t2('Últimes sessions')}</h2>${H.length>3?`<button data-a="exTab" data-k="hist">${t2('Totes')}</button>`:''}</div>${H.slice(0,3).map(h=>histEntry(h,t)).join('')}<div class="sec"><h2>${t2('Tècnica')}</h2></div>${exMediaCard(e)}`:''}`;
  }else if(tab==='hist'){
    body=H.length?H.map(h=>histEntry(h,t)).join(''):'<div class="card empty">Encara no l\'has fet mai.</div>';
  }else if(tab==='rec'){
    const keys=Object.keys(R.reps).map(Number).sort((a,b)=>a-b);
    body=`<div class="rec" style="margin-bottom:12px">${recTiles(R,t)}</div>`+(keys.length?`<div class="card"><h3 style="margin-bottom:6px">Millor pes per repeticions</h3><table class="tbl"><tr><th>Reps</th><th>Pes</th><th>1RM est.</th><th>Data</th></tr>${keys.map(k=>`<tr><td><b>${k}${k===20?'+':''}</b></td><td>${fW(R.reps[k].w)}</td><td class="muted">${fW(e1rm(R.reps[k].w,k))}</td><td class="muted">${fDateS(R.reps[k].at)}</td></tr>`).join('')}</table></div>`:'');
    if(R.e1)body+=`<div class="card"><h3 style="margin-bottom:6px">Percentatges del teu 1RM (${fW(R.e1.v)})</h3><table class="tbl"><tr><th>%</th><th>Pes</th><th>Reps aprox.</th></tr>${[[100,1],[95,2],[90,4],[85,6],[80,8],[75,10],[70,12],[65,15],[60,18]].map(([p,r])=>`<tr><td><b>${p}%</b></td><td>${fW(R.e1.v*p/100)}</td><td class="muted">${r}</td></tr>`).join('')}</table></div>`;
  }else{
    body=`<div class="card"><div class="list">
      <div class="li"><span class="grow muted">Nom en anglès</span><b>${esc(e.en||'–')}</b></div>
      <div class="li"><span class="grow muted">Múscul principal</span><b>${MUSCLES[e.muscle]}</b></div>
      <div class="li"><span class="grow muted">Secundaris</span><b>${(e.sec||[]).map(s=>MUSCLES[s]).join(', ')||'–'}</b></div>
      <div class="li"><span class="grow muted">Material</span><b>${EQUIP[e.equip]}</b></div>
      <div class="li"><span class="grow muted">Tipus</span><b>${TYPES[t]}</b></div>
      <div class="li"><span class="grow muted">Vegades fet</span><b>${H.length}</b></div></div></div>
      <div class="card"><h3>Notes</h3><textarea class="inp" id="exnotes" style="margin-top:8px" placeholder="Tècnica, ajustos de la màquina, seient a la posició 4…">${esc(e.notes||'')}</textarea></div>
      <button class="btn block" data-a="editExercise" data-id="${id}">${ic('edit')} Edita l'exercici</button>
      ${e.custom?`<button class="btn block bad" style="margin-top:10px" data-a="deleteExercise" data-id="${id}">${ic('trash')} Elimina</button>`:''}`;
  }
  return `<div class="vhead">${backBtn()}<div class="grow" style="min-width:0"><h1 style="font-size:21px" class="ell">${esc(e.name)}</h1><div class="small muted">${MUSCLES[e.muscle]} · ${EQUIP[e.equip]}</div></div><button class="ibtn" data-a="favEx" data-id="${esc(id)}" aria-label="${window.t('Preferit')}" style="font-size:20px;color:${(S.settings.favEx||[]).includes(id)?'var(--gold)':'var(--tx3)'}">${(S.settings.favEx||[]).includes(id)?'★':'☆'}</button></div>
  <div class="seg" style="margin-bottom:14px">${tabs.map(([k,l])=>`<button class="${k===tab?'on':''}" data-a="exTab" data-k="${k}">${l}</button>`).join('')}</div>${body}`;
};
AFTER.exercise=v=>{const n=$('#exnotes');if(n)n.onchange=()=>{const e=S.ex.get(v.id);if(!e)return;e.notes=n.value;DB.put('ex',e);toast('Notes desades')}};
function exMetrics(t){
  const W=v=>fW(v),R=v=>fmtN(v,0)+' reps',T=v=>fDur(v),D=v=>fDist(v);
  if(['wr','wbw'].includes(t))return[['e1','1RM estimat',W],['max','Pes màxim',W],['vol','Volum sessió',v=>fVol(v)],['bvol','Millor sèrie (vol.)',v=>fVol(v)],['reps','Reps totals',R]];
  if(t==='abw')return[['reps','Reps totals',R],['maxr','Reps màx.',R],['min','Assistència mín.',W]];
  if(t==='bw')return[['maxr','Reps màx.',R],['reps','Reps totals',R]];
  if(t==='dur')return[['maxt','Temps màx.',T],['tt','Temps total',T]];
  if(t==='dist')return[['dd','Distància',D],['tt','Temps',T],['pace','Ritme (min/km)',v=>fDur(v)+'/km']];
  if(t==='wd')return[['max','Pes màxim',W],['dd','Distància',D]];
  return[['max','Pes màxim',W],['maxt','Temps màx.',T]];
}
function metricVal(m,sets,t){
  const S2=sets.filter(isWork);if(!S2.length)return null;const mx=f=>Math.max(...S2.map(f));const sum=f=>S2.reduce((a,s)=>a+(f(s)||0),0);
  switch(m){case'e1':return mx(s=>s.r<=15?e1x(s.w,s.r,t):0)||null;case'max':return mx(s=>s.w||0)||null;case'vol':return sum(s=>setVol(s,t))||null;
  case'bvol':return mx(s=>setVol(s,t))||null;case'reps':return sum(s=>s.r)||null;case'maxr':return mx(s=>s.r||0)||null;
  case'min':{const v=S2.filter(s=>s.w!=null).map(s=>s.w);return v.length?Math.min(...v):null}
  case'maxt':return mx(s=>s.t||0)||null;case'tt':return sum(s=>s.t)||null;case'dd':return sum(s=>s.d)||null;
  case'pace':{const d=sum(s=>s.d),tt=sum(s=>s.t);return d&&tt?tt/(d/1000):null}}
  return null;
}
function recTiles(R,t){
  const tile=(l,v,s)=>`<div><span>${l}</span><b>${v}</b>${s?`<br><small>${s}</small>`:''}</div>`;
  const o=[];
  if(['wr','wbw'].includes(t)){
    o.push(tile('Pes màxim',R.w?fW(R.w.v):'–',R.w?`× ${R.w.r} · ${fDateS(R.w.at)}`:''));
    o.push(tile('1RM estimat',R.e1?fW(R.e1.v):'–',R.e1?`${fW(R.e1.w)} × ${R.e1.r}`:''));
    o.push(tile('Millor sèrie',R.vol?fVol(R.vol.v):'–',R.vol?`${fW(R.vol.w)} × ${R.vol.r}`:''));
    o.push(tile('Volum sessió',R.sessVol?fVol(R.sessVol.v):'–',R.sessVol?fDateS(R.sessVol.at):''));
  }else if(t==='abw'){o.push(tile('Reps màx.',R.r?R.r.v:'–',R.r?fDateS(R.r.at):''));o.push(tile('Menys assistència',R.w?fW(R.w.v):'–',R.w?`× ${R.w.r}`:''))}
  else if(t==='bw'){o.push(tile('Reps màx.',R.r?R.r.v:'–',R.r?fDateS(R.r.at):''))}
  if(usesT(t))o.push(tile('Temps màx.',R.t?fDur(R.t.v):'–',R.t?fDateS(R.t.at):''));
  if(usesD(t))o.push(tile('Distància màx.',R.d?fDist(R.d.v):'–',R.d?fDateS(R.d.at):''));
  if(t==='wd'||t==='wt')o.push(tile('Pes màxim',R.w?fW(R.w.v):'–',''));
  return o.join('');
}
function histEntry({w,x},t){
  return `<div class="card tap" data-a="openWorkout" data-id="${w.id}"><div class="row between" style="margin-bottom:6px"><b class="ell">${esc(w.name||'Entrenament')}</b><span class="small muted">${fDateS(w.start)}</span></div>
  ${x.notes?`<div class="small muted" style="margin-bottom:6px">📝 ${esc(x.notes)}</div>`:''}
  ${setLines(x.sets,t)}</div>`;
}
function setLines(sets,t){let n=0;return sets.map(s=>{const lbl=s.type==='w'?'E':s.type==='f'?'F':s.type==='d'?'D':++n;return `<div class="hset"><span class="n ${s.type||''}">${lbl}</span><span class="grow">${fmtSet(s,t)}</span>${t==='wr'&&s.w&&s.r&&s.r<=15&&s.type!=='w'?`<span class="dim small">1RM ${fmtN(toDisp(e1rm(s.w,s.r)),1)}</span>`:''}</div>`}).join('')}

/* --- Historial --- */
/* filtres de l'historial: text (nom, exercici, notes), tipus d'activitat, període i només amb rècords */
const hfCfg=()=>S.ui.hf||(S.ui.hf={q:'',type:'all',per:'all',from:'',to:'',pr:false});
function histKind(w){return w.gps?'s:'+(w.gps.sport||'other'):'gym'}
function histFiltered(){const f=hfCfg();const q=normTxt(f.q);const now=new Date();let a=0,b=Infinity;
  if(f.per==='30')a=Date.now()-30*DAY;else if(f.per==='month')a=new Date(now.getFullYear(),now.getMonth(),1).getTime();
  else if(f.per==='year')a=new Date(now.getFullYear(),0,1).getTime();else if(f.per==='custom'){if(f.from)a=new Date(f.from+'T00:00').getTime();if(f.to)b=new Date(f.to+'T23:59:59').getTime()}
  return S.workouts.filter(w=>{if(w.start<a||w.start>b)return false;if(f.type!=='all'&&histKind(w)!==f.type)return false;
    if(f.pr&&!workoutPRs(w).length)return false; // les sèries desades no porten la marca de rècord: es calcula
    if(q){const txt=normTxt([w.name,w.notes,...(w.exercises||[]).flatMap(x=>{const e=exOf(x.exId);return [e.name,e.en||'',window.t(e.name)]}),w.gps?window.t(sportOf(w.gps.sport).name):''].join(' '));if(!q.split(' ').every(z=>txt.includes(z)))return false}
    return true})}
const normTxt=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
function histFilterBar(){const f=hfCfg();const kinds=[...new Set(S.workouts.map(histKind))];
  const kl=k=>k==='gym'?'🏋️ '+t('Força'):(()=>{const s=typeof sportOf==='function'?sportOf(k.slice(2)):{emo:'',name:k.slice(2)};return s.emo+' '+t(s.name)})();
  const active=f.q||f.type!=='all'||f.per!=='all'||f.pr;
  return `<div class="row" style="margin-bottom:8px"><input class="inp grow" id="hfq" placeholder="${t('Busca per nom, exercici o nota')}" value="${esc(f.q)}" autocomplete="off"><button class="btn${S.ui.hfOpen||active?' pri':''}" data-a="hfToggle" aria-label="${t('Filtres')}">${ic('filter')}</button></div>
  ${S.ui.hfOpen?`<div class="card" style="margin-bottom:10px">
    <div class="small muted" style="margin-bottom:6px">${t('Tipus')}</div><div class="chips" style="flex-wrap:wrap;margin-bottom:10px"><button class="chip ${f.type==='all'?'on':''}" data-a="hfSet" data-k="type" data-v="all">${t('Tots')}</button>${kinds.map(k=>`<button class="chip ${f.type===k?'on':''}" data-a="hfSet" data-k="type" data-v="${esc(k)}">${esc(kl(k))}</button>`).join('')}</div>
    <div class="small muted" style="margin-bottom:6px">${t('Període')}</div><div class="chips" style="flex-wrap:wrap;margin-bottom:8px">${[['all','Sempre'],['30','Últims 30 dies'],['month','Aquest mes'],['year','Aquest any'],['custom','Entre dates']].map(([v,l])=>`<button class="chip ${f.per===v?'on':''}" data-a="hfSet" data-k="per" data-v="${v}">${t(l)}</button>`).join('')}</div>
    ${f.per==='custom'?`<div class="row" style="gap:8px;margin-bottom:8px"><div class="field grow" style="margin:0"><label>${t('Des de')}</label><input type="date" class="inp" id="hffrom" value="${esc(f.from)}"></div><div class="field grow" style="margin:0"><label>${t('Fins a')}</label><input type="date" class="inp" id="hfto" value="${esc(f.to)}"></div></div>`:''}
    <label class="row" style="gap:8px;margin:6px 0 4px"><input type="checkbox" id="hfpr" ${f.pr?'checked':''}> ${t('Només amb rècords')} 🏆</label>
    ${active?`<button class="btn sm ghost" data-a="hfClear" style="padding-left:0">${t('Treu els filtres')}</button>`:''}</div>`:''}`}
function histRow(w){const st=wkStats(w);const d=new Date(w.start);
  return `<div class="card hrow" data-a="openWorkout" data-id="${w.id}"><b class="hd">${d.getDate()}<small>${({ca:['dg','dl','dt','dc','dj','dv','ds'],es:['do','lu','ma','mi','ju','vi','sá'],en:['Su','Mo','Tu','We','Th','Fr','Sa']}[LANG]||['dg','dl','dt','dc','dj','dv','ds'])[d.getDay()]}</small></b><div class="grow" style="min-width:0"><b class="ell" style="display:block">${esc(w.name||'Entrenament')}</b><span class="small muted">${fDur(st.dur)}${st.vol?' · '+fVol(st.vol):''}${w.gps&&w.gps.dist?' · '+fKm(w.gps.dist):''}${st.sets?' · '+st.sets+' '+t('sèries'):''}</span></div>${workoutPRs(w).length?`<span class="pill gold">${ic('trophy')}</span>`:''}</div>`}
VIEWS.history=()=>{
  if(!S.workouts.length)return `<div class="vhead"><h1>Historial</h1></div><div class="card empty"><div class="big">🗓️</div><b>Encara no hi ha entrenaments</b><p class="small">Tot el que facis quedarà guardat per sempre, sense límit.</p></div>`;
  const f=hfCfg();const filt=f.q||f.type!=='all'||f.per!=='all'||f.pr;const ALL=filt?histFiltered():S.workouts;
  const lim=S.ui.histLim||30;const list=ALL.slice(0,lim);
  let out='',cur='',curW=0;const cmp=!!S.ui.histCompact;
  const tot=ws=>{const v=ws.reduce((a,x)=>a+wkStats(x).vol,0),h=ws.reduce((a,x)=>a+(x.end&&x.start?(x.end-x.start):0),0)/36e5,km=ws.reduce((a,x)=>a+(x.gps&&x.gps.dist||0),0)/1000;
    return `${ws.length} entr. · ${h<1?Math.round(h*60)+' min':fmtN(h,1)+' h'}${v?' · '+fVol(v):''}${km?' · '+fmtN(km,1)+' km':''}`};
  list.forEach(w=>{const d=new Date(w.start);const k=d.getFullYear()+'-'+d.getMonth();
    if(k!==cur){cur=k;curW=0;const ms=ALL.filter(x=>{const y=new Date(x.start);return y.getFullYear()===d.getFullYear()&&y.getMonth()===d.getMonth()});
      out+=`<div class="sec"><h2>${cap(MES[d.getMonth()])} ${d.getFullYear()}</h2><span class="small muted">${tot(ms)}</span></div>`}
    const wk=weekStart(w.start);if(wk!==curW){curW=wk;const ws=ALL.filter(x=>weekStart(x.start)===wk);
      out+=`<div class="hweek tiny dim">${t('Setmana del')} ${new Date(wk).getDate()} ${MES[new Date(wk).getMonth()].slice(0,3)} · ${tot(ws)}</div>`}
    out+=cmp?histRow(w):workoutCard(w)});
  const sum=filt?(()=>{const v=ALL.reduce((a,x)=>a+wkStats(x).vol,0),mins=ALL.reduce((a,x)=>a+(x.end&&x.start?(x.end-x.start)/6e4:0),0),km=ALL.reduce((a,x)=>a+(x.gps&&x.gps.dist||0),0)/1000;
    return `<div class="card small" style="margin-bottom:6px"><b>${ALL.length}</b> ${t('entrenaments')} · ${Math.round(mins/60)} h${v?' · '+fVol(v):''}${km?' · '+km.toFixed(1)+' km':''}</div>`})():'';
  return `<div class="vhead"><h1 class="grow">Historial</h1><button class="chip ${cmp?'on':''}" data-a="histCompact">${ic('list')} ${t('Compacte')}</button></div>${histFilterBar()}${sum}${out||`<div class="card empty small">${t('Cap entrenament amb aquests filtres')}</div>`}
  ${ALL.length>lim?`<button class="btn block" data-a="moreHist">Mostra'n més</button>`:''}`;
};
AFTER.history=()=>{const q=$('#hfq');if(q){let T=0;q.oninput=()=>{clearTimeout(T);T=setTimeout(()=>{hfCfg().q=q.value;S.ui.histLim=30;render(true);const n=$('#hfq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},250)}}
  const fr=$('#hffrom'),to=$('#hfto'),pr=$('#hfpr');if(fr)fr.onchange=()=>{hfCfg().from=fr.value;render(true)};if(to)to.onchange=()=>{hfCfg().to=to.value;render(true)};if(pr)pr.onchange=()=>{hfCfg().pr=pr.checked;render(true)}};
VIEWS.workout=({id})=>{
  const w=S.workouts.find(x=>x.id===id);if(!w)return `<div class="vhead">${backBtn()}<h1>No trobat</h1></div>`;
  if(w.gps)return gpsDetail(w);
  const st=wkStats(w);const prs=workoutPRs(w);const prSet=new Set(prs.map(p=>p.exId));
  const groups=ssColors(w.exercises);
  return `<div class="vhead">${backBtn()}<div class="grow" style="min-width:0"><h1 style="font-size:21px" class="ell">${esc(w.name||'Entrenament')}</h1><div class="small muted">${fDate(w.start)} · ${fTime(w.start)}</div></div><button class="btn sm" data-a="editWorkout" data-id="${w.id}">${ic('edit')} ${t('Edita')}</button><button class="ibtn" data-a="workoutMenu" data-id="${w.id}">${ic('dots')}</button></div>
  <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fDurLong(st.dur)}</b><span>Durada</span></div><div class="stat"><b>${fVol(st.vol)}</b><span>Volum</span></div><div class="stat"><b>${st.sets}</b><span>Sèries</span></div></div>${kcalLine(w)}${typeof effortLine==='function'?effortLine(w):''}
  ${w.notes?`<div class="card small muted">📝 ${esc(w.notes)}</div>`:''}
  ${w.pain&&w.pain.lvl!=null?`<div class="card small">Molèsties: <b style="color:${painCol(w.pain.lvl)}">${w.pain.lvl}/10</b>${w.pain.zone?' · '+esc(w.pain.zone):''}${w.pain.side?' · '+sideTxt(w.pain.side):''}</div>`:''}
  ${prs.length?`<div class="card" style="background:rgba(255,200,61,.1)"><b style="color:var(--gold)">${ic('trophy')} ${prs.length} ${prs.length===1?'rècord':'rècords'}</b>${prs.map(p=>`<div class="small" style="margin-top:4px">${esc(exOf(p.exId).name)}: ${p.txt}</div>`).join('')}</div>`:''}
  ${w.exercises.map((x,i)=>{const e=exOf(x.exId);return `<div class="card ${groups[i]?'':''}" style="${groups[i]?`border-left:4px solid ${groups[i]}`:''}"><div class="row" style="margin-bottom:8px;cursor:pointer" data-a="openEx" data-id="${e.id}">${avatar(e)}<div class="grow" style="min-width:0"><b class="ell" style="display:block;color:var(--ac)">${esc(e.name)}${prSet.has(e.id)?' 🏆':''}</b><span class="small muted">${groups[i]?'Supersèrie · ':''}${MUSCLES[e.muscle]}</span></div></div>${x.notes?`<div class="small muted" style="margin-bottom:6px">📝 ${esc(x.notes)}</div>`:''}${x.voice&&x.voice.length&&typeof vnChips==='function'?`<div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:6px">🎤 ${vnChips(x,false)}</div>`:''}${setLines(x.sets,e.type)}</div>`}).join('')}
  ${hrCard(w)}
  <div class="col"><button class="btn block" data-a="replay" data-id="${w.id}">${ic('play')} Replay a càmera ràpida</button><button class="btn block" data-a="shareCards" data-id="${w.id}">${ic('share')} Comparteix</button><button class="btn block" data-a="strava" data-id="${w.id}">${w.strava?'Veure a Strava':'Penja a Strava'}</button><button class="btn pri block" data-a="repeatWorkout" data-id="${w.id}">${ic('replay')} Repeteix aquest entrenament</button></div>`;
};
function ssColors(exs){const cols=['#3b82f6','#ec4899','#22c55e','#a855f7','#eab308','#06b6d4'];const map={};let n=0;
  return exs.map(x=>{if(x.ss==null)return null;const cnt=exs.filter(y=>y.ss===x.ss).length;if(cnt<2)return null;if(!(x.ss in map))map[x.ss]=cols[n++%cols.length];return map[x.ss]})}

/* --- Progrés / perfil --- */
VIEWS.profile=()=>{
  const tot=S.workouts.length;const vol=S.workouts.reduce((a,w)=>a+wkStats(w).vol,0);const dur=S.workouts.reduce((a,w)=>a+wkStats(w).dur,0);
  const per=S.ui.musclePer||30;const lastM=S.measures.find(m=>m.weight);
  const wpts=S.measures.filter(m=>m.weight).map(m=>({x:m.date,y:toDisp(m.weight)})).reverse();
  const bk=S.settings.lastBackup;const bkOld=tot&&(!bk||Date.now()-bk>30*DAY)&&!(typeof syncOn==='function'&&syncOn());
  const tab=S.ui.progTab||'dash';
  const TABS=[['dash','Resum'],['muscles','Músculs'],['strength','Força'],['body','Cos'],['more','Dades']];
  const wk=weekStart(Date.now());const inW=(t0,t1)=>S.workouts.filter(w=>w.start>=t0&&w.start<t1);
  const tw=inW(wk,weekAgo(wk,-1)),lw=inW(weekAgo(wk,1),wk);const vT=tw.reduce((a,w)=>a+wkStats(w).vol,0),vL=lw.reduce((a,w)=>a+wkStats(w).vol,0);
  const goal=S.settings.weekGoal||3;const streak=weekStreak();
  const recentPR=S.workouts.slice(0,20).flatMap(w=>workoutPRs(w).map(p=>({...p,at:w.start}))).slice(0,3);
  const tile=(k,emo,ti,sub)=>`<button class="card ptile" data-a="progTab" data-k="${k}"><span style="font-size:24px">${emo}</span><b>${ti}</b><span class="small muted">${sub}</span></button>`;
  const head=`<div class="vhead"><h1>Progrés</h1><button class="ibtn" data-a="settings">${ic('gear')}</button></div>
  <div class="chips ptabs">${TABS.map(([k,l])=>`<button class="chip ${k===tab?'on':''}" data-a="progTab" data-k="${k}">${l}</button>`).join('')}</div>`;
  if(tab==='muscles')return head+`
  <div class="sec"><h2>Distribució muscular</h2></div>
  <div class="seg" style="margin-bottom:10px">${[[7,'7 dies'],[30,'30 dies'],[90,'3 mesos'],[365,'1 any']].map(([k,l])=>`<button class="${per===k?'on':''}" data-a="musclePer" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="card">${heatBody(muscleSets(Date.now()-per*DAY))}</div>
  ${muscleCard(per).replace(/<div class="sec">.*?<\/div>/,'')||'<div class="card empty small">Sense dades en aquest període</div>'}
  <div class="sec"><h2>Sèries per múscul i setmana</h2></div><div class="card">${weeklyMuscleTable(6)}</div>
  ${(()=>{const T=topExercises(Date.now()-per*DAY);return T.length?`<div class="sec"><h2>Exercicis principals</h2></div><div class="card list">${T.map(([id,n],i)=>`<div class="li" data-a="openEx" data-id="${id}" style="cursor:pointer"><b class="dim" style="width:18px">${i+1}</b>${avatar(exOf(id))}<span class="grow ell">${esc(exOf(id).name)}</span><span class="pill">${n} sèries</span></div>`).join('')}</div>`:''})()}
  ${(()=>{const R=progressRanking(Date.now()-Math.max(per,30)*DAY);return R.length?`<div class="sec"><h2>Rànquing de progrés</h2><span class="small muted">1RM estimat</span></div><div class="card list">${R.map((r,i)=>`<div class="li" data-a="openEx" data-id="${r.id}" style="cursor:pointer"><b class="dim" style="width:18px">${i+1}</b>${avatar(exOf(r.id))}<div class="grow" style="min-width:0"><b class="ell" style="display:block">${esc(exOf(r.id).name)}</b><span class="small muted">${fW(r.now)}</span></div><span class="pill ${r.pct>0?'ok':''}">${r.pct>0?'+':''}${fmtN(r.pct,1)}%</span></div>`).join('')}</div>`:''})()}`;
  if(tab==='strength')return head+`
    <div class="row" style="margin:4px 0 12px"><button class="btn block" data-a="monthReport">${ic('chart')} Informe mensual</button></div>
  ${typeof strengthCard==='function'?strengthCard():''}
  ${typeof badgesCard==='function'?badgesCard():''}`;
  if(tab==='body')return head+`
  ${soreCard()}
  <div class="sec"><h2>Mesures corporals</h2><button data-a="addMeasure">+ Afegeix</button></div>
  <div class="card">${lastM?`<div class="row between"><div><span class="small muted">Pes actual</span><h2>${fW(lastM.weight)}</h2></div>${S.settings.heightCm&&bodyOn()?`<span class="pill">IMC ${fmtN(lastM.weight/((S.settings.heightCm/100)**2),1)}</span>`:''}</div>${lineChart(wpts,{fmt:v=>fmtN(v,1)+' '+U()})}`:'<div class="empty small">Registra el pes i les mesures per veure com evolucionen.</div>'}
    <div class="row" style="gap:8px;margin-top:10px">${S.measures.length?`<button class="btn sm grow" data-a="measures">Totes les mesures</button>`:''}<button class="btn sm grow" data-a="photos">📷 Fotos de progrés</button></div></div>
  ${painCard()}`;
  if(tab==='more')return head+`
  <div class="card menu" style="padding:2px 12px">
    <button data-a="connectHub">${ic('download')}<span class="grow">${t('Connectivitat')}<span class="small muted" style="display:block">Strava, ${IS_APK?'Health Connect, ':''}Hevy, GPX, ${t('pulsòmetre, còpies')}</span></span>${ic('right','dim')}</button>
    <button data-a="friends">${ic('users')}<span class="grow">Social i sincronització</span>${ic('right','dim')}</button>
    <button data-a="wrapped">🎁<span class="grow">El teu any (resum per compartir)</span>${ic('right','dim')}</button>
    <button data-a="monthly">📆<span class="grow">${t('El teu mes (resum per compartir)')}</span>${ic('right','dim')}</button>
    <button data-a="routes">🗺️<span class="grow">${t('Les meves rutes')}<span class="small muted" style="display:block">${t('Crea rutes i envia-les al rellotge')}</span></span>${ic('right','dim')}</button>
    <button data-a="heatMap">🔥<span class="grow">${t('Mapa de calor')}<span class="small muted" style="display:block">${t('Tots els teus recorreguts junts')}</span></span>${ic('right','dim')}</button>
    <button data-a="calSheet">📅<span class="grow">${t('Calendari')}<span class="small muted" style="display:block">${t('Rutines programades i pla de cursa')}</span></span>${ic('right','dim')}</button>
    <button data-a="racePlan">🏁<span class="grow">${t('Pla per a una cursa')}</span>${ic('right','dim')}</button>
    <button data-a="settings">${ic('gear')}<span class="grow">Configuració</span>${ic('right','dim')}</button></div>
  <p class="small muted center" style="margin-top:14px">${t('Les calculadores (discos, escalfament, 1RM) i els temporitzadors són al botó ⏱ de l\'entrenament.')}</p>
  <p class="center tiny dim" style="margin-top:20px">Ferro · sense anuncis ni límits. Les dades són teves.<br><span id="persist"></span></p>`;
  return head+`
  ${bkOld?`<div class="card row" style="background:var(--acbg)"><div class="grow small"><b>Fes una còpia de seguretat</b><br><span class="muted">${bk?'L\'última és de fa '+Math.round((Date.now()-bk)/DAY)+' dies':'Encara no n\'has fet cap'}. Les dades només viuen en aquest mòbil.</span></div><button class="btn pri sm" data-a="exportJSON">Desa</button></div>`:''}
  ${typeof xpCard==='function'?xpCard():''}
  <div class="card"><div class="row between"><h3>Aquesta setmana</h3><span class="small muted">${tw.length}/${goal} ${t('entrenaments')}</span></div>
    <div class="wbar" style="margin:8px 0 10px"><i style="width:${Math.min(100,tw.length/goal*100)}%"></i></div>
    <div class="row small" style="gap:16px;flex-wrap:wrap"><span>${ic('dumb','dim')} ${fVol(vT)}${vL?` <span style="color:${vT>=vL?'var(--ok)':'var(--tx3)'}">(${vT>=vL?'+':''}${Math.round((vT-vL)/vL*100)}% ${t('vs setmana passada')})</span>`:''}</span><span>${ic('fire','dim')} ${streak} ${streak===1?t('setmana seguida'):t('setmanes seguides')}</span></div></div>
  <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${tot}</b><span>Entrenaments</span></div><div class="stat"><b>${fVol(vol)}</b><span>Volum total</span></div><div class="stat"><b>${Math.round(dur/3600)} h</b><span>Temps total</span></div></div>
  ${coachCard()}
  ${typeof loadCard==='function'?loadCard():''}${typeof fitnessCard==='function'?fitnessCard():''}
  ${typeof runPRCard==='function'?runPRCard():''}
  ${typeof predCard==='function'?predCard():''}
  <div class="card">${calendarHTML()}</div>
  <div class="sec"><h2>Últimes 12 setmanes</h2></div>
  <div class="card">${weeklyBars(S.ui.homeMetric||'n')}
    <div class="seg" style="margin-top:12px">${[['n','Entrenaments'],['v','Volum'],['t','Temps']].map(([k,l])=>`<button class="${(S.ui.homeMetric||'n')===k?'on':''}" data-a="homeMetric" data-k="${k}">${l}</button>`).join('')}</div></div>
  ${recentPR.length?`<div class="sec"><h2>Últims rècords</h2></div><div class="card list">${recentPR.map(p=>`<div class="li" data-a="openEx" data-id="${p.exId}" style="cursor:pointer">${ic('trophy')}<div class="grow"><b>${esc(exOf(p.exId).name)}</b><div class="small muted">${p.txt} · ${relDay(p.at)}</div></div></div>`).join('')}</div>`:''}
  <div class="sec"><h2>Més</h2></div>
  <div class="pgrid">${tile('muscles','💪','Músculs','Distribució i sèries')}${tile('strength','🏆','Força','Nivell, rànquing, insígnies')}${tile('body','📏','Cos','Mesures, fotos, molèsties')}${tile('more','🧰','Dades','Importa, connecta, còpies')}</div>`;
};
AFTER.profile=async()=>{try{if(navigator.storage&&navigator.storage.persisted){const p=await navigator.storage.persisted();const el=$('#persist');if(el)el.textContent=p?'Emmagatzematge protegit ✓':'Instal·la l\'app a la pantalla d\'inici per protegir les dades.'}}catch(e){}};

VIEWS.measures=()=>{
  const F=MEASURE_FIELDS;const sel=S.ui.mField||'weight';const f=F.find(x=>x[0]===sel);
  const pts=S.measures.filter(m=>m[sel]!=null).map(m=>({x:m.date,y:f[2]==='kg'?toDisp(m[sel]):m[sel]})).reverse();
  return `<div class="vhead">${backBtn()}<h1 class="grow">Mesures</h1><button class="ibtn" data-a="addMeasure">${ic('plus')}</button></div>
  <div class="chips">${F.map(([k,l])=>`<button class="chip ${k===sel?'on':''}" data-a="mField" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="card">${lineChart(pts,{fmt:v=>fmtN(v,1)+' '+(f[2]==='kg'?U():f[2])})}</div>
  <div class="card list">${S.measures.map(m=>`<div class="li" data-a="editMeasure" data-id="${m.id}" style="cursor:pointer"><div class="grow"><b>${fDate(m.date)}</b><div class="small muted">${F.filter(x=>m[x[0]]!=null).map(x=>`${x[1]} ${x[2]==='kg'?fW(m[x[0]]):fmtN(m[x[0]],1)+' '+x[2]}`).join(' · ')}</div></div>${ic('right','dim')}</div>`).join('')||'<div class="empty small">Sense mesures</div>'}</div>`;
};
const MEASURE_FIELDS=[['weight','Pes','kg'],['fat','Greix','%'],['waist','Cintura','cm'],['chest','Pit','cm'],['arm','Braç','cm'],['thigh','Cuixa','cm'],['hips','Maluc','cm'],['neck','Coll','cm'],['calf','Bessó','cm'],['shoulders','Espatlles','cm']];

function coachCard(){const t=coachWeek();if(!t.length)return'';return `<div class="card coachc"><div class="row" style="margin-bottom:6px"><span style="font-size:22px">🧠</span><h3 class="grow">Entrenador</h3><span class="small muted">últims 7 dies</span></div>${t.map(x=>`<div class="small" style="margin:6px 0">• ${x}</div>`).join('')}</div>`}

/* ===== primer ús i instal·lació ===== */
let _installEvt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();_installEvt=e;if(window._ferroReady&&S.ui&&S.ui.tab==='home'&&!document.querySelector('.layer'))try{render(true)}catch(x){}});
addEventListener('appinstalled',()=>{_installEvt=null;toast('Ferro instal·lat ✓');try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}});
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const IS_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const INSTALL_HELP=()=>IS_IOS?'Toca el botó Compartir ⬆️ (a baix o a dalt de la pantalla) i després «Afegeix a la pantalla d\'inici».':'Al menú ⋮ de Chrome, toca «Instal·la l\'aplicació».';
const notifOk=()=>IS_APK||'Notification' in window;
function installHelp(){if(!IS_IOS){toast(INSTALL_HELP());return}openSheet({title:'Instal·la Ferro',body:`<div class="card"><b>1.</b> ${INSTALL_HELP()}<br><b>2.</b> Obre Ferro des de la icona nova.</div>
  <p class="tiny dim" style="margin:10px 0 14px">A l'iPhone, l'app instal·lada té les dades separades de Safari: si ja tens entrenaments aquí, fes abans Progrés → Desa una còpia de seguretat i restaura-la a l'app.</p><button class="btn pri block" data-close>D'acord</button>`})}
/* quan el navegador no deixa fer notificacions: a l'iPhone cal tenir l'app a la pantalla d'inici */
function notifHelp(){if(IS_IOS&&!isStandalone()){openSheet({title:'Avisos a l\'iPhone',body:`<p class="muted" style="margin:0 0 12px">A l'iPhone, els avisos només funcionen si Ferro està afegida a la pantalla d'inici i l'obres des d'allà.</p>
  <div class="card"><b>1.</b> ${INSTALL_HELP()}<br><b>2.</b> Obre Ferro des de la icona nova.<br><b>3.</b> Torna a Configuració i activa els avisos.</div>
  <p class="tiny dim" style="margin:10px 0 14px">Les teves dades no passen soles a l'app instal·lada: abans fes Progrés → Desa una còpia de seguretat, i després restaura-la allà.</p>
  <button class="btn pri block" data-close>D'acord</button>`});return}
  toast(IS_IOS?'Cal iOS 16.4 o més nou per rebre avisos':'Aquest navegador no permet notificacions')}
function onboardHTML(){
  const fresh=!S.workouts.length&&!S.routines.length;const inst=!isStandalone();
  const noAcct=typeof FB_CONFIG!=='undefined'&&FB_CONFIG&&!localStorage.getItem('ferro-fb');
  // recordatori amable per a qui fa servir Ferro sense compte
  const nag=noAcct&&!fresh&&S.workouts.length>=3&&!S.settings.noLoginNag?`<div class="card row" style="gap:12px"><div style="font-size:30px">☁️</div><div class="grow"><b>No perdis els teus entrenaments</b><div class="small muted">Entra amb Google per tenir-los a tots els dispositius i entrenar amb amics.</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri sm" data-a="fbSignIn">Entra amb Google</button><button class="btn ghost sm" data-a="noLoginNag">Ara no</button></div></div></div>`:'';
  // la benvinguda ja no pregunta el cos ni els avisos: ho demanem després del primer entrenament
  const prof=!fresh&&S.workouts.length>=1&&!S.settings.birth&&!S.settings.heightCm&&!S.settings.noProfNag?`<div class="card row" style="gap:12px"><div style="font-size:30px">⚖️</div><div class="grow"><b>${t('Completa el perfil')}</b><div class="small muted">${t('Edat, pes i sexe serveixen per a les calories, les zones de pulsacions i el nivell de força. També pots activar els avisos.')}</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri sm" data-a="profNag">${t('Configura')}</button><button class="btn ghost sm" data-a="noProfNag">${t('Ara no')}</button></div></div></div>`:'';
  // còpia setmanal: un toc i va al menú de compartir (Drive, correu…) o es descarrega
  const bk=+S.settings.lastBackup||0,bkSn=+localStorage.getItem('ferro-bk-snooze')||0;
  const bkNag=S.workouts.length>=3&&Date.now()-bk>7*DAY&&Date.now()>bkSn?`<div class="card row" style="gap:12px"><div style="font-size:30px">📦</div><div class="grow"><b>${t('Còpia de seguretat setmanal')}</b><div class="small muted">${t(bk?'Fa més d\'una setmana de l\'última.':'Encara no n\'has fet cap.')} ${t(IS_APK?'Desa-la al teu Google Drive en un toc.':'Es descarrega en un fitxer: guarda\'l al Drive o on vulguis.')}</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn pri sm" data-a="exportJSON">${t('Desa la còpia')}</button><button class="btn ghost sm" data-a="bkSnooze">${t('Ara no')}</button></div></div></div>`:'';
  if(!fresh&&!(inst&&_installEvt))return bkNag+prof+nag;
  if(!fresh)return `<div class="card row" style="gap:12px"><div style="font-size:34px">📲</div><div class="grow"><b>Instal·la Ferro</b><div class="small muted">Té icona pròpia, s'obre més ràpid i protegeix les dades.</div></div><button class="btn pri sm" data-a="installApp">Instal·la</button></div>`;
  const step=(n,t,sub,btn)=>`<div class="li" style="gap:12px"><div class="av" style="background:var(--ac);color:#fff">${n}</div><div class="grow"><b>${t}</b><div class="small muted">${sub}</div></div>${btn}</div>`;
  const signedIn=typeof FB!=='undefined'&&FB.user;
  return `<div class="card"><h3 style="margin-bottom:4px">Et donem la benvinguda a Ferro 👋</h3><p class="small muted" style="margin:0 0 6px">Uns passos i a entrenar:</p><div class="list">
    ${noAcct?step('☁️','Entra amb Google','Si ja fas servir Ferro en un altre dispositiu, hi tindràs totes les dades.','<button class="btn pri sm" data-a="fbSignIn">Entra</button>'):''}
    ${signedIn?step('☁️','Tens dades en un altre dispositiu?','Obre-hi Ferro amb el mateix compte i espera l\'avís «Sincronitzant». Després torna aquí.','<button class="btn sm" data-a="syncNow">Comprova</button>'):''}
    ${step(1,'Porta el teu historial','Importa l\'exportació CSV de Hevy (o una còpia de Ferro).','<button class="btn sm" data-a="importHevy">Importa</button>')}
    ${step(2,'Prepara les rutines','Crea-les tu o afegeix-ne de fetes (escalfaments, estiraments…).','<button class="btn sm" data-a="routineTemplates">Rutines fetes</button>')}
    ${inst?step(3,'Instal·la l\'app',_installEvt?'Queda a la pantalla d\'inici i les dades queden protegides.':INSTALL_HELP(),_installEvt?'<button class="btn pri sm" data-a="installApp">Instal·la</button>':''):''}</div></div>`;
}


// tecla Esc: tanca el full de dalt (teclat i lectors de pantalla)
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const L=topSheet();if(L&&(!L.guard||L.guard())){e.preventDefault();closeSheet(L)}});

/* dies de festa: l'inici felicita en lloc de dir bon dia */
function easterDate(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;return new Date(y,mo-1,da)}
function holidayGreet(d){const m=d.getMonth()+1,day=d.getDate(),k=m*100+day;
  const F={1225:'Bon Nadal 🎄',1226:'Bon Sant Esteve',1231:'Bona entrada d\'any 🥂',101:'Bon any nou 🎉',106:'Bon dia de Reis 👑',423:'Bon Sant Jordi 🌹',623:'Bona revetlla 🎆',624:'Bon Sant Joan',911:'Bona Diada',1031:'Bona Castanyada 🌰'};
  if(F[k])return F[k];const e=easterDate(d.getFullYear());const dd=Math.round((new Date(d.getFullYear(),m-1,day)-e)/864e5);
  return dd===0||dd===1?'Bona Pasqua 🐣':null}
