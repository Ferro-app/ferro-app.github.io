'use strict';
/* ===== Mode entrenador =====
   L'entrenador convida alumnes amb un codi (coachInv/{codi}). L'alumne accepta i crea coaches/{entrenador}/students/{alumne}.
   - L'entrenador assigna rutines: coaches/{c}/students/{s}/assign/{rutina} = {r: rutina en JSON, ex: exercicis propis, name, folder, at}
   - L'alumne hi envia els entrenaments: coaches/{c}/students/{s}/w/{entrenament} = {d: entrenament en JSON, start, at}
   Les notes i les molèsties no hi van, tret que l'alumne ho activi. Els entrenaments privats tampoc. */
const CO={students:[],at:0,loading:false,stu:{}};
const coachOn=()=>!!S.settings.coachOn;
const myCoaches=()=>Array.isArray(S.settings.myCoaches)?S.settings.myCoaches.filter(c=>c&&okId(c.uid)):[];
const CO_DAYS=60;
function genCode8(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const r=crypto.getRandomValues(new Uint8Array(8));for(let i=0;i<8;i++)s+=a[r[i]%a.length];return s}
const okCode8=c=>typeof c==='string'&&/^[A-Z2-9]{8}$/.test(c);
async function coachReady(){if(!FB_CONFIG)return false;await fbInit();if(!FB.user){toast(window.t('Primer entra amb Google a Social'));return false}return true}

/* ---------- entrenador ---------- */
async function coachEnsureCode(){
  if(okCode8(S.settings.coachCode))return S.settings.coachCode;
  const code=genCode8();await FB.m.setDoc(D('coachInv',code),{coach:FB.user.uid,name:nm(FB.profile&&FB.profile.name||''),at:Date.now()});
  S.settings.coachCode=code;await saveSettings();return code}
async function coachNewCode(){const old=S.settings.coachCode;if(okCode8(old))try{await FB.m.deleteDoc(D('coachInv',old))}catch(e){}
  S.settings.coachCode=null;await coachEnsureCode();render()}
const coachLink=c=>location.origin+location.pathname.replace(/[^/]*$/,'')+'#c='+c;
async function coachLoad(force){
  if(!FB.user||CO.loading||(!force&&Date.now()-CO.at<60e3))return;CO.loading=true;
  try{const s=await FB.m.getDocs(FB.m.collection(FB.db,'coaches',FB.user.uid,'students'));
    CO.students=s.docs.map(d=>({uid:d.id,...d.data()})).filter(x=>okId(x.uid)).map(x=>({...x,name:nm(x.name),photo:okPhoto(x.photo)})).sort((a,b)=>(b.last||0)-(a.last||0));CO.at=Date.now()}
  catch(e){console.warn(e);fbQuotaHit(e)}CO.loading=false;render(true)}
async function coachLoadStudent(uid,force){
  const c=CO.stu[uid];if(c&&!force&&Date.now()-c.at<60e3)return;const m=FB.m,me=FB.user.uid;
  try{const [a,w]=await Promise.all([m.getDocs(m.collection(FB.db,'coaches',me,'students',uid,'assign')),
      m.getDocs(m.query(m.collection(FB.db,'coaches',me,'students',uid,'w'),m.orderBy('start','desc'),m.limit(40)))]);
    CO.stu[uid]={at:Date.now(),asg:a.docs.map(d=>({id:d.id,name:nm(d.data().name),at:d.data().at||0})),
      w:w.docs.map(d=>{let o=null;try{o=cleanWorkout(JSON.parse(d.data().d||'null'))}catch(e){}return o&&{...o,_xn:(()=>{try{return JSON.parse(d.data().d).xn||{}}catch(e){return {}}})()}}).filter(Boolean)}}
  catch(e){console.warn(e);fbQuotaHit(e);CO.stu[uid]=CO.stu[uid]||{at:Date.now(),asg:[],w:[],err:1}}
  render(true)}
// exercicis propis que fa servir la rutina (l'alumne no els té)
function coachExDefs(r){const out=[];const seen=new Set();for(const x of r.exercises||[]){const e=S.ex.get(x.exId);if(e&&e.custom&&!seen.has(e.id)){seen.add(e.id);out.push(e)}}return out}
function coachAsgDoc(r){const f=r.folderId&&S.folders.find(f=>f.id===r.folderId);
  const rr={...clone(r)};delete rr.folderId;delete rr.coach;delete rr.cv;
  return {r:JSON.stringify(rr).slice(0,90000),ex:JSON.stringify(coachExDefs(r)).slice(0,30000),name:String(r.name||'').slice(0,120),folder:f?String(f.name).slice(0,80):'',at:Date.now()}}
async function coachAssign(rids,sids){
  const m=FB.m,me=FB.user.uid;const map=S.settings.coachAsg&&typeof S.settings.coachAsg==='object'?S.settings.coachAsg:{};
  let n=0;for(let i=0;i<rids.length;i++){const r=S.routines.find(x=>x.id===rids[i]);if(!r||!okId(r.id))continue;const doc=coachAsgDoc(r);
    for(const s of sids){if(!okId(s))continue;await m.setDoc(D('coaches',me,'students',s,'assign',r.id),doc);n++;
      map[r.id]=[...new Set([...(map[r.id]||[]),s])];delete CO.stu[s]}}
  S.settings.coachAsg=map;await saveSettings();return n}
async function coachUnassign(sid,rid){const map=S.settings.coachAsg||{};
  await FB.m.deleteDoc(D('coaches',FB.user.uid,'students',sid,'assign',rid));
  if(map[rid]){map[rid]=map[rid].filter(x=>x!==sid);if(!map[rid].length)delete map[rid];S.settings.coachAsg=map;await saveSettings()}delete CO.stu[sid]}
// quan l'entrenador canvia una rutina assignada, els alumnes la reben actualitzada
const _coR=new Set();let _coRT=0;
function coachRoutineChanged(id){const map=S.settings.coachAsg;if(!coachOn()||!map||!map[id])return;_coR.add(id);clearTimeout(_coRT);
  _coRT=setTimeout(async()=>{const ids=[..._coR];_coR.clear();if(!FB.user)return;const m=FB.m,me=FB.user.uid;
    for(const id of ids){const r=S.routines.find(x=>x.id===id);const L=(S.settings.coachAsg||{})[id]||[];
      for(const s of L){try{if(r)await m.setDoc(D('coaches',me,'students',s,'assign',id),coachAsgDoc(r));else await m.deleteDoc(D('coaches',me,'students',s,'assign',id))}catch(e){console.warn(e)}}
      if(!r){delete S.settings.coachAsg[id];await saveSettings()}}},2500)}
async function coachRemoveStudent(s){const m=FB.m,me=FB.user.uid;
  for(const sub of ['assign','w']){try{const q=await m.getDocs(m.collection(FB.db,'coaches',me,'students',s,sub));for(const d of q.docs)await m.deleteDoc(d.ref)}catch(e){}}
  await m.deleteDoc(D('coaches',me,'students',s));const map=S.settings.coachAsg||{};for(const k of Object.keys(map)){map[k]=map[k].filter(x=>x!==s);if(!map[k].length)delete map[k]}
  S.settings.coachAsg=map;await saveSettings();CO.students=CO.students.filter(x=>x.uid!==s);delete CO.stu[s]}
// tria amb caselles (rutines o alumnes)
function pickMany(title,items,okLabel){return new Promise(res=>{let done=false;
  const L=openSheet({title,body:items.length?`<div class="col" style="gap:6px;max-height:55vh;overflow:auto">${items.map((it,i)=>it.head?`<div class="small muted" style="margin-top:8px"><b>${esc(it.head)}</b></div>`:`<label class="card row" style="gap:10px;margin:0;padding:10px 12px"><input type="checkbox" data-i="${i}" ${it.on?'checked':''}><span class="grow"><b>${esc(it.label)}</b>${it.sub?`<div class="small muted">${esc(it.sub)}</div>`:''}</span></label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="btn grow" data-close>${window.t('Cancel·la')}</button><button class="btn pri grow" data-ok>${okLabel}</button></div>`:`<p class="muted">${window.t('No hi ha res per triar.')}</p>`,onClose:()=>{if(!done)res(null)}});
  const ok=L.body.querySelector('[data-ok]');if(ok)ok.onclick=()=>{done=true;const v=[...L.body.querySelectorAll('[data-i]:checked')].map(c=>items[+c.dataset.i].v);closeSheet(L);res(v)}})}
function routineItems(pre){const T=window.t;const out=[];const mine=S.routines.filter(r=>!r.coach);
  const add=(f,L)=>{if(!L.length)return;out.push({head:f?f.name:T('Sense carpeta')});L.forEach(r=>out.push({label:r.name,sub:(r.exercises||[]).length+' '+T('exercicis'),v:r.id,on:pre&&pre.includes(r.id)}))};
  S.folders.forEach(f=>add(f,mine.filter(r=>r.folderId===f.id)));add(null,mine.filter(r=>!r.folderId||!S.folders.some(f=>f.id===r.folderId)));return out}
async function coachAssignFlow(rids,sid){const T=window.t;if(!await coachReady())return;
  if(!rids){rids=await pickMany(T('Quines rutines?'),routineItems(),T('Següent'));if(!rids||!rids.length)return}
  let sids=sid?[sid]:null;
  if(!sids){await coachLoad(true);if(!CO.students.length){toast(T('Encara no tens alumnes. Comparteix-los el teu codi.'));return}
    sids=await pickMany(T('A quins alumnes?'),CO.students.map(s=>({label:s.name,v:s.uid})),T('Assigna'));if(!sids||!sids.length)return}
  toast(T('Assignant…'));try{await coachAssign(rids,sids);toast(T('Rutines assignades ✓'));render(true)}catch(e){toast(T('No s\'ha pogut assignar')+'. '+errMsg(e))}}
function coachToggle(on){S.settings.coachOn=on;saveSettings();if(on){S.ui.socTab='coach';coachReady().then(ok=>{if(ok)coachEnsureCode().then(()=>render(true)).catch(e=>toast(errMsg(e)))})}else if(S.ui.socTab==='coach')S.ui.socTab='feed';render()}
function weekCount(L){const ws=weekStart(Date.now());return L.filter(w=>w.start>=ws).length}
function coachView(){const T=window.t;if(Date.now()-CO.at>60e3&&!CO.loading)setTimeout(()=>coachLoad(),0);
  const code=S.settings.coachCode;
  return `<div class="card"><b>${T('Convida els teus alumnes')}</b><p class="small muted" style="margin:4px 0 10px">${T('Passa\'ls aquest codi o l\'enllaç. Quan l\'acceptin, els podràs assignar rutines i veure els seus entrenaments.')}</p>
    <div class="row" style="gap:10px"><div class="fcode grow">${code?esc(code):'…'}</div><button class="btn sm" data-a="coachShare">${ic('share')}</button><button class="ibtn" data-a="coachCodeMenu" aria-label="${T('Més opcions')}">${ic('dots')}</button></div></div>
  <button class="btn block" data-a="coachAssignAll" style="margin-bottom:12px">${ic('list')} ${T('Assigna rutines als alumnes')}</button>
  <div class="sec"><h2>${T('Alumnes')}${CO.at?` (${CO.students.length})`:''}</h2><button data-a="coachRefresh">${T('Actualitza')}</button></div>
  ${!CO.at?`<div class="empty">${T('Carregant…')}</div>`:CO.students.length?`<div class="card list">${CO.students.map(s=>{const ws=weekStart(Date.now());const wk=s.wks===ws?(s.wk||0):0;
    return `<button class="li" data-a="coachStudent" data-id="${s.uid}" style="width:100%;text-align:left">${uAvatar(s.photo,1)}<span class="grow"><b>${esc(s.name)}</b><div class="small muted">${s.last?T('Últim entrenament')+': '+relDay(s.last):T('Encara no ha entrenat')}</div></span><span class="small ${wk>=(s.goal||3)?'':'muted'}" style="white-space:nowrap">${wk}/${s.goal||3} ${T('setmana')}</span>${ic('right','dim')}</button>`}).join('')}</div>`
    :`<div class="card empty small">${T('Encara no tens alumnes. Comparteix-los el teu codi.')}</div>`}`}
function studentView({id}){const T=window.t;const s=CO.students.find(x=>x.uid===id)||{uid:id,name:''};const c=CO.stu[id];if(!c)setTimeout(()=>coachLoadStudent(id),0);
  const W=c?c.w:[];const ws=weekStart(Date.now());
  const weeks=[];for(let k=7;k>=0;k--){const a=ws-k*7*DAY,b=a+7*DAY;weeks.push(W.filter(w=>w.start>=a&&w.start<b).length)}const mx=Math.max(s.goal||3,...weeks);
  const bars=`<div class="row" style="align-items:flex-end;gap:6px;height:70px;margin-top:8px">${weeks.map((n,i)=>`<div class="col grow" style="align-items:center;gap:3px"><div style="width:100%;height:${Math.max(3,n/mx*54)}px;border-radius:6px;background:var(--ac);opacity:${n>=(s.goal||3)?1:.35}"></div><span class="small muted">${n}</span></div>`).join('')}</div>`;
  return `<div class="vhead">${backBtn()}<h1 class="grow">${esc(s.name)}</h1><button class="ibtn" data-a="coachStuMenu" data-id="${id}" aria-label="${T('Més opcions')}">${ic('dots')}</button></div>
  <div class="card"><div class="row"><b class="grow">${T('Constància')}</b><span class="small muted">${T('objectiu')}: ${s.goal||3}/${T('setmana')}</span></div>${c?bars:`<div class="small muted">${T('Carregant…')}</div>`}<div class="small muted" style="margin-top:4px">${T('Les últimes 8 setmanes')}</div></div>
  <div class="sec"><h2>${T('Rutines assignades')}</h2><button data-a="coachAssignTo" data-id="${id}">${T('Assigna')}</button></div>
  ${!c?'':c.asg.length?`<div class="card list">${c.asg.map(a=>`<div class="li"><span class="grow"><b>${esc(a.name)}</b><div class="small muted">${a.at?T('Actualitzada')+' '+relDay(a.at):''}</div></span><button class="btn sm" data-a="coachUnassign" data-id="${id}" data-r="${esc(a.id)}">${T('Treu')}</button></div>`).join('')}</div>`:`<div class="card empty small">${T('Encara no li has assignat cap rutina.')}</div>`}
  <div class="sec"><h2>${T('Entrenaments')}</h2><button data-a="coachStuRefresh" data-id="${id}">${T('Actualitza')}</button></div>
  ${!c?`<div class="empty">${T('Carregant…')}</div>`:W.length?`<div class="card list">${W.map((w,i)=>{const st=wkStats(w);const g=w.gps;
    return `<button class="li" data-a="coachWk" data-id="${id}" data-i="${i}" style="width:100%;text-align:left"><span class="grow"><b>${esc(w.name||T('Entrenament'))}</b><div class="small muted">${relDay(w.start)} · ${fDurLong(st.dur)}${g&&g.dist?' · '+fmtN(g.dist/1000,2)+' km':st.sets?' · '+st.sets+' '+T('sèries')+(st.vol?' · '+fmtN(toDisp(st.vol),0)+' '+U():''):''}</div></span>${ic('right','dim')}</button>`}).join('')}</div>`
    :`<div class="card empty small">${T('Quan entreni, aquí veuràs els seus entrenaments.')}</div>`}`}
VIEWS.student=studentView;
function coachWorkoutSheet(w){const T=window.t;const xn=w._xn||{};
  const body=`<div class="small muted" style="margin-bottom:8px">${esc(fmtDateLong(w.start))} · ${fDurLong(wkStats(w).dur)}</div>
    ${w.notes?`<div class="card small">📝 ${esc(w.notes)}</div>`:''}${w.pain&&w.pain.lvl?`<div class="card small">🩹 ${T('Molèsties')}: ${w.pain.lvl}/10</div>`:''}
    ${w.gps&&w.gps.dist?`<div class="card"><b>${fmtN(w.gps.dist/1000,2)} km</b></div>`:''}
    ${w.exercises.map(x=>{const e=S.ex.get(x.exId);const name=e?e.name:(xn[x.exId]&&xn[x.exId].n)||T('Exercici');const ty=e?xType(x):(xn[x.exId]&&xn[x.exId].t)||'wr';
      return `<div class="card"><b>${esc(name)}</b>${x.notes?`<div class="small muted">${esc(x.notes)}</div>`:''}<div class="small" style="margin-top:6px">${x.sets.filter(s=>s.done!==false).map((s,i)=>`<div class="row"><span class="muted" style="width:26px">${s.type==='w'?'E':i+1}</span><span class="grow">${esc(fmtSet(s,ty))}</span></div>`).join('')||`<span class="muted">${T('Cap sèrie feta')}</span>`}</div></div>`}).join('')}`;
  openSheet({title:esc(w.name||T('Entrenament')),body,full:true})}
const fmtDateLong=t=>{try{return new Date(t).toLocaleDateString(typeof LANG!=='undefined'?LANG:'ca',{weekday:'long',day:'numeric',month:'long'})}catch(e){return ''}};

/* ---------- alumne ---------- */
function coachJoinSheet(name){const T=window.t;return new Promise(res=>{let done=false;
  const L=openSheet({title:T('Vols entrenar amb')+' '+esc(name)+'?',body:`<p class="small muted" style="margin:0 0 12px">${T('El teu entrenador podrà assignar-te rutines i veure els entrenaments que facis: exercicis, pesos, repeticions i durada. Els entrenaments privats no els veurà. Ho pots deixar quan vulguis.')}</p>
    <label class="row" style="gap:10px;margin-bottom:10px"><input type="checkbox" data-n><span class="small">${T('També pot veure les meves notes')}</span></label>
    <label class="row" style="gap:10px;margin-bottom:16px"><input type="checkbox" data-p><span class="small">${T('També pot veure les molèsties que apunti')}</span></label>
    <div class="col"><button class="btn block pri" data-ok>${T('Accepta')}</button><button class="btn block" data-close>${T('Cancel·la')}</button></div>`,onClose:()=>{if(!done)res(null)}});
  L.body.querySelector('[data-ok]').onclick=()=>{done=true;const v={notes:L.body.querySelector('[data-n]').checked,pain:L.body.querySelector('[data-p]').checked};closeSheet(L);res(v)}})}
function stuDocBase(c){const ws=weekStart(Date.now());const L=S.workouts.filter(w=>!w.priv);
  return {name:nm(FB.profile&&FB.profile.name||''),photo:okPhoto(FB.profile&&FB.profile.photo),last:L.length?Math.max(...L.map(w=>w.start)):0,
    wk:Math.min(50,L.filter(w=>w.start>=ws).length),wks:ws,goal:Math.max(1,Math.min(14,+S.settings.weekGoal||3)),notes:!!c.notes,pain:!!c.pain}}
async function coachJoin(code){const T=window.t;code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!okCode8(code)){toast(T('Aquest codi no és vàlid'));return}if(!await coachReady())return;
  let inv;try{const d=await FB.m.getDoc(D('coachInv',code));inv=d.exists()?d.data():null}catch(e){toast(errMsg(e));return}
  if(!inv||!okId(inv.coach)){toast(T('No hem trobat cap entrenador amb aquest codi'));return}
  if(inv.coach===FB.user.uid){toast(T('Aquest és el teu propi codi d\'entrenador'));return}
  if(myCoaches().some(c=>c.uid===inv.coach)){toast(T('Ja entrenes amb')+' '+esc(nm(inv.name)));return}
  const ch=await coachJoinSheet(nm(inv.name));if(!ch)return;
  const c={uid:inv.coach,name:nm(inv.name),notes:ch.notes,pain:ch.pain,since:Date.now()};
  try{await FB.m.setDoc(D('coaches',c.uid,'students',FB.user.uid),{...stuDocBase(c),since:Date.now(),code})}catch(e){toast(T('No s\'ha pogut afegir l\'entrenador')+'. '+errMsg(e));return}
  S.settings.myCoaches=[...myCoaches(),c];await saveSettings();toast(T('Ja entrenes amb')+' '+esc(c.name)+' ✓');
  coachPull(true);coachBackfill(c);render(true)}
async function coachLeave(uid){const T=window.t;const c=myCoaches().find(x=>x.uid===uid);if(!c)return;
  if(!await confirmSheet(T('Deixar d\'entrenar amb')+' '+esc(c.name)+'?',T('Ja no veurà els teus entrenaments ni et podrà assignar rutines. Les rutines que t\'ha passat es queden a la teva app.'),T('Deixa-ho'),true))return;
  const m=FB.m,me=FB.user.uid;try{const q=await m.getDocs(m.collection(FB.db,'coaches',uid,'students',me,'w'));for(const d of q.docs)await m.deleteDoc(d.ref);await m.deleteDoc(D('coaches',uid,'students',me))}catch(e){console.warn(e)}
  await coachForget(uid);toast(T('Fet'))}
async function coachForget(uid){S.settings.myCoaches=myCoaches().filter(x=>x.uid!==uid);
  for(const r of S.routines.filter(r=>r.coach===uid)){delete r.coach;delete r.cv;await DB.put('routines',r)}await saveSettings();render(true)}
// el que veu l'entrenador d'un entrenament
function coachWDoc(w,c){const o=clone(w);delete o.photos;delete o.voice;delete o.hc;delete o.weather;if(!c.notes){o.notes='';o.exercises.forEach(x=>{x.notes='';x.sets.forEach(s=>{delete s.note})})}
  if(!c.pain)delete o.pain;if(o.gps){const g=o.gps;o.gps={sport:g.sport,dist:g.dist,unit:g.unit,moving:g.moving,up:g.up,down:g.down}}if(o.hr)o.hr={avg:o.hr.avg,max:o.hr.max,min:o.hr.min};
  const xn={};o.exercises.forEach(x=>{const e=exOf(x.exId);xn[x.exId]={n:e.name,t:xType(x)}});o.xn=xn;
  return {d:JSON.stringify(o).slice(0,400000),start:w.start,at:Date.now()}}
function coHashes(){try{return JSON.parse(localStorage.getItem('ferro-coh')||'{}')}catch(e){return {}}}
const coHash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h};
async function coachPushW(w,del){if(!FB.user||!w||!okId(w.id))return;const H=coHashes();
  for(const c of myCoaches()){const ref=D('coaches',c.uid,'students',FB.user.uid,'w',w.id);const k=c.uid+'/'+w.id;
    try{if(del||w.priv){if(H[k]){await FB.m.deleteDoc(ref);delete H[k]}}else{const d=coachWDoc(w,c);const h=coHash(d.d);if(H[k]===h)continue;await FB.m.setDoc(ref,d);H[k]=h}}
    catch(e){if(e&&e.code==='permission-denied'){await coachForget(c.uid);return}console.warn(e)}}
  const keys=Object.keys(H);if(keys.length>3000)keys.slice(0,keys.length-3000).forEach(k=>delete H[k]);localStorage.setItem('ferro-coh',JSON.stringify(H))}
async function coachStuUpdate(){if(!FB.user)return;for(const c of myCoaches()){try{await FB.m.updateDoc(D('coaches',c.uid,'students',FB.user.uid),stuDocBase(c))}catch(e){if(e&&(e.code==='not-found'||e.code==='permission-denied'))await coachForget(c.uid)}}}
async function coachBackfill(c){const from=Date.now()-CO_DAYS*DAY;for(const w of S.workouts.filter(w=>w.start>=from&&!w.priv).slice(0,60))await coachPushW(w)}
// rutines que t'ha assignat l'entrenador: van a una carpeta amb el seu nom
let _coPull=0;
async function coachPull(force){const T=window.t;if(!FB.user||!myCoaches().length)return;if(!force&&Date.now()-_coPull<20*60e3)return;_coPull=Date.now();
  const m=FB.m,me=FB.user.uid;let ch=0;
  for(const c of myCoaches()){let docs;
    try{const sd=await m.getDoc(D('coaches',c.uid,'students',me));if(!sd.exists()){await coachForget(c.uid);toast(esc(c.name)+' '+T('t\'ha tret dels seus alumnes'));continue}
      docs=(await m.getDocs(m.collection(FB.db,'coaches',c.uid,'students',me,'assign'))).docs}catch(e){console.warn(e);continue}
    const fid=('f_co_'+c.uid).slice(0,100);let f=S.folders.find(x=>x.id===fid);
    const keep=new Set();
    for(const d of docs){const a=d.data();let r=null,ex=[];try{r=JSON.parse(a.r);ex=JSON.parse(a.ex||'[]')}catch(e){}r=cleanRoutine(r);if(!r)continue;
      for(const e0 of Array.isArray(ex)?ex:[]){const e=cleanEx(e0);if(e&&!S.ex.has(e.id)){S.ex.set(e.id,e);await DB.put('ex',e)}}
      const id=('c_'+c.uid.slice(0,12)+'_'+d.id).slice(0,100);keep.add(id);const old=S.routines.find(x=>x.id===id);
      if(old&&(old.cv||0)>=(a.at||0))continue;
      if(!f){f={id:fid,name:T('De')+' '+c.name,order:-1};S.folders.unshift(f);S.folders.forEach((x,k)=>x.order=k);await DB.putMany('folders',S.folders)}
      const nr={...r,id,folderId:fid,coach:c.uid,cv:a.at||Date.now(),order:old?old.order:-1};
      if(old)S.routines[S.routines.indexOf(old)]=nr;else S.routines.unshift(nr);await DB.put('routines',nr);ch++}
    for(const r of S.routines.filter(r=>r.coach===c.uid&&!keep.has(r.id))){S.routines=S.routines.filter(x=>x!==r);await DB.del('routines',r.id);ch++}
    if(f&&!S.routines.some(r=>r.folderId===fid)){S.folders=S.folders.filter(x=>x!==f);await DB.del('folders',fid)}}
  if(ch){S.routines.forEach((x,k)=>x.order=k);await DB.putMany('routines',S.routines);render(true);toast(T('El teu entrenador t\'ha actualitzat les rutines'))}}
function myCoachCard(){const T=window.t;const L=myCoaches();
  return `<div class="sec"><h2>${T('Entrenador')}</h2></div>${L.length?`<div class="card list">${L.map(c=>`<div class="li"><span style="font-size:22px">🏋️</span><span class="grow"><b>${esc(c.name)}</b><div class="small muted">${T('Veu els teus entrenaments')}${c.notes?' · '+T('notes'):''}${c.pain?' · '+T('molèsties'):''}</div></span><button class="ibtn" data-a="myCoachMenu" data-id="${c.uid}" aria-label="${T('Més opcions')}">${ic('dots')}</button></div>`).join('')}</div>`:''}
  <div class="row" style="margin-bottom:10px"><input class="inp grow" id="ccode" placeholder="${T('Codi del teu entrenador')}" maxlength="10" style="text-transform:uppercase" value="${esc(S.ui.pendingCoach||'')}"><button class="btn" data-a="coachJoin">${T('Afegeix')}</button></div>`}

// en esborrar el compte: fora de tots els entrenadors i alumnes
async function coachWipe(){const m=FB.m,me=FB.user.uid;
  for(const c of myCoaches()){try{for(const d of (await m.getDocs(m.collection(FB.db,'coaches',c.uid,'students',me,'w'))).docs)await m.deleteDoc(d.ref);await m.deleteDoc(D('coaches',c.uid,'students',me))}catch(e){}}
  try{for(const d of (await m.getDocs(m.collection(FB.db,'coaches',me,'students'))).docs)await coachRemoveStudent(d.id)}catch(e){}
  if(okCode8(S.settings.coachCode))try{await m.deleteDoc(D('coachInv',S.settings.coachCode))}catch(e){}
  S.settings.myCoaches=[];S.settings.coachCode=null;S.settings.coachOn=false;S.settings.coachAsg={};await saveSettings()}
/* ---------- accions ---------- */
Object.assign(ACT,{
  coachShare:async()=>{const T=window.t;const c=S.settings.coachCode;if(!c)return;const txt=T('Entrena amb mi a Ferro. Obre l\'enllaç i accepta:')+' '+coachLink(c)+' ('+T('codi')+': '+c+')';
    if(typeof shareText==='function')shareText(txt);else if(navigator.share)navigator.share({text:txt}).catch(()=>{});else{navigator.clipboard&&navigator.clipboard.writeText(txt);toast(T('Copiat ✓'))}},
  coachCodeMenu:async()=>{const T=window.t;const v=await menuSheet(T('Codi d\'entrenador'),[{label:T('Copia l\'enllaç'),icon:'link',v:'cp'},{label:T('Canvia el codi'),icon:'replay',v:'new',right:`<span class="small muted">${T('l\'antic deixa de funcionar')}</span>`},{label:T('Desactiva el mode entrenador'),icon:'x',v:'off',bad:true}]);
    if(v==='cp'){try{await navigator.clipboard.writeText(coachLink(S.settings.coachCode));toast(T('Copiat ✓'))}catch(e){}}else if(v==='new')coachNewCode().catch(e=>toast(errMsg(e)));else if(v==='off')coachToggle(false)},
  coachRefresh:()=>{coachLoad(true)},
  coachStudent:el=>pushView({v:'student',id:el.dataset.id}),
  coachStuRefresh:el=>{coachLoadStudent(el.dataset.id,true)},
  coachAssignAll:()=>coachAssignFlow(null,null),
  coachAssignTo:el=>{const c=CO.stu[el.dataset.id];coachAssignFlow(null,el.dataset.id)},
  coachUnassign:async el=>{const T=window.t;try{await coachUnassign(el.dataset.id,el.dataset.r);toast(T('Rutina treta ✓'));coachLoadStudent(el.dataset.id,true)}catch(e){toast(errMsg(e))}},
  coachWk:el=>{const c=CO.stu[el.dataset.id];const w=c&&c.w[+el.dataset.i];if(w)coachWorkoutSheet(w)},
  coachStuMenu:async el=>{const T=window.t;const id=el.dataset.id;const s=CO.students.find(x=>x.uid===id);
    const v=await menuSheet(esc(s?s.name:''),[{label:T('Assigna rutines'),icon:'list',v:'asg'},{label:T('Treu de la llista d\'alumnes'),icon:'trash',v:'rm',bad:true}]);
    if(v==='asg')coachAssignFlow(null,id);
    else if(v==='rm'&&await confirmSheet(T('Treure aquest alumne?'),T('Ja no veuràs els seus entrenaments i les rutines que li has assignat deixaran d\'actualitzar-se.'),T('Treu-lo'),true)){try{await coachRemoveStudent(id);history.back();toast(T('Fet'))}catch(e){toast(errMsg(e))}}},
  coachJoin:()=>{const i=$('#ccode');S.ui.pendingCoach='';coachJoin(i&&i.value)},
  myCoachMenu:async el=>{const T=window.t;const c=myCoaches().find(x=>x.uid===el.dataset.id);if(!c)return;
    const v=await menuSheet(esc(c.name),[{label:c.notes?T('Amaga-li les notes'):T('Deixa-li veure les notes'),icon:'note',v:'n'},{label:c.pain?T('Amaga-li les molèsties'):T('Deixa-li veure les molèsties'),icon:'lock',v:'p'},{label:T('Deixa d\'entrenar amb aquest entrenador'),icon:'x',v:'out',bad:true}]);
    if(v==='n'||v==='p'){c[v==='n'?'notes':'pain']=!c[v==='n'?'notes':'pain'];S.settings.myCoaches=myCoaches().map(x=>x.uid===c.uid?c:x);await saveSettings();
      localStorage.removeItem('ferro-coh');coachStuUpdate();coachBackfill(c);render(true);toast(T('Fet'))}
    else if(v==='out')coachLeave(c.uid)},
});

/* ---------- connexions amb la resta de l'app ---------- */
(function(){const P=DB.put,DL=DB.del;
  DB.put=async(s,o)=>{await P(s,o);try{if(s==='workouts'&&o&&myCoaches().length)coachSoonW(o);else if(s==='routines'&&o)coachRoutineChanged(o.id)}catch(e){}};
  DB.del=async(s,id)=>{await DL(s,id);try{if(s==='workouts'&&myCoaches().length)coachSoonW({id},true);else if(s==='routines')coachRoutineChanged(id)}catch(e){}};
})();
const _coW=new Map();let _coWT=0;
function coachSoonW(w,del){if(!w||!w.id)return;if(!del&&w.start<Date.now()-CO_DAYS*DAY)return;_coW.set(w.id,del?null:w);clearTimeout(_coWT);
  _coWT=setTimeout(async()=>{const L=[..._coW.entries()];_coW.clear();try{await fbInit()}catch(e){return}if(!FB.user)return;
    for(const [id,w] of L)await coachPushW(w||{id},!w);coachStuUpdate()},3000)}
async function coachBoot(){
  const m=location.hash.match(/#c=([A-Za-z0-9]{8})/);
  if(m){history.replaceState(null,'',location.pathname);S.ui.pendingCoach=m[1].toUpperCase();S.ui.socTab='friends';goTab('social');toast(window.t('Toca «Afegeix» per entrenar amb el teu entrenador'))}
  if(myCoaches().length&&localStorage.getItem('ferro-fb')){try{await fbInit();if(FB.user)await coachPull()}catch(e){}}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&myCoaches().length&&typeof FB!=='undefined'&&FB.user)coachPull().catch(()=>{})});
