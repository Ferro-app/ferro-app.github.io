'use strict';
/* ===== Activitats amb GPS (qualsevol esport) =====
   La font de posició és intercanviable (FerroGeo): ara fa servir el navegador; quan l'app sigui
   APK, es pot substituir per un connector natiu amb ubicació en segon pla sense tocar la resta. */
const SPORTS=[
 ['run','Córrer','🏃','pace',12],['walk','Caminar','🚶','pace',4],['hike','Excursió / muntanya','🥾','pace',4],['trail','Trail running','⛰️','pace',10],
 ['bike','Bicicleta','🚴','speed',25],['mtb','BTT','🚵','speed',18],['skate','Patins','⛸️','speed',18],['ski','Esquí','⛷️','speed',40],
 ['xc','Esquí de fons','🎿','speed',12],['swim','Natació aigües obertes','🏊','swim',3],['row','Rem / caiac','🛶','speed',8],['sup','Pàdel surf','🏄','speed',6],
 ['horse','Hípica','🐎','speed',15],['other','Altres','📍','speed',15]];
// esports sense GPS: només temps (i pulsacions si hi ha banda)
const SPORTS_NOGPS=[['yoga','Ioga','🧘'],['pilates','Pilates','🤸'],['stretch','Estiraments / mobilitat','🙆'],['padel','Pàdel','🎾'],['tennis','Tennis','🎾'],
 ['football','Futbol','⚽'],['basket','Bàsquet','🏀'],['volley','Vòlei','🏐'],['handball','Handbol','🤾'],['climb','Escalada / boulder','🧗'],['martial','Arts marcials','🥋'],
 ['boxing','Boxa','🥊'],['dance','Ball','💃'],['hiit','HIIT / circuit','🔥'],['spin','Spinning','🚴'],['treadmill','Cinta de córrer','🏃'],['elliptical','El·líptica','🏃'],
 ['rowerg','Màquina de rem','🚣'],['swimpool','Natació a piscina','🏊'],['castells','Assaig casteller','🏰'],['custom','Altres (escriu-lo)','✨']];
const sportOf=k=>{const n=SPORTS_NOGPS.find(x=>x[0]===k);if(n)return {k:n[0],name:n[1],emo:n[2],mode:'time',max:99,nogps:true};
  const s=SPORTS.find(x=>x[0]===k)||SPORTS[SPORTS.length-1];return {k:s[0],name:s[1],emo:s[2],mode:s[3],max:s[4]*3/3.6+6}};
/* A l'APK d'Android (Capacitor) fa servir el GPS natiu en segon pla: funciona amb la pantalla apagada */
const FerroGeo={
  _id:null,_nid:null,_gen:0,
  start(onPos,onErr){const gen=++this._gen;
    const BG=IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.BackgroundGeolocation;
    if(BG){Promise.resolve(BG.addWatcher({backgroundTitle:'Ferro',backgroundMessage:window.t('Gravant l\'activitat amb GPS'),requestPermissions:true,stale:false,distanceFilter:S.settings.gpsRaw===false?0:-1},(l,e)=>{
        if(e){if(e.code==='NOT_AUTHORIZED'){onErr&&onErr({code:1,quiet:1});
            // dos casos diferents: la ubicació del mòbil apagada, o el permís de Ferro sense «ubicació precisa»
            const off=/disabled/i.test(e.message||'');const BL=window.Capacitor.Plugins.BluetoothLe;
            if(off)confirmSheet(window.t('La ubicació del mòbil està apagada'),window.t('Activa la ubicació (al menú de dalt de tot del mòbil) i torna a començar l\'activitat.'),window.t('Activa la ubicació')).then(ok=>{if(ok){if(BL&&BL.openLocationSettings)BL.openLocationSettings().catch(()=>BG.openSettings());else BG.openSettings()}});
            else confirmSheet(window.t('Cal permís d\'ubicació precisa'),window.t('A la configuració de Ferro: Permisos → Ubicació → «Permet només mentre s\'utilitza l\'app» i activa «Utilitza la ubicació precisa».'),window.t('Obre la configuració')).then(ok=>{if(ok)BG.openSettings()})}
          else onErr&&onErr({code:2});return}
        if(l)onPos({lat:l.latitude,lon:l.longitude,alt:l.altitude,acc:l.accuracy,spd:l.speed,t:l.time||Date.now()})})).then(id=>{if(gen!==this._gen){try{BG.removeWatcher({id})}catch(e){}return}this._nid=id}).catch(()=>{});return}
    if(!('geolocation' in navigator)){onErr&&onErr({message:'Aquest dispositiu no té GPS'});return}
    this._id=navigator.geolocation.watchPosition(p=>onPos({lat:p.coords.latitude,lon:p.coords.longitude,alt:p.coords.altitude,acc:p.coords.accuracy,spd:p.coords.speed,t:p.timestamp||Date.now()}),onErr,{enableHighAccuracy:true,maximumAge:0,timeout:30000})},
  stop(){this._gen++;if(this._id!=null)navigator.geolocation.clearWatch(this._id);this._id=null;if(this._nid!=null){try{window.Capacitor.Plugins.BackgroundGeolocation.removeWatcher({id:this._nid})}catch(e){}this._nid=null}}
};
function hav(a,b){const R=6371e3,r=Math.PI/180;const dLa=(b.lat-a.lat)*r,dLo=(b.lon-a.lon)*r;const x=Math.sin(dLa/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const fKm=m=>(m/1000).toFixed(m<10000?2:1).replace('.',DEC)+' km';
function fPace(m,s,mode){if(!m||!s)return mode==='speed'?'0,0 km/h':'–';
  if(mode==='speed')return (m/s*3.6).toFixed(1).replace('.',DEC)+' km/h';
  const per=mode==='swim'?100:1000;const p=s/(m/per);if(p>5999)return '–';return fDur(p)+(mode==='swim'?' /100 m':' /km')}
const paceLbl=mode=>mode==='speed'?'Velocitat':'Ritme';
/* track compacte: [lat,lon,alt,dt(s),pausa?] */
function trackStats(tr,sport,scale){const k0=+scale>0?+scale:1;
  const sp=sportOf(sport);let dist=0,moving=0,up=0,down=0,lastAlt=null;const splits=[];let nextK=sp.mode==='swim'?100:1000,splitT=0,km=nextK;
  for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i];if(b[4])continue;const d=hav({lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]}),dt=b[3];
    if(dt>0&&d/dt>sp.max)continue;dist+=d*k0;const mv=d/Math.max(dt,1)>0.4;if(mv)moving+=dt;if(mv)splitT+=dt;
    while(dist>=nextK){splits.push(Math.round(splitT));splitT=0;nextK+=km}
  }
  // desnivell: l'altitud del GPS del mòbil té molt de soroll (±10 m), així que primer es suavitza (mitjana d'uns 20 s) i després només compten canvis de més de 4 m
  const A=[];let tt=0;for(let i=0;i<tr.length;i++){tt+=i?+tr[i][3]||0:0;const a=tr[i][2];if(a!=null&&isFinite(a))A.push([tt,+a])}
  if(A.length>2){let j0=0,j1=0,sum=0;const sm=[];
    for(let i=0;i<A.length;i++){while(j1<A.length&&A[j1][0]<=A[i][0]+10){sum+=A[j1][1];j1++}while(A[j0][0]<A[i][0]-10){sum-=A[j0][1];j0++}sm.push(sum/(j1-j0))}
    let ref=sm[0];for(const a of sm){const dh=a-ref;if(dh>4){up+=dh;ref=a}else if(dh<-4){down-=dh;ref=a}}}
  return {dist,moving:Math.round(moving),up:Math.round(up),down:Math.round(down),splits,unit:km}}
/* ---------- Leaflet sota demanda ---------- */
let _leaf=null;
function loadLeaflet(){if(window.L&&L.map)return Promise.resolve();if(_leaf)return _leaf;
  _leaf=new Promise((res,rej)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='lib/leaflet.css';document.head.appendChild(l);
    const s=document.createElement('script');s.src='lib/leaflet.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});return _leaf}
async function makeMap(el,pts){await loadLeaflet();
  const m=L.map(el,{zoomControl:false,attributionControl:true});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);
  const line=L.polyline(pts||[],{color:acc(),weight:5,opacity:.95}).addTo(m);
  if(pts&&pts.length>1)m.fitBounds(line.getBounds(),{padding:[24,24]});else if(pts&&pts.length)m.setView(pts[0],16);else m.setView([41.56,2.01],13);
  return {m,line}}
/* mini mapa SVG sense xarxa (per a les targetes) */
function routeSVG(tr,w=120,h=70){if(!tr||tr.length<2)return'';let a=1e9,b=-1e9,c=1e9,d=-1e9;tr.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])});
  const k=Math.cos((a+b)/2*Math.PI/180);const sx=(d-c)*k||1e-6,sy=(b-a)||1e-6;const s=Math.min((w-8)/sx,(h-8)/sy);const ox=(w-sx*s)/2,oy=(h-sy*s)/2;
  const step=Math.max(1,Math.floor(tr.length/300));const P=tr.filter((_,i)=>i%step===0||i===tr.length-1).map(p=>`${(ox+(p[1]-c)*k*s).toFixed(1)},${(h-oy-(p[0]-a)*s).toFixed(1)}`).join(' ');
  return `<svg class="route" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${P}" fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`}
/* ---------- activitat en directe ---------- */
let G=null;// {sport,start,tr:[],paused,pauseAt,pausedMs,last,lastFix,acc,dist,...}
let gpsWake=null,gpsT=null,gpsMap=null,gpsSaveT=null;
async function gpsWakeOn(){try{if('wakeLock' in navigator&&(!gpsWake||gpsWake.released))gpsWake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(G&&!document.hidden){gpsWakeOn();gpsRender();
  // tornes de la configuració (ubicació activada o permís donat) i encara no hi ha senyal: torna a engegar el GPS
  if(!G.nogps&&(!G.lastFix||Date.now()-G.lastFix>60000))gpsStartWatch()}});
function gpsSave(){clearTimeout(gpsSaveT);gpsSaveT=setTimeout(()=>DB.put('kv',{id:'gps',g:G}),800)}
// en amagar o tancar l'app, es desa al moment (no es perd l'últim tros del recorregut)
const gpsFlush=()=>{if(gpsSaveT&&G){clearTimeout(gpsSaveT);gpsSaveT=null;DB.put('kv',{id:'gps',g:G})}};addEventListener('pagehide',gpsFlush);document.addEventListener('visibilitychange',()=>{if(document.hidden)gpsFlush()});
/* Curses per sèries: escalfament, sèries (per distància o temps) amb recuperació, i tornada a la calma.
   Cada pas acabat fa una volta automàtica i t'avisa amb veu i vibració. */
const RUN_PLANS=[
  {n:'6 × 400 m (recuperació 90 s)',wu:600,cd:300,rep:6,work:{d:400},rest:{t:90}},
  {n:'5 × 1 km (recuperació 2 min)',wu:600,cd:300,rep:5,work:{d:1000},rest:{t:120}},
  {n:'4 × 4 min (recuperació 3 min)',wu:600,cd:300,rep:4,work:{t:240},rest:{t:180}},
  {n:'10 × 1 min ràpid / 1 min suau',wu:600,cd:300,rep:10,work:{t:60},rest:{t:60}},
  {n:'8 × 200 m (recuperació 1 min)',wu:600,cd:300,rep:8,work:{d:200},rest:{t:60}},
  {n:'Tempo: 20 min a ritme còmode-dur',wu:600,cd:300,rep:1,work:{t:1200},rest:null}];
function planSteps(p){const s=[{k:'wu',t:p.wu}];for(let i=1;i<=p.rep;i++){s.push({k:'work',n:i,...p.work});if(p.rest&&i<p.rep)s.push({k:'rest',n:i,...p.rest})}s.push({k:'cd',t:p.cd});return s}
const STEP_LBL={wu:'Escalfament',work:'Sèrie',rest:'Recuperació',cd:'Tornada a la calma'};
function planSay(txt){if(navigator.vibrate)navigator.vibrate([200,100,200]);speak(txt,true)}
function planStepTxt(st,P){const tot=P.steps.filter(x=>x.k==='work').length;return window.t(STEP_LBL[st.k])+(st.k==='work'?` ${st.n}/${tot}`:'')+' · '+(st.d?fKm(st.d):fDur(st.t))}
function planTick(){const P=G&&G.plan;if(!P||G.paused||P.i>=P.steps.length)return;const st=P.steps[P.i];const el=gpsElapsed();
  const doneT=el-P.t0,doneD=G.dist-P.d0;const left=st.d?st.d-doneD:st.t-doneT;
  if(!P.said&&P.i===0){P.said=1;planSay(window.t('Comença l\'escalfament')+'. '+fDurSpeak(st.t))}
  if(left<=0){G.laps=G.laps||[];G.laps.push({t:Math.round(doneT),d:Math.round(doneD),k:st.k});P.i++;P.t0=el;P.d0=G.dist;const nx=P.steps[P.i];
    if(!nx){planSay(window.t('Sèries acabades! Molt bé. Pots continuar o finalitzar.'))}
    else planSay(nx.k==='work'?`${window.t('Sèrie')} ${nx.n}. ${nx.d?nx.d+' '+window.t('metres'):fDurSpeak(nx.t)}. ${window.t('Ara!')}`:nx.k==='rest'?`${window.t('Recupera')} ${fDurSpeak(nx.t)}. ${st.d?window.t('Temps de la sèrie')+' '+fDurSpeak(doneT):''}`:`${window.t('Tornada a la calma')}. ${fDurSpeak(nx.t)}`);
    gpsSave()}
  else if(st.t&&left<=3.5&&left>2.5&&st.k!=='work'&&P.beep!==P.i){P.beep=P.i;if(navigator.vibrate)navigator.vibrate(120)}}
function planBox(){const P=G&&G.plan;if(!P)return '';if(P.i>=P.steps.length)return `<b>✅ ${window.t('Sèries acabades')}</b>`;const st=P.steps[P.i];const el=gpsElapsed();
  const left=st.d?Math.max(0,st.d-(G.dist-P.d0)):Math.max(0,st.t-(el-P.t0));const nx=P.steps[P.i+1];
  return `<div class="row between"><b style="color:${st.k==='work'?'var(--ac)':'var(--tx)'}">${planStepTxt(st,P)}</b><b style="font-size:22px">${st.d?fKm(left):fDur(left)}</b></div>${nx?`<div class="small muted">${window.t('Després')}: ${planStepTxt(nx,P)}</div>`:''}`}
async function gpsPickSport(){
  if(G){gpsOpen();return}
  if(S.active){toast('Acaba primer l\'entrenament que tens en marxa');return}
  const kind=await menuSheet('Nova activitat',[{label:'📡  Amb GPS (córrer, bici, muntanya...)',v:'gps'},{label:'⏱️  Sense GPS (ioga, pàdel, gimnàs...)',v:'time'},{label:'📥  Importa un fitxer GPX (rellotge)',v:'gpx'}]);if(!kind)return;
  if(kind==='gpx'){importGPX();return}
  const list=kind==='gps'?SPORTS:SPORTS_NOGPS.filter(x=>x[0]!=='castells');
  const v=await menuSheet(kind==='gps'?'Esport amb GPS':'Esport sense GPS',list.map(s=>({label:`${s[2]}  ${s[1]}`,v:s[0]})));if(!v)return;
  let name=window.t(sportOf(v).name);if(v==='custom'){name=await promptSheet('Quin esport?','','Ex: Surf, Escacs, Rem...','Comença');if(!name)return}
  let plan=null;if(kind==='gps'&&sportOf(v).mode==='pace'){const pk=await menuSheet(window.t('Com vols córrer?'),[{label:'🏃  '+window.t('Lliure'),v:'free'},...RUN_PLANS.map((p,i)=>({label:'🔁  '+window.t(p.n),v:'p'+i}))]);if(!pk)return;if(pk!=='free')plan=JSON.parse(JSON.stringify(RUN_PLANS[+pk.slice(1)]))}
  gpsBegin(v,name,plan,kind!=='gps');
}
/* comença una activitat directament (també des del pla de cursa) */
function gpsBegin(v,name,plan,nogps){
  if(G){gpsOpen();return}
  if(S.active){toast('Acaba primer l\'entrenament que tens en marxa');return}
  G={sport:v,start:Date.now(),tr:[],hr:[],paused:false,pausedMs:0,dist:0,lastFix:0,acc:null,name:plan?name+' · '+window.t(plan.n):name,nextAnn:1,nogps:!!nogps,wait:nogps?0:1};try{unlockAudio()}catch(e){}
  if(plan){G.plan={n:plan.n,steps:planSteps(plan),i:0,t0:0,d0:0}}
  gpsSave();gpsStartWatch();gpsOpen();hrAutoStart();
}
/* Filtre de Kalman senzill per suavitzar el recorregut: cada punt pesa segons la seva precisió (accuracy)
   i el soroll del procés depèn de la velocitat màxima de l'esport. Treu el "zig-zag" i la distància falsa. */
function gpsKalman(p){const sp=sportOf(G.sport);const Q=Math.max(1.5,(sp.max||6)/2);const acc=Math.max(3,p.acc||10);let k=G._kf;
  if(!k||G._resumed||p.t-k.t>30000||acc<=5){G._kf={lat:p.lat,lon:p.lon,v:acc*acc,t:p.t};return {...p}}
  const dt=Math.max(0,p.t-k.t);k.v+=dt*Q*Q/1000;const K=k.v/(k.v+acc*acc);
  k.lat+=K*(p.lat-k.lat);k.lon+=K*(p.lon-k.lon);k.v=(1-K)*k.v;k.t=p.t;return {...p,lat:k.lat,lon:k.lon}}
function gpsStartWatch(){
  FerroGeo.stop();gpsWakeOn();clearInterval(gpsT);gpsT=setInterval(gpsRender,1000);renderGpsMini();
  if(G.nogps)return;
  FerroGeo.start(p=>{if(!G)return;G.acc=Math.round(p.acc);G.lastFix=Date.now();
    // abans de començar: esperem bon senyal i fem un compte enrere de 3 s (Arnau, 18/12)
    if(G.wait){if(G.wait===1&&p.acc<=20)gpsCount();gpsRender();return}
    if(G.paused&&G.auto){const last=G.tr[G.tr.length-1];
      if(last&&p.acc<=40&&hav({lat:last[0],lon:last[1]},p)>Math.max(10,p.acc*1.2)){G.pausedMs+=Math.max(0,p.t-3000-G.pauseAt);G.paused=false;G.auto=false;G._lt=p.t-3000;G._kf=null;try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}gpsSave()}
      else{gpsRender();return}}
    if(G.paused){gpsRender();return}
    // punts tal com arriben del GPS, abans de cap filtre: per comparar amb un rellotge i ajustar el filtre (Arnau, 15/12)
    if(!G.raw)G.raw=[];if(G.raw.length<20000&&p.lat!=null&&!(G.raw.length&&p.t-G.start-G.raw[G.raw.length-1][4]*1000<900))G.raw.push([+(+p.lat).toFixed(6),+(+p.lon).toFixed(6),p.alt!=null?Math.round(p.alt*10)/10:null,p.acc!=null?Math.round(p.acc*10)/10:null,Math.round((p.t-G.start)/100)/10,p.spd!=null?Math.round(p.spd*100)/100:null]);
    // descarta punts poc precisos; si ja tenim bon senyal, sigues més exigent
    const good=G._accOk||40;if(p.acc>Math.min(40,Math.max(20,good*2.5))){gpsRender();return}
    G._accOk=G._accOk?G._accOk*0.9+p.acc*0.1:p.acc;
    p=gpsKalman(p);
    const last=G.tr[G.tr.length-1];const lt=G._lt||G.start;const dt=Math.max(0,Math.round((p.t-lt)/100)/10);
    if(last){const d=hav({lat:last[0],lon:last[1]},p);if(d<(p.spd!=null?Math.max(1,p.acc*0.15):Math.max(2,p.acc*0.3)))return; /* amb velocitat del GPS (parat = spd<0.4, a sota) el pas mínim és més curt: a les corbes es perdia ~1,5 % (cursa real del 18/12) */if(p.spd!=null&&p.spd<0.4&&d<p.acc*1.5)return;if(dt>0&&d/dt>sportOf(G.sport).max)return;G.dist+=d}
    G.tr.push([+p.lat.toFixed(6),+p.lon.toFixed(6),p.alt!=null?Math.round(p.alt):null,last?dt:0,G._resumed?1:0]);G._resumed=0;G._lt=p.t;
    gpsAnnounce();gpsSave();gpsRender(true)},
  e=>{if(e.code===1&&!e.quiet)toast('Cal permís d\'ubicació per fer servir el GPS');else if(e.code===2&&!G._warned){G._warned=1;toast('GPS sense senyal. Surt a l\'exterior.')}gpsRender()});
}
function gpsCount(){if(!G||G.wait!==1)return;G.wait=2;G.cd=3;const step=()=>{if(!G||G.wait!==2)return;
  if(G.cd>0){try{beep(660,.15)}catch(e){}try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}gpsRender();G.cd--;setTimeout(step,1000);return}
  G.wait=0;G.start=Date.now();G.tr=[];G.raw=[];G.hr=[];G.dist=0;G._lt=null;G._kf=null;G._accOk=null;try{beep(990,.4)}catch(e){}try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}gpsSave();gpsRender()};step()}
function gpsElapsed(){if(!G||G.wait)return 0;const now=G.paused?G.pauseAt:Date.now();return Math.max(0,(now-G.start-G.pausedMs)/1000)}
function gpsAnnounce(){const sp=sportOf(G.sport);const unit=sp.mode==='swim'?500:1000;
  if(G.dist>=G.nextAnn*unit){const t=gpsElapsed();const txt=sp.mode==='swim'?`${G.nextAnn*500} ${window.t('metres')}. ${window.t('Temps')} ${fDurSpeak(t)}.`:`${G.nextAnn} ${window.t(G.nextAnn===1?'quilòmetre':'quilòmetres')}. ${window.t('Temps')} ${fDurSpeak(t)}. ${sp.mode==='speed'?window.t('Velocitat mitjana')+' '+Math.round(G.dist/t*3.6)+' '+window.t('quilòmetres per hora'):window.t('Ritme mitjà')+' '+fDurSpeak(t/(G.dist/1000))+' '+window.t('per quilòmetre')}.`;
    G.nextAnn++;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
    speak(window.t(txt))}}
function fDurSpeak(s){s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return `${h?h+' '+t('hores')+' ':''}${m} ${t('minuts')} ${x} ${t('segons')}`}
function gpsCurPace(){if(!G||G.tr.length<2||G.paused)return null;if(G._lt&&Date.now()-G._lt>15000)return null; // aturat: sense punts nous, no hi ha ritme actual
  let d=0,t=0;for(let i=G.tr.length-1;i>0&&t<30;i--){const a=G.tr[i-1],b=G.tr[i];if(b[4])break;d+=hav({lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]});t+=b[3]}return t?{d,t}:null}
function gpsOpen(){
  if(!G)return;const sp=sportOf(G.sport);
  const L0=openSheet({title:`${sp.emo} ${esc(G.name||sp.name)}`,full:true,cls:'gpssheet'+(S.settings.gpsBig?' gbigmode':''),body:`<div class="row" style="gap:8px;margin-bottom:8px"><button class="btn sm grow" id="gBigB">🔍 ${t('Números grans')}</button><button class="btn sm grow" id="gLockB">🔒 ${t('Bloqueja')}</button></div>${G.nogps?'':'<button class="btn sm block" id="gLive" style="margin-bottom:8px"></button>'}${G.nogps?'':'<div id="gmap" class="gmap"></div>'}
    <div class="gstats">${G.nogps?`<div class="gbig" style="grid-column:1/3"><b id="gT" style="font-size:56px">0:00</b><span>Temps</span></div>`:`<div class="gbig"><b id="gT">0:00</b><span>Temps</span></div><div class="gbig"><b id="gD">0,00 km</b><span>Distància</span></div>
    <div class="gsm"><b id="gP">–</b><span id="gPl">${paceLbl(sp.mode)} actual</span></div><div class="gsm"><b id="gA">–</b><span>${paceLbl(sp.mode)} mitjà</span></div>`}
    <div class="gsm" style="grid-column:1/3"><b id="gH">–</b><span>Pulsacions <button class="lnk" data-a="hrConnect">${typeof HR!=='undefined'&&HR.on?'':'Connecta la banda'}</button></span></div></div>
    ${G.plan?`<div class="card" id="gPlan" style="margin:8px 0;padding:10px 12px">${planBox()}</div>`:''}
    <div id="gGps" class="small muted" style="text-align:center;margin:6px 0"></div>
    <div class="row" style="gap:10px"><button class="btn block" id="gPause"></button>${G.nogps?'':`<button class="btn block" id="gLap">⏱ ${t('Volta')}${G.laps&&G.laps.length?' '+(G.laps.length+1):''}</button>`}<button class="btn pri block" id="gEnd">${ic('check')} Finalitza</button></div>
    <p class="small dim" style="text-align:center;margin-top:10px">${G.nogps?'El temps compta encara que tanquis l\'app.':(IS_APK?'Pots bloquejar el mòbil: el GPS continua gravant.':'Deixa la pantalla encesa i l\'app oberta: el navegador atura el GPS si bloqueges el mòbil.')}</p>`});
  gpsMap=null;if(!G.nogps)makeMap(L0.body.querySelector('#gmap'),G.tr.map(p=>[p[0],p[1]])).then(o=>{gpsMap=o;gpsMap.me=L.circleMarker([0,0],{radius:7,color:'#fff',weight:3,fillColor:acc(),fillOpacity:1});gpsRender(true)}).catch(()=>{L0.body.querySelector('#gmap').innerHTML='<div class="small muted" style="padding:30px;text-align:center">Mapa no disponible sense connexió. El recorregut es grava igualment.</div>'});
  L0.body.querySelector('#gPause').onclick=gpsTogglePause;if(L0.body.querySelector('#gLive')){L0.body.querySelector('#gLive').onclick=()=>liveToggle();liveBtn()}L0.body.querySelector('#gEnd').onclick=gpsFinish;
  // números grans i alt contrast (per veure-ho al sol) i bloqueig contra tocs sense voler (mantén premut per desbloquejar)
  L0.body.querySelector('#gBigB').onclick=async()=>{S.settings.gpsBig=!S.settings.gpsBig;await saveSettings();L0.sheet.classList.toggle('gbigmode',!!S.settings.gpsBig);if(gpsMap&&gpsMap.m)setTimeout(()=>gpsMap.m.invalidateSize(),100)};
  L0.body.querySelector('#gLockB').onclick=()=>{const ov=document.createElement('div');ov.className='glock';ov.innerHTML=`<div>🔒<br><span class="small">${t('Mantén premut per desbloquejar')}</span><i></i></div>`;L0.sheet.appendChild(ov);
    let T=null;const bar=ov.querySelector('i');const st=e=>{e.preventDefault();bar.style.transition='width 1s linear';bar.style.width='100%';T=setTimeout(()=>ov.remove(),1000)};const en=()=>{clearTimeout(T);bar.style.transition='none';bar.style.width='0'};
    ov.addEventListener('pointerdown',st);ov.addEventListener('pointerup',en);ov.addEventListener('pointerleave',en);ov.addEventListener('pointercancel',en)};
  const lb=L0.body.querySelector('#gLap');if(lb)lb.onclick=()=>{if(!G)return;G.laps=G.laps||[];const t0=gpsElapsed(),d0=G.dist;const pt=G.laps.reduce((a,l)=>({t:a.t+l.t,d:a.d+l.d}),{t:0,d:0});
    G.laps.push({t:Math.round(t0-pt.t),d:Math.round(d0-pt.d)});gpsSave();if(navigator.vibrate)navigator.vibrate(80);const l=G.laps[G.laps.length-1];toast(`${t('Volta')} ${G.laps.length}: ${fDur(l.t)} · ${fKm(l.d)}`);lb.innerHTML=`⏱ ${t('Volta')} ${G.laps.length+1}`};
  gpsRender(true);
}
function gpsTogglePause(){if(!G)return;if(G.wait){if(G.wait===1)gpsCount();return}if(G.paused){G.pausedMs+=Date.now()-G.pauseAt;G.paused=false;G._resumed=!G.auto?1:0;if(G.auto)G._autoOff=Date.now();G.auto=false;G._lt=Date.now()}else{G.paused=true;G.pauseAt=Date.now()}gpsSave();gpsRender()}
function gpsAutoPause(){if(!G||G.wait||G.paused||G.nogps||S.settings.autoPause===false||G.tr.length<2||G.plan)return;
  const lt=G._lt||G.start;if(Date.now()-lt>12000&&Date.now()-(G._autoOff||0)>12000){G.paused=true;G.auto=true;G.pauseAt=Math.min(Date.now(),lt+2000);try{navigator.vibrate&&navigator.vibrate([80,60,80])}catch(e){}gpsSave()}}
function gpsRender(moved){if(!G)return;try{gpsAutoPause()}catch(e){}try{planTick()}catch(e){}const sp=sportOf(G.sport);const t=gpsElapsed();const $1=id=>document.getElementById(id);
  if($1('gPlan'))$1('gPlan').innerHTML=planBox();
  if($1('gH'))$1('gH').textContent=typeof HR!=='undefined'&&HR.on&&HR.bpm?`❤ ${HR.bpm}`:'–';
  if($1('gT')&&G.nogps){$1('gT').textContent=fDur(t);$1('gPause').innerHTML=G.paused?`${ic('play')} Continua`:`${ic('pause')} Pausa`;$1('gGps').innerHTML=G.paused?'⏸ En pausa':''}
  else if($1('gT')){$1('gT').textContent=fDur(t);$1('gD').textContent=fKm(G.dist);const c=gpsCurPace();$1('gP').textContent=c?fPace(c.d,c.t,sp.mode):'–';$1('gA').textContent=fPace(G.dist,t,sp.mode);
    $1('gPause').innerHTML=G.wait===1?`${ic('play')} ${window.t('Comença ara')}`:G.wait===2?String(G.cd||'…'):G.paused?`${ic('play')} Continua`:`${ic('pause')} Pausa`;
    if(G.wait===2)$1('gT').textContent=String(G.cd||'0');
    const age=G.lastFix?Math.round((Date.now()-G.lastFix)/1000):null;
    $1('gGps').innerHTML=G.wait===1?'📡 '+window.t('Esperant bon senyal GPS. Començarà sol amb un compte enrere.')+(G.lastFix?` (±${G.acc} m)`:''):G.wait===2?'':G.paused?(G.auto?'⏸ '+window.t('Pausa automàtica: continuarà quan et moguis'):'⏸ En pausa'):!G.lastFix?'📡 Buscant senyal GPS…':age>15?`📡 Sense senyal fa ${age} s`:`📡 GPS ±${G.acc} m${G.acc>40?' (poca precisió, esperant)':''}`}
  if(gpsMap&&moved&&G.tr.length){const ll=G.tr.map(p=>[p[0],p[1]]);gpsMap.line.setLatLngs(ll);const lp=ll[ll.length-1];gpsMap.me.setLatLng(lp).addTo(gpsMap.m);gpsMap.m.panTo(lp,{animate:false});if(ll.length<3)gpsMap.m.setZoom(16)}
  const mini=document.getElementById('gpsMini');if(mini)mini.querySelector('b').textContent=G.nogps?fDur(t):`${fDur(t)} · ${fKm(G.dist)}`;
}
async function gpsFinish(){if(!G)return;
  const v=await menuSheet('Finalitzar l\'activitat?',[{label:'Desa l\'activitat',icon:'check',v:'save'},{label:'Descarta-la',icon:'trash',v:'del',bad:true}]);if(!v)return;
  if(v==='del'){if(!await confirmSheet('Descartar l\'activitat?','Es perdrà el recorregut gravat.','Descarta',true))return;gpsStop();closeSheet();render();return}
  if(G.paused)gpsTogglePause();
  const end=Date.now();const st=trackStats(G.tr,G.sport);const el=Math.round(gpsElapsed());
  const w={id:'g_'+uid(),name:G.name,start:G.start,end,notes:'',routineId:null,exercises:[],src:G.nogps?'sport':'gps',
    gps:G.nogps?{sport:G.sport,dist:0,moving:el,elapsed:el,tr:[]}:{sport:G.sport,dist:Math.round(st.dist||G.dist),moving:Math.min(el,Math.round(st.moving||el)),elapsed:el,up:st.up,down:st.down,splits:st.splits,unit:st.unit,tr:G.tr,...(G.raw&&G.raw.length>1?{raw:G.raw}:{}),...(G.laps&&G.laps.length?{laps:(()=>{const pt=G.laps.reduce((a,l)=>({t:a.t+l.t,d:a.d+l.d}),{t:0,d:0});const L=[...G.laps];const rt=el-pt.t,rd=Math.round((st.dist||G.dist)-pt.d);if(rt>5)L.push({t:Math.round(rt),d:Math.max(0,rd)});return L})()}:{})}};
  if(G.hr&&G.hr.length)w.hr=hrSummary(G.hr);
  // cinta, rem, piscina…: no hi ha GPS, però la distància la saps de la màquina (es pot ometre)
  if(G.nogps&&['treadmill','elliptical','rowerg','swimpool','spin'].includes(G.sport)){const sw=G.sport==='swimpool';
    const a=await promptSheet(window.t(sw?'Quants metres has nedat?':'Quina distància has fet? (km)'),'',sw?'1500':'5',window.t('Desa'));const n=a!=null&&a!==''?num(String(a).replace(',','.')):0;
    if(n>0&&n<(sw?20000:500))w.gps.dist=Math.round(sw?n:n*1000)}
  if(typeof gearAuto==='function')gearAuto(w);
  gpsStop();closeSheet();
  S.workouts.unshift(w);S.workouts.sort((a,b)=>b.start-a.start);invalidate();await DB.put('workouts',w);demFix(w);
  toast(`✓ ${esc(w.name)}: ${w.gps.dist?fKm(w.gps.dist):fDur(w.gps.moving)}`);confetti();render();pushView({v:'workout',id:w.id});
  if(typeof socialAfterSave==='function')try{socialAfterSave(w)}catch(e){}if(typeof badgesAfterSave==='function')try{badgesAfterSave()}catch(e){}if(typeof remindSync==='function')remindSync();
  if(typeof gearCheck==='function')gearCheck();
  stravaAfterSave(w);
}
function gpsStop(){if(G&&G.live&&typeof livePush==='function')livePush(true);if(typeof LIVE!=='undefined'){clearInterval(LIVE.t);LIVE.t=null}FerroGeo.stop();clearInterval(gpsT);G=null;gpsMap=null;DB.del('kv','gps').catch(()=>{});try{gpsWake&&gpsWake.release()}catch(e){}gpsWake=null;renderGpsMini()}
function renderGpsMini(){let m=document.getElementById('gpsMini');if(!G){m&&m.remove();return}
  if(!m){m=document.createElement('button');m.id='gpsMini';m.className='gpsmini';m.onclick=gpsOpen;document.body.appendChild(m)}
  m.innerHTML=`${sportOf(G.sport).emo} <b></b> <span>Obre</span>`;gpsRender()}
async function gpsBoot(){try{const r=await DB.get('kv','gps');if(r&&r.g){G=r.g;if(G.wait)G.wait=1;if(G.live&&typeof liveTimer==='function')setTimeout(liveTimer,8000);gpsStartWatch();toast(G.nogps?'Continuem l\'activitat':'Continuem l\'activitat amb GPS')}}catch(e){}}
/* ---------- vista d'una activitat desada ---------- */
function gpsCard(w){const g=w.gps,sp=sportOf(g.sport);
  return `<div class="card tap" data-a="openWorkout" data-id="${w.id}"><div class="row" style="gap:12px"><div class="grow" style="min-width:0"><h3 class="ell">${sp.emo} ${esc(w.name||sp.name)}</h3><div class="small muted">${fDate(w.start)} · ${fTime(w.start)}</div>
  <div class="row small" style="gap:14px;margin-top:10px;flex-wrap:wrap">${g.dist?`<span><b>${fKm(g.dist)}</b></span>`:''}<span>${ic('clock','dim')} ${fDur(g.moving)}</span>${g.dist?`<span class="muted">${fPace(g.dist,g.moving,sp.mode)}</span>`:''}${g.up?`<span class="muted">↗ ${g.up} m</span>`:''}${w.hr?`<span class="muted">❤ ${w.hr.avg}</span>`:''}</div></div>${routeSVG(g.tr,96,72)}</div></div>`}
/* perfil de desnivell: altitud segons la distància (només si el recorregut té altituds i hi ha pujades o baixades) */
/* Desnivell amb un mapa d'elevació (Open-Meteo, model Copernicus de 90 m), com fa Strava:
   l'altitud del GPS del mòbil al bosc o sota la pluja pot errar desenes de metres i infla el desnivell.
   S'envien punts cada ~40 m del recorregut (sense hora ni cap dada teva) i es guarda el perfil. */
const _demTried=new Set();
/* El mapa d'elevació (cel·les de ~90 m) fa dents de serra en camins de vall o de vessant: abans de sumar, mediana de 3 punts i mitjana de 5 (~200 m).
   Comprovat amb el trail del 18/12: rellotge +353 m al mateix tram; mapa sense suavitzar +560, suavitzat +347. */
function demSmooth(al){const n=al.length,m=al.map((_,i)=>{const a=al.slice(Math.max(0,i-1),i+2).sort((x,y)=>x-y);return a[a.length>>1]});
  return m.map((_,i)=>{let s=0,k=0;for(let j=Math.max(0,i-2);j<=Math.min(n-1,i+2);j++){s+=m[j];k++}return s/k})}
function demGain(al){let up=0,down=0,ref=al[0];for(const a of al){const dh=a-ref;if(dh>3){up+=dh;ref=a}else if(dh<-3){down-=dh;ref=a}}return {up:Math.round(up),down:Math.round(down)}}
function demKeepWatch(g){g.up=g.upGps;g.down=g.downGps>0?g.downGps:(g.dem.up>0?Math.round(g.dem.down*g.up/g.dem.up):g.dem.down)}
async function demFix(w,force){const g0=w&&w.gps;
  // activitats importades abans de la v139: tornar-hi el desnivell del rellotge
  if(g0&&w.src==='strava'&&g0.dem&&g0.upGps!=null&&g0.up!==g0.upGps){demKeepWatch(g0);DB.put('workouts',w).catch(()=>{});invalidate&&invalidate();return true}
  // gravades abans de la v166: el desnivell del mapa sumava les dents de serra (fins al doble)
  if(g0&&g0.dem&&!g0.dem.v&&Array.isArray(g0.dem.pts)&&g0.dem.pts.length>4){const sm=demSmooth(g0.dem.pts.map(p=>p[1]));const G=demGain(sm);
    g0.dem={pts:g0.dem.pts.map((p,i)=>[p[0],Math.round(sm[i])]),up:G.up,down:G.down,v:2};if(w.src==='strava'&&g0.upGps!=null)demKeepWatch(g0);else if(!g0.baro){g0.up=G.up;g0.down=G.down}
    DB.put('workouts',w).catch(()=>{});invalidate&&invalidate();return true}
const g=w&&w.gps;if(!g||g.baro||!g.tr||g.tr.length<10||(g.dem&&!force)||S.settings.dem===false||_demTried.has(w.id)||['treadmill','swimpool','spin','elliptical','rowerg'].includes(g.sport))return false;
  _demTried.add(w.id);const k=+g.scale||1;const pts=[];let d=0,next=0;const tr=g.tr;
  for(let i=0;i<tr.length;i++){if(i>0&&!tr[i][4])d+=hav({lat:tr[i-1][0],lon:tr[i-1][1]},{lat:tr[i][0],lon:tr[i][1]})*k;
    if(d>=next||i===tr.length-1){pts.push([Math.round(d),+tr[i][0].toFixed(4),+tr[i][1].toFixed(4)]);next=d+Math.max(40,d/800)}}
  if(pts.length<5||pts.length>900)return false;
  try{const al=[];for(let i=0;i<pts.length;i+=100){const c=pts.slice(i,i+100);
      const r=await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${c.map(p=>p[1]).join(',')}&longitude=${c.map(p=>p[2]).join(',')}`);if(!r.ok)return false;
      const j=await r.json();if(!j||!Array.isArray(j.elevation)||j.elevation.length!==c.length||j.elevation.some(v=>typeof v!=="number"||!isFinite(v)))return false;al.push(...j.elevation)}
    // suavitzat i pujada/baixada amb una mica d'histèresi (3 m) perquè el soroll del model no sumi
    const sm=demSmooth(al),G=demGain(sm);
    g.dem={pts:pts.map((p,i)=>[p[0],Math.round(sm[i])]),up:G.up,down:G.down,v:2};
    if(g.upGps==null){g.upGps=g.up;g.downGps=g.down}
    // del rellotge (Strava): el seu desnivell és de baròmetre i és millor; el mapa només serveix per a la gràfica i la baixada que no ve d'Strava
    if(w.src==='strava')demKeepWatch(g);else{g.up=g.dem.up;g.down=g.dem.down}
    await DB.put('workouts',w);invalidate&&invalidate();return true}
  catch(e){return false}}
function elevCard(g){if(g&&g.dem&&g.dem.pts&&g.dem.pts.length>4){const P=g.dem.pts,L=P[P.length-1][0],k=g.dist>0&&L>0&&g.dist/L>0.8&&g.dist/L<1.25?g.dist/L:1;return elevCardPts(k===1?P:P.map(p=>[p[0]*k,p[1]]),true)}
  return elevCardGps(g)}
function elevCardPts(pts,dem){const d=pts[pts.length-1][0];if(d<200)return'';
  const step=Math.max(1,Math.ceil(pts.length/300)),P=pts.filter((_,i)=>i%step===0||i===pts.length-1);
  return elevSVG(P,d,dem)}
function elevCardGps(g){const tr=g&&g.tr;if(!tr||tr.length<10)return'';const pts=[];let d=0;
  for(let i=0;i<tr.length;i++){if(i>0&&!tr[i][4])d+=hav({lat:tr[i-1][0],lon:tr[i-1][1]},{lat:tr[i][0],lon:tr[i][1]});if(tr[i][2]!=null&&isFinite(tr[i][2]))pts.push([d*(+g.scale||1),+tr[i][2]])}
  d*=(+g.scale||1);
  if(pts.length<10||d<200)return'';
  // suavitza el soroll del GPS (mitjana mòbil)
  const k=Math.max(1,Math.round(pts.length/120)),sm=pts.map((p,i)=>{let a=0,n=0;for(let j=Math.max(0,i-k);j<=Math.min(pts.length-1,i+k);j++){a+=pts[j][1];n++}return [p[0],a/n]});
  const step=Math.max(1,Math.ceil(sm.length/300)),P=sm.filter((_,i)=>i%step===0||i===sm.length-1);
  return elevSVG(P,d,false)}
function elevSVG(P,d,dem){
  const as=P.map(p=>p[1]),mn=Math.min(...as),mx=Math.max(...as);if(mx-mn<5)return'';
  const lo=Math.floor(mn-(mx-mn)*.1),hi=Math.ceil(mx+(mx-mn)*.1),D=P[P.length-1][0]||1;
  const W=320,H=110,L0=34,B0=16,PW=W-L0-4,PH=H-B0-4;const X=x=>L0+x/D*PW,Y=a=>4+PH-(a-lo)/(hi-lo)*PH;
  const line=P.map(([x,a])=>`${X(x).toFixed(1)},${Y(a).toFixed(1)}`).join(' ');
  const area=`${L0},${4+PH} ${line} ${(L0+PW).toFixed(1)},${4+PH}`;
  const yt=[Math.round(mn),Math.round(mx)];
  const grid=yt.map(v=>`<line x1="${L0}" x2="${W-4}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/><text x="${L0-4}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--tx3)">${v}</text>`).join('')
    +[0,.5,1].map((f,i)=>`<text x="${(L0+f*PW).toFixed(1)}" y="${H-3}" text-anchor="${i?i===2?'end':'middle':'start'}" font-size="9" fill="var(--tx3)">${f?fKm(D*f):0}</text>`).join('');
  return `<div class="card"><div class="row between" style="margin-bottom:6px"><h3>${t('Desnivell')}</h3><span class="small muted">${Math.round(mn)}–${Math.round(mx)} m${dem?' · '+t('mapa d\'elevació'):''}</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="${t('Perfil de desnivell')}">${grid}<polygon points="${area}" fill="var(--ac)" opacity=".18"/><polyline points="${line}" fill="none" stroke="var(--ac)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg></div>`}
const _stTried=new Set();
function gpsDetail(w){const g=w.gps,sp=sportOf(g.sport);const best=g.splits&&g.splits.length?Math.min(...g.splits):0;
  const pm=sp.mode!=='time'?sp.mode:g.sport==='swimpool'?'swim':g.sport==='spin'?'speed':'pace';
  if(!g.tr||g.tr.length<2)return `<div class="vhead">${backBtn()}<div class="grow" style="min-width:0"><h1 style="font-size:21px" class="ell">${sp.emo} ${esc(w.name||sp.name)}</h1><div class="small muted">${fDate(w.start)} · ${fTime(w.start)}</div></div><button class="ibtn" data-a="gpsMenu" data-id="${w.id}">${ic('dots')}</button></div>
  <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fDur(g.moving)}</b><span>Durada</span></div>${g.dist>0?`<div class="stat"><b>${fKm(g.dist)}</b><span>Distància</span></div><div class="stat"><b>${fPace(g.dist,g.moving,pm)}</b><span>${paceLbl(pm)} mitjà</span></div>`:''}</div>${w.hr?`<div class="stats" style="margin-bottom:12px">`:''}${w.hr?`<div class="stat"><b>${w.hr.avg}</b><span>Pulsacions mitjanes</span></div><div class="stat"><b>${w.hr.max}</b><span>Pulsacions màximes</span></div></div>`:''}${kcalLine(w)}${typeof effortLine==='function'?effortLine(w):''}
  ${w.notes?`<div class="card small muted">📝 ${esc(w.notes)}</div>`:''}${hrCard(w)}${typeof gearRow==='function'?gearRow(w):''}${gpsActions(w)}`;
  setTimeout(()=>{if(typeof wxFetch==='function')wxFetch(w);if(w.src==='strava'&&!g.st&&!_stTried.has(w.id)&&typeof stravaReady==='function'&&stravaReady()){_stTried.add(w.id);stravaFull(w).then(async ok=>{if(ok){await DB.put('workouts',w);invalidate();if(typeof _gapC!=='undefined')_gapC.clear();if(S.ui.stack.length)render(true)}}).catch(()=>{})}demFix(w).then(ok=>{if(ok&&S.ui.stack.length)render(true)});const el=document.getElementById('gdmap');if(el&&!el._m){el._m=1;makeMap(el,g.tr.map(p=>[p[0],p[1]])).catch(()=>{el.innerHTML=routeSVG(g.tr,320,200)})}},30);
  return `<div class="vhead">${backBtn()}<div class="grow" style="min-width:0"><h1 style="font-size:21px" class="ell">${sp.emo} ${esc(w.name||sp.name)}</h1><div class="small muted">${fDate(w.start)} · ${fTime(w.start)}</div></div><button class="ibtn" data-a="gpsMenu" data-id="${w.id}">${ic('dots')}</button></div>
  <div id="gdmap" class="gmap" style="height:260px;margin-bottom:12px"></div>
  <div class="stats" style="margin-bottom:8px"><div class="stat"><b>${fKm(g.dist)}</b><span>Distància</span></div><div class="stat"><b>${fDur(g.moving)}</b><span>Temps en moviment</span></div><div class="stat"><b>${fPace(g.dist,g.moving,sp.mode)}</b><span>${paceLbl(sp.mode)} mitjà</span></div></div>
  <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fDur(g.elapsed||g.moving)}</b><span>Temps total</span></div><div class="stat"><b>${g.up||0} m</b><span>Desnivell +</span></div><div class="stat"><b>${g.down||0} m</b><span>Desnivell −</span></div></div>
  ${w.hr||w.kcal?`<div class="stats" style="margin-bottom:12px">${w.hr?`<div class="stat"><b>${w.hr.avg}</b><span>Pulsacions mitjanes</span></div><div class="stat"><b>${w.hr.max}</b><span>Pulsacions màximes</span></div>`:''}${w.kcal?`<div class="stat"><b>${w.kcal}</b><span>kcal</span></div>`:''}</div>`:''}
  ${typeof effortLine==='function'?effortLine(w):''}${elevCard(g)}${typeof gapCard==='function'?gapCard(w):''}
  ${typeof wxRow==="function"?wxRow(w):""}
  ${typeof routeCard==="function"?routeCard(w):""}
  ${w.notes?`<div class="card small muted">📝 ${esc(w.notes)}</div>`:''}${typeof gearRow==='function'?gearRow(w):''}${hrCard(w)}
  ${g.laps&&g.laps.length?`<div class="card"><h3 style="margin-bottom:8px">${t('Voltes')}</h3><table class="tbl"><tr><th>#</th><th>${t('Temps')}</th><th>${t('Distància')}</th><th>${t('Ritme')}</th></tr>${g.laps.map((l,i)=>`<tr style="${l.k==='work'?'font-weight:700':l.k?'opacity:.65':''}"><td>${l.k?({wu:'🔥',work:'⚡',rest:'💤',cd:'🧊'})[l.k]:i+1}</td><td><b>${fDur(l.t)}</b></td><td>${fKm(l.d)}</td><td class="muted">${l.d>0?fPace(l.d,l.t,sp.mode):'–'}</td></tr>`).join('')}</table></div>`:''}
  ${g.splits&&g.splits.length?`<div class="card"><h3 style="margin-bottom:8px">Parcials per ${g.unit===100?'100 m':'km'}</h3>${g.splits.map((s,i)=>`<div class="row small" style="gap:10px;margin:5px 0"><span class="dim" style="width:28px">${g.unit===100?(i+1)*100:i+1}</span><div class="grow"><div style="height:8px;border-radius:4px;background:${s===best?'var(--ac)':'var(--card2)'};width:${Math.round(best/s*100)}%"></div></div><b style="width:70px;text-align:right">${sp.mode==='speed'?((g.unit/s)*3.6).toFixed(1).replace('.',DEC)+' km/h':fDur(s)}</b>${g.splitHr?`<span class="muted" style="width:44px;text-align:right">${g.splitHr[i]?'♥ '+g.splitHr[i]:''}</span>`:''}</div>`).join('')}</div>`:''}${gpsActions(w)}`}
function gpsActions(w){return `<div class="col"><button class="btn block" data-a="shareCards" data-id="${w.id}">${ic('share')} Comparteix</button><button class="btn block" data-a="strava" data-id="${w.id}">${w.strava?'Veure a Strava':'Penja a Strava'}</button></div>`}
/* ---------- GPX ---------- */
function toGPX(w){const g=w.gps;let t=w.start;const h=w.hr?hrClean(w.hr):[];let hi=0;
  const hrAt=s=>{if(!h.length)return null;while(hi<h.length-1&&Math.abs(h[hi+1][0]-s)<=Math.abs(h[hi][0]-s))hi++;return Math.abs(h[hi][0]-s)<60?h[hi][1]:null};
  const pts=g.tr.map(p=>{t+=p[3]*1000;const b=hrAt((t-w.start)/1000);return `<trkpt lat="${p[0]}" lon="${p[1]}">${p[2]!=null?`<ele>${p[2]}</ele>`:''}<time>${new Date(t).toISOString()}</time>${b?`<extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${b}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions>`:''}</trkpt>`}).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Ferro" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><metadata><name>${esc(w.name)}</name><time>${new Date(w.start).toISOString()}</time></metadata><trk><name>${esc(w.name)}</name><type>${g.sport}</type><trkseg>\n${pts}\n</trkseg></trk></gpx>`}
async function importGPX(){const f=await pickFile('.gpx,application/gpx+xml,application/xml,text/xml');if(!f)return;
  const doc=new DOMParser().parseFromString(await f.text(),'application/xml');const P=[...doc.getElementsByTagName('trkpt')].concat([...doc.getElementsByTagName('rtept')]);
  if(P.length<2){toast('No he trobat cap recorregut al fitxer');return}
  const tm=P.map(p=>{const x=p.getElementsByTagName('time')[0];return x?Date.parse(x.textContent):null});
  const type=(doc.getElementsByTagName('type')[0]||{}).textContent||'';const nm=(doc.getElementsByTagName('name')[0]||{}).textContent||'';
  const guess=/bik|cycl|ride/i.test(type+nm)?'bike':/walk/i.test(type+nm)?'walk':/hik/i.test(type+nm)?'hike':/swim/i.test(type+nm)?'swim':/ski/i.test(type+nm)?'ski':'run';
  const sport=await menuSheet('Quin esport era?',SPORTS.map(s=>({label:`${s[2]}  ${s[1]}${s[0]===guess?' ✓':''}`,v:s[0]})));if(!sport)return;
  let prev=null;const tr=P.map((p,i)=>{const e=p.getElementsByTagName('ele')[0];const t=tm[i];const dt=prev!=null&&t!=null?Math.max(0,Math.round((t-prev)/1000)):0;if(t!=null)prev=t;
    const al=e&&e.textContent.trim()!==''?Math.round(+e.textContent):NaN;return [+(+p.getAttribute('lat')).toFixed(6),+(+p.getAttribute('lon')).toFixed(6),isFinite(al)?al:null,dt,0]}).filter(p=>isFinite(p[0])&&isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180);
  if(tr.length<2){toast('No he trobat cap recorregut al fitxer');return}
  const start=tm.find(x=>x)||Date.now();const end=[...tm].reverse().find(x=>x)||start;const st=trackStats(tr,sport);
  const w={id:'g_'+uid(),name:nm||window.t(sportOf(sport).name),start,end:Math.max(end,start+1000),notes:'',routineId:null,exercises:[],src:'gpx',
    gps:{sport,dist:Math.round(st.dist),moving:Math.round(st.moving||(end-start)/1000),elapsed:Math.round((end-start)/1000),up:st.up,down:st.down,splits:st.splits,unit:st.unit,tr}};
  {const hr=[];P.forEach((p,i)=>{if(tm[i]==null)return;const x=[...p.getElementsByTagName('*')].find(e=>/^(hr|heartrate)$/i.test(e.localName));const b=x?Math.round(+x.textContent):0;if(b>30&&b<240)hr.push([Math.round((tm[i]-start)/1000),b])});
    if(hr.length>2&&typeof hrSummary==='function')w.hr=hrSummary(hr)}
  if(S.workouts.some(x=>x.gps&&Math.abs(x.start-w.start)<60000)){toast('Aquesta activitat ja hi és');return}
  S.workouts.push(w);S.workouts.sort((a,b)=>b.start-a.start);invalidate();await DB.put('workouts',w);render();toast(`✓ Importada: ${fKm(w.gps.dist)}`);pushView({v:'workout',id:w.id})}
