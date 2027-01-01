'use strict';
/* ===== Notificacions (Configuració → Avisos i recordatoris) =====
   - Entrenament: els programa el mateix mòbil (sense servidor). A l'APK amb avisos programats natius; a la web amb el service worker.
   - Socials (sol·licituds, comentaris, m'agrada, reptes): l'app avisa el Worker de Ferro, que comprova que és cert i ho envia
     amb Firebase Cloud Messaging. Les preferències i els tokens es desen a notif/{uid} (només hi accedeix el propietari).
   - Correu (opcional): el Worker envia el resum setmanal/mensual i les sol·licituds pendents. L'app hi deixa el resum ja calculat. */
const NT_DEF={streak:true,freq:true,facc:true,comment:true,likes:false,chal:false,apk:true,qs:22,qe:8,mail:{week:false,month:false,req:false}};
const NT_WORKER='https://ferro-strava.ferro-app.workers.dev';
const NT_VAPID='BEj9v-Nzi2Kjoc8Xyjm4YMrRZCC9KDsdxureAD8jdD_1X4UWH-wv5T6mrYCa0MSC5FUk8FR8WPjw1tmsiG4mE50';// clau pública de «Web Push» de Firebase (Cloud Messaging); buida = sense push a la web
const ntCfg=()=>{const n=S.settings.nt||{};return {...NT_DEF,...n,mail:{...NT_DEF.mail,...(n.mail||{})}}};
const ntSocialOn=c=>c.freq||c.facc||c.comment||c.likes||c.chal;
const ntMailOn=c=>c.mail.week||c.mail.month||c.mail.req;

/* --- pantalla --- */
function ntSettingsHTML(){const c=ntCfg();
  const s=(k,l,sub='',on=c[k])=>`<div class="li"><div class="grow"><b>${t(l)}</b>${sub?`<div class="small muted">${t(sub)}</div>`:''}</div><label class="switch"><input type="checkbox" data-nt="${k}" ${on?'checked':''}><span></span></label></div>`;
  const m=(k,l,sub)=>s('mail.'+k,l,sub,c.mail[k]);
  const hrs=v=>Array.from({length:24},(_,h)=>`<option value="${h}" ${h===v?'selected':''}>${h}:00</option>`).join('');
  const signed=typeof FB!=='undefined'&&FB.user;
  return `<div class="sec"><h2>${t('Ratxa')}</h2></div><div class="card list" style="padding:0 12px;margin-bottom:12px">${s('streak','Ratxa en perill','Diumenge a la tarda, si encara no has arribat a l\'objectiu de la setmana')}</div>
  <div class="sec"><h2>${t('Amics')}</h2></div>
  ${signed?'':`<p class="small muted" style="margin:0 0 8px">${t('Per rebre avisos dels amics cal entrar amb Google (pestanya Social).')}</p>`}
  <div class="card list" style="padding:0 12px;margin-bottom:12px">${s('freq','Sol·licituds d\'amistat')}${s('facc','Sol·licitud acceptada')}${s('comment','Comentaris als teus entrenaments')}${s('likes','Cops de puny','Agrupats en un sol avís al dia')}${s('chal','Un amic completa el repte de la setmana')}</div>
  <div class="sec"><h2>${t('Hores de silenci')}</h2></div><div class="card" style="margin-bottom:12px"><div class="row" style="gap:10px"><div class="field grow" style="margin:0"><label>${t('Des de les')}</label><select class="inp" id="ntqs">${hrs(c.qs)}</select></div><div class="field grow" style="margin:0"><label>${t('Fins a les')}</label><select class="inp" id="ntqe">${hrs(c.qe)}</select></div></div>
    <div class="tiny dim" style="margin-top:8px">${t('Els avisos dels amics que arribin en aquestes hores t\'arribaran quan s\'acabin.')}</div></div>
  ${IS_APK?`<div class="card list" style="padding:0 12px;margin-bottom:12px">${s('apk','Versió nova de l\'APK')}</div>`:''}
  <div class="sec"><h2>${t('Per correu')}</h2></div>
  ${signed&&FB.user.email?`<p class="small muted" style="margin:0 0 8px">${t('S\'enviaran a')} <b data-notr>${esc(FB.user.email)}</b></p>`:`<p class="small muted" style="margin:0 0 8px">${t('Cal entrar amb Google per rebre correus.')}</p>`}
  <div class="card list" style="padding:0 12px;margin-bottom:6px">${m('week','Resum setmanal','Dilluns al matí: entrenaments, temps, volum i rècords')}${m('month','Resum del mes','El dia 1')}${m('req','Sol·licituds d\'amistat pendents','Si fa 3 dies que no obres Ferro')}</div>
  ${signed?`<button class="btn block" id="nttest" style="margin-bottom:10px">${t('Prova-ho: envia\'m un avís i un correu')}</button>`:''}
  <p class="tiny dim" style="margin:0 0 12px">${t('Cada correu porta un enllaç per donar-te de baixa. Si no el trobes, mira a la carpeta de correu brossa.')}</p>`}
function bindNotif(B){
  $$('[data-nt]',B).forEach(i=>i.onchange=async()=>{const c=ntCfg();const k=i.dataset.nt;
    if(k.startsWith('mail.')){if(i.checked&&localStorage.getItem('ferro-fb')&&!FB.ready)try{await fbInit()}catch(e){}
      if(i.checked&&!(typeof FB!=='undefined'&&FB.user&&FB.user.email)){i.checked=false;toast(t('Cal entrar amb Google per rebre correus.'));return}c.mail[k.slice(5)]=i.checked}
    else c[k]=i.checked;
    S.settings.nt=c;await saveSettings();
    if(i.checked&&!k.startsWith('mail.')&&k!=='apk'){const ok=await ntPermission();if(!ok)toast(t('Sense permís de notificacions, només veuràs l\'avís dins l\'app'))}
    if(typeof remindSync==='function')remindSync();ntSync(true)});
  const q=(id,k)=>{const el=B.querySelector(id);if(el)el.onchange=()=>{S.settings.nt={...ntCfg(),[k]:+el.value};saveSettings();ntSync(true)}};
  q('#ntqs','qs');q('#ntqe','qe');
  const tb=B.querySelector('#nttest');if(tb)tb.onclick=async()=>{tb.disabled=true;await ntPermission();await ntSync(true);
    try{const tok=await FB.user.getIdToken();const r=await fetch(NT_WORKER+'/notify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({type:'test',mail:ntMailOn(ntCfg())})});
      toast(r.ok?t('Enviat. Si no et surt l\'avís en un minut, revisa els permisos de notificacions.'):r.status===429?t('Ja ho has provat fa poc. Torna-ho a provar d\'aquí a una hora.'):t('No s\'ha pogut enviar'))}catch(e){toast(t('No s\'ha pogut enviar'))}tb.disabled=false};
}

/* --- permís i tokens de push --- */
async function ntPermission(){
  try{if(IS_APK){const P=window.Capacitor.Plugins;const L=P.LocalNotifications;let ok=true;
      if(L){const r=await L.checkPermissions();if(r.display!=='granted')ok=(await L.requestPermissions()).display==='granted'}
      return ok}
    if(!('Notification' in window)){if(IS_IOS&&typeof notifHelp==='function')notifHelp();return false}
    if(Notification.permission==='granted')return true;if(Notification.permission==='denied')return false;
    return (await Notification.requestPermission())==='granted'}catch(e){return false}}
async function ntToken(){
  try{if(IS_APK){const FM=window.Capacitor.Plugins.FirebaseMessaging;if(!FM)return '';
      const p=await FM.checkPermissions();if(p.receive!=='granted'&&(await FM.requestPermissions()).receive!=='granted')return '';
      try{await FM.createChannel({id:'ferro',name:t('Amics i avisos'),importance:4})}catch(e){}
      return (await FM.getToken()).token||''}
    if(!NT_VAPID||!('serviceWorker' in navigator)||!('Notification' in window)||Notification.permission!=='granted')return '';
    const m=FB.m;if(!m.isSupported||!(await m.isSupported()))return '';
    const reg=await navigator.serviceWorker.ready;return await m.getToken(m.getMessaging(FB.app),{vapidKey:NT_VAPID,serviceWorkerRegistration:reg})||''}
  catch(e){console.warn('push',e);return ''}}

/* --- resum per als correus (setmana i mes passats, ja calculats al mòbil) --- */
function ntDigest(){const DAYm=864e5;
  const wk0=weekStart(Date.now()),pw=weekStart(wk0-3*DAYm);
  const d=new Date();const m0=new Date(d.getFullYear(),d.getMonth(),1).getTime(),pm=new Date(d.getFullYear(),d.getMonth()-1,1).getTime();
  const sum=(a,b)=>{const L=S.workouts.filter(w=>w.start>=a&&w.start<b);let vol=0,min=0,km=0,prs=0;
    L.forEach(w=>{if(w.exercises&&w.exercises.length){const s=wkStats(w);vol+=s.vol;w.exercises.forEach(x=>x.sets.forEach(z=>{if(z.pr&&z.pr.length)prs++}))}
      min+=w.end&&w.start?(w.end-w.start)/6e4:0;if(w.gps&&w.gps.dist)km+=w.gps.dist/1000});
    return {n:L.length,min:Math.round(min),vol:Math.round(vol),km:Math.round(km*10)/10,prs}};
  const ws=typeof weekStreakInfo==='function'?weekStreakInfo():null;
  const key=x=>{const z=new Date(x);return z.getFullYear()+'-'+String(z.getMonth()+1).padStart(2,'0')+'-'+String(z.getDate()).padStart(2,'0')};
  return {wk:key(pw),w:sum(pw,wk0),mo:key(pm).slice(0,7),m:sum(pm,m0),cw:key(wk0),c:sum(wk0,Date.now()+1),cm:key(m0).slice(0,7),cmm:sum(m0,Date.now()+1),at:Date.now(),streak:ws?ws.n||0:0,goal:S.settings.weekGoal||2,unit:S.settings.unit||'kg'}}

/* --- desa preferències, tokens i resum al núvol (només si has entrat amb Google) --- */
let _ntBusy=false;
async function ntSync(force){
  if(_ntBusy||typeof FB==='undefined'||!FB.user||!FB.m)return;const last=+localStorage.getItem('ferro-nt-at')||0;
  if(!force&&Date.now()-last<6*3600e3)return;_ntBusy=true;
  try{const c=ntCfg();const m=FB.m;const ref=m.doc(FB.db,'notif',FB.user.uid);
    let toks=[];try{const o=await m.getDoc(ref);if(o.exists())toks=(o.data().tokens||[]).filter(x=>typeof x==='string')}catch(e){}
    const my=localStorage.getItem('ferro-nt-tok')||'';
    if(ntSocialOn(c)||(IS_APK&&c.apk)){const tk=await ntToken();if(tk){if(my&&my!==tk)toks=toks.filter(x=>x!==my);if(!toks.includes(tk))toks.push(tk);localStorage.setItem('ferro-nt-tok',tk)}}
    else if(my){toks=toks.filter(x=>x!==my);localStorage.removeItem('ferro-nt-tok')}
    const doc={kind:'notif',p:{freq:c.freq,facc:c.facc,comment:c.comment,likes:c.likes,chal:c.chal,apk:c.apk,qs:c.qs,qe:c.qe},
      mail:c.mail,email:ntMailOn(c)&&FB.user.email?FB.user.email:'',name:String(S.settings.name||'').slice(0,40),
      lang:LANG,tz:-new Date().getTimezoneOffset(),seen:Date.now(),tokens:toks.slice(-5),dg:ntMailOn(c)?ntDigest():null};
    await m.setDoc(ref,doc,{merge:true});localStorage.setItem('ferro-nt-at',String(Date.now()))}
  catch(e){console.warn('notif',e)}finally{_ntBusy=false}}

/* --- avisa el Worker d'una acció social (ell comprova que és veritat abans d'enviar res) --- */
async function ntSend(type,to,extra={}){
  try{if(typeof FB==='undefined'||!FB.user||(type!=='chal'&&!okId(to)))return;const tok=await FB.user.getIdToken();
    await fetch(NT_WORKER+'/notify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({type,to,...extra})})}catch(e){}}

/* --- avisos d'entrenament programats a l'APK (a la web ho fa el service worker: vegeu remind.js i sw.js) --- */
async function ntLocal(){
  if(!IS_APK)return;const L=window.Capacitor.Plugins.LocalNotifications;if(!L)return;
  try{const pend=await L.getPending();const mine=(pend.notifications||[]).filter(n=>n.id>=1000&&n.id<1090);/* 1090-1093: descans, avís fix i cronòmetre, no es toquen */if(mine.length)await L.cancel({notifications:mine.map(n=>({id:n.id}))});
    const p=await L.checkPermissions();if(p.display!=='granted')return;
    try{await L.createChannel({id:'ferro-remind',name:t('Recordatoris'),importance:4})}catch(e){}
    const out=[];const now=Date.now();const r=S.settings.remind||{};const c=ntCfg();
    const trainedToday=S.workouts.some(w=>w.start>=dayStart(now));const sug=typeof suggestRoutine==='function'?suggestRoutine():null;
    if(r.on)for(let i=0;i<14;i++){const d=new Date(now);d.setDate(d.getDate()+i);d.setHours(r.hour||18,0,0,0);
      if(d.getTime()<=now||!(r.days||[]).includes(d.getDay())||(i===0&&trainedToday))continue;
      out.push({id:1000+i,channelId:'ferro-remind',title:t('Avui toca entrenar 💪'),body:sug?t('Et toca')+' '+sug.name:t('Obre Ferro i comença quan vulguis.'),schedule:{at:d,allowWhileIdle:true}})}
    const st=ntStreakAt();if(c.streak&&st)out.push({id:1050,channelId:'ferro-remind',title:t('La ratxa està en perill 🔥'),body:st.body,schedule:{at:new Date(st.at),allowWhileIdle:true}});
    if(out.length)await L.schedule({notifications:out})}catch(e){console.warn('local',e)}}
function ntStreakAt(){const goal=S.settings.weekGoal||3;const ws=weekStart(Date.now());const n=S.workouts.filter(w=>w.start>=ws).length;if(n>=goal)return null;
  const sun=new Date(ws);sun.setDate(sun.getDate()+6);sun.setHours(18,0,0,0);if(sun.getTime()<=Date.now())return null;const left=goal-n;
  return {at:sun.getTime(),body:left===1?t('Et falta 1 entrenament per arribar a l\'objectiu de la setmana.'):t('Et falten')+' '+left+' '+t('entrenaments per arribar a l\'objectiu de la setmana.')}}

/* --- descans acabat a l'APK (al WebView no hi ha notificacions web) --- */
async function ntApkRest(at,title,body){const L=window.Capacitor&&window.Capacitor.Plugins.LocalNotifications;if(!L)return;
  try{await L.cancel({notifications:[{id:1090}]})}catch(e){}
  if(!at||at<=Date.now()+1000)return;try{try{await L.createChannel({id:'ferro-rest',name:t('Descans'),importance:5,vibration:true})}catch(e){}
    await L.schedule({notifications:[{id:1090,channelId:'ferro-rest',title,body,schedule:{at:new Date(at),allowWhileIdle:true}}]})}catch(e){}}

/* --- en obrir l'app --- */
function ntBoot(){
  if(IS_APK){const FM=window.Capacitor.Plugins.FirebaseMessaging;
    if(FM&&FM.addListener){FM.addListener('notificationActionPerformed',e=>{try{const u=e.notification&&e.notification.data&&e.notification.data.v;if(u==='social'&&typeof goTab==='function')goTab('social')}catch(x){}});
      FM.addListener('tokenReceived',()=>ntSync(true))}}
  setTimeout(()=>ntSync(false),6000)}

/* --- APK: avís fix durant l'entrenament ---
   Quan surts de l'app amb un entrenament en marxa, a la pantalla de bloqueig hi ha l'exercici i la sèrie següent
   (o quan acaba el descans) i el botó «Fet ✓». En tornar a l'app, desapareix. */
const NT_LIVE=1092;
function ntLiveNext(){const w=S.active;if(!w)return null;
  for(const [xi,si] of setOrder(w)){const x=w.exercises[xi];const work=x.sets.filter(s=>!s._drop);
    {const s=x.sets[si];if(s.done||s._drop)continue;
      const p=(x._prev||[])[si]||{};const v={...s};['w','r','t','d'].forEach(f=>{if(v[f]==null&&p[f]!=null)v[f]=p[f]});if(v.r==null&&s.rr)v.r=s.rr;
      return {xi,si,name:exOf(x.exId).name,k:work.indexOf(s)+1,n:work.length,txt:fmtSet({...v,rpe:null},xType(x))}}}
  return null}
async function ntLiveShow(){const L=IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
  if(!L||!S.active||S.active.started===false||S.settings.liveNotif===false||!S.settings.notify)return;
  const nx=ntLiveNext();const rest=typeof restEnd!=='undefined'&&restEnd>Date.now()?restEnd:0;
  const hm=t=>new Date(t).toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const title=nx?`${nx.name} · ${t('Sèrie')} ${nx.k}/${nx.n}`:t('Totes les sèries fetes');
  const body=(rest?`⏱ ${t('Descans fins a les')} ${hm(rest)}`+(nx?' · ':''):'')+(nx?nx.txt||'':t('Torna a Ferro per acabar l\'entrenament'));
  try{if(!ntLiveShow._ok){ntLiveShow._ok=1;
      try{await L.createChannel({id:'ferro-live',name:t('Entrenament en curs'),importance:2,vibration:false})}catch(e){}
      try{await L.registerActionTypes({types:[{id:'ferro-set',actions:[{id:'done',title:t('Fet ✓')}]}]})}catch(e){}
      try{await L.addListener('localNotificationActionPerformed',a=>{if(a&&a.notification&&a.notification.id===NT_LIVE&&a.actionId==='done')ntLiveDone()})}catch(e){}}
    await L.schedule({notifications:[{id:NT_LIVE,channelId:'ferro-live',title,body,ongoing:true,autoCancel:false,silent:true,...(nx?{actionTypeId:'ferro-set'}:{}),schedule:{at:new Date(Date.now()+300),allowWhileIdle:true}}]})}catch(e){}}
function ntLiveHide(){const L=IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;if(!L)return;L.cancel({notifications:[{id:NT_LIVE}]}).catch(()=>{})}
function ntLiveDone(){const nx=ntLiveNext();if(!nx)return;try{checkSet(nx.xi,nx.si)}catch(e){}if(document.hidden)setTimeout(ntLiveShow,400)}
window.addEventListener('DOMContentLoaded',()=>{if(IS_APK)document.addEventListener('visibilitychange',()=>{if(document.hidden)ntLiveShow();else ntLiveHide()});});
