'use strict';
/* ===== Recordatoris dels dies d'entrenament =====
   - Amb l'app oberta: avís a l'inici si avui toca i encara no has entrenat.
   - Amb l'app tancada: "periodic background sync" de Chrome (només amb l'app instal·lada). Chrome decideix quan es desperta
     (normalment unes quantes vegades al dia), per això l'hora és "a partir de". No cal cap servidor.
   L'app desa a kv 'remind' el que el service worker necessita: dies, hora, últim entrenament i el text ja traduït. */
const RM_DAYS=()=>LANG==='en'?['S','M','T','W','T','F','S']:LANG==='es'?['D','L','M','X','J','V','S']:['Dg','Dl','Dt','Dc','Dj','Dv','Ds'];
const rmCfg=()=>S.settings.remind||{on:false,days:[1,3,5],hour:18};
const dayStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
function remindDue(now=Date.now()){const r=rmCfg();if(!r.on)return false;const d=new Date(now);
  if(!r.days.includes(d.getDay())||d.getHours()<r.hour)return false;
  return !S.workouts.some(w=>w.start>=dayStart(now))&&!S.active}
async function remindSync(){try{const r=rmCfg();const sug=typeof suggestRoutine==='function'?suggestRoutine():null;
  const old=await DB.get('kv','remind').catch(()=>null);
  await DB.put('kv',{id:'remind',on:!!r.on,days:r.days,hour:r.hour,last:S.workouts[0]?S.workouts[0].start:0,notified:old&&old.notified||0,
    title:t('Avui toca entrenar 💪'),body:sug?t('Et toca')+' '+sug.name:t('Obre Ferro i comença quan vulguis.'),
    ...(()=>{const st=typeof ntStreakAt==='function'&&typeof ntCfg==='function'&&ntCfg().streak?ntStreakAt():null;return {stAt:st?st.at:0,stTitle:t('La ratxa està en perill 🔥'),stBody:st?st.body:'',stDone:old&&old.stAt===(st&&st.at)?old.stDone||0:0}})()});
  const want=r.on||(typeof ntCfg==='function'&&ntCfg().streak);if(typeof ntLocal==='function')ntLocal();
  if(want&&!IS_APK&&navigator.serviceWorker&&navigator.serviceWorker.ready){const reg=await navigator.serviceWorker.ready;
    if(reg.periodicSync){try{await reg.periodicSync.register('ferro-remind',{minInterval:3*3600e3})}catch(e){}}}
  else if(!want&&navigator.serviceWorker&&navigator.serviceWorker.ready){const reg=await navigator.serviceWorker.ready;if(reg.periodicSync)try{await reg.periodicSync.unregister('ferro-remind')}catch(e){}}
}catch(e){}}
async function remindBgOk(){try{if(!('serviceWorker' in navigator))return false;const reg=await navigator.serviceWorker.ready;if(!reg.periodicSync)return false;
  const p=await navigator.permissions.query({name:'periodic-background-sync'});return p.state==='granted'}catch(e){return false}}
function remindBanner(){if(!remindDue())return '';const sug=typeof suggestRoutine==='function'?suggestRoutine():null;
  return `<div class="card row" style="gap:10px;border:1px solid var(--ac)"><span style="font-size:26px">📅</span><div class="grow"><b>Avui toca entrenar</b><div class="small muted">${sug?`${t('Et toca')} ${esc(sug.name)}`:t('Encara no has entrenat avui.')}</div></div>${sug?`<button class="btn pri sm" data-a="startRoutine" data-id="${sug.id}">${ic('play')} Comença</button>`:`<button class="btn pri sm" data-a="startEmpty">${ic('play')} Comença</button>`}</div>`}
function remindSettingsHTML(){const r=rmCfg();
  return `<div class="sec"><h2>Recordatoris</h2></div><div class="card" style="margin-bottom:12px">
    <div class="row"><div class="grow"><b>Recorda'm els dies d'entrenament</b><div class="small muted">Només si aquell dia encara no has entrenat</div></div><label class="switch"><input type="checkbox" id="rmon" ${r.on?'checked':''}><span></span></label></div>
    <div id="rmopts" style="${r.on?'':'display:none'}"><div class="seg" id="rmdays" style="margin:12px 0 10px" data-notr>${[1,2,3,4,5,6,0].map(d=>`<button data-d="${d}" class="${r.days.includes(d)?'on':''}">${RM_DAYS()[d]}</button>`).join('')}</div>
    <div class="field" style="margin:0"><label>A partir de les</label><select class="inp" id="rmh">${Array.from({length:17},(_,i)=>i+6).map(h=>`<option value="${h}" ${h===r.hour?'selected':''}>${h}:00</option>`).join('')}</select></div>
    <div class="tiny dim" id="rmst" style="margin-top:8px"></div></div></div>`}
function bindRemind(B){const box=B.querySelector('#rmon');if(!box)return;
  const save=()=>{saveSettings();remindSync();status()};
  const status=async()=>{const el=B.querySelector('#rmst');if(!el)return;const bg=await remindBgOk();
    el.textContent=IS_APK?t('✓ T\'avisarà a l\'hora triada encara que l\'app estigui tancada.'):bg?t('✓ T\'avisarà encara que l\'app estigui tancada. Android tria el moment exacte, així que pot arribar una mica més tard.')
      :t('Amb l\'app tancada només funciona si està instal·lada a la pantalla d\'inici. Si no, l\'avís surt quan obres l\'app.')};
  box.onchange=async()=>{const r={...rmCfg(),on:box.checked};
    if(r.on&&!notifOk()&&IS_IOS)notifHelp();
    if(r.on&&IS_APK){if(!(await ntPermission()))toast(t('Sense permís de notificacions, només veuràs l\'avís dins l\'app'))}
    else if(r.on&&'Notification' in window&&Notification.permission!=='granted'){const p=await Notification.requestPermission();if(p!=='granted')toast(t('Sense permís de notificacions, només veuràs l\'avís dins l\'app'))}
    S.settings.remind=r;B.querySelector('#rmopts').style.display=r.on?'':'none';save()};
  $$('#rmdays [data-d]',B).forEach(b=>b.onclick=()=>{const r={...rmCfg()};const d=+b.dataset.d;r.days=r.days.includes(d)?r.days.filter(x=>x!==d):[...r.days,d];
    if(!r.days.length){toast(t('Tria almenys un dia'));return}S.settings.remind=r;b.classList.toggle('on');save()});
  B.querySelector('#rmh').onchange=e=>{S.settings.remind={...rmCfg(),hour:+e.target.value};save()};
  if(rmCfg().on)status();
}
