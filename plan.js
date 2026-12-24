'use strict';
/* ===== Predicció de temps de cursa, pla per a una cursa i calendari d'entrenaments ===== */

/* --- VDOT (Daniels i Gilbert, "Oxygen Power", 1979) ---
   Consum d'oxigen d'una velocitat (m/min) i fracció del màxim que es pot mantenir durant t minuts. */
const vdVO2=v=>-4.60+0.182258*v+0.000104*v*v;
const vdPct=m=>0.8+0.1894393*Math.exp(-0.012778*m)+0.2989558*Math.exp(-0.1932605*m);
const vdot=(d,sec)=>{const m=sec/60;return vdVO2(d/m)/vdPct(m)};
// temps previst per a una distància amb un VDOT (cerca binària: com més temps, menys VDOT)
function vdPredict(vd,d){let lo=d/400*60,hi=d/40*60;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(vdot(d,mid)>vd)lo=mid;else hi=mid}return Math.round((lo+hi)/2)}
// ritme (s/km) a una fracció del VO2 màxim
function vdPace(vd,f){const o=vd*f;const a=0.000104,b=0.182258,c=-4.60-o;const v=(-b+Math.sqrt(b*b-4*a*c))/(2*a);return Math.round(60000/v)}
function vdPaces(vd){return {E:vdPace(vd,.70),M:Math.round(vdPredict(vd,42195)/42.195),T:vdPace(vd,.88),I:vdPace(vd,.975)}}
/* dia relatiu també cap al futur: avui, demà, o el dia de la setmana */
function dayLbl(t){const a=new Date();a.setHours(0,0,0,0);const b=new Date(t);b.setHours(0,0,0,0);const n=Math.round((b-a)/DAY);const T=window.t;
  return n===0?T('avui'):n===1?T('demà'):n===-1?T('ahir'):fDate(t)}
const fPk=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}/km`;
/* forma actual: el millor VDOT dels últims 4 mesos, de curses de 3 km o més (sencera o el millor tram de 5/10 km) */
function myVdot(){const from=Date.now()-120*DAY;let best=null;
  for(const w of S.workouts){if(w.start<from)continue;const g=w.gps;if(!g||!BE_SPORTS.includes(g.sport)||g.sport==='trail')continue;
    const c=[];if(g.dist>=3000&&g.moving>0)c.push(vdot(g.dist,g.moving));
    const b=bestEffortsOf(w)||{};for(const m of [5000,10000,21097])if(b[m])c.push(vdot(m,b[m]));
    for(const v of c)if(v>20&&v<85&&(!best||v>best.v))best={v,w}}
  return best}
const PRED_D=[[5000,'5 km'],[10000,'10 km'],[21097,'Mitja marató'],[42195,'Marató']];
function predCard(){const B=myVdot();const T=window.t;
  if(!B)return '';
  return `<div class="sec"><h2>${T('Predicció de temps')}</h2></div><div class="card">
    <div class="stats" style="grid-template-columns:repeat(2,1fr)">${PRED_D.map(([d,l])=>{const s=vdPredict(B.v,d);return `<div class="stat"><b>${fDur(s)}</b><span>${T(l)} · ${fPk(s/(d/1000))}</span></div>`}).join('')}</div>
    <div class="tiny dim" style="margin-top:8px">${T('Estimació amb la fórmula de Daniels (VDOT)')} ${B.v.toFixed(1)}, ${T('a partir de la teva millor cursa dels últims 4 mesos')}. ${T('Només val si entrenes per a aquella distància.')}</div>
    <button class="btn ghost" style="margin-top:10px;width:100%" data-a="racePlan">🏁 ${S.settings.race?T('Veure el pla de cursa'):T('Prepara una cursa')}</button></div>`}

/* --- pla per a una cursa: 3 sortides per setmana (qualitat, suau i llarga), amb descàrrega cada 4 setmanes i afinament final --- */
const ymdL=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const ymdT=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d).getTime()};
const RACE_D=[[5000,'5 km'],[10000,'10 km'],[21097,'Mitja marató'],[42195,'Marató']];
const RACE_PEAK={5000:9000,10000:14000,21097:19000,42195:30000};
function raceVdot(R){const cur=myVdot();const goal=R.goal>0?vdot(R.d,R.goal):null;
  // s'entrena amb la forma actual; si no n'hi ha, amb la de l'objectiu (Daniels)
  return cur?cur.v:(goal||33)}
function raceSessions(R){if(!R)return [];const T=window.t;const vd=raceVdot(R);const P=vdPaces(vd);
  const raceT=ymdT(R.date);const w0=weekStart(R.from||Date.now()),wR=weekStart(raceT);
  const N=Math.max(1,Math.round((wR-w0)/(7*DAY))+1);const days=(R.days&&R.days.length===3?R.days:[2,4,0]);
  const peak=RACE_PEAK[R.d]||Math.max(8000,R.d*.8);
  let base=0;S.workouts.forEach(w=>{if(w.gps&&BE_SPORTS.includes(w.gps.sport)&&w.start>Date.now()-28*DAY)base=Math.max(base,w.gps.dist)});
  base=Math.max(4000,Math.min(peak*.7,base||R.d*.5));
  const out=[];
  for(let i=0;i<N;i++){const ws=weekAgo(w0,-i);const last=i===N-1,taper=!last&&i===N-2&&N>3,rec=!last&&!taper&&i>0&&(i+1)%4===0;
    const ramp=N>2?Math.min(1,i/Math.max(1,N-3)):1;let L=base+(peak-base)*ramp;if(rec)L*=.8;if(taper)L*=.65;
    const day=d=>{const x=new Date(ws);x.setDate(x.getDate()+((d+6)%7));return x.getTime()};
    const q=i%2===0?'T':'I';
    if(last){if(day(days[0])<raceT)out.push({t:day(days[0]),k:'E',ti:T('Suau curta'),de:`25 min ${T('a')} ${fPk(P.E)} + 4 ${T('acceleracions curtes')}`,min:25});
      if(day(days[1])<raceT)out.push({t:day(days[1]),k:'E',ti:T('Suau curta'),de:`20 min ${T('a')} ${fPk(P.E)}`,min:20});
      out.push({t:raceT,k:'R',ti:'🏁 '+T('Cursa'),de:R.goal?`${T('Objectiu')} ${fDur(R.goal)} (${fPk(R.goal/(R.d/1000))})`:T('Gaudeix-la!'),d:R.d});continue}
    if(q==='T'){const m=Math.round(Math.min(30,15+i*1.5)*(rec||taper?.7:1));out.push({t:day(days[0]),k:'T',ti:T('Tempo'),de:`10 min ${T('suau')} + ${m} min ${T('a')} ${fPk(P.T)} + 5 min ${T('suau')}`,min:m+15,plan:{n:`Tempo ${m} min`,wu:600,cd:300,rep:1,work:{t:m*60},rest:null}})}
    else{const n=Math.round(Math.min(6,3+i/3)*(rec||taper?.7:1))||3;out.push({t:day(days[0]),k:'I',ti:T('Sèries'),de:`10 min ${T('suau')} + ${n} × 1 km ${T('a')} ${fPk(P.I)} (${T('recuperació 3 min')}) + 5 min ${T('suau')}`,min:15+n*8,plan:{n:`${n} × 1 km`,wu:600,cd:300,rep:n,work:{d:1000},rest:{t:180}}})}
    const em=Math.round((30+Math.min(15,i*2))*(rec||taper?.8:1));out.push({t:day(days[1]),k:'E',ti:T('Suau'),de:`${em} min ${T('a')} ${fPk(P.E)}`,min:em});
    const Lk=Math.round(L/500)/2;out.push({t:day(days[2]),k:'L',ti:T('Llarga'),de:`${String(Lk).replace('.',',')} km ${T('a')} ${fPk(P.E)}${R.d>=21097&&i>N/2&&!rec&&!taper?` (${T('els últims')} 3 km ${T('a')} ${fPk(P.M)})`:''}`,d:Lk*1000})}
  const d0=new Date(R.from||Date.now());d0.setHours(0,0,0,0);
  return out.filter(x=>x.t>=d0.getTime()).sort((a,b)=>a.t-b.t)}
function runDoneOn(t){const k=dayKey(t);return S.workouts.find(w=>w.gps&&BE_SPORTS.includes(w.gps.sport)&&dayKey(w.start)===k)}
function raceSheet(){const R=S.settings.race;if(!R){raceEdit();return}const T=window.t;
  const ss=raceSessions(R);const today=dayKey(Date.now());const vd=raceVdot(R),P=vdPaces(vd);const left=Math.ceil((ymdT(R.date)-Date.now())/DAY);
  const byW=[];ss.forEach(s=>{const ws=weekStart(s.t);let g=byW.find(x=>x.ws===ws);if(!g){g={ws,a:[]};byW.push(g)}g.a.push(s)});
  const L=openSheet({title:'🏁 '+esc(R.name||T('La meva cursa')),full:true,body:`
    <div class="card"><div class="row between"><div><b>${T(RACE_D.find(x=>x[0]===R.d)?.[1]||'Cursa')}</b><div class="small muted">${fDate(ymdT(R.date))}${left>=0?` · ${left} ${T('dies')}`:''}</div></div>${R.goal?`<div style="text-align:right"><b>${fDur(R.goal)}</b><div class="small muted">${T('objectiu')}</div></div>`:''}</div>
      <div class="row small" style="gap:12px;flex-wrap:wrap;margin-top:8px"><span>${T('Suau')} ${fPk(P.E)}</span><span>${T('Tempo')} ${fPk(P.T)}</span><span>${T('Sèries')} ${fPk(P.I)}</span></div>
      ${R.goal&&myVdot()&&myVdot().v<vdot(R.d,R.goal)-1?`<div class="small" style="margin-top:8px;color:var(--warn)">${T('Ara mateix la previsió és')} ${fDur(vdPredict(myVdot().v,R.d))}. ${T('Els ritmes són els de la teva forma actual i s\'aniran posant al dia.')}</div>`:''}</div>
    ${byW.map((g,i)=>`<div class="sec"><h2>${T('Setmana')} ${i+1}<span class="small muted"> · ${fDate(g.ws)}</span></h2></div><div class="card list">${g.a.map(s=>{const done=s.t<=Date.now()+DAY&&runDoneOn(s.t);const isT=dayKey(s.t)===today;
      return `<div class="li" style="${isT?'background:var(--acbg)':''}"><span style="font-size:18px;width:24px;text-align:center">${done?'✅':s.k==='R'?'🏁':s.k==='L'?'🛣️':s.k==='E'?'🙂':'⚡'}</span><div class="grow"><b>${esc(s.ti)}</b> <span class="small muted">${dayLbl(s.t)}</span><div class="small muted">${esc(s.de)}</div></div></div>`}).join('')}</div>`).join('')}
    <p class="tiny dim">${T('Pla orientatiu de 3 sortides per setmana, amb ritmes de Daniels. Si et fa mal alguna cosa o estàs molt cansat, fes la suau o descansa.')}</p>
    <div class="row" style="margin-top:10px"><button class="btn bad" id="rpd">${ic('trash')}</button><button class="btn grow" id="rpe">${ic('edit')} ${T('Edita')}</button></div>`});
  L.body.querySelector('#rpe').onclick=()=>{closeSheet(L);raceEdit()};
  L.body.querySelector('#rpd').onclick=async()=>{if(!await confirmSheet(T('Esborrar el pla de cursa?'),T('Les activitats que ja has fet es queden.'),T('Esborra'),true))return;delete S.settings.race;await saveSettings();closeSheet(L);render(true)}}
function raceEdit(){const T=window.t;const R=S.settings.race?{...S.settings.race}:{d:10000,date:ymdL(Date.now()+70*DAY),goal:0,name:'',days:[2,4,0]};
  const DN=['dg','dl','dt','dc','dj','dv','ds'];
  const L=openSheet({title:T('Prepara una cursa'),body:`
    <div class="field"><label>${T('Nom')}</label><input class="inp" id="rn" maxlength="40" value="${esc(R.name||'')}" placeholder="${T('Ex: Cursa de la Mercè')}"></div>
    <div class="field"><label>${T('Distància')}</label><div class="seg" id="rd">${RACE_D.map(([d,l])=>`<button data-d="${d}" class="${R.d===d?'on':''}">${T(l)}</button>`).join('')}</div></div>
    <div class="row"><div class="field grow"><label>${T('Data')}</label><input class="inp" id="rdt" type="date" value="${R.date}" min="${ymdL(Date.now()+7*DAY)}"></div>
    <div class="field grow"><label>${T('Temps objectiu')}</label><input class="inp" id="rg" inputmode="numeric" placeholder="${T('Ex: 55:00')}" value="${R.goal?fDur(R.goal):''}"></div></div>
    <div class="field"><label>${T('Dies que surts a córrer (qualitat, suau, llarga)')}</label><div class="row" style="gap:6px">${[0,1,2].map(i=>`<select class="inp" data-i="${i}">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}" ${R.days[i]===d?'selected':''}>${T(DN[d])}</option>`).join('')}</select>`).join('')}</div></div>
    <div class="tiny dim">${T('Si no poses temps objectiu, els ritmes surten de les teves curses recents.')}</div>
    <button class="btn pri" style="width:100%;margin-top:12px" id="ro">${T('Crea el pla')}</button>`});
  const B=L.body;
  B.querySelector('#rd').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;R.d=+b.dataset.d;$$('#rd button',B).forEach(z=>z.classList.toggle('on',z===b))};
  B.querySelector('#ro').onclick=async()=>{const dt=B.querySelector('#rdt').value;if(!dt||ymdT(dt)<Date.now()){B.querySelector('#rdt').focus();return}
    const g=B.querySelector('#rg').value.trim();const gs=g?parseDur(g):0;if(g&&!(gs>R.d/1000*120)){toast(T('Escriu el temps com 55:00 o 1:45:00'));return}
    const days=[...B.querySelectorAll('select[data-i]')].map(x=>+x.value);if(new Set(days).size<3){toast(T('Tria tres dies diferents'));return}
    S.settings.race={name:B.querySelector('#rn').value.trim().slice(0,40),d:R.d,date:dt,goal:gs||0,days,from:S.settings.race&&S.settings.race.date===dt?S.settings.race.from:Date.now()};
    await saveSettings();closeSheet(L);render(true);raceSheet()}}

/* --- calendari: rutines programades per a un dia (o cada setmana aquell dia) --- */
function calList(){return Array.isArray(S.settings.cal)?S.settings.cal:[]}
function calOn(t){const k=ymdL(t),wd=new Date(t).getDay();
  return calList().filter(c=>c.d===k||(c.wk&&new Date(ymdT(c.d)).getDay()===wd&&ymdT(c.d)<=ymdT(k))).map(c=>({c,r:S.routines.find(r=>r.id===c.rid)})).filter(x=>x.r)}
function routineDoneOn(rid,t){const k=dayKey(t);return S.workouts.some(w=>w.routineId===rid&&dayKey(w.start)===k)}
// rutina programada per avui que encara no s'ha fet (per al botó Comença de l'inici)
function calTodayRoutine(){const x=calOn(Date.now()).find(x=>!routineDoneOn(x.r.id,Date.now()));return x?x.r:null}
function calAdd(r){const T=window.t;const L=openSheet({title:T('Programa')+' · '+esc(r.name),body:`
    <div class="field"><label>${T('Dia')}</label><input class="inp" id="cd" type="date" value="${ymdL(Date.now())}" min="${ymdL(Date.now())}"></div>
    <label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" id="cw"> <span class="small">${T('Cada setmana aquest dia')}</span></label>
    <button class="btn pri" style="width:100%;margin-top:10px" id="co">${T('Desa')}</button>`});
  L.body.querySelector('#co').onclick=async()=>{const d=L.body.querySelector('#cd').value;if(!d)return;
    S.settings.cal=[...calList().filter(c=>!(c.rid===r.id&&c.d===d)),{id:'c'+uid(),rid:r.id,d,wk:L.body.querySelector('#cw').checked?1:0}];
    await saveSettings();closeSheet(L);toast(T('Programada'));render(true)}}
function calSheet(){const T=window.t;const now=Date.now();
  const days=[];for(let i=0;i<14;i++){const t=new Date(now);t.setHours(12,0,0,0);t.setDate(t.getDate()+i);const a=calOn(t.getTime()).map(x=>({ti:x.r.name,c:x.c,done:routineDoneOn(x.r.id,t.getTime())}));
    raceSessions(S.settings.race).filter(s=>dayKey(s.t)===dayKey(t.getTime())).forEach(s=>a.push({ti:s.ti,run:1,done:!!runDoneOn(s.t)}));if(a.length)days.push({t:t.getTime(),a})}
  const L=openSheet({title:'📅 '+T('Calendari'),full:true,body:`
    ${days.length?days.map(d=>`<div class="sec"><h2>${dayLbl(d.t)}</h2></div><div class="card list">${d.a.map(x=>`<div class="li"><span style="width:24px;text-align:center">${x.done?'✅':x.run?'🏃':'🏋️'}</span><div class="grow"><b>${esc(x.ti)}</b>${x.c&&x.c.wk?`<div class="small muted">${T('Cada setmana')}</div>`:''}</div>${x.c?`<button class="ibtn" data-del="${x.c.id}" aria-label="${T('Treu')}">${ic('x')}</button>`:''}</div>`).join('')}</div>`).join(''):`<div class="empty"><p>${T('No tens res programat les dues properes setmanes.')}</p></div>`}
    <p class="small muted">${T('Per programar una rutina: Rutines → els tres punts de la rutina → Programa-la.')}</p>`});
  L.body.onclick=async e=>{const b=e.target.closest('[data-del]');if(!b)return;S.settings.cal=calList().filter(c=>c.id!==b.dataset.del);await saveSettings();closeSheet(L);calSheet();render(true)}}

/* --- targeta "Avui" de l'inici: sessió del pla de cursa i rutines programades --- */
function todayCard(){if(S.active||G)return '';const T=window.t;const now=Date.now();
  const rs=calOn(now);const run=raceSessions(S.settings.race).find(s=>dayKey(s.t)===dayKey(now));
  const next=!run&&S.settings.race?raceSessions(S.settings.race).find(s=>s.t>now):null;
  if(!rs.length&&!run&&!next)return '';
  return `<div class="card"><div class="row between"><h3>📅 ${T('Avui')}</h3><button class="btn ghost sm" data-a="calSheet">${T('Calendari')}</button></div>
    ${rs.map(x=>{const done=routineDoneOn(x.r.id,now);return `<div class="row" style="margin-top:8px"><span class="grow">${done?'✅ ':'🏋️ '}<b>${esc(x.r.name)}</b></span>${done?'':`<button class="btn sm" data-a="startRoutine" data-id="${x.r.id}">${ic('play')} ${T('Comença')}</button>`}</div>`}).join('')}
    ${run?(()=>{const done=runDoneOn(run.t);return `<div class="row" style="margin-top:8px"><div class="grow" data-a="racePlan" style="cursor:pointer">${done?'✅ ':'🏃 '}<b>${esc(run.ti)}</b><div class="small muted">${esc(run.de)}</div></div>${done||run.k==='R'?'':`<button class="btn sm" data-a="raceGo">${ic('play')} ${T('Comença')}</button>`}</div>`})():''}
    ${next?`<div class="small muted" style="margin-top:8px;cursor:pointer" data-a="racePlan">🏁 ${T('Pla de cursa')}: ${T('propera sortida')} ${dayLbl(next.t).toLowerCase()} · ${esc(next.ti)}</div>`:''}</div>`}
function raceGo(){const run=raceSessions(S.settings.race).find(s=>dayKey(s.t)===dayKey(Date.now()));if(!run)return;
  gpsBegin('run',sportOf('run').name,run.plan?JSON.parse(JSON.stringify(run.plan)):null,false)}

/* --- rutes repetides: activitats del mateix esport amb inici, final i recorregut gairebé iguals --- */
const _rtC=new Map();
function rtSample(tr,n){const a=tr.filter(p=>p&&p[0]);if(a.length<10)return null;const o=[];for(let i=0;i<n;i++)o.push(a[Math.round(i*(a.length-1)/(n-1))]);return o}
const rtGroup=sp=>['run','trail','treadmill'].includes(sp)?'run':['bike','mtb','gravel','ebike'].includes(sp)?'bike':sp;
function sameRoute(a,b){const ga=a.gps,gb=b.gps;if(!ga||!gb||rtGroup(ga.sport)!==rtGroup(gb.sport))return false;
  if(!(ga.dist>500&&gb.dist>500)||Math.abs(ga.dist-gb.dist)/ga.dist>.08)return false;
  const sa=rtSample(ga.tr||[],24),sb=rtSample(gb.tr||[],150);if(!sa||!sb)return false;
  const P=p=>({lat:p[0],lon:p[1]});
  if(hav(P(sa[0]),P(sb[0]))>200||hav(P(sa[23]),P(sb[149]))>200)return false;
  // gairebé tots els punts d'un recorregut han de passar a prop de l'altre
  let ok=0;for(const p of sa){let m=Infinity;for(const q of sb){const d=hav(P(p),P(q));if(d<m)m=d;if(m<80)break}if(m<80)ok++}
  return ok>=21}
function routeMates(w){const key=w.id+'|'+S.workouts.length;if(_rtC.has(key))return _rtC.get(key);
  const r=w.gps&&w.gps.tr&&w.gps.tr.length>10?S.workouts.filter(o=>o!==w&&o.gps&&o.gps.tr&&o.gps.tr.length>10&&sameRoute(w,o)):[];
  _rtC.set(key,r);return r}
function routeCard(w){const M=routeMates(w);if(!M.length)return '';const T=window.t;
  const all=[w,...M].filter(x=>x.gps.moving>0).sort((a,b)=>a.gps.moving-b.gps.moving);const pos=all.indexOf(w)+1;
  return `<div class="card"><h3>🔁 ${T('Mateix recorregut')}</h3><div class="small muted" style="margin:4px 0 8px">${T('L\'has fet')} ${all.length} ${T('vegades')}. ${pos===1?'🥇 '+T('Aquesta és la més ràpida!'):`${T('Aquesta és la')} ${pos}a ${T('de')} ${all.length}.`}</div>
    <div class="list">${all.slice(0,6).map((x,i)=>`<div class="li" ${x===w?'style="background:var(--acbg)"':`data-a="openWorkout" data-id="${x.id}" style="cursor:pointer"`}><span style="width:22px">${i+1}</span><div class="grow">${relDay(x.start)}</div><b>${fDur(x.gps.moving)}</b><span class="small muted" style="margin-left:8px">${fPace(x.gps.dist,x.gps.moving,sportOf(x.gps.sport).mode)}</span></div>`).join('')}</div></div>`}

/* --- mapa de calor: tots els recorreguts junts; on passes més, la línia es veu més intensa --- */
function heatSheet(){const T=window.t;
  const groups=[['all',T('Tot')],['run',T('Córrer')],['bike',T('Bici')],['walk',T('Caminar')]];let gsel='all';
  const L=openSheet({title:'🔥 '+T('Mapa de calor'),full:true,body:`<div class="chips" id="hg" style="margin-bottom:10px">${groups.map(([k,l])=>`<button class="chip ${k===gsel?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
    <div id="hmap" class="gmap" style="height:62vh"></div><div class="small muted" id="hn" style="margin-top:8px"></div>`});
  let M=null,layer=null;
  const draw=async()=>{const ws=S.workouts.filter(w=>w.gps&&w.gps.tr&&w.gps.tr.length>10&&(gsel==='all'||rtGroup(w.gps.sport)===gsel||(gsel==='walk'&&['walk','hike'].includes(w.gps.sport))));
    L.body.querySelector('#hn').textContent=`${ws.length} ${T('activitats')}`;
    try{if(!M){M=(await makeMap(L.body.querySelector('#hmap'),[])).m}
      if(layer)M.removeLayer(layer);layer=window.L.layerGroup().addTo(M);const bounds=[];
      for(const w of ws){const st=Math.max(1,Math.floor(w.gps.tr.length/400));const pts=w.gps.tr.filter((p,i)=>p[0]&&(i%st===0)).map(p=>[p[0],p[1]]);if(pts.length<2)continue;
        window.L.polyline(pts,{color:acc(),weight:3,opacity:Math.max(.12,Math.min(.5,3/Math.sqrt(ws.length+1)))}).addTo(layer);bounds.push(...pts)}
      if(bounds.length)M.fitBounds(window.L.latLngBounds(bounds),{padding:[20,20]})}
    catch(e){L.body.querySelector('#hmap').innerHTML=`<div class="empty"><p>${T('El mapa necessita connexió.')}</p></div>`}};
  L.body.querySelector('#hg').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;gsel=b.dataset.k;$$('#hg .chip',L.body).forEach(z=>z.classList.toggle('on',z===b));draw()};
  setTimeout(draw,250)}

/* --- com et trobes avui: son, energia i cos (1-5) abans d'entrenar ---
   Qüestionari curt de benestar (com els de McLean 2010 o Hooper 1995). Si surt baix, es proposa una sessió més suau. */
const READY_Q=[['s','Com has dormit?'],['e','Quina energia tens?'],['b','Com notes el cos (cames, cansament)?']];
function readyAsk(){return new Promise(res=>{const T=window.t;
  if(S.settings.ready===false){res(null);return}
  try{const o=JSON.parse(localStorage.getItem('ferro-ready')||'null');if(o&&o.day===ymdL(Date.now())){res(o.r);return}}catch(e){}
  const v={};let done=false;
  const L=openSheet({title:T('Com et trobes avui?'),body:`${READY_Q.map(([k,q])=>`<div class="field"><label>${T(q)}</label><div class="seg" data-q="${k}">${['😫','😕','😐','🙂','😄'].map((e,i)=>`<button data-v="${i+1}" aria-label="${i+1}">${e}</button>`).join('')}</div></div>`).join('')}
    <div id="rdmsg" class="small" style="min-height:20px;margin:6px 0"></div>
    <div class="row" style="gap:8px"><button class="btn ghost grow" id="rds">${T('Omet')}</button><button class="btn pri grow" id="rdo" disabled>${T('Comença')}</button></div>
    <div id="rdez" hidden style="margin-top:8px"><button class="btn grow" style="width:100%" id="rde">🌿 ${T('Fes-la més suau')}</button></div>
    <label class="row tiny dim" style="gap:8px;margin-top:10px"><input type="checkbox" id="rdoff"> ${T('No m\'ho tornis a preguntar')}</label>`,onClose:()=>{if(!done)res(false)}});
  const B=L.body;const fin=async easy=>{done=true;const r=Object.keys(v).length===3?{...v,easy:easy?1:0}:null;
    if(B.querySelector('#rdoff').checked){S.settings.ready=false;await saveSettings()}
    localStorage.setItem('ferro-ready',JSON.stringify({day:ymdL(Date.now()),r}));closeSheet(L);res(r)};
  B.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const q=b.closest('[data-q]');v[q.dataset.q]=+b.dataset.v;$$('button',q).forEach(z=>z.classList.toggle('on',z===b));
    if(Object.keys(v).length===3){B.querySelector('#rdo').disabled=false;const avg=(v.s+v.e+v.b)/3;const low=avg<=2.4||Math.min(v.s,v.e,v.b)===1;
      B.querySelector('#rdmsg').textContent=low?T('Avui vas just: et proposo fer-la més suau (una sèrie menys i un 10% menys de pes).'):avg>=4?T('Bon dia per entrenar fort!'):'';
      B.querySelector('#rdez').hidden=!low}};
  B.querySelector('#rds').onclick=()=>{for(const k in v)delete v[k];fin(false)};
  B.querySelector('#rdo').onclick=()=>fin(false);B.querySelector('#rde').onclick=()=>fin(true)})}
const r25=x=>Math.round(x/2.5)*2.5;
function readyEasy(w){w.exercises.forEach(x=>{const work=x.sets.filter(s=>s.type!=='w');if(work.length>2)x.sets.splice(x.sets.lastIndexOf(work[work.length-1]),1);
  const ab=xType(x)==='abw'; // assistides: més fàcil vol dir més ajuda, no menys
  x.sets.forEach(s=>{if(s.w>0)s.w=r25(s.w*(ab?1.1:.9))})})}

/* --- tornada després d'una aturada: si fa més de 2 setmanes que no fas un exercici, es comença amb menys pes
   (la força es manté bé unes 3 setmanes i després baixa a poc a poc; Mujika i Padilla 2000, McMaster 2013) --- */
function returnAdjust(w){const now=Date.now();const msgs=[];
  w.exercises.forEach(x=>{if(xType(x)==='abw')return;const h=exHistory(x.exId).find(e=>e.x.sets.some(s=>s.w>0));if(!h)return;
    const days=(now-h.w.start)/DAY;if(days<15)return;const f=days<29?.9:days<57?.8:.7;
    const top=Math.max(...h.x.sets.filter(s=>s.w>0).map(s=>+s.w));if(!(top>0))return;
    x.ret=f;x.sets.forEach(s=>{if(s.type==='w')return;if(s.w>0)s.w=r25(Math.min(s.w,top*f));else s.w=r25(top*f)});
    msgs.push(esc(exOf(x.exId).name))});
  if(msgs.length)setTimeout(()=>toast(window.t('Fa temps que no fas')+' '+msgs.slice(0,2).join(', ')+(msgs.length>2?'…':'')+': '+window.t('comences amb menys pes.')),900)}

/* --- mans lliures: dius «fet» i la sèrie següent queda marcada ---
   Web: reconeixement de veu de Chrome. APK: el del sistema (connector natiu), que s'atura després d'un silenci i es torna a engegar. */
const HF={on:false,rec:null,h:[],last:0};
const HF_WORDS=/\b(fet|feta|fet[ae]s|hecho|hecha|listo|lista|done|finished|ok fet)\b/i;
function hfHeard(txt){if(!HF.on||!txt)return;if(!S.active){hfStop();return}if(!HF_WORDS.test(txt))return;
  if(Date.now()<HF.last)return;HF.last=Date.now()+2500;
  const nx=typeof ntLiveNext==='function'?ntLiveNext():null;if(!nx){speak(window.t('Ja ho tens tot fet'));return}
  try{checkSet(nx.xi,nx.si)}catch(e){}
  if(navigator.vibrate)navigator.vibrate(60);
  // la veu de Ferro no diu «fet» (el micròfon la sentiria) i mentre parla no s'escolta
  const n2=ntLiveNext();HF.last=Date.now()+4000;speak(n2?window.t('Següent')+': '+n2.name:window.t('Has acabat totes les sèries'),true)}
async function hfStart(){const T=window.t;const lang=({ca:'ca-ES',es:'es-ES',en:'en-US'})[typeof LANG!=='undefined'?LANG:'ca']||'ca-ES';
  if(IS_APK){const P=window.Capacitor.Plugins.SpeechRecognition;if(!P){toast(T('Actualitza l\'APK de Ferro per fer servir la veu.'));return false}
    try{const a=await P.available();if(!a.available){toast(T('Aquest mòbil no té reconeixement de veu.'));return false}
      let p=await P.checkPermissions();if(p.speechRecognition!=='granted')p=await P.requestPermissions();if(p.speechRecognition!=='granted'){toast(T('Cal permís del micròfon.'));return false}
      HF.h.push(await P.addListener('partialResults',d=>{(d.matches||[]).slice(0,1).forEach(hfHeard)}));
      // el reconeixement s'atura sol després d'un silenci: es torna a engegar mentre el mode estigui actiu
      HF.h.push(await P.addListener('listeningState',d=>{if(d.status==='stopped'&&HF.on&&!S.active){hfStop();return}if(d.status==='stopped'&&HF.on)setTimeout(()=>{if(HF.on)P.start({language:lang,partialResults:true,popup:false}).catch(()=>{})},300)}));
      HF.on=true;await P.start({language:lang,partialResults:true,popup:false});return true}catch(e){HF.on=false;toast(errMsg(e));return false}}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast(T('Aquest navegador no reconeix la veu. Prova-ho amb Chrome.'));return false}
  const r=new SR();r.lang=lang;r.continuous=true;r.interimResults=true;
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)hfHeard(e.results[i][0].transcript)};
  r.onend=()=>{if(HF.on&&!S.active){hfStop();return}if(HF.on)setTimeout(()=>{try{r.start()}catch(e){}},300)};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){HF.on=false;toast(T('Cal permís del micròfon.'));renderWorkout()}};
  HF.rec=r;HF.on=true;try{r.start()}catch(e){}return true}
async function hfStop(){HF.on=false;
  if(IS_APK){const P=window.Capacitor.Plugins.SpeechRecognition;try{await P.stop()}catch(e){}HF.h.forEach(h=>{try{h.remove()}catch(e){}});HF.h=[]}
  else if(HF.rec){try{HF.rec.stop()}catch(e){}HF.rec=null}}
async function hfToggle(){const T=window.t;if(HF.on){await hfStop();toast(T('Mans lliures aturat'))}
  else if(await hfStart())toast(T('Mans lliures: digues «fet» en acabar cada sèrie'));
  if(typeof renderWorkout==='function'&&S.active)renderWorkout()}

/* --- escalfament automàtic: 5 minuts de mobilitat per als músculs de la rutina, a l'inici de l'entrenament --- */
const WU_UP=['chest','shoulders','lats','upper','biceps','triceps','traps','forearms','neck'],WU_LOW=['quads','hams','glutes','calves','adduct','abduct','lower'];
function wuPick(w){const ms=w.exercises.filter(x=>!x.wu).map(x=>exOf(x.exId)).filter(e=>e.cat!=='mob').map(e=>e.muscle);if(!ms.length)return null;
  if(ms.every(m=>!WU_UP.includes(m)&&!WU_LOW.includes(m)&&m!=='full'))return null; // abdominals o cardio sol: no cal
  const sore=Array.isArray(S.settings.sore)?S.settings.sore:[];const up=ms.some(m=>WU_UP.includes(m)||m==='full'),low=ms.some(m=>WU_LOW.includes(m)||m==='full');
  const n=up&&(sore.includes('shoulders'))?1:up&&low?0:up?2:3;
  return ROUTINE_TPL[n]}
function wuCard(w){if(!w||w.wuNo||w.exercises.some(x=>x.wu)||w.exercises.some(x=>x.sets.some(s=>s.done))||typeof ROUTINE_TPL==='undefined')return '';
  if(w.exercises.some(x=>exOf(x.exId).cat==='mob'))return '';const tp=wuPick(w);if(!tp)return '';const T=window.t;
  return `<div class="card row" style="gap:10px;align-items:center;margin-bottom:12px"><span style="font-size:22px">🔥</span><div class="grow"><b>${T('Escalfament de 5 minuts')}</b><div class="small muted">${esc(T(tp.n.replace(/ \(.*\)$/,'')))}</div></div>
    <button class="btn sm ghost" data-a="wuNo">${T('No cal')}</button><button class="btn sm pri" data-a="wuAdd">${T('Afegeix')}</button></div>`}
function wuAdd(){const w=S.active;if(!w)return;const tp=wuPick(w);if(!tp)return;
  const xs=tp.x.slice(0,6).map(([en,n,v])=>{const id=tplExId(en);if(!id)return null;const e=S.ex.get(id);const dur=e.type==='dur';
    return {exId:id,notes:'',rest:15,wu:1,sets:[{type:'w',w:null,r:dur?null:v,t:dur?v:null,d:null,done:false}],_prev:null}}).filter(Boolean);
  w.exercises.unshift(...xs);saveActive();renderWorkoutBody()}
function wuNo(){if(!S.active)return;S.active.wuNo=1;saveActive();renderWorkoutBody()}

/* --- el temps a les sortides: temperatura, vent i humitat de l'hora i el lloc de l'activitat (Open-Meteo, gratuït i sense clau) ---
   Es fa una sola consulta per activitat, amb la posició arrodonida a ~1 km, i es guarda amb l'activitat. */
const WX_CODE=c=>c==null?'':c===0?'☀️':c<=2?'🌤️':c===3?'☁️':c<=48?'🌫️':c<=57?'🌦️':c<=67?'🌧️':c<=77?'🌨️':c<=82?'🌧️':c<=86?'🌨️':'⛈️';
const _wxTried=new Set();
async function wxFetch(w){const g=w.gps;if(!g||!g.tr||g.tr.length<2||w.weather||S.settings.weather===false||_wxTried.has(w.id)||g.sport==='treadmill')return;
  _wxTried.add(w.id);const p=g.tr.find(x=>x&&x[0]);if(!p)return;
  const mid=w.start+((g.elapsed||g.moving||0)*500);const d=new Date(mid);const day=ymdL(mid);const hr=d.getHours();
  const lat=p[0].toFixed(2),lon=p[1].toFixed(2);const old=Date.now()-mid>80*DAY;
  const url=`https://${old?'historical-forecast-api':'api'}.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&start_date=${day}&end_date=${day}&timezone=auto`;
  try{const r=await fetch(url);if(!r.ok)return;const j=await r.json();const H=j.hourly;if(!H||!H.time)return;
    const i=Math.max(0,H.time.findIndex(t=>+t.slice(11,13)===hr));const t=H.temperature_2m[i];if(t==null)return;
    w.weather={t:Math.round(t),h:Math.round(H.relative_humidity_2m[i]),w:Math.round(H.wind_speed_10m[i]),c:H.weather_code[i]};
    await DB.put('workouts',w);const el=document.getElementById('wxrow');if(el)el.outerHTML=wxRow(w)}catch(e){}}
function wxRow(w){const x=w.weather;if(!x)return '<div id="wxrow"></div>';const T=window.t;
  return `<div id="wxrow" class="card row small" style="gap:14px;flex-wrap:wrap"><span style="font-size:20px">${WX_CODE(x.c)}</span><span><b>${x.t} °C</b></span><span>${T('Vent')} ${x.w} km/h</span><span>${T('Humitat')} ${x.h}%</span></div>`}

/* --- APK: dreceres de la icona (ferro://go/run, routine, empty) i widget de la pantalla d'inici --- */
function apkGo(url){const m=/^ferro:\/\/go\/(\w+)/.exec(url||'');if(!m)return;const k=m[1];
  const act=()=>{if(k==='run'){if(typeof G!=='undefined'&&G){gpsOpen();return}gpsBegin('run',sportOf('run').name,null,false)}
    else if(k==='routine'){if(S.active){openWorkout();return}const r=calTodayRoutine()||suggestRoutine();if(r)startWorkout({kind:'routine',r});else goTab('routines')}
    else if(k==='empty'){if(S.active){openWorkout();return}startWorkout()}};
  // s'espera que les dades estiguin carregades
  let n=0;const w=()=>{if(S.workouts&&document.querySelector('#view')&&S.settings&&S.settings.onboarded!==undefined){act();return}if(++n<40)setTimeout(w,250)};setTimeout(w,300)}
let _wgLast='';
function widgetPush(){const P=IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.FerroWidget;if(!P||!S.workouts)return;const T=window.t;
  try{const ws=weekStart(Date.now());const n=S.workouts.filter(w=>w.start>=ws).length,goal=S.settings.weekGoal||3;const st=weekStreak();
    const run=raceSessions(S.settings.race).find(s=>dayKey(s.t)===dayKey(Date.now()));const r=calTodayRoutine();
    const next=S.active?T('Entrenament en curs'):r?T('Avui')+': '+r.name:run&&!runDoneOn(run.t)?T('Avui')+': '+run.ti:(()=>{const s=suggestRoutine();return s?T('Et toca')+' '+s.name:''})();
    const d={week:`${n}/${goal}`,weekLbl:n>=goal?T('Objectiu complert!'):T('aquesta setmana'),streak:st?`🔥 ${st} ${st===1?T('setmana'):T('setmanes')}`:'',next:next||T('Obre Ferro')};
    const k=JSON.stringify(d);if(k===_wgLast)return;_wgLast=k;P.update(d).catch(()=>{})}catch(e){}}
window.addEventListener('DOMContentLoaded',()=>{if(!IS_APK)return;const A=window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(!A)return;
  A.addListener('appUrlOpen',e=>{if(e&&e.url&&/^ferro:\/\/go\//.test(e.url))apkGo(e.url)});
  A.getLaunchUrl&&A.getLaunchUrl().then(r=>{if(r&&r.url)apkGo(r.url)}).catch(()=>{});
  setTimeout(widgetPush,4000);document.addEventListener('visibilitychange',()=>{if(document.hidden)widgetPush()})});
