'use strict';
/* ===== Strava =====
   1) Per a tothom: exporta TCX/GPX (amb pulsacions) i obre la pàgina de pujada de Strava.
   2) Pujada automàtica: cada usuari crea la seva pròpia "app" a strava.com/settings/api i posa
      el Client ID i el Client Secret a Configuració. Es desen NOMÉS al mòbil (mai al repositori ni a les còpies). */
const STRAVA_TYPE={run:'Run',walk:'Walk',hike:'Hike',trail:'TrailRun',bike:'Ride',mtb:'MountainBikeRide',skate:'InlineSkate',ski:'AlpineSki',xc:'NordicSki',swim:'Swim',row:'Rowing',sup:'StandUpPaddling',
  yoga:'Yoga',pilates:'Pilates',padel:'Padel',tennis:'Tennis',football:'Soccer',volley:'Volleyball',basket:'Basketball',climb:'RockClimbing',dance:'Dance',hiit:'HighIntensityIntervalTraining',
  spin:'Ride',treadmill:'Run',elliptical:'Elliptical',rowerg:'Rowing',swimpool:'Swim'};
const stravaType=w=>w.gps?(STRAVA_TYPE[w.gps.sport]||'Workout'):'WeightTraining';
/* App de Strava compartida de Ferro: el Client Secret viu en un servidor petit (Cloudflare Worker, gratis) que només
   fa l'intercanvi de tokens. Quan és null, cada usuari fa servir la seva pròpia app (mode antic). */
const STRAVA_SHARED={id:'305917',proxy:'https://ferro-strava.ferro-app.workers.dev'}; // app de Strava compartida de Ferro (el secret és al Worker)
const ST={get cfg(){try{return JSON.parse(localStorage.getItem('ferro-strava')||'{}')}catch(e){return{}}},set cfg(v){localStorage.setItem('ferro-strava',JSON.stringify(v))}};
const stravaReady=()=>{const c=ST.cfg;return !!(c.id&&(c.secret||c.shared)&&c.refresh)};
function stravaDesc(w){
  if(w.gps)return t('Gravat amb Ferro')+' 💪 https://ferro-app.github.io/';
  // com Hevy: cada exercici amb el material i una línia per sèrie
  const TY={w:t('Escalfament'),d:t('Descendent'),f:t('Fallo')};
  const blocks=w.exercises.map(x=>{const e=exOf(x.exId),ty=xType(x);let n=0;
    const eq=e.equip&&!['none','bw'].includes(e.equip)&&EQUIP[e.equip]&&!/\(.*\)\s*$/.test(t(e.name))?` (${t(EQUIP[e.equip])})`:'';
    return `${t(e.name)}${eq}\n`+x.sets.map(s=>{n++;
      return `${t('Sèrie')} ${n}: ${fmtSet({...s,rpe:null},ty).replace(/ · /g,' ')}${TY[s.type]?` [${TY[s.type]}]`:''}${s.rpe?` @${S.settings.rir?'RIR '+Math.max(0,10-s.rpe):'RPE '+s.rpe}`:''}`}).join('\n')});
  const st=wkStats(w);return `${blocks.join('\n\n')}\n\n${t('Volum')}: ${fVol(st.vol)} · ${st.sets} ${t('sèries')}\n${t('Fet amb Ferro')} 💪 https://ferro-app.github.io/`}
function toTCX(w){
  const iso=t=>new Date(t).toISOString();const g=w.gps,h=w.hr?hrClean(w.hr):[];
  const sport=g&&['run','trail','walk','hike','treadmill'].includes(g.sport)?'Running':g&&['bike','mtb','spin'].includes(g.sport)?'Biking':'Other';
  const hrAt=s=>{if(!h.length)return null;let b=h[0];for(const x of h){if(Math.abs(x[0]-s)<Math.abs(b[0]-s))b=x}return Math.abs(b[0]-s)<60?b[1]:null};
  let pts='';
  if(g&&g.tr&&g.tr.length>1){let t=w.start,d=0,prev=null;
    // abans de la v108 els temps entre punts s'arrodonien a l'alça: si sumen més que el temps real, s'ajusten
    const sum=g.tr.reduce((a,p)=>a+(+p[3]||0),0),real=+g.elapsed||(w.end-w.start)/1000,tk=sum>real*1.02&&real>0?real/sum:1,dk=+g.scale>0?+g.scale:1;
    g.tr.forEach(p=>{t+=p[3]*1000*tk;if(prev&&!p[4])d+=hav({lat:prev[0],lon:prev[1]},{lat:p[0],lon:p[1]})*dk;prev=p;const hr=hrAt((t-w.start)/1000);
      pts+=`<Trackpoint><Time>${iso(t)}</Time><Position><LatitudeDegrees>${p[0]}</LatitudeDegrees><LongitudeDegrees>${p[1]}</LongitudeDegrees></Position>${p[2]!=null?`<AltitudeMeters>${p[2]}</AltitudeMeters>`:''}<DistanceMeters>${d.toFixed(1)}</DistanceMeters>${hr?`<HeartRateBpm><Value>${hr}</Value></HeartRateBpm>`:''}</Trackpoint>`})}
  else h.forEach(([s,b])=>{pts+=`<Trackpoint><Time>${iso(w.start+s*1000)}</Time><HeartRateBpm><Value>${b}</Value></HeartRateBpm></Trackpoint>`});
  const dur=Math.round((w.end-w.start)/1000);
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="${sport}"><Id>${iso(w.start)}</Id><Lap StartTime="${iso(w.start)}"><TotalTimeSeconds>${dur}</TotalTimeSeconds><DistanceMeters>${g?g.dist||0:0}</DistanceMeters>${w.hr?`<AverageHeartRateBpm><Value>${w.hr.avg}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${w.hr.max}</Value></MaximumHeartRateBpm>`:''}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>${pts}</Track></Lap><Notes>${esc(stravaDesc(w))}</Notes></Activity></Activities></TrainingCenterDatabase>`}
async function stravaManual(w){
  const hasData=(w.gps&&w.gps.tr&&w.gps.tr.length>1)||(w.hr&&w.hr.s&&w.hr.s.length);
  if(hasData)await saveFile(`ferro-${ymdL(w.start)}.tcx`,toTCX(w),'application/vnd.garmin.tcx+xml');
  const half=ST.cfg.id&&!ST.cfg.refresh;
  const L=openSheet({title:'Penjar a Strava',body:`${half?`<div class="card" style="margin-bottom:12px;border:1px solid var(--ac)"><b>La connexió amb Strava no es va acabar de completar.</b><p class="small muted" style="margin:6px 0 10px">Torna a connectar: autoritza a Strava i espera que torni a Ferro.</p><button class="btn pri block" id="streconn">Torna a connectar Strava</button></div>`:''}${hasData?'<p>He desat el fitxer <b>.tcx</b> amb el recorregut i les pulsacions.</p><ol class="small" style="padding-left:20px;line-height:1.7"><li>Obre la pàgina de pujada de Strava (botó de sota).</li><li>Tria el fitxer que acabes de desar.</li><li>Desa l\'activitat.</li></ol>':'<p class="small">Aquest entrenament no té recorregut ni pulsacions, així que a Strava s\'ha de crear com a activitat manual. Si connectes Strava a Configuració, Ferro ho fa sol.</p>'}
    <a class="btn pri block" href="https://www.strava.com/upload/select" target="_blank" rel="noopener">Obre Strava</a>
    <p class="small dim" style="margin-top:10px">Per no haver de fer res cada vegada: Configuració → Strava → Connecta.</p>`});
  const rc=L.body.querySelector('#streconn');if(rc)rc.onclick=()=>stravaAuthorize();return L}
/* ---------- OAuth i API ---------- */
function stravaAuthorize(){if(STRAVA_SHARED&&!ST.cfg.secret)ST.cfg={...ST.cfg,id:STRAVA_SHARED.id,shared:true};const c=ST.cfg;if(!c.id){toast('Primer posa el Client ID');return}
  // a l'APK, Strava torna a una pàgina de la web que reobre l'app (ferro://strava)
  const redir=IS_APK?'https://ferro-app.github.io/strava-apk.html':location.origin+location.pathname;const st=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('ferro-strava-state',st);
  location.href=`https://www.strava.com/oauth/mobile/authorize?client_id=${encodeURIComponent(c.id)}&redirect_uri=${encodeURIComponent(redir)}&response_type=code&approval_prompt=auto&scope=activity:write,activity:read_all&state=${st}`}
async function stravaToken(body){const c=ST.cfg;
  const r=c.shared&&STRAVA_SHARED?await fetch(STRAVA_SHARED.proxy,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    :await fetch('https://www.strava.com/oauth/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id:c.id,client_secret:c.secret,...body})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||('Strava '+r.status));
  ST.cfg={...ST.cfg,access:j.access_token,refresh:j.refresh_token,exp:j.expires_at,athlete:j.athlete?`${j.athlete.firstname||''} ${j.athlete.lastname||''}`.trim():ST.cfg.athlete};return j}
async function stravaAccess(){const c=ST.cfg;if(!c.refresh)throw new Error('Strava no connectat');if(c.access&&c.exp*1000>Date.now()+60000)return c.access;
  await stravaToken({grant_type:'refresh_token',refresh_token:c.refresh});return ST.cfg.access}
const _stSeen=new Set(); // codis ja tractats en aquesta pàgina (a l'APK la tornada pot arribar per dos camins alhora)
async function stravaCheckReturn(url){const u=new URL(url||location.href);const code=u.searchParams.get('code');const err=u.searchParams.get('error');
  if(!code&&!err)return;const key=code||err;if(_stSeen.has(key)){if(!url)history.replaceState(null,'',location.pathname+location.hash);return}_stSeen.add(key);if(!url)history.replaceState(null,'',location.pathname+location.hash);
  if(err){toast('Strava: no s\'ha donat permís');return}
  const st=localStorage.getItem('ferro-strava-state');const back=u.searchParams.get('state');
  if(!st||!back||st!==back){toast('Strava: la connexió ha caducat, torna-ho a provar');return}
  if(!ST.cfg.id||!(ST.cfg.secret||ST.cfg.shared)){toast('Falta el Client ID o el Secret a Configuració → Strava');return}
  if(!/activity:write/.test(u.searchParams.get('scope')||'')){toast('Cal donar permís per pujar activitats');return}
  try{await stravaToken({code,grant_type:'authorization_code'});localStorage.removeItem('ferro-strava-state');ST.cfg={...ST.cfg,auto:ST.cfg.auto!==false};
    confirmSheet('✓ Strava connectat',`${ST.cfg.athlete?esc(ST.cfg.athlete)+': ':''}a partir d'ara els entrenaments es pengen sols en acabar-los (ho pots canviar a Configuració → Strava).<br><br><span class="small muted">Si aquesta pàgina s'ha obert al navegador i no a l'app, ja la pots tancar i tornar a Ferro.</span>`,'Entesos')}
  catch(e){logErr('Strava token: '+e.message);toast(t('No s\'ha pogut connectar Strava')+'. '+errMsg(e))}}
/* tornar a pujar una activitat (corregida): Strava no deixa que les apps esborrin ni canviïn el recorregut, així que es puja de nou i l'antiga s'esborra a mà */
async function stravaReupload(w){if(!w||!w.strava||!w.strava.id||!stravaReady())return;const old=w.strava.id;
  if(!await confirmSheet(window.t('Tornar-la a pujar a Strava?'),window.t('Es pujarà de nou amb les dades corregides. Després hauràs d\'esborrar l\'antiga a Strava (Strava no deixa que cap app ho faci).'),window.t('Torna-la a pujar')))return;
  const prev=w.strava;delete w.strava;w.stravaRe=Date.now().toString(36);await DB.put('workouts',w);await stravaUpload(w,true);
  if(w.strava&&w.strava.id){render();if(await confirmSheet(window.t('Pujada de nou ✓'),window.t('Ara obre l\'activitat antiga a Strava i esborra-la (⋯ → Suprimeix).'),window.t('Obre l\'antiga')))window.open('https://www.strava.com/activities/'+old,'_blank')}
  else{w.strava=prev;await DB.put('workouts',w);render()}}
const _stUp=new Set(); // evita pujar el mateix entrenament dues vegades alhora (automàtic + botó)
async function stravaUpload(w,quiet){
  if(w.strava&&w.strava.id){if(!quiet)window.open('https://www.strava.com/activities/'+w.strava.id,'_blank');return}
  if(!stravaReady()){if(!quiet)stravaManual(w);return}
  if(_stUp.has(w.id)){if(!quiet)toast(window.t('Pujant a Strava…'));return}_stUp.add(w.id);
  try{const tok=await stravaAccess();const hasData=(w.gps&&w.gps.tr&&w.gps.tr.length>1)||(w.hr&&w.hr.s&&w.hr.s.length>2);let id=null;
    if(!quiet)toast('Pujant a Strava…');
    if(hasData){const fd=new FormData();fd.append('file',new Blob([toTCX(w)],{type:'application/xml'}),'ferro.tcx');fd.append('data_type','tcx');fd.append('name',w.name||window.t('Entrenament'));fd.append('description',stravaDesc(w));fd.append('external_id','ferro-'+w.id+(w.stravaRe?'-'+w.stravaRe:''));
      let r=await fetch('https://www.strava.com/api/v3/uploads',{method:'POST',headers:{Authorization:'Bearer '+tok},body:fd});let j=await r.json();if(!r.ok)throw new Error(j.message||r.status);
      for(let i=0;i<20&&!j.activity_id&&!j.error;i++){await new Promise(z=>setTimeout(z,1500));r=await fetch('https://www.strava.com/api/v3/uploads/'+j.id,{headers:{Authorization:'Bearer '+tok}});j=await r.json()}
      if(j.error){const m=/duplicate of .*?(\d+)/i.exec(j.error);if(m)id=m[1];else throw new Error(j.error)}else id=j.activity_id;
      if(id)await fetch('https://www.strava.com/api/v3/activities/'+id,{method:'PUT',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({sport_type:stravaType(w),name:w.name||'Entrenament'})}).catch(()=>{})}
    else{const r=await fetch('https://www.strava.com/api/v3/activities',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},
        body:JSON.stringify({name:w.name||window.t('Entrenament'),sport_type:stravaType(w),start_date_local:new Date(w.start-new Date(w.start).getTimezoneOffset()*60000).toISOString().slice(0,19),elapsed_time:Math.max(60,Math.round((w.end-w.start)/1000)),description:stravaDesc(w),distance:w.gps?w.gps.dist||0:0,...(w.gps&&['treadmill','spin','rowerg','elliptical','swimpool'].includes(w.gps.sport)?{trainer:1}:{})})});
      const j=await r.json();if(!r.ok)throw new Error(j.message||r.status);id=j.id}
    if(id){w.strava={id:String(id),at:Date.now()};await DB.put('workouts',w);toast('✓ Penjat a Strava');render();if(!quiet)stravaAddImage(w)}
    else toast(window.t('Strava encara està processant l\'activitat. Mira-ho a Strava d\'aquí a una estona.'))
  }catch(e){toast('Strava: '+errMsg(e));if(!quiet)console.warn(e)}finally{_stUp.delete(w.id)}}
function stravaSettingsHTML(){const c=ST.cfg;
  return `<div class="card" style="margin-bottom:12px"><div class="row between"><h3>🟧 Strava</h3><span class="small ${stravaReady()?'':'muted'}">${stravaReady()?'Connectat'+(c.athlete?': '+esc(c.athlete):''):'No connectat'}</span></div>
  ${STRAVA_SHARED?`<p class="small muted" style="margin:6px 0 10px">Connecta el teu compte i Ferro pujarà els entrenaments sol.</p>`:''}
  ${STRAVA_SHARED?'<details style="margin-bottom:10px"><summary class="small muted">Avançat: fes servir la teva pròpia app de Strava</summary>':''}
  <p class="small muted" style="margin:6px 0 10px">${STRAVA_SHARED?'Opcional. ':'Perquè Ferro pugi els entrenaments sol, '}crea una "app" gratuïta a <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener" style="color:var(--ac)">strava.com/settings/api</a> i enganxa aquí el Client ID i el Client Secret. Es desen només en aquest mòbil.</p>
  <div class="row"><div class="field grow"><label>Client ID</label><input class="inp" id="stid" inputmode="numeric" value="${esc(c.shared?'':c.id||'')}"></div><div class="field grow"><label>Client Secret</label><input class="inp" id="stsec" type="password" value="${c.secret?'••••••••':''}" autocomplete="off"></div></div>
  ${STRAVA_SHARED?'</details>':''}
  <div class="row" style="gap:8px"><button class="btn pri grow" id="stgo">${stravaReady()?'Torna a connectar':'Connecta Strava'}</button>${stravaReady()?'<button class="btn" id="stoff">Desconnecta</button>':''}</div>
  ${stravaReady()?`<button class="btn block" style="margin-top:8px" data-a="stravaImport">${ic('download')} Importa activitats de Strava</button><p class="tiny dim" style="margin:4px 0 0">Porta a Ferro el que gravis amb el rellotge, Technogym o altres apps connectades a Strava. Les noves entren soles en obrir Ferro.</p>`:''}
  <div class="li" style="padding:10px 0 0"><div class="grow"><b>Penja automàticament</b><div class="small muted">Quan acabis un entrenament o activitat</div></div><label class="switch"><input type="checkbox" id="stauto" ${c.auto?'checked':''}><span></span></label></div></div>`}
function stravaSettingsBind(B){const q=s=>B.querySelector(s);if(!q('#stgo'))return;
  q('#stid').onchange=e=>{ST.cfg={...ST.cfg,id:e.target.value.trim()}};
  q('#stsec').onchange=e=>{const v=e.target.value.trim();if(v&&!/^•+$/.test(v))ST.cfg={...ST.cfg,secret:v}};
  q('#stgo').onclick=()=>{const id=q('#stid').value.trim(),sec=q('#stsec').value.trim();
    if(STRAVA_SHARED&&!id){ST.cfg={auto:ST.cfg.auto,id:STRAVA_SHARED.id,shared:true};stravaAuthorize();return}
    q('#stid').onchange({target:q('#stid')});q('#stsec').onchange({target:q('#stsec')});ST.cfg={...ST.cfg,shared:false};if(!ST.cfg.id||!ST.cfg.secret){toast('Falta el Client ID o el Client Secret');return}stravaAuthorize()};
  q('#stauto').onchange=e=>{ST.cfg={...ST.cfg,auto:e.target.checked}};
  if(q('#stoff'))q('#stoff').onclick=async()=>{const c=ST.cfg;try{if(c.access)await fetch('https://www.strava.com/oauth/deauthorize',{method:'POST',headers:{Authorization:'Bearer '+c.access}})}catch(e){}ST.cfg=c.shared?{}:{id:c.id,secret:c.secret};toast('Strava desconnectat');closeSheet();settingsSheet()}}
function stravaAfterSave(w){if(ST.cfg.auto&&stravaReady())setTimeout(()=>stravaUpload(w,true),1500)}
/* ---------- Importar activitats de Strava (també les de Technogym, Garmin…) ---------- */
const STRAVA_IN={Run:'run',VirtualRun:'treadmill',TrailRun:'trail',Walk:'walk',Hike:'hike',Ride:'bike',VirtualRide:'spin',MountainBikeRide:'mtb',GravelRide:'bike',EBikeRide:'bike',EMountainBikeRide:'mtb',
  InlineSkate:'skate',AlpineSki:'ski',BackcountrySki:'ski',NordicSki:'xc',Swim:'swim',Rowing:'rowerg',VirtualRow:'rowerg',Kayaking:'row',Canoeing:'row',StandUpPaddling:'sup',
  Yoga:'yoga',Pilates:'pilates',Padel:'padel',Tennis:'tennis',Soccer:'football',Basketball:'basket',Volleyball:'volley',RockClimbing:'climb',Dance:'dance',
  HighIntensityIntervalTraining:'hiit',Elliptical:'elliptical',Crossfit:'hiit',WeightTraining:'custom',Workout:'custom',StairStepper:'custom'};
function polyDecode(s){const pts=[];let i=0,lat=0,lng=0;while(i<s.length){for(const k of [0,1]){let r=0,sh=0,b;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32&&i<=s.length);const d=(r&1)?~(r>>1):(r>>1);if(k)lng+=d;else lat+=d}pts.push([lat/1e5,lng/1e5])}return pts}
function stravaToWorkout(a){
  const start=Date.parse(a.start_date);if(!start)return null;const el=Math.round(+a.elapsed_time||0),mv=Math.round(+a.moving_time||el);
  let sport=STRAVA_IN[a.sport_type]||STRAVA_IN[a.type]||'custom';
  if(sport==='swim'&&a.trainer)sport='swimpool';if(sport==='run'&&a.trainer)sport='treadmill';if(sport==='bike'&&a.trainer)sport='spin';
  const ll=a.map&&typeof a.map.summary_polyline==='string'?polyDecode(a.map.summary_polyline).filter(p=>isFinite(p[0])&&isFinite(p[1])):[];
  const dt=ll.length>1?Math.max(1,Math.round(mv/ll.length)):0;
  const w={id:'s_'+String(a.id).replace(/\D/g,''),name:String(a.name||'Activitat').slice(0,120),start,end:start+Math.max(60,el)*1000,notes:'',routineId:null,exercises:[],src:'strava',
    gps:{sport,dist:Math.round(+a.distance||0),moving:mv,elapsed:el,up:Math.round(+a.total_elevation_gain||0),down:0,tr:ll.map((p,i)=>[+p[0].toFixed(5),+p[1].toFixed(5),null,i?dt:0,0])},
    strava:{id:String(a.id),at:Date.now(),imported:true}};
  if(+a.average_heartrate)w.hr={avg:Math.round(a.average_heartrate),max:Math.round(+a.max_heartrate||a.average_heartrate),min:null,s:[]};
  if(+a.kilojoules)w.kcal=Math.round(a.kilojoules/4.184/0.24);else if(+a.calories)w.kcal=Math.round(a.calories);
  return w}
/* Dades completes d'una activitat de Strava: temps de cada punt, altitud del rellotge, pulsacions, calories i parcials.
   La llista d'activitats només porta el recorregut simplificat, sense temps (Arnau, 25/12). */
async function stravaFull(w,tok){const g=w&&w.gps;if(!g||!w.strava||!w.strava.id||g.st)return false;
  tok=tok||await stravaAccess();const H={headers:{Authorization:'Bearer '+tok}},id=w.strava.id;
  const r=await fetch(`https://www.strava.com/api/v3/activities/${id}/streams?keys=latlng,time,altitude,heartrate,distance&key_by_type=true`,H);
  if(r.status===429)throw new Error('429');if(r.status===404){g.st=-1;return true}if(!r.ok)return false;
  const j=await r.json().catch(()=>null);if(!j)return false;
  const T=j.time&&j.time.data||[],LL=j.latlng&&j.latlng.data||[],A=j.altitude&&j.altitude.data||[],HR=j.heartrate&&j.heartrate.data||[];
  if(LL.length>1&&LL.length===T.length){const tr=[];
    for(let i=0;i<LL.length;i++){const p=LL[i];if(!p||!isFinite(p[0])||!isFinite(p[1]))continue;const dt=tr.length?Math.max(0,Math.round((T[i]-T[tr._i])*10)/10):0;
      tr.push([+(+p[0]).toFixed(6),+(+p[1]).toFixed(6),A[i]!=null&&isFinite(A[i])?Math.round(A[i]*10)/10:null,dt,dt>60?1:0]);tr._i=i}
    delete tr._i;if(tr.length>1){g.tr=tr;if(A.length){g.baro=1;const st=trackStats(tr,g.sport);if(!(g.up>0))g.up=st.up;g.down=st.down;g.upGps=g.up;g.downGps=g.down;delete g.dem}}}
  if(HR.length&&HR.length===T.length){const arr=HR.map((b,i)=>[T[i],b]).filter(x=>x[1]>30);const h=hrSummary(arr);if(h){h.avg=w.hr&&w.hr.avg||h.avg;h.max=w.hr&&w.hr.max||h.max;w.hr=h}}
  // detall: calories, parcials per km (temps en moviment, com Strava) i descripció
  try{const d=await fetch(`https://www.strava.com/api/v3/activities/${id}`,H);if(d.ok){const a=await d.json();
    if(+a.calories>0)w.kcal=Math.round(+a.calories);
    const sp=(a.splits_metric||[]).filter(x=>x&&x.distance>=950);if(sp.length){g.splits=sp.map(x=>Math.round(x.moving_time*1000/x.distance));g.unit=1000;g.splitHr=sp.map(x=>x.average_heartrate?Math.round(x.average_heartrate):null)}
    if(a.description&&!w.notes)w.notes=String(a.description).slice(0,2000);if(a.device_name)w.strava.dev=String(a.device_name).slice(0,60)}}catch(e){}
  g.st=1;return true}
/* activitats de Strava importades abans de la v162 (només tenien el recorregut simplificat): s'actualitzen poc a poc */
async function stravaUpgrade(max){if(!stravaReady()||!navigator.onLine)return 0;const L=S.workouts.filter(w=>w.src==='strava'&&w.gps&&!w.gps.st&&w.strava&&w.strava.id).slice(0,max||4);if(!L.length)return 0;
  let n=0;try{const tok=await stravaAccess();for(const w of L){if(await stravaFull(w,tok)){await DB.put('workouts',w);n++}}}catch(e){}
  if(n){invalidate();if(typeof _gapC!=='undefined')_gapC.clear();render(true)}return n}
async function stravaImport(autoFrom){const auto=typeof autoFrom==='number';const say=m=>{if(!auto)toast(m)};
  if(!stravaReady()){say('Primer connecta Strava a Configuració → Strava');return}
  const v=auto?1:await menuSheet('Importar de Strava',[{label:'Últims 30 dies',v:30},{label:'Últims 3 mesos',v:90},{label:'Últim any',v:365},{label:'Tot',v:99999}]);if(!v)return;
  // «Tot»: sense data d'inici (abans sortia una data negativa i Strava la rebutjava)
  const after=auto?Math.floor(autoFrom/1000):v>=99999?0:Math.floor((Date.now()-v*DAY)/1000);say('Llegint Strava…');
  try{const tok=await stravaAccess();const acts=[];
    for(let page=1;page<=60;page++){const r=await fetch(`https://www.strava.com/api/v3/athlete/activities?${after?'after='+after+'&':''}per_page=200&page=${page}`,{headers:{Authorization:'Bearer '+tok}});
      const j=await r.json().catch(()=>null);if(r.status===401||r.status===403)throw new Error(window.t('cal tornar a connectar Strava (permís de lectura)'));if(r.status===429)throw new Error(window.t('Strava limita les consultes: torna-ho a provar d\'aquí a 15 minuts'));if(!r.ok||!Array.isArray(j)){logErr('Strava import '+r.status+': '+((j&&j.message)||''));throw new Error(window.t('Strava no ha acceptat la consulta')+' ('+r.status+')')}
      acts.push(...j);if(j.length<200||auto)break;if(page%5===0)say(window.t("Llegint Strava…")+" "+acts.length)}
    const known=new Set(S.workouts.filter(w=>w.strava&&w.strava.id).map(w=>String(w.strava.id)));
    const nw=[],rep=[];let skip=0;
    for(const a of acts){if(!a||!a.id){continue}
      if(known.has(String(a.id))||/^ferro-/.test(a.external_id||'')||(S.settings.gone||[]).includes('s:'+a.id)){skip++;continue} // les que vas esborrar no tornen
      const w=stravaToWorkout(a);if(!w){skip++;continue}if(typeof gearAuto==='function')gearAuto(w);
      // ja hi ha un entrenament que comença gairebé a la mateixa hora? (gravat a Ferro i també al rellotge)
      const tw=S.workouts.find(x=>Math.abs(x.start-w.start)<3*60000);
      // si és una activitat amb GPS que també vas gravar amb Ferro, la del rellotge la substitueix (té millor distància; Arnau, 18/12)
      if(tw&&tw.gps&&w.gps&&w.gps.dist>0&&tw.src!=='strava'&&!tw.gps.nogps&&!(tw.exercises||[]).length){
        const nw2={...w,id:tw.id,notes:tw.notes||'',src:'strava',strava:{...w.strava,ferroUp:tw.strava&&tw.strava.id||null}};
        for(const k of ['mood','gear','priv','pain','weather','rpe'])if(tw[k]!=null)nw2[k]=tw[k];
        if(tw.hr&&(!w.hr||(tw.hr.s&&tw.hr.s.length)))nw2.hr=tw.hr;
        Object.keys(tw).forEach(k=>delete tw[k]);Object.assign(tw,nw2);rep.push(tw);continue}
      if(tw){skip++;continue}
      nw.push(w)}
    if(!S.settings.stravaAuto){S.settings.stravaAuto=Date.now();saveSettings()}
    // dades completes (temps, altitud, pulsacions) de les més recents; la resta, a poc a poc en obrir l'app
    {let k=0;try{for(const x of [...rep,...nw].sort((a,b)=>b.start-a.start)){if(k>=15)break;if(x.gps&&x.gps.dist>0){k++;await stravaFull(x,tok)}}}catch(e){}}
    if(rep.length){await DB.putMany('workouts',rep);if(typeof _demTried!=='undefined')rep.forEach(x=>_demTried.delete(x.id));toast(`⌚ ${rep.length} ${window.t(rep.length===1?'activitat substituïda per la del rellotge':'activitats substituïdes per les del rellotge')}`);if(!nw.length){invalidate();render()}}
    if(!nw.length){if(!rep.length)say(`No hi ha activitats noves${skip?' ('+skip+' ja hi eren)':''}`);return}
    await DB.putMany('workouts',nw);S.workouts.push(...nw);S.workouts.sort((a,b)=>b.start-a.start);invalidate();render();if(typeof gearCheck==='function')gearCheck();if(typeof remindSync==='function')remindSync();
    if(auto)toast(`🟧 ${nw.length} ${window.t(nw.length===1?'activitat nova de Strava':'activitats noves de Strava')}`);
    else toast(`✓ ${nw.length} ${nw.length===1?'activitat importada':'activitats importades'}${skip?' · '+skip+' ja hi eren':''}`);
  }catch(e){logErr('Strava import: '+e.message);say('Strava: '+errMsg(e))}}
/* en obrir l'app (com a molt cada 20 minuts) entren soles les activitats noves de Strava dels últims 14 dies */
async function stravaAuto(){try{if(S.active||(typeof G!=='undefined'&&G)||!navigator.onLine||!stravaReady()||S.settings.stravaAutoOff)return;const last=+localStorage.getItem('ferro-strava-auto')||0;if(Date.now()-last<20*60e3)return;
  localStorage.setItem('ferro-strava-auto',String(Date.now()));await stravaImport(Date.now()-14*DAY);await stravaUpgrade(4)}catch(e){}}
setTimeout(()=>{if(typeof S!=='undefined'&&S.settings)stravaAuto()},10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof S!=='undefined'&&S.settings&&!S.active)setTimeout(stravaAuto,3000)});

/* Strava no deixa que les apps hi pugin fotos: oferim la imatge per afegir-la a mà */
function stravaAddImage(w){
  const L=openSheet({title:'Penjat a Strava ✓',body:`<p class="small muted" style="margin:0 0 14px">Strava no permet que cap app hi pugi fotos. Desa una de les imatges de Ferro i afegeix-la a l'activitat des de l'app de Strava (Edita → Afegeix fotos).</p>
    <div class="col"><button class="btn pri block" data-img>${ic('share')} Tria i desa una imatge</button><button class="btn block" data-open>Obre l'activitat a Strava</button><button class="btn block" data-close>Ara no</button></div>`});
  L.body.querySelector('[data-img]').onclick=()=>{closeSheet(L);shareCards(w)};
  L.body.querySelector('[data-open]').onclick=()=>{window.open('https://www.strava.com/activities/'+w.strava.id,'_blank','noopener')}}

/* APK: quan Strava torna a l'app (ferro://strava?code=… o l'enllaç verificat de la web) */
if(IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App){const A=window.Capacitor.Plugins.App;
  // l'enllaç verificat (https) pot fer que la WebView carregui la pàgina de tornada: si en 1,5 s no ha canviat de pàgina, ho fem aquí
  A.addListener('appUrlOpen',e=>{if(!e||!e.url||!/strava/.test(e.url))return;if(/^https:/.test(e.url))setTimeout(()=>stravaCheckReturn(e.url),1500);else stravaCheckReturn(e.url)});
  // si l'app s'ha obert en fred amb l'enllaç de tornada, l'esdeveniment pot arribar abans d'escoltar-lo
  A.getLaunchUrl&&A.getLaunchUrl().then(r=>{if(r&&r.url&&/strava/.test(r.url)&&/[?&]code=/.test(r.url))stravaCheckReturn(r.url)}).catch(()=>{})}
// a l'APK l'app sol quedar oberta en segon pla: en tornar-hi també mira si hi ha activitats noves del rellotge
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||typeof S==='undefined'||!S.settings)return;
  setTimeout(()=>{stravaAuto();if(typeof hcAuto==='function'&&Date.now()-(+localStorage.getItem('ferro-hc-auto')||0)>15*60e3&&!S.active){localStorage.setItem('ferro-hc-auto',Date.now());hcAuto()}},1500)});
