'use strict';
/* ===== imatges i mapa muscular ===== */
const imgSrc=(e,k=0)=>e&&e.img?`img/${e.img}_${k}.jpg`:null;
function exAnim(e){
  if(!e.img)return'';
  return `<div class="anim"><img src="${imgSrc(e,0)}" alt=""><img class="b" src="${imgSrc(e,1)}" alt="" onerror="this.remove()"></div>`;
}
// regions: [muscle, svg element]
const BODY_F=[
 ['neck','<rect x="45" y="25" width="10" height="8" rx="3"/>'],
 ['traps','<path d="M45 29 L37 35 L45 35Z M55 29 L63 35 L55 35Z"/>'],
 ['shoulders','<ellipse cx="31" cy="41" rx="8" ry="7"/><ellipse cx="69" cy="41" rx="8" ry="7"/>'],
 ['chest','<path d="M49.5 36 Q39 34 34 43 Q35 55 49.5 55Z M50.5 36 Q61 34 66 43 Q65 55 50.5 55Z"/>'],
 ['biceps','<ellipse cx="27" cy="58" rx="5" ry="10"/><ellipse cx="73" cy="58" rx="5" ry="10"/>'],
 ['forearms','<ellipse cx="23" cy="82" rx="4.5" ry="12"/><ellipse cx="77" cy="82" rx="4.5" ry="12"/>'],
 ['abs','<rect x="42.5" y="57" width="15" height="33" rx="5"/><ellipse cx="37.5" cy="72" rx="4" ry="12"/><ellipse cx="62.5" cy="72" rx="4" ry="12"/>'],
 ['abduct','<ellipse cx="33.5" cy="99" rx="4" ry="8"/><ellipse cx="66.5" cy="99" rx="4" ry="8"/>'],
 ['quads','<ellipse cx="40.5" cy="122" rx="7.5" ry="22"/><ellipse cx="59.5" cy="122" rx="7.5" ry="22"/>'],
 ['adduct','<ellipse cx="47.6" cy="113" rx="2.6" ry="12"/><ellipse cx="52.4" cy="113" rx="2.6" ry="12"/>'],
 ['calves','<ellipse cx="40" cy="170" rx="4.5" ry="15"/><ellipse cx="60" cy="170" rx="4.5" ry="15"/>'],
];
const BODY_B=[
 ['neck','<rect x="45" y="25" width="10" height="7" rx="3"/>'],
 ['traps','<path d="M50 29 L63 37 L50 53 L37 37Z"/>'],
 ['shoulders','<ellipse cx="31" cy="41" rx="8" ry="7"/><ellipse cx="69" cy="41" rx="8" ry="7"/>'],
 ['upper','<path d="M40 41 L48 47 L48 62 L41 56Z M60 41 L52 47 L52 62 L59 56Z"/>'],
 ['lats','<path d="M38 47 Q33 62 41 80 L48 70 L48 64 L40 58Z M62 47 Q67 62 59 80 L52 70 L52 64 L60 58Z"/>'],
 ['triceps','<ellipse cx="27" cy="58" rx="5" ry="10"/><ellipse cx="73" cy="58" rx="5" ry="10"/>'],
 ['forearms','<ellipse cx="23" cy="82" rx="4.5" ry="12"/><ellipse cx="77" cy="82" rx="4.5" ry="12"/>'],
 ['lower','<rect x="43.5" y="72" width="13" height="16" rx="4"/>'],
 ['glutes','<ellipse cx="42.5" cy="100" rx="8.5" ry="9.5"/><ellipse cx="57.5" cy="100" rx="8.5" ry="9.5"/>'],
 ['hams','<ellipse cx="41.5" cy="129" rx="7" ry="18"/><ellipse cx="58.5" cy="129" rx="7" ry="18"/>'],
 ['calves','<ellipse cx="40.5" cy="166" rx="5.5" ry="14"/><ellipse cx="59.5" cy="166" rx="5.5" ry="14"/>'],
];
const BODY_BASE='<circle cx="50" cy="14" r="10"/><ellipse cx="21" cy="99" rx="3.5" ry="5"/><ellipse cx="79" cy="99" rx="3.5" ry="5"/><ellipse cx="40.5" cy="148" rx="4.5" ry="4"/><ellipse cx="59.5" cy="148" rx="4.5" ry="4"/><ellipse cx="39" cy="190" rx="5" ry="3.5"/><ellipse cx="61" cy="190" rx="5" ry="3.5"/><rect x="34" y="88" width="32" height="10" rx="5"/>';
// fill(m) → color
function bodySVG(fill){
  const fig=(R,dx,lbl)=>`<g transform="translate(${dx} 0)"><g fill="var(--body)">${BODY_BASE}</g>${R.map(([m,s])=>`<g fill="${fill(m)}">${s}</g>`).join('')}<text x="50" y="205" text-anchor="middle" font-size="8" fill="var(--tx3)">${lbl}</text></g>`;
  return `<svg class="body" viewBox="0 0 200 210">${fig(BODY_F,0,'Davant')}${fig(BODY_B,100,'Darrere')}</svg>`;
}
function exBody(e){
  const sec=new Set(e.sec||[]);
  return bodySVG(m=>m===e.muscle?'var(--ac)':sec.has(m)?'rgba(255,107,44,.42)':'var(--body2)')+
  `<div class="legend"><span><i style="background:var(--ac)"></i>Principal: <b>${MUSCLES[e.muscle]}</b></span>${sec.size?`<span><i style="background:rgba(255,107,44,.42)"></i>Secundaris: <b>${[...sec].map(s=>MUSCLES[s]).join(', ')}</b></span>`:''}</div>`;
}
function heatBody(map){
  const mx=Math.max(1,...Object.values(map));
  return bodySVG(m=>{const v=map[m]||0;if(!v)return'var(--body2)';return `rgba(255,107,44,${(0.22+0.78*v/mx).toFixed(2)})`});
}
let _instr=null;
async function loadInstr(){if(_instr)return _instr;try{_instr=await (await fetch('instr.json')).json()}catch(e){_instr={}}return _instr}
function exMediaCard(e){
  return `<div class="card media">${exAnim(e)}${exBody(e)}${e.img?`<details class="howto" data-img="${e.img}"><summary>Com es fa (instruccions en anglès)</summary><ol class="small muted" id="howto"></ol></details>`:''}</div>`;
}
document.addEventListener('toggle',async ev=>{const d=ev.target;if(!d.classList||!d.classList.contains('howto')||!d.open)return;const I=await loadInstr();const ol=d.querySelector('ol');ol.innerHTML=(I[d.dataset.img]||[]).map(s=>`<li>${esc(s)}</li>`).join('')||'<li>Sense instruccions</li>'},true);

/* ===== COACH: suggeriments de progressió ===== */
function coachFor(exId,routineSets){
  const e=exOf(exId),t=e.type;const H=exHistory(exId);if(!H.length)return null;
  const last=H[0].x.sets.filter(s=>s.type!=='w'&&s.done!==false);if(!last.length)return null;
  const inc=e.equip==='db'||e.equip==='kb'?(S.settings.unit==='lb'?5/LB:2):(e.equip==='cable'||e.equip==='mach'?(S.settings.unit==='lb'?5/LB:2.5):S.settings.inc||2.5);
  // rang objectiu (de la rutina si n'hi ha)
  let lo=null,hi=null;const rs=(routineSets||[]).find(s=>s.rr||s.r);
  if(rs&&rs.rr){[lo,hi]=rs.rr.split('-').map(Number)}else if(rs&&rs.r){lo=hi=rs.r}
  // estancament
  const e1s=H.slice(0,5).map(h=>Math.max(0,...h.x.sets.filter(isWork).map(s=>s.r<=15?e1rm(s.w||0,s.r||0):0)));
  const stalled=['wr','wbw'].includes(t)&&H.length>=5&&e1s[0]<=Math.max(...e1s.slice(1))+0.01&&e1s[0]>0;
  if(['wr','wbw'].includes(t)){
    const top=Math.max(...last.map(s=>s.w||0));const atTop=last.filter(s=>(s.w||0)===top);
    const reps=Math.min(...atTop.map(s=>s.r||0));const target=hi||Math.max(...atTop.map(s=>s.r||0));
    const hard=atTop.some(s=>s.rpe>=9.5||s.type==='f');
    if(stalled&&H.length>=5)return {txt:`Fa 4 sessions que no superes el teu 1RM. Prova una descàrrega: ${fW(top*0.9)} × ${reps}`,w:top*0.9,r:reps,kind:'deload'};
    if(reps>=target&&!hard){const nw=Math.round((top+inc)/0.25)*0.25;return {txt:`Has fet ${reps} reps a ${fW(top)}. Avui puja a <b>${fW(nw)} × ${lo||Math.max(1,reps-2)}</b>`,w:nw,r:lo||Math.max(1,reps-2),kind:'up'}}
    return {txt:`Manté <b>${fW(top)}</b> i intenta <b>${Math.min(target,reps+1)} reps</b> a totes les sèries`,w:top,r:Math.min(target,reps+1),kind:'reps'};
  }
  if(['bw','abw'].includes(t)){const r=Math.max(...last.map(s=>s.r||0));return {txt:`L'últim dia vas fer ${r} reps. Avui intenta'n <b>${r+1}</b>`,r:r+1,kind:'reps'}}
  if(t==='dur'){const s=Math.max(...last.map(s=>s.t||0));return s?{txt:`Última vegada ${fDur(s)}. Avui prova <b>${fDur(s+5)}</b>`,tt:s+5,kind:'time'}:null}
  return null;
}
function applyCoach(xi){
  const x=S.active.exercises[xi];const c=coachFor(x.exId,x.sets);if(!c)return;
  x.sets.forEach(s=>{if(s.type==='w'||s.done)return;if(c.w!=null)s.w=round(c.w,2);if(c.r!=null){s.r=c.r;s.rr=null}if(c.tt!=null)s.t=c.tt});
  renderWorkoutBody();saveActiveSoon();toast('Suggeriment aplicat');
}
// resum setmanal del coach
function coachWeek(){
  const m=muscleSets(Date.now()-7*DAY);const main=['chest','lats','upper','shoulders','biceps','triceps','quads','hams','glutes','calves','abs'];
  const low=main.filter(k=>(m[k]||0)<6),high=main.filter(k=>(m[k]||0)>22);
  const push=(m.chest||0)+(m.shoulders||0)*.5+(m.triceps||0)*.5,pull=(m.lats||0)+(m.upper||0)+(m.biceps||0)*.5;
  const tips=[];
  const n7=S.workouts.filter(w=>w.start>=Date.now()-7*DAY).length;
  if(!S.workouts.length)return [];
  if(n7<(S.settings.weekGoal||3))tips.push(`Aquests 7 dies has entrenat ${n7} ${n7===1?'cop':'cops'} (objectiu ${S.settings.weekGoal}).`);
  if(low.length&&n7)tips.push(`Poc volum (menys de 6 sèries/setmana): <b>${low.map(k=>MUSCLES[k]).join(', ')}</b>.`);
  if(high.length)tips.push(`Molt volum (més de 22 sèries): <b>${high.map(k=>MUSCLES[k]).join(', ')}</b>. Vigila la recuperació.`);
  if(push>8&&pull<push*0.7)tips.push('Fas més empenta que tracció: afegeix rems o dominades per equilibrar les espatlles.');
  if(pull>8&&push<pull*0.6)tips.push('Fas molta més tracció que empenta.');
  const stalls=[...hist().keys()].filter(id=>{const H=exHistory(id);if(H.length<5||H[0].w.start<Date.now()-30*DAY)return false;const c=coachFor(id);return c&&c.kind==='deload'});
  if(stalls.length)tips.push(`Estancat: <b>${stalls.slice(0,3).map(id=>exOf(id).name).join(', ')}</b>. Prova una setmana de descàrrega.`);
  if(!tips.length)tips.push('Tot equilibrat aquesta setmana. Continua així! 💪');
  return tips;
}

/* ===== estadístiques avançades ===== */
function topExercises(from,n=8){
  const c={};S.workouts.forEach(w=>{if(w.start<from)return;w.exercises.forEach(x=>{const k=x.sets.filter(isWork).length;if(k)c[x.exId]=(c[x.exId]||0)+k})});
  return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,n);
}
function progressRanking(from,n=8){
  const out=[];hist().forEach((H,id)=>{const t=exOf(id).type;if(!['wr','wbw'].includes(t))return;
    const inP=H.filter(h=>h.w.start>=from);if(inP.length<2)return;
    const best=arr=>Math.max(0,...arr.flatMap(h=>h.x.sets.filter(isWork).map(s=>s.r<=15?e1rm(s.w||0,s.r||0):0)));
    const before=H.filter(h=>h.w.start<from);const base=before.length?best(before.slice(0,3)):best([inP[inP.length-1]]);
    const now=best(inP);if(!base)return;out.push({id,pct:(now-base)/base*100,now})});
  return out.sort((a,b)=>b.pct-a.pct).slice(0,n);
}
function weeklyMuscleTable(weeks=6){
  const ws=weekStart(Date.now());const cols=[];for(let i=weeks-1;i>=0;i--)cols.push(ws-i*7*DAY);
  const data=cols.map(s=>muscleSets(s,s+7*DAY));
  const keys=Object.keys(MUSCLES).filter(k=>data.some(d=>d[k]));
  if(!keys.length)return '<div class="empty small">Sense dades</div>';
  const cell=v=>{const c=!v?'var(--tx3)':v<6?'var(--warm)':v<=20?'var(--ok)':'var(--bad)';return `<td style="color:${c};font-weight:700;text-align:center">${v?fmtN(v,0):'·'}</td>`};
  return `<div style="overflow-x:auto"><table class="tbl mtbl"><tr><th>Múscul</th>${cols.map(s=>`<th style="text-align:center">${new Date(s).getDate()}/${new Date(s).getMonth()+1}</th>`).join('')}</tr>${keys.map(k=>`<tr><td>${MUSCLES[k]}</td>${data.map(d=>cell(d[k])).join('')}</tr>`).join('')}</table></div>
  <p class="tiny dim" style="margin:8px 0 0"><span style="color:var(--warm)">●</span> menys de 6 · <span style="color:var(--ok)">●</span> 6-20 (zona òptima) · <span style="color:var(--bad)">●</span> més de 20 sèries per setmana</p>`;
}
function monthReport(ref){
  const d=new Date(ref||Date.now());d.setDate(1);d.setHours(0,0,0,0);const from=d.getTime();const to=new Date(d.getFullYear(),d.getMonth()+1,1).getTime();
  const pf=new Date(d.getFullYear(),d.getMonth()-1,1).getTime();
  const W=S.workouts.filter(w=>w.start>=from&&w.start<to),P=S.workouts.filter(w=>w.start>=pf&&w.start<from);
  const sum=(A,f)=>A.reduce((a,w)=>a+f(wkStats(w)),0);
  const cmp=(a,b,fmt)=>`<b>${fmt(a)}${b?`<small style="font-size:11px;color:${a>=b?'var(--ok)':'var(--bad)'}"> ${a>=b?'▲':'▼'}${Math.abs(Math.round((a-b)/b*100))}%</small>`:''}</b>`;
  const prs=W.flatMap(workoutPRs);const days=new Set(W.map(w=>dayKey(w.start))).size;
  const top=Object.entries(W.reduce((c,w)=>{w.exercises.forEach(x=>c[x.exId]=(c[x.exId]||0)+x.sets.length);return c},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const ms={};W.forEach(w=>w.exercises.forEach(x=>{const e=exOf(x.exId);ms[e.muscle]=(ms[e.muscle]||0)+x.sets.filter(isWork).length}));
  return `<div class="row between" style="margin-bottom:10px"><button class="ibtn" data-mr="-1">${ic('back')}</button><h2>${cap(MES[d.getMonth()])} ${d.getFullYear()}</h2><button class="ibtn" data-mr="1">${ic('right')}</button></div>
  ${!W.length?'<div class="empty">Cap entrenament aquest mes</div>':`
  <div class="stats" style="margin-bottom:10px"><div class="stat">${cmp(W.length,P.length,v=>v)}<span>Entrenaments</span></div><div class="stat">${cmp(sum(W,s=>s.vol),sum(P,s=>s.vol),fVol)}<span>Volum</span></div><div class="stat">${cmp(sum(W,s=>s.dur)/3600,sum(P,s=>s.dur)/3600,v=>fmtN(v,1)+' h')}<span>Temps</span></div></div>
  <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${days}</b><span>Dies actius</span></div><div class="stat"><b>${sum(W,s=>s.sets)}</b><span>Sèries</span></div><div class="stat"><b>${prs.length}</b><span>Rècords</span></div></div>
  <div class="card">${heatBody(ms)}</div>
  <h3 style="margin:14px 0 6px">Exercicis més fets</h3><div class="list">${top.map(([id,n])=>`<div class="li">${avatar(exOf(id))}<span class="grow ell">${esc(exOf(id).name)}</span><b>${n} sèries</b></div>`).join('')}</div>
  ${prs.length?`<h3 style="margin:14px 0 6px">Rècords del mes 🏆</h3>${prs.slice(0,10).map(p=>`<div class="small" style="margin:4px 0"><b>${esc(exOf(p.exId).name)}</b> · ${p.txt}</div>`).join('')}`:''}`}`;
}
function monthReportSheet(){
  let ref=Date.now();const L=openSheet({title:'Informe mensual',full:true,body:monthReport(ref)});
  L.body.onclick=e=>{const b=e.target.closest('[data-mr]');if(!b)return;const d=new Date(ref);d.setDate(1);d.setMonth(d.getMonth()+ +b.dataset.mr);ref=d.getTime();L.body.innerHTML=monthReport(ref)};
}
/* calculadora d'escalfament */
function warmupCalc(kg){
  const L=openSheet({title:'Calculadora d\'escalfament',body:`<div class="row"><div class="grow"><label class="small muted">Pes de treball (${U()})</label><input class="inp" id="wuk" inputmode="decimal" value="${kg?fmtN(toDisp(kg),2):''}" placeholder="100"></div><div style="width:110px"><label class="small muted">Barra (${U()})</label><input class="inp" id="wb" inputmode="decimal" value="${fmtN(toDisp(S.settings.bar),1)}"></div></div><div id="wout" style="margin-top:12px"></div>`});
  const B=L.body;const calc=()=>{const W=fromDisp(num(B.querySelector('#wuk').value)||0),bar=fromDisp(num(B.querySelector('#wb').value)||0);if(!W){B.querySelector('#wout').innerHTML='';return}
    const inc=S.settings.inc||2.5;const rd=v=>Math.max(bar,Math.round(v/inc)*inc);
    const plan=[[0,10,'Només la barra'],[.4,8],[.6,5],[.75,3],[.85,2],[.92,1]].filter(([p])=>!p||rd(W*p)>bar).filter((x,i,a)=>W>=bar*2||i<3);
    const side=w=>{let s=(w-bar)/2;const u=[];S.settings.plates.forEach(p=>{while(s>=p-1e-6){u.push(p);s-=p}});return u.length?u.map(p=>fmtN(p,2)).join('+'):'–'};
    B.querySelector('#wout').innerHTML=`<table class="tbl"><tr><th>Sèrie</th><th>Pes</th><th>Reps</th><th>Discos/costat</th></tr>${plan.map(([p,r,l],i)=>{const w=p?rd(W*p):bar;return `<tr><td>${i+1}${l?` <span class="dim small">${l}</span>`:` <span class="dim small">${Math.round(p*100)}%</span>`}</td><td><b>${fW(w)}</b></td><td>${r}</td><td class="muted small">${side(w)}</td></tr>`}).join('')}<tr><td><b>Treball</b></td><td><b style="color:var(--ac)">${fW(W)}</b></td><td>–</td><td class="muted small">${side(W)}</td></tr></table>
    <p class="tiny dim">Descansa 1-2 min entre sèries d'escalfament. Durant l'entrenament, al menú ⋯ de cada exercici tens "Afegeix sèries d'escalfament".</p>`};
  B.oninput=calc;calc();setTimeout(()=>B.querySelector('#wuk').focus(),300);
}

/* ===== registre de dolor / molèsties ===== */
function painField(w){const p=w.pain||{};return `<div class="card painc"><div class="row between"><b>Molèsties o dolor</b><b id="pv" style="color:${painCol(p.lvl||0)}">${p.lvl||0}/10</b></div>
  <input type="range" min="0" max="10" step="1" value="${p.lvl||0}" id="plvl" class="range">
  <div class="row small muted between"><span>Res</span><span>Molt</span></div>
  <input class="inp" id="pzone" style="margin-top:8px;height:40px" placeholder="On? (ex: espatlla dreta)" value="${esc(p.zone||S.settings.painZone||'')}"></div>`}
const painCol=v=>v<=2?'var(--ok)':v<=5?'var(--warm)':'var(--bad)';
function bindPain(root,w){const r=root.querySelector('#plvl');if(!r)return;const v=root.querySelector('#pv');
  r.oninput=()=>{v.textContent=r.value+'/10';v.style.color=painCol(+r.value)};}
function readPain(root,w){const r=root.querySelector('#plvl');if(!r)return false;const lvl=+r.value,zone=root.querySelector('#pzone').value.trim();
  const old=JSON.stringify(w.pain||null);w.pain=lvl||zone?{lvl,zone}:null;if(zone){S.settings.painZone=zone;saveSettings()}return JSON.stringify(w.pain)!==old}
function painCard(){
  const pts=S.workouts.filter(w=>w.pain&&w.pain.lvl!=null).map(w=>({x:w.start,y:w.pain.lvl,lbl:w.pain.zone})).reverse();
  if(!pts.length)return '';const last=pts[pts.length-1];
  return `<div class="sec"><h2>Molèsties</h2><span class="small muted">${esc(last.lbl||'')}</span></div><div class="card">${lineChart(pts,{fmt:v=>fmtN(v,0)+'/10'})}</div>`;
}

/* ===== compartir rutines amb enllaç i QR ===== */
const b64u={enc:u8=>btoa(String.fromCharCode(...u8)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),dec:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
async function zip(str){const cs=new CompressionStream('deflate-raw');const w=cs.writable.getWriter();w.write(new TextEncoder().encode(str));w.close();return new Uint8Array(await new Response(cs.readable).arrayBuffer())}
async function unzip(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new TextDecoder().decode(await new Response(ds.readable).arrayBuffer())}
async function routineLink(r,withNotes){
  const custom=[...new Set(r.exercises.map(x=>x.exId))].map(exOf).filter(e=>e.custom).map(e=>({id:e.id,name:e.name,en:e.en,muscle:e.muscle,equip:e.equip,type:e.type,sec:e.sec}));
  const o={n:r.name,no:withNotes?r.notes:'',x:r.exercises.map(x=>({e:x.exId,no:withNotes?x.notes:'',r:x.rest,s:x.ss,tm:x.timer||null,z:x.sets.map(s=>[s.type||'n',s.w??null,s.r??null,s.r2??null,s.t??null,s.d??null])})),c:custom};
  const base=location.origin+location.pathname;
  return base+'#r='+b64u.enc(await zip(JSON.stringify(o)));
}
function loadQR(){return window.qrcode?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='qrcode.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function shareRoutine(r){
  const hasNotes=!!(r.notes||r.exercises.some(x=>x.notes));let withNotes=false;
  const L=openSheet({title:'Comparteix la rutina',body:`<p class="muted small" style="margin-top:0">Qui obri l'enllaç o escanegi el QR podrà afegir <b>${esc(r.name)}</b> a la seva app Ferro. No es comparteix res més.</p>
    ${hasNotes?`<div class="li" style="display:flex;align-items:center;gap:10px;padding:4px 0 12px"><span class="grow">Inclou les notes</span><label class="switch"><input type="checkbox" id="shn"><span></span></label></div>`:''}
    <div id="qr" class="qrbox"></div><div class="col" style="margin-top:12px"><button class="btn pri block" id="shs">${ic('share')} Envia l'enllaç</button><button class="btn block" id="shc">${ic('copy')} Copia l'enllaç</button></div>`});
  const B=L.body;let url='';
  const draw=async()=>{url=await routineLink(r,withNotes);const q=B.querySelector('#qr');
    try{await loadQR();const qr=qrcode(0,'L');qr.addData(url);qr.make();q.innerHTML=qr.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){q.innerHTML='<p class="small dim">No s\'ha pogut generar el QR sense connexió</p>'}};
  const n=B.querySelector('#shn');if(n)n.onchange=()=>{withNotes=n.checked;draw()};
  B.querySelector('#shs').onclick=()=>{if(navigator.share)navigator.share({title:r.name,text:`Rutina "${r.name}" per a Ferro 💪`,url}).catch(()=>{});else navigator.clipboard.writeText(url).then(()=>toast('Enllaç copiat'))};
  B.querySelector('#shc').onclick=()=>navigator.clipboard.writeText(url).then(()=>toast('Enllaç copiat'));
  draw();
}
async function checkIncomingRoutine(){
  const m=location.hash.match(/#r=([A-Za-z0-9_-]+)/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);
  let o;try{o=JSON.parse(await unzip(b64u.dec(m[1])))}catch(e){toast('L\'enllaç de la rutina no és vàlid');return}
  const ok=await confirmSheet('Afegir rutina compartida?',`<b>${esc(o.n)}</b> · ${o.x.length} exercicis<br><span class="small">${o.x.map(x=>esc((S.ex.get(x.e)||(o.c||[]).find(c=>c.id===x.e)||{name:'?'}).name)).join(' · ')}</span>`,'Afegeix-la');
  if(!ok)return;
  for(const c of o.c||[])if(!S.ex.has(c.id)){const e={...c,custom:true};S.ex.set(e.id,e);await DB.put('ex',e)}
  const r={id:'r_'+uid(),name:o.n,folderId:null,order:S.routines.length,notes:o.no||'',exercises:o.x.map(x=>({exId:x.e,notes:x.no||'',rest:x.r??null,ss:x.s??null,timer:x.tm||null,sets:x.z.map(z=>({type:z[0],w:z[1],r:z[2],r2:z[3],t:z[4],d:z[5]}))}))};
  S.routines.push(r);await DB.put('routines',r);goTab('routines');toast('Rutina afegida ✓');
}

/* ===== programes de diverses setmanes amb descàrrega ===== */
function progState(){
  const P=S.settings.program;if(!P)return null;
  const wk=Math.floor((weekStart(Date.now())-weekStart(P.start))/(7*DAY))+1;
  if(wk>P.weeks)return {...P,wk,done:true};
  const deload=P.deloadEvery&&wk%P.deloadEvery===0;return {...P,wk,deload};
}
function programBanner(){
  const p=progState();if(!p)return'';const f=S.folders.find(x=>x.id===p.folderId);
  return `<div class="card prog ${p.deload?'deload':''}"><div class="row"><div class="grow"><span class="small muted">Programa${f?' · '+esc(f.name):''}</span><h3>${esc(p.name)}</h3>
    <div class="small" style="margin-top:3px">${p.done?'Programa acabat! 🎉 Toca planificar el següent.':`Setmana <b>${p.wk}</b> de ${p.weeks}${p.deload?` · <b style="color:var(--ok)">Setmana de descàrrega</b> (−${p.deloadPct}% pes, una sèrie menys)`:''}`}</div></div><button class="ibtn" data-a="programMenu">${ic('dots')}</button></div>
    <div class="pbar">${Array.from({length:p.weeks},(_,i)=>`<i class="${i+1<p.wk?'on':i+1===p.wk?'cur':''} ${p.deloadEvery&&(i+1)%p.deloadEvery===0?'dl':''}"></i>`).join('')}</div></div>`;
}
async function programForm(folderId){
  const f=S.folders.find(x=>x.id===folderId);const P=S.settings.program&&S.settings.program.folderId===folderId?S.settings.program:{name:f?f.name:'Programa',weeks:6,deloadEvery:4,deloadPct:10};
  const L=openSheet({title:'Programa de setmanes',body:`<p class="small muted" style="margin-top:0">Les rutines de la carpeta <b>${esc(f?f.name:'')}</b> formaran un bloc. A les setmanes de descàrrega, en començar una rutina, el pes baixa automàticament i fas una sèrie menys.</p>
    <div class="field"><label>Nom</label><input class="inp" id="pgn" value="${esc(P.name)}"></div>
    <div class="row"><div class="field grow"><label>Setmanes</label><select class="inp" id="pgw">${[3,4,5,6,8,10,12,16].map(n=>`<option ${n===P.weeks?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="field grow"><label>Descàrrega cada</label><select class="inp" id="pgd">${[0,3,4,5,6].map(n=>`<option value="${n}" ${n===P.deloadEvery?'selected':''}>${n?n+' setmanes':'Mai'}</option>`).join('')}</select></div></div>
    <div class="field"><label>Rebaixa de pes a la descàrrega</label><select class="inp" id="pgp">${[10,15,20,30,40].map(n=>`<option value="${n}" ${n===P.deloadPct?'selected':''}>−${n}%</option>`).join('')}</select></div>
    <button class="btn pri block" id="pgok">Comença el programa aquesta setmana</button>`});
  const B=L.body;B.querySelector('#pgok').onclick=async()=>{S.settings.program={folderId,name:B.querySelector('#pgn').value.trim()||'Programa',weeks:+B.querySelector('#pgw').value,deloadEvery:+B.querySelector('#pgd').value,deloadPct:+B.querySelector('#pgp').value,start:Date.now()};await saveSettings();closeSheet(L);render(true);toast('Programa en marxa 💪')};
}
function applyDeload(w,r){
  const p=progState();if(!p||!p.deload||p.done||r.folderId!==p.folderId)return;
  w.exercises.forEach(x=>{const work=x.sets.filter(s=>s.type!=='w');if(work.length>2)x.sets.splice(x.sets.lastIndexOf(work[work.length-1]),1);
    x.sets.forEach(s=>{if(s.w)s.w=Math.round(s.w*(1-p.deloadPct/100)/0.25)*0.25});
    x._prev=(x._prev||[]).map(s=>s&&s.w?{...s,w:Math.round(s.w*(1-p.deloadPct/100)/0.25)*0.25}:s);x._noCoach=true});
  w.routineNotes=`🟢 Setmana de descàrrega del programa: −${p.deloadPct}% de pes i una sèrie menys. Recupera't bé.${w.routineNotes?'\n'+w.routineNotes:''}`;
}
