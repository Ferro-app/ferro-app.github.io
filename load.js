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
