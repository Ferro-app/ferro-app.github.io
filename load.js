'use strict';
/* ===== Millors marques de córrer i càrrega d'entrenament ===== */

/* --- millors marques: el temps més ràpid per fer 1, 5 i 10 km dins de qualsevol cursa ---
   Amb recorregut GPS es busca el tram més ràpid (finestra mòbil). Sense recorregut (Strava, rellotge)
   només compta si la cursa sencera fa entre 1 i 1,1 vegades la distància (ritme mitjà). */
const BE_D=[[1000,'1 km'],[5000,'5 km'],[10000,'10 km'],[21097,'Mitja marató']];
const BE_SPORTS=['run','trail','treadmill'];
const _beC=new Map();
function bestEffortsOf(w){
  const g=w.gps;if(!g||!BE_SPORTS.includes(g.sport)||!(g.dist>0))return null;
  const key=w.id+'|'+g.dist+'|'+(g.scale||1)+'|'+(g.tr?g.tr.length:0);if(_beC.has(key))return _beC.get(key);
  const out={};const tr=g.tr,k=+g.scale>0?+g.scale:1;
  if(tr&&tr.length>10){const D=[0],T=[0];let d=0,t=0;
    for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i];const dt=+b[3]||0;if(!b[4]){d+=hav({lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]})*k;t+=dt}D.push(d);T.push(t)}
    for(const [m] of BE_D){if(d<m)continue;let best=Infinity,j=0;
      for(let i=0;i<D.length;i++){while(j<D.length&&D[j]-D[i]<m)j++;if(j>=D.length)break;
        // interpola dins l'últim tram per no comptar metres de més
        const over=D[j]-D[i]-m,seg=D[j]-D[j-1]||1,tj=T[j]-(T[j]-T[j-1])*Math.min(1,over/seg);const tt=tj-T[i];if(tt>0&&tt<best)best=tt}
      if(best<Infinity&&best>m/7)out[m]=Math.round(best)}}  // >7 m/s seria un error del GPS
  else for(const [m] of BE_D)if(g.dist>=m&&g.dist<=m*1.1&&g.moving>0)out[m]=Math.round(g.moving*m/g.dist);
  _beC.set(key,out);return out}
function bestEfforts(){const R={};
  for(const w of S.workouts){const b=bestEffortsOf(w);if(!b)continue;for(const m in b){if(!R[m]||b[m]<R[m].t)R[m]={t:b[m],w}}}
  return R}
function runPRCard(){const R=bestEfforts();const L=BE_D.filter(([m])=>R[m]);if(!L.length)return'';
  return `<div class="sec"><h2>${window.t('Millors marques de córrer')}</h2></div><div class="card list">${L.map(([m,l])=>{const r=R[m];
    return `<div class="li" data-a="openWorkout" data-id="${r.w.id}" style="cursor:pointer"><span style="font-size:20px">🏅</span><div class="grow"><b>${window.t(l)}</b><div class="small muted">${relDay(r.w.start)} · ${esc(r.w.name)}</div></div><div style="text-align:right"><b>${fDur(r.t)}</b><div class="small muted">${fPace(m,r.t,'pace')}</div></div></div>`}).join('')}</div>`}

/* --- càrrega d'entrenament (mètode de l'esforç percebut de la sessió, Foster 2001): minuts × esforç (1-10) ---
   L'esforç surt de les pulsacions si n'hi ha (percentatge de la reserva cardíaca ×10), si no de l'RPE apuntat a les sèries,
   i si no, una estimació per tipus d'activitat. Comparació de la setmana amb la mitjana de les 4 anteriors (ràtio aguda:crònica). */
function wkLoad(w){
  const dur=Math.max(0,((w.gps?w.gps.moving:0)||((w.end||w.start)-w.start)/1000))/60;if(!(dur>0))return 0;
  let rpe=null;const mx=+S.settings.hrMax||190,rs=+S.settings.hrRest||60;
  if(w.hr&&w.hr.avg>40&&mx-rs>40)rpe=Math.max(1,Math.min(10,(w.hr.avg-rs)/(mx-rs)*10));
  if(rpe==null){const r=[];(w.exercises||[]).forEach(x=>(x.sets||[]).forEach(s=>{if(isWork(s)&&+s.rpe>0)r.push(+s.rpe)}));if(r.length)rpe=r.reduce((a,b)=>a+b,0)/r.length}
  if(rpe==null)rpe=w.gps?(['walk','hike','yoga','stretch','pilates'].includes(w.gps.sport)?3:5):6;
  return Math.round(Math.min(dur,300)*rpe)}
function weekLoads(n){const ws=weekStart(Date.now());const a=[];
  for(let i=n-1;i>=0;i--){const s=weekAgo(ws,i),e=weekAgo(ws,i-1);a.push({s,v:S.workouts.filter(w=>w.start>=s&&w.start<e).reduce((x,w)=>x+wkLoad(w),0)})}return a}
function loadCard(){const W=weekLoads(8);if(W.every(x=>!x.v))return'';
  // setmana en curs: es compara la càrrega dels últims 7 dies amb la mitjana setmanal de les 4 setmanes d'abans
  const now=Date.now(),acute=S.workouts.filter(w=>w.start>now-7*DAY).reduce((x,w)=>x+wkLoad(w),0);
  const chronic=S.workouts.filter(w=>w.start>now-35*DAY&&w.start<=now-7*DAY).reduce((x,w)=>x+wkLoad(w),0)/4;
  const r=chronic>0?acute/chronic:null;
  const msg=r==null?'':r>1.5?`<div class="small" style="color:var(--bad);margin-top:8px">⚠️ ${window.t('Aquesta setmana has pujat molt de cop')} (×${fmtN(r,1)}). ${window.t('Augmentar més d\'un 50% respecte al teu habitual s\'associa a més risc de lesió: pots fer la propera sessió més suau.')}</div>`
    :r<0.6?`<div class="small muted" style="margin-top:8px">${window.t('Setmana més suau que el teu habitual')} (×${fmtN(r,1)}).</div>`
    :`<div class="small muted" style="margin-top:8px">${window.t('Càrrega dins del teu habitual')} (×${fmtN(r,1)}).</div>`;
  const mxv=Math.max(...W.map(x=>x.v),1);
  return `<div class="sec"><h2>${window.t('Càrrega d\'entrenament')}</h2><span class="small muted">${window.t('minuts × esforç')}</span></div>
  <div class="card"><div class="bars">${W.map(a=>`<div><span style="color:var(--tx2);font-weight:700">${a.v?a.v:''}</span><i class="${a.v?'':'zero'}" style="height:${a.v?Math.max(4,a.v/mxv*80):3}px"></i><span>${new Date(a.s).getDate()}/${new Date(a.s).getMonth()+1}</span></div>`).join('')}</div>${msg}
  <div class="tiny dim" style="margin-top:6px">${window.t('Força i cardio junts. L\'esforç surt de les pulsacions, de l\'RPE de les sèries o, si no n\'hi ha, d\'una estimació.')}</div></div>`}

/* ===== Esforç relatiu i forma / fatiga =====
   Esforç de cada sessió = TRIMP de Banister (1991): minuts × reserva cardíaca × 0,64·e^(1,92·x) (dones 0,86·e^(1,67·x)),
   amb la FC mitjana. Sense pulsacions, s'estima a partir de la càrrega (minuts × esforç) / 4, que dona valors semblants.
   Forma = mitjana exponencial de 42 dies, fatiga = de 7 dies, frescor = forma − fatiga (model impuls-resposta de Banister,
   el mateix que fan servir TrainingPeaks o la "Forma física" d'Strava). */
function trimpOf(w,onlyHr){const dur=Math.max(0,((w.gps?w.gps.moving:0)||((w.end||w.start)-w.start)/1000))/60;if(!(dur>0))return 0;
  const mx=+S.settings.hrMax||190,rs=+S.settings.hrRest||60;
  if(w.hr&&w.hr.avg>40&&mx-rs>40){const x=Math.max(0,Math.min(1,(w.hr.avg-rs)/(mx-rs)));const f=S.settings.sex==='f';
    return Math.round(Math.min(dur,300)*x*(f?0.86:0.64)*Math.exp((f?1.67:1.92)*x))}
  return onlyHr?0:Math.round(wkLoad(w)/4)}
function effortLine(w){const v=trimpOf(w,true);if(!v)return '';const l=v<50?'Suau':v<120?'Moderat':v<220?'Dur':'Molt dur';
  return `<div class="small muted" style="margin:-4px 0 12px">💓 ${window.t('Esforç relatiu')}: <b style="color:var(--tx)">${v}</b> · ${window.t(l)}</div>`}
function fitnessSeries(days){const DMS=86400000;const today=new Date();today.setHours(0,0,0,0);const T=today.getTime();const warm=120,N=days+warm;
  const L=new Array(N).fill(0);
  for(const w of S.workouts){const d=new Date(w.start);d.setHours(0,0,0,0);const i=N-1-Math.round((T-d.getTime())/DMS);if(i>=0&&i<N)L[i]+=trimpOf(w)}
  let ctl=0,atl=0;const out=[];
  for(let i=0;i<N;i++){ctl+=(L[i]-ctl)/42;atl+=(L[i]-atl)/7;if(i>=warm)out.push({ctl,atl,tsb:ctl-atl,l:L[i]})}
  return out}
function fitnessCard(){if(!S.workouts.some(w=>w.start>Date.now()-42*DAY))return '';
  const F=fitnessSeries(90);const n=F[F.length-1];const W=320,H=100;const mx=Math.max(10,...F.map(x=>Math.max(x.ctl,x.atl)));
  const line=k=>F.map((x,i)=>`${(i/(F.length-1)*W).toFixed(1)},${(H-x[k]/mx*(H-6)).toFixed(1)}`).join(' ');
  const tsb=Math.round(n.tsb);
  const msg=tsb<-20?'Molta fatiga acumulada: uns dies suaus t\'aniran bé.':tsb<-5?'Estàs entrenant fort. És normal sentir-te cansat.':tsb<=15?'Estàs fresc: bon moment per a una sessió exigent o una cursa.':'Molt descansat: si dura gaire, perdràs forma.';
  return `<div class="sec"><h2>${window.t('Forma i fatiga')}</h2><span class="small muted">${window.t('últims 90 dies')}</span></div>
  <div class="card"><div class="stats" style="margin-bottom:8px"><div class="stat"><b style="color:var(--ac)">${Math.round(n.ctl)}</b><span>${window.t('Forma')}</span></div><div class="stat"><b style="color:var(--bad)">${Math.round(n.atl)}</b><span>${window.t('Fatiga')}</span></div><div class="stat"><b>${tsb>0?'+':''}${tsb}</b><span>${window.t('Frescor')}</span></div></div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" aria-hidden="true"><polyline points="${line('atl')}" fill="none" stroke="var(--bad)" stroke-width="1.5" stroke-dasharray="3 3" opacity=".8"/><polyline points="${line('ctl')}" fill="none" stroke="var(--ac)" stroke-width="2.5"/></svg>
  <div class="small" style="margin-top:8px">${window.t(msg)}</div>
  <div class="tiny dim" style="margin-top:6px">${window.t('Forma: el que has entrenat les últimes 6 setmanes. Fatiga: l\'última setmana. Surt de l\'esforç relatiu de cada sessió (pulsacions o, si no n\'hi ha, durada i esforç).')}</div></div>`}

/* ===== Ritme ajustat al pendent (RAP) =====
   Cost energètic de córrer segons el pendent (Minetti et al. 2002, J Appl Physiol): C(i)=155,4i⁵−30,4i⁴−43,3i³+46,3i²+19,5i+3,6 J/kg/m.
   Cada tram compta com si fos pla multiplicant-ne la distància per C(i)/3,6. Pendent limitat a ±30 %. */
function minettiF(i){i=Math.max(-0.3,Math.min(0.3,i));return (155.4*i**5-30.4*i**4-43.3*i**3+46.3*i**2+19.5*i+3.6)/3.6}
const _gapC=new Map();
function gapOf(w){const g=w.gps;if(!g||!['run','trail','walk','hike'].includes(g.sport)||!g.tr||g.tr.length<10||!(g.moving>0))return null;
  const key=w.id+'|'+(g.dem?g.dem.pts.length:0)+'|'+g.tr.length+'|'+(g.scale||1);if(_gapC.has(key))return _gapC.get(key);
  const k=+g.scale>0?+g.scale:1;const D=[0],T=[0],A=[g.tr[0][2]];let d=0,t=0;
  for(let i=1;i<g.tr.length;i++){const a=g.tr[i-1],b=g.tr[i];if(!b[4]){d+=hav({lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]})*k;t+=+b[3]||0}D.push(d);T.push(t);A.push(b[2])}
  if(!(d>200)||!(t>0))return null;
  // alçada: mapa d'elevació si n'hi ha; si no, l'altitud del GPS
  let E=g.dem&&g.dem.pts&&g.dem.pts.length>4?g.dem.pts.map(p=>[p[0]*d/(g.dem.pts[g.dem.pts.length-1][0]||d),p[1]]):null;
  if(!E){const P=[];let nx=0;for(let i=0;i<D.length;i++)if(A[i]!=null&&D[i]>=nx){P.push([D[i],A[i]]);nx=D[i]+50}if(P.length<5){_gapC.set(key,null);return null}E=P}
  const tAt=x=>{let lo=0,hi=D.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(D[m]<x)lo=m;else hi=m}const s=D[hi]-D[lo]||1;return T[lo]+(T[hi]-T[lo])*Math.min(1,Math.max(0,(x-D[lo])/s))};
  let eq=0;const km=[];
  for(let i=1;i<E.length;i++){const s=E[i][0]-E[i-1][0];if(s<=0)continue;const f=minettiF((E[i][1]-E[i-1][1])/s);
    // reparteix el tram entre els km que toca
    let x=E[i-1][0];while(x<E[i][0]){const kmI=Math.floor(x/1000),xe=Math.min(E[i][0],(kmI+1)*1000);(km[kmI]=km[kmI]||{d:0,e:0}).d+=xe-x;km[kmI].e+=(xe-x)*f;x=xe}
    eq+=s*f}
  const splits=km.map((o,i)=>{const t0=tAt(i*1000),t1=tAt(Math.min(d,(i+1)*1000));return {d:o.d,t:t1-t0,gap:o.e>0?(t1-t0)*o.d/o.e:null}}).filter(s=>s.d>100&&s.t>0);
  const r={gap:t*d/(eq||d)/ (d/1000),splits};_gapC.set(key,r);return r}
function gapCard(w){const r=gapOf(w);if(!r||!r.splits.length)return '';const g=w.gps;
  const p=s=>fDur(s);const pace=(t,d)=>p(t/(d/1000));
  return `<div class="card"><h3 style="margin-bottom:4px">${window.t('Ritme ajustat al pendent')}</h3><div class="small muted" style="margin-bottom:8px">${window.t('Com hauria estat el teu ritme en pla')}: <b style="color:var(--tx)">${p(r.gap)}/km</b> (${window.t('real')} ${pace(g.moving,g.dist)}/km)</div>
  <table class="tbl"><tr><th>km</th><th>${window.t('Ritme')}</th><th>RAP</th></tr>${r.splits.map((s,i)=>`<tr><td class="dim">${i+1}</td><td>${pace(s.t,s.d)}</td><td><b>${s.gap?pace(s.gap,s.d):'–'}</b></td></tr>`).join('')}</table>
  <div class="tiny dim" style="margin-top:6px">${window.t('Les pujades compten més i les baixades una mica menys, segons el cost energètic de córrer en pendent (Minetti, 2002).')}</div></div>`}
