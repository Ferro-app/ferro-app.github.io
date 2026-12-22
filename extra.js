'use strict';
/* ===== imatges i mapa muscular ===== */
const imgSrc=(e,k=0)=>e&&e.img&&/^[\w\-]+$/.test(e.img)?`img/${e.img}_${k}.jpg`:null;
function exAnim(e){
  if(!e.img)return'';
  return `<div class="anim" data-tog="paused"><img src="${imgSrc(e,0)}" alt=""><img class="b" src="${imgSrc(e,1)}" alt="" data-rmerr><span class="animlbl">Inici ⇄ final · toca per pausar</span></div>${/^RepDB_/.test(e.img)?'<div class="tiny dim" style="margin:4px 0 8px">Il·lustració: <a href="https://repdb.co" target="_blank" rel="noopener nofollow">RepDB (repdb.co)</a></div>':''}`;
}
// fill(m) → color. Cada polígon pot correspondre a més d'un múscul nostre (p. ex. trapezi + esquena alta)
let _bodyN=0;
function bodySVG(fill,info,d3){
  const base='var(--body2)';
  const col=keys=>{for(const k of keys){const c=fill(k);if(c&&c!==base)return c}return base};
  const fig=(R,tr,lbl)=>`<g transform="${tr}">${R.map(([k,ps])=>{const keys=k?k.split(','):[];const c=keys.length?col(keys):'var(--body)';
    return ps.map(p=>`<polygon points="${p}" fill="${c}"${keys.length?` data-m="${k}"`:''}/>`).join('')}).join('')}</g><text x="${tr.includes('112')?162:50}" y="207" text-anchor="middle" font-size="7" fill="var(--tx3)">${lbl}</text>`;
  const id='bd'+(++_bodyN);
  const b3=d3?`<div class="b3dwrap" ${d3}${info?` data-info="${esc(JSON.stringify(info))}"`:''}><div class="b3dbtns"><button data-b3d="f">Davant</button><button data-b3d="b">Darrere</button><button data-b3d="up" aria-label="Amunt">▲</button><button data-b3d="dn" aria-label="Avall">▼</button><button data-b3d="r" aria-label="Restableix">↺</button></div><div class="b3dhint">Llisca de costat per girar · pessiga per fer zoom</div><div class="b3dcred">Model 3D: BodyParts3D © DBCLS, CC BY 4.0</div></div>`:'';
  return `<div class="bodywrap"${info?` data-info="${esc(JSON.stringify(info))}"`:''}>${b3}<div class="bodytip muted small">Toca un múscul per veure'n el nom</div><svg class="body" id="${id}" viewBox="-2 -2 216 214">${fig(BODY_POLY.f,'translate(0 4)','Davant')}${fig(BODY_POLY.b,'translate(112 4) translate(50 0) scale(.89) translate(-50 0)','Darrere')}</svg></div>`;
}
function bodyTap(poly){
  const svg=poly.closest('svg'),wrap=svg.parentNode,k=poly.dataset.m;
  svg.querySelectorAll('polygon.sel').forEach(p=>p.classList.remove('sel'));
  svg.querySelectorAll(`polygon[data-m="${k}"]`).forEach(p=>p.classList.add('sel'));
  const info=wrap.dataset.info?JSON.parse(wrap.dataset.info):{};
  const tip=wrap.querySelector('.bodytip');
  tip.innerHTML=k.split(',').map(m=>`<b>${MUSCLES[m]}</b>${info[m]?` <span class="muted">(${info[m]})</span>`:''}`).join(' · ');
  tip.classList.remove('muted');
}
// toc generós: si no encertes cap polígon, agafa el múscul més proper (fins a ~9 unitats)
function bodyPick(svg,cx,cy){
  let best=null,bd=1e9;
  svg.querySelectorAll('polygon[data-m]').forEach(p=>{
    const m=p.getScreenCTM();if(!m)return;const inv=m.inverse();
    const x=inv.a*cx+inv.c*cy+inv.e,y=inv.b*cx+inv.d*cy+inv.f;
    const pts=p.points;let inside=false,d=1e9;
    for(let i=0,j=pts.numberOfItems-1;i<pts.numberOfItems;j=i++){
      const a=pts.getItem(i),b=pts.getItem(j);
      if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))inside=!inside;
      const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/l));
      d=Math.min(d,Math.hypot(a.x+t*dx-x,a.y+t*dy-y));
    }
    if(inside)d=0;if(d<bd){bd=d;best=p}
  });
  return bd<9?best:null;
}
document.addEventListener('click',ev=>{const svg=ev.target.closest&&ev.target.closest('svg.body');if(!svg)return;const p=bodyPick(svg,ev.clientX,ev.clientY);if(p){ev.stopPropagation();bodyTap(p)}},true);
function exBody(e){
  const sec=new Set(e.sec||[]);
  const info={};Object.keys(MUSCLES).forEach(m=>info[m]=m===e.muscle?'principal':sec.has(m)?'secundari':'no treballa');
  return bodySVG(m=>m===e.muscle?'var(--ac)':sec.has(m)?'#f5a070':'var(--body2)',info,`data-pri="${e.muscle}" data-sec="${[...sec].join(',')}"`)+
  `<div class="legend"><span><i style="background:var(--ac)"></i>Principal: <b>${MUSCLES[e.muscle]}</b></span>${sec.size?`<span><i style="background:#f5a070"></i>Secundaris: <b>${[...sec].map(s=>MUSCLES[s]).join(', ')}</b></span>`:''}</div>`;
}
function heatBody(map){
  const mx=Math.max(1,...Object.values(map));
  const info={};Object.keys(MUSCLES).forEach(m=>{const v=Math.round((map[m]||0)*10)/10;info[m]=v?`${String(v).replace('.',DEC)} ${v===1?'sèrie':'sèries'}`:'0 sèries'});
  return bodySVG(m=>{const v=map[m]||0;if(!v)return'var(--body2)';return `rgba(${accRGB()},${(0.22+0.78*v/mx).toFixed(2)})`},info,`data-heat="${esc(JSON.stringify(map))}" data-yaw="0"`);
}
let _instr=null;
async function loadInstr(){if(_instr)return _instr;try{_instr=await (await fetch('instr.json')).json()}catch(e){_instr={}}return _instr}
function exMediaCard(e){
  // vídeo: cerca a YouTube amb el nom de l'exercici (no copiem cap vídeo); en català hi ha poc contingut, s'usa el nom castellà
  const L=(S.settings.lang||'ca'),q=L==='en'?(e.en||e.name)+' exercise form':((e.es||e.en||e.name)+' técnica ejercicio');
  const yt=`<a class="btn sm block" style="margin:8px 0" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener">▶ ${t('Mira un vídeo')}</a>`;
  return `<div class="card media">${exAnim(e)}${yt}${exBody(e)}${tipsHTML(e)}${e.img?`<details class="howto" data-img="${e.img}"><summary>Pas a pas detallat (en anglès)</summary><ol class="small muted" id="howto"></ol></details>`:''}</div>`;
}
document.addEventListener('toggle',async ev=>{const d=ev.target;if(!d.classList||!d.classList.contains('howto')||!d.dataset.img||!d.open)return;const I=await loadInstr();const ol=d.querySelector('ol');ol.innerHTML=(I[d.dataset.img]||[]).map(s=>`<li>${esc(s)}</li>`).join('')||'<li>Sense instruccions</li>'},true);

/* ===== COACH: suggeriments de progressió ===== */
function coachFor(exId,routineSets){
  const e=exOf(exId),t=e.type;const H=exHistory(exId);if(!H.length)return null;
  const last=H[0].x.sets.filter(s=>s.type!=='w'&&s.done!==false);if(!last.length)return null;
  const lbm=S.settings.unit==='lb';const inc=e.equip==='db'||e.equip==='kb'?(lbm?5/LB:2):(e.equip==='cable'||e.equip==='mach'?(lbm?5/LB:2.5):(lbm?5/LB:S.settings.inc||2.5));
  const rnd=v=>lbm?Math.round(v*LB/2.5)*2.5/LB:Math.round(v/0.25)*0.25;
  // rang objectiu (de la rutina si n'hi ha)
  let lo=null,hi=null;const rs=(routineSets||[]).find(s=>s.rr||s.r);
  if(rs&&rs.rr){[lo,hi]=rs.rr.split('-').map(Number)}else if(rs&&rs.r){lo=hi=rs.r}
  // estancament
  const e1s=H.slice(0,5).map(h=>Math.max(0,...h.x.sets.filter(isWork).map(s=>s.r<=15?e1rm(s.w||0,s.r||0):0)));
  // estancat de veritat: el millor de les 3 últimes sessions no supera el de les 3 anteriors, en almenys 3 setmanes
  const e6=H.slice(0,6).map(h=>Math.max(0,...h.x.sets.filter(isWork).map(s=>s.r<=15?e1rm(s.w||0,s.r||0):0)));
  const stalled=['wr','wbw'].includes(t)&&H.length>=6&&e6[0]>0&&Math.max(...e6.slice(0,3))<=Math.max(...e6.slice(3,6))+0.01&&(H[0].w.start-H[5].w.start)>=21*DAY;
  if(['wr','wbw'].includes(t)){
    const top=Math.max(...last.map(s=>s.w||0));const atTop=last.filter(s=>(s.w||0)===top);
    const reps=Math.min(...atTop.map(s=>s.r||0));const target=hi||Math.max(...atTop.map(s=>s.r||0));if(!reps||!top)return null;
    const hard=atTop.some(s=>s.rpe>=9.5||s.type==='f');const easy=atTop.length&&atTop.every(s=>s.rpe&&s.rpe<=7);
    if(stalled){const dw=rnd(Math.round(top*0.9/inc)*inc);return {txt:`${window.t('Prova una descàrrega')}: <b>${fW(dw)} × ${reps}</b><br><span class="tiny dim">${window.t('Per què')}: ${window.t('en les 3 últimes sessions no has superat el teu 1RM estimat de les 3 anteriors, i ja fa més de 3 setmanes. Baixar un 10% una setmana ajuda a recuperar i tornar a progressar')}.</span>`,w:dw,r:reps,kind:'deload'}}
    if(easy&&reps<target){const nw=rnd(top+inc);return {txt:`${window.t('L\'últim dia et sobraven repeticions')} (${S.settings.rir?'RIR ≥ 3':'RPE ≤ 7'}). ${window.t('Avui puja a')} <b>${fW(nw)} × ${reps}</b>`,w:nw,r:reps,kind:'up'}}
    const when=relDay(H[0].w.start);
    if(reps>=target&&!hard){const nw=rnd(top+inc);return {txt:`${window.t('Avui puja a')} <b>${fW(nw)} × ${lo||Math.max(1,reps-2)}</b><br><span class="tiny dim">${window.t('Per què')}: ${when} ${window.t('vas fer')} ${reps} reps ${window.t('a totes les sèries amb')} ${fW(top)}${hi&&hi>lo?` (${window.t('el màxim del rang')} ${lo}-${hi})`:''} ${window.t('sense arribar al fallo')}. ${window.t('Sumes')} ${fW(inc)}${hi&&hi>lo?' '+window.t('i tornes a la part baixa del rang'):''}.</span>`,w:nw,r:lo||Math.max(1,reps-2),kind:'up'}}
    return {txt:`${window.t('Manté')} <b>${fW(top)}</b> ${window.t('i intenta')} <b>${Math.min(target,reps+1)} reps</b> ${window.t('a totes les sèries')}<br><span class="tiny dim">${window.t('Per què')}: ${when} ${window.t('vas fer')} ${reps} reps${hard?' '+window.t('molt a prop del fallo'):''}${hi&&hi>lo?`, ${window.t('i el rang arriba fins a')} ${hi}`:''}. ${window.t('Quan les facis totes, pujaràs pes')}.</span>`,w:top,r:Math.min(target,reps+1),kind:'reps'};
  }
  if(['bw','abw'].includes(t)){const r=Math.max(...last.map(s=>s.r||0));if(!r)return null;return {txt:`${window.t('L\'últim dia vas fer')} ${r} reps. ${window.t('Avui intenta\'n')} <b>${r+1}</b>`,r:r+1,kind:'reps'}}
  if(t==='dur'){const s=Math.max(...last.map(s=>s.t||0));return s?{txt:`${window.t('Última vegada')} ${fDur(s)}. ${window.t('Avui prova')} <b>${fDur(s+5)}</b>`,tt:s+5,kind:'time'}:null}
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
  if(low.length&&n7)tips.push(`Poc volum (menys de 6 sèries/setmana): <b>${low.map(k=>t(MUSCLES[k])).join(', ')}</b>.`);
  if(high.length)tips.push(`Molt volum (més de 22 sèries): <b>${high.map(k=>t(MUSCLES[k])).join(', ')}</b>. Vigila la recuperació.`);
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
  const ws=weekStart(Date.now());const cols=[];for(let i=weeks-1;i>=0;i--)cols.push(weekAgo(ws,i));
  const data=cols.map(s=>muscleSets(s,weekAgo(s,-1)));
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
  const L=openSheet({title:'Calculadora d\'escalfament',body:`<div class="row"><div class="grow"><label class="small muted">Pes de treball (${U()})</label><input class="inp" id="wuk" inputmode="decimal" value="${kg?fmtN(toDisp(kg),2):''}" placeholder="100"></div><div style="width:110px"><label class="small muted">Barra (${U()})</label><input class="inp" id="wb" inputmode="decimal" value="${S.settings.unit==='lb'?45:fmtN(toDisp(S.settings.bar),1)}"></div></div><div id="wout" style="margin-top:12px"></div>`});
  // tot es calcula en la unitat que es mostra (en lliures: salts de 5 lb i discos de 45, 35, 25…)
  const lbm=S.settings.unit==='lb';const PL=lbm?[45,35,25,10,5,2.5]:S.settings.plates;
  const B=L.body;const calc=()=>{const W=num(B.querySelector('#wuk').value)||0,bar=num(B.querySelector('#wb').value)||0;if(!W){B.querySelector('#wout').innerHTML='';return}
    const inc=lbm?5:S.settings.inc||2.5;const rd=v=>Math.max(bar,Math.round(v/inc)*inc);const fWd=v=>fmtN(v,2)+' '+U();
    const plan=[[0,10,'Només la barra'],[.4,8],[.6,5],[.75,3],[.85,2],[.92,1]].filter(([p])=>!p||rd(W*p)>bar).filter((x,i,a)=>W>=bar*2||i<3);
    const side=w=>{let s=(w-bar)/2;const u=[];PL.forEach(p=>{while(s>=p-1e-6){u.push(p);s-=p}});return u.length?u.map(p=>fmtN(p,2)).join('+'):'–'};
    B.querySelector('#wout').innerHTML=`<table class="tbl"><tr><th>Sèrie</th><th>Pes</th><th>Reps</th><th>Discos/costat</th></tr>${plan.map(([p,r,l],i)=>{const w=p?rd(W*p):bar;return `<tr><td>${i+1}${l?` <span class="dim small">${l}</span>`:` <span class="dim small">${Math.round(p*100)}%</span>`}</td><td><b>${fWd(w)}</b></td><td>${r}</td><td class="muted small">${side(w)}</td></tr>`}).join('')}<tr><td><b>Treball</b></td><td><b style="color:var(--ac)">${fWd(W)}</b></td><td>–</td><td class="muted small">${side(W)}</td></tr></table>
    <p class="tiny dim">Descansa 1-2 min entre sèries d'escalfament. Durant l'entrenament, al menú ⋯ de cada exercici tens "Afegeix sèries d'escalfament".</p>`};
  B.oninput=calc;calc();setTimeout(()=>B.querySelector('#wuk').focus(),300);
}

/* ===== registre de dolor / molèsties ===== */
function painField(w){const p=w.pain||{};return `<div class="card painc"><div class="row between"><b>Molèsties o dolor</b><b id="pv" style="color:${painCol(p.lvl||0)}">${p.lvl||0}/10</b></div>
  <input type="range" min="0" max="10" step="1" value="${p.lvl||0}" id="plvl" class="range">
  <div class="row small muted between"><span>Res</span><span>Molt</span></div>
  <input class="inp" id="pzone" style="margin-top:8px;height:40px" placeholder="On? (ex: espatlla dreta)" value="${esc(p.zone||S.settings.painZone||'')}">${sideSeg('pside',p.side||(p.zone?'':S.settings.painSide)||'')}</div>`}
const painCol=v=>v<=2?'var(--ok)':v<=5?'var(--warm)':'var(--bad)';
function bindPain(root,w){const r=root.querySelector('#plvl');if(!r)return;const v=root.querySelector('#pv');
  r.oninput=()=>{v.textContent=r.value+'/10';v.style.color=painCol(+r.value)};
  const sd=root.querySelector('#pside');if(sd)sd.onclick=e=>{const b=e.target.closest('[data-side]');if(!b)return;const on=!b.classList.contains('on');$$('#pside button',root).forEach(z=>z.classList.remove('on'));if(on)b.classList.add('on')}}
function readPain(root,w){const r=root.querySelector('#plvl');if(!r)return false;const lvl=+r.value,zone=root.querySelector('#pzone').value.trim();const sb=root.querySelector('#pside .on');const side=sb?sb.dataset.side:'';
  const old=JSON.stringify(w.pain||null);w.pain=lvl||zone?{lvl,zone,...(side?{side}:{})}:null;if(zone||side){if(zone)S.settings.painZone=zone;S.settings.painSide=side;saveSettings()}return JSON.stringify(w.pain)!==old}
/* dolor fort: resposta clara (parar, consultar) i opció de marcar la zona perquè Ferro l'eviti */
function painAdvice(p){const L=openSheet({title:'Has marcat dolor fort',body:`<p class="small muted" style="margin:0 0 12px">${t('Si el dolor és agut, punxant o no millora en uns dies, deixa de fer el moviment que el provoca i consulta un professional de la salut. Ferro no substitueix un diagnòstic.')}</p>
  <div class="col"><button class="btn pri block" data-sore>${t('Marca la zona com a molèstia')}</button><button class="btn block" data-close>${t('D\'acord')}</button></div>`});
  L.body.querySelector('[data-sore]').onclick=()=>{closeSheet(L);soreSheet()}}
function soreCard(){const s=soreSet();
  return `<div class="sec"><h2>Tens molèsties?</h2></div><div class="card"><p class="small muted" style="margin:0 0 10px">${t('Marca on et fa mal i t\'avisaré quan un exercici ho treballi. El generador també ho evitarà.')}</p>
  <div class="chips" style="flex-wrap:wrap">${Object.entries(MUSCLES).filter(([k])=>!['full','cardio','other'].includes(k)).map(([k,l])=>`<button class="chip ${s.has(k)?'on':''}" data-a="soreTog" data-k="${k}">${l}</button>`).join('')}</div></div>`}
/* full ràpid per marcar molèsties des de qualsevol lloc (inici, generador, entrenament) */
/* costat de la molèstia: esquerra, dreta o tots dos */
const SIDES={l:'Esquerra',r:'Dreta',b:'Tots dos'};
const SIDE_MUSCLES=new Set(['chest','lats','upper','shoulders','biceps','triceps','forearms','quads','hams','glutes','calves','traps','adduct','abduct']);
const sideTxt=s=>SIDES[s]?window.t(SIDES[s]).toLowerCase():'';
const soreSide=m=>(S.settings.soreSide||{})[m]||'';
const soreLbl=m=>esc(window.t(MUSCLES[m]||m))+(soreSide(m)&&SIDE_MUSCLES.has(m)?` (${sideTxt(soreSide(m))})`:'');
const sideSeg=(id,cur)=>`<div class="seg" id="${id}" style="margin-top:6px">${Object.entries(SIDES).map(([k,l])=>`<button type="button" data-side="${k}" class="${cur===k?'on':''}">${window.t(l)}</button>`).join('')}</div>`;
function soreSheet(after){const chips=()=>{const s=soreSet();return Object.entries(MUSCLES).filter(([k])=>!['full','cardio','other'].includes(k)).map(([k,l])=>`<button class="chip ${s.has(k)?'on':''}" data-k="${k}" aria-pressed="${s.has(k)}">${l}</button>`).join('')};
  const L=openSheet({title:'Tens molèsties?',body:`<p class="small muted" style="margin:0 0 10px">${t('Marca on et fa mal i t\'avisaré quan un exercici ho treballi. El generador també ho evitarà.')}</p>
    <div class="chips" id="sorech" style="flex-wrap:wrap">${chips()}</div><div id="soresd"></div><button class="btn pri block" style="margin-top:14px" data-close>${t('Fet')}</button>`,
    onClose:()=>{render(true);if(after)after()}});
  const sides=()=>{const s=[...soreSet()].filter(m=>SIDE_MUSCLES.has(m));L.body.querySelector('#soresd').innerHTML=s.length?`<div class="small muted" style="margin:14px 0 2px">${t('De quin costat?')}</div>`+s.map(m=>`<div style="margin-top:8px"><b class="small">${esc(t(MUSCLES[m]))}</b>${sideSeg('sd_'+m,soreSide(m))}</div>`).join(''):''};sides();
  L.body.querySelector('#soresd').onclick=async e=>{const b=e.target.closest('[data-side]');if(!b)return;const m=b.parentElement.id.slice(3);const o={...(S.settings.soreSide||{})};o[m]=o[m]===b.dataset.side?'':b.dataset.side;if(!o[m])delete o[m];S.settings.soreSide=o;await saveSettings();sides()};
  L.body.querySelector('#sorech').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b)return;const s=soreSet();const k=b.dataset.k;s.has(k)?s.delete(k):s.add(k);S.settings.sore=[...s];S.settings.soreAt=Date.now();
    if(!s.has(k)&&S.settings.soreSide&&S.settings.soreSide[k]){const o={...S.settings.soreSide};delete o[k];S.settings.soreSide=o}await saveSettings();
    b.classList.toggle('on',s.has(k));b.setAttribute('aria-pressed',s.has(k));sides()}}
function soreHomeCard(){const s=[...soreSet()];
  // les molèsties no són per sempre: als 7 dies Ferro pregunta si encara hi són
  if(s.length&&Date.now()-(+S.settings.soreAt||0)>7*DAY)return `<div class="card"><div class="row" style="gap:12px;align-items:center"><div style="font-size:26px">🩹</div><div class="grow"><b>${t('Encara et fa mal?')}</b><div class="small muted">${s.map(soreLbl).join(', ')}</div></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm grow" data-a="soreKeep">${t('Sí, encara')}</button><button class="btn sm pri grow" data-a="soreClear">${t('Ja estic bé')} 🎉</button><button class="btn sm" data-a="soreSheet">${t('Canvia')}</button></div></div>`;
  return `<button class="card row" data-a="soreSheet" style="gap:12px;width:100%;text-align:left;align-items:center"><div style="font-size:26px">🩹</div><div class="grow"><b>${s.length?t('Molèsties'):t('Tens molèsties?')}</b>
    <div class="small muted">${s.length?s.map(soreLbl).join(', '):t('Marca-les i Ferro t\'avisarà i les evitarà')}</div></div>${ic('right','dim')}</button>`}
function painCard(){
  const pts=S.workouts.filter(w=>w.pain&&w.pain.lvl!=null).map(w=>({x:w.start,y:w.pain.lvl,lbl:[w.pain.zone,sideTxt(w.pain.side)].filter(Boolean).join(' · ')})).reverse();
  if(!pts.length)return '';const last=pts[pts.length-1];
  return `<div class="sec"><h2>Molèsties</h2><span class="small muted">${esc(last.lbl||'')}</span></div><div class="card">${lineChart(pts,{fmt:v=>fmtN(v,0)+'/10'})}</div>`;
}

/* ===== compartir rutines amb enllaç i QR ===== */
const b64u={enc:u8=>btoa(String.fromCharCode(...u8)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),dec:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
async function zip(str){const cs=new CompressionStream('deflate-raw');const w=cs.writable.getWriter();w.write(new TextEncoder().encode(str));w.close();return new Uint8Array(await new Response(cs.readable).arrayBuffer())}
async function unzip(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new TextDecoder().decode(await new Response(ds.readable).arrayBuffer())}
async function routineLink(r,withNotes){
  const custom=[...new Set(r.exercises.map(x=>x.exId))].map(exOf).filter(e=>e.custom).map(e=>({id:e.id,name:e.name,en:e.en,muscle:e.muscle,equip:e.equip,type:e.type,sec:e.sec}));
  const o={n:r.name,no:withNotes?r.notes:'',x:r.exercises.map(x=>({e:x.exId,no:withNotes?x.notes:'',r:x.rest,s:x.ss,tm:x.timer||null,...(x.tmode?{md:x.tmode}:{}),...(x.tempo?{tp:x.tempo}:{}),...(x.uni?{u:1}:{}),z:x.sets.map(s=>[s.type||'n',s.w??null,s.r??null,s.r2??null,s.t??null,s.d??null,...(s.pct?[s.pct]:[])])})),c:custom};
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
  B.querySelector('#shs').onclick=()=>{shareText(`Rutina "${r.name}" per a Ferro 💪`,url,r.name)};
  B.querySelector('#shc').onclick=()=>navigator.clipboard.writeText(url).then(()=>toast('Enllaç copiat'));
  draw();
}
async function checkIncomingRoutine(){
  const m=location.hash.match(/#r=([A-Za-z0-9_-]+)/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);
  let o;try{o=JSON.parse(await unzip(b64u.dec(m[1])))}catch(e){toast('L\'enllaç de la rutina no és vàlid');return}
  if(o&&Array.isArray(o.x))o.x=o.x.filter(x=>x&&typeof x.e==='string'&&Array.isArray(x.z));
  if(!o||!Array.isArray(o.x)||!o.x.length){toast('L\'enllaç de la rutina no és vàlid');return}
  const ok=await confirmSheet('Afegir rutina compartida?',`<b>${esc(o.n)}</b> · ${o.x.length} exercicis<br><span class="small">${o.x.map(x=>esc((S.ex.get(x.e)||(o.c||[]).find(c=>c.id===x.e)||{name:'?'}).name)).join(' · ')}</span>`,'Afegeix-la');
  if(!ok)return;
  for(const c0 of o.c||[]){const c=cleanEx(c0);if(c&&!S.ex.has(c.id)){const e={...c,custom:true};S.ex.set(e.id,e);await DB.put('ex',e)}}
  const r0={id:'r_'+uid(),name:o.n,folderId:null,order:S.routines.length,notes:o.no||'',exercises:o.x.map(x=>({exId:x.e,notes:x.no||'',rest:x.r??null,ss:x.s??null,timer:x.tm||null,...(x.md?{tmode:x.md}:{}),...(x.tp?{tempo:x.tp}:{}),uni:!!x.u,sets:x.z.filter(Array.isArray).map(z=>({type:z[0],w:z[1],r:z[2],r2:z[3],t:z[4],d:z[5],...(z[6]?{pct:z[6]}:{})}))}))};
  const r=cleanRoutine(r0);S.routines.push(r);await DB.put('routines',r);goTab('routines');toast('Rutina afegida ✓');
}

/* ===== programes de diverses setmanes amb descàrrega ===== */
function progState(){
  const P=S.settings.program;if(!P)return null;
  const wk=Math.round((weekStart(Date.now())-weekStart(P.start))/(7*DAY))+1; // round: amb el canvi d'hora la diferència no és exacta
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
  const B=L.body;B.querySelector('#pgok').onclick=async()=>{S.settings.program={folderId,name:B.querySelector('#pgn').value.trim()||'Programa',weeks:+B.querySelector('#pgw').value,deloadEvery:+B.querySelector('#pgd').value,deloadPct:+B.querySelector('#pgp').value,start:P.start||Date.now()};await saveSettings();closeSheet(L);render(true);toast('Programa en marxa 💪')};
}
function applyDeload(w,r){
  const p=progState();if(!p||!p.deload||p.done||r.folderId!==p.folderId)return;
  w.exercises.forEach(x=>{const work=x.sets.filter(s=>s.type!=='w');if(work.length>2)x.sets.splice(x.sets.lastIndexOf(work[work.length-1]),1);
    const k=xType(x)==='abw'?1+p.deloadPct/100:1-p.deloadPct/100; // en les assistides, descarregar vol dir més ajuda
    x.sets.forEach(s=>{if(s.w)s.w=Math.round(s.w*k/0.25)*0.25});
    x._prev=(x._prev||[]).map(s=>s&&s.w?{...s,w:Math.round(s.w*k/0.25)*0.25}:s);x._noCoach=true});
  w.routineNotes=`🟢 Setmana de descàrrega del programa: −${p.deloadPct}% de pes i una sèrie menys. Recupera't bé.${w.routineNotes?'\n'+w.routineNotes:''}`;
}
