'use strict';
/* ===== Strava =====
   1) Per a tothom: exporta TCX/GPX (amb pulsacions) i obre la pàgina de pujada de Strava.
   2) Pujada automàtica: cada usuari crea la seva pròpia "app" a strava.com/settings/api i posa
      el Client ID i el Client Secret a Configuració. Es desen NOMÉS al mòbil (mai al repositori ni a les còpies). */
const STRAVA_TYPE={run:'Run',walk:'Walk',hike:'Hike',trail:'TrailRun',bike:'Ride',mtb:'MountainBikeRide',skate:'InlineSkate',ski:'AlpineSki',xc:'NordicSki',swim:'Swim',row:'Rowing',sup:'StandUpPaddling',
  yoga:'Yoga',pilates:'Pilates',padel:'Padel',tennis:'Tennis',football:'Soccer',volley:'Volleyball',basket:'Basketball',climb:'RockClimbing',dance:'Dance',hiit:'HighIntensityIntervalTraining',
  spin:'Ride',treadmill:'Run',elliptical:'Elliptical',rowerg:'Rowing',swimpool:'Swim'};
const stravaType=w=>w.gps?(STRAVA_TYPE[w.gps.sport]||'Workout'):'WeightTraining';
const ST={get cfg(){try{return JSON.parse(localStorage.getItem('ferro-strava')||'{}')}catch(e){return{}}},set cfg(v){localStorage.setItem('ferro-strava',JSON.stringify(v))}};
const stravaReady=()=>{const c=ST.cfg;return !!(c.id&&c.secret&&c.refresh)};
function stravaDesc(w){
  if(w.gps)return (w.notes?w.notes+'\n\n':'')+'Gravat amb Ferro';
  const lines=w.exercises.map(x=>{const e=exOf(x.exId);const ss=x.sets.filter(s=>s.type!=='w');
    return `${e.name}: ${ss.map(s=>fmtSet(s,e.type)).join(', ')}`});
  const st=wkStats(w);return `${lines.join('\n')}\n\nVolum: ${fVol(st.vol)} · ${st.sets} sèries${w.notes?'\n\n'+w.notes:''}\n\nFet amb Ferro`}
function toTCX(w){
  const iso=t=>new Date(t).toISOString();const g=w.gps,h=w.hr&&w.hr.s||[];
  const sport=g&&['run','trail','walk','hike','treadmill'].includes(g.sport)?'Running':g&&['bike','mtb','spin'].includes(g.sport)?'Biking':'Other';
  const hrAt=s=>{if(!h.length)return null;let b=h[0];for(const x of h){if(Math.abs(x[0]-s)<Math.abs(b[0]-s))b=x}return Math.abs(b[0]-s)<60?b[1]:null};
  let pts='';
  if(g&&g.tr&&g.tr.length>1){let t=w.start,d=0,prev=null;
    g.tr.forEach(p=>{t+=p[3]*1000;if(prev&&!p[4])d+=hav({lat:prev[0],lon:prev[1]},{lat:p[0],lon:p[1]});prev=p;const hr=hrAt((t-w.start)/1000);
      pts+=`<Trackpoint><Time>${iso(t)}</Time><Position><LatitudeDegrees>${p[0]}</LatitudeDegrees><LongitudeDegrees>${p[1]}</LongitudeDegrees></Position>${p[2]!=null?`<AltitudeMeters>${p[2]}</AltitudeMeters>`:''}<DistanceMeters>${d.toFixed(1)}</DistanceMeters>${hr?`<HeartRateBpm><Value>${hr}</Value></HeartRateBpm>`:''}</Trackpoint>`})}
  else h.forEach(([s,b])=>{pts+=`<Trackpoint><Time>${iso(w.start+s*1000)}</Time><HeartRateBpm><Value>${b}</Value></HeartRateBpm></Trackpoint>`});
  const dur=Math.round((w.end-w.start)/1000);
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="${sport}"><Id>${iso(w.start)}</Id><Lap StartTime="${iso(w.start)}"><TotalTimeSeconds>${dur}</TotalTimeSeconds><DistanceMeters>${g?g.dist||0:0}</DistanceMeters>${w.hr?`<AverageHeartRateBpm><Value>${w.hr.avg}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${w.hr.max}</Value></MaximumHeartRateBpm>`:''}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>${pts}</Track></Lap><Notes>${esc(stravaDesc(w))}</Notes></Activity></Activities></TrainingCenterDatabase>`}
async function stravaManual(w){
  const hasData=(w.gps&&w.gps.tr&&w.gps.tr.length>1)||(w.hr&&w.hr.s&&w.hr.s.length);
  if(hasData)await saveFile(`ferro-${new Date(w.start).toISOString().slice(0,10)}.tcx`,toTCX(w),'application/vnd.garmin.tcx+xml');
  const half=ST.cfg.id&&!ST.cfg.refresh;
  const L=openSheet({title:'Penjar a Strava',body:`${half?`<div class="card" style="margin-bottom:12px;border:1px solid var(--ac)"><b>La connexió amb Strava no es va acabar de completar.</b><p class="small muted" style="margin:6px 0 10px">Torna a connectar: autoritza a Strava i espera que torni a Ferro.</p><button class="btn pri block" id="streconn">Torna a connectar Strava</button></div>`:''}${hasData?'<p>He desat el fitxer <b>.tcx</b> amb el recorregut i les pulsacions.</p><ol class="small" style="padding-left:20px;line-height:1.7"><li>Obre la pàgina de pujada de Strava (botó de sota).</li><li>Tria el fitxer que acabes de desar.</li><li>Desa l\'activitat.</li></ol>':'<p class="small">Aquest entrenament no té recorregut ni pulsacions, així que a Strava s\'ha de crear com a activitat manual. Si connectes Strava a Configuració, Ferro ho fa sol.</p>'}
    <a class="btn pri block" href="https://www.strava.com/upload/select" target="_blank" rel="noopener">Obre Strava</a>
    <p class="small dim" style="margin-top:10px">Per no haver de fer res cada vegada: Configuració → Strava → Connecta.</p>`});
  const rc=L.body.querySelector('#streconn');if(rc)rc.onclick=()=>stravaAuthorize();return L}
/* ---------- OAuth i API ---------- */
function stravaAuthorize(){const c=ST.cfg;if(!c.id){toast('Primer posa el Client ID');return}
  const redir=location.origin+location.pathname;const st=Math.random().toString(36).slice(2,12);localStorage.setItem('ferro-strava-state',st);
  location.href=`https://www.strava.com/oauth/mobile/authorize?client_id=${encodeURIComponent(c.id)}&redirect_uri=${encodeURIComponent(redir)}&response_type=code&approval_prompt=auto&scope=activity:write,activity:read&state=${st}`}
async function stravaToken(body){const c=ST.cfg;
  const r=await fetch('https://www.strava.com/oauth/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id:c.id,client_secret:c.secret,...body})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||('Strava '+r.status));
  ST.cfg={...ST.cfg,access:j.access_token,refresh:j.refresh_token,exp:j.expires_at,athlete:j.athlete?`${j.athlete.firstname||''} ${j.athlete.lastname||''}`.trim():ST.cfg.athlete};return j}
async function stravaAccess(){const c=ST.cfg;if(!c.refresh)throw new Error('Strava no connectat');if(c.access&&c.exp*1000>Date.now()+60000)return c.access;
  await stravaToken({grant_type:'refresh_token',refresh_token:c.refresh});return ST.cfg.access}
async function stravaCheckReturn(){const u=new URL(location.href);const code=u.searchParams.get('code');const err=u.searchParams.get('error');
  if(!code&&!err)return;history.replaceState(null,'',location.pathname+location.hash);
  if(err){toast('Strava: no s\'ha donat permís');return}
  const st=localStorage.getItem('ferro-strava-state');const back=u.searchParams.get('state');
  if(st&&back&&st!==back){toast('Strava: la connexió ha caducat, torna-ho a provar');return}
  localStorage.removeItem('ferro-strava-state');
  if(!ST.cfg.id||!ST.cfg.secret){toast('Falta el Client ID o el Secret a Configuració → Strava');return}
  if(!/activity:write/.test(u.searchParams.get('scope')||'')){toast('Cal donar permís per pujar activitats');return}
  try{await stravaToken({code,grant_type:'authorization_code'});ST.cfg={...ST.cfg,auto:ST.cfg.auto!==false};
    confirmSheet('✓ Strava connectat',`${ST.cfg.athlete?esc(ST.cfg.athlete)+': ':''}a partir d'ara els entrenaments es pengen sols en acabar-los (ho pots canviar a Configuració → Strava).<br><br><span class="small muted">Si aquesta pàgina s'ha obert al navegador i no a l'app, ja la pots tancar i tornar a Ferro.</span>`,'Entesos')}
  catch(e){logErr('Strava token: '+e.message);toast('No s\'ha pogut connectar Strava: '+esc(e.message))}}
async function stravaUpload(w,quiet){
  if(w.strava&&w.strava.id){if(!quiet)window.open('https://www.strava.com/activities/'+w.strava.id,'_blank');return}
  if(!stravaReady()){if(!quiet)stravaManual(w);return}
  try{const tok=await stravaAccess();const hasData=(w.gps&&w.gps.tr&&w.gps.tr.length>1)||(w.hr&&w.hr.s&&w.hr.s.length>2);let id=null;
    if(!quiet)toast('Pujant a Strava…');
    if(hasData){const fd=new FormData();fd.append('file',new Blob([toTCX(w)],{type:'application/xml'}),'ferro.tcx');fd.append('data_type','tcx');fd.append('name',w.name||'Entrenament');fd.append('description',stravaDesc(w));fd.append('external_id','ferro-'+w.id);
      let r=await fetch('https://www.strava.com/api/v3/uploads',{method:'POST',headers:{Authorization:'Bearer '+tok},body:fd});let j=await r.json();if(!r.ok)throw new Error(j.message||r.status);
      for(let i=0;i<20&&!j.activity_id&&!j.error;i++){await new Promise(z=>setTimeout(z,1500));r=await fetch('https://www.strava.com/api/v3/uploads/'+j.id,{headers:{Authorization:'Bearer '+tok}});j=await r.json()}
      if(j.error){const m=/duplicate of .*?(\d+)/i.exec(j.error);if(m)id=m[1];else throw new Error(j.error)}else id=j.activity_id;
      if(id)await fetch('https://www.strava.com/api/v3/activities/'+id,{method:'PUT',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({sport_type:stravaType(w),name:w.name||'Entrenament'})}).catch(()=>{})}
    else{const r=await fetch('https://www.strava.com/api/v3/activities',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},
        body:JSON.stringify({name:w.name||'Entrenament',sport_type:stravaType(w),start_date_local:new Date(w.start-new Date(w.start).getTimezoneOffset()*60000).toISOString().slice(0,19),elapsed_time:Math.max(60,Math.round((w.end-w.start)/1000)),description:stravaDesc(w),distance:w.gps?w.gps.dist||0:0})});
      const j=await r.json();if(!r.ok)throw new Error(j.message||r.status);id=j.id}
    if(id){w.strava={id:String(id),at:Date.now()};await DB.put('workouts',w);toast('✓ Penjat a Strava');render()}
  }catch(e){toast('Strava: '+esc(e.message||String(e)));if(!quiet)console.warn(e)}}
function stravaSettingsHTML(){const c=ST.cfg;
  return `<div class="card" style="margin-bottom:12px"><div class="row between"><h3>🟧 Strava</h3><span class="small ${stravaReady()?'':'muted'}">${stravaReady()?'Connectat'+(c.athlete?': '+esc(c.athlete):''):'No connectat'}</span></div>
  <p class="small muted" style="margin:6px 0 10px">Perquè Ferro pugi els entrenaments sol, crea una "app" gratuïta a <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener" style="color:var(--ac)">strava.com/settings/api</a> i enganxa aquí el Client ID i el Client Secret. Es desen només en aquest mòbil.</p>
  <div class="row"><div class="field grow"><label>Client ID</label><input class="inp" id="stid" inputmode="numeric" value="${esc(c.id||'')}"></div><div class="field grow"><label>Client Secret</label><input class="inp" id="stsec" type="password" value="${c.secret?'••••••••':''}" autocomplete="off"></div></div>
  <div class="row" style="gap:8px"><button class="btn pri grow" id="stgo">${stravaReady()?'Torna a connectar':'Connecta Strava'}</button>${stravaReady()?'<button class="btn" id="stoff">Desconnecta</button>':''}</div>
  <div class="li" style="padding:10px 0 0"><div class="grow"><b>Penja automàticament</b><div class="small muted">Quan acabis un entrenament o activitat</div></div><label class="switch"><input type="checkbox" id="stauto" ${c.auto?'checked':''}><span></span></label></div></div>`}
function stravaSettingsBind(B){const q=s=>B.querySelector(s);if(!q('#stgo'))return;
  q('#stid').onchange=e=>{ST.cfg={...ST.cfg,id:e.target.value.trim()}};
  q('#stsec').onchange=e=>{const v=e.target.value.trim();if(v&&!/^•+$/.test(v))ST.cfg={...ST.cfg,secret:v}};
  q('#stgo').onclick=()=>{q('#stid').onchange({target:q('#stid')});q('#stsec').onchange({target:q('#stsec')});if(!ST.cfg.id||!ST.cfg.secret){toast('Falta el Client ID o el Client Secret');return}stravaAuthorize()};
  q('#stauto').onchange=e=>{ST.cfg={...ST.cfg,auto:e.target.checked}};
  if(q('#stoff'))q('#stoff').onclick=async()=>{const c=ST.cfg;try{if(c.access)await fetch('https://www.strava.com/oauth/deauthorize',{method:'POST',headers:{Authorization:'Bearer '+c.access}})}catch(e){}ST.cfg={id:c.id};toast('Strava desconnectat');closeSheet();settingsSheet()}}
function stravaAfterSave(w){if(ST.cfg.auto&&stravaReady())setTimeout(()=>stravaUpload(w,true),1500)}
