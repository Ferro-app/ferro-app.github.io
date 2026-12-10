'use strict';
/* ===== Amics i còpia al núvol (Firebase, pla gratuït) ===== */
const FB_CONFIG=null; // s'omple amb el firebaseConfig del projecte
const FB={ready:false,user:null,m:null,auth:null,db:null,profile:null};
async function fbInit(){
  if(FB.ready)return true;if(!FB_CONFIG)return false;
  FB.m=await import('./fb.js');const m=FB.m;
  const app=m.initializeApp(FB_CONFIG);FB.auth=m.getAuth(app);FB.db=m.getFirestore(app);
  await new Promise(res=>{let first=true;m.onAuthStateChanged(FB.auth,u=>{FB.user=u;if(u)localStorage.setItem('ferro-fb','1');if(first){first=false;res()}else render(true)})});
  try{const r=await m.getRedirectResult(FB.auth);if(r&&r.user)FB.user=r.user}catch(e){}
  FB.ready=true;if(FB.user)await ensureProfile();return true;
}
const D=(...p)=>FB.m.doc(FB.db,...p);
async function fbSignIn(){
  if(!await fbInit()){toast('Els amics encara no estan configurats');return}
  const m=FB.m,p=new m.GoogleAuthProvider();
  try{await m.signInWithPopup(FB.auth,p)}catch(e){if(/popup/i.test(e.code||''))return m.signInWithRedirect(FB.auth,p);toast('No s\'ha pogut entrar: '+esc(e.code||e.message));return}
  FB.user=FB.auth.currentUser;await ensureProfile();await backfillFeed();render(true);toast('Hola, '+esc(FB.user.displayName||'')+' 👋');
}
async function fbSignOut(){if(!FB.ready)return;await FB.m.signOut(FB.auth);FB.user=null;FB.profile=null;localStorage.removeItem('ferro-fb');render(true)}
function genCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.random()*a.length|0];return s}
async function ensureProfile(){
  const m=FB.m,u=FB.user;const ref=D('users',u.uid);const snap=await m.getDoc(ref);
  let p=snap.exists()?snap.data():null;
  if(!p){let code;for(let i=0;i<5;i++){code=genCode();const c=await m.getDoc(D('codes',code));if(!c.exists())break}
    await m.setDoc(D('codes',code),{uid:u.uid});
    p={name:S.settings.name||u.displayName||'Atleta',photo:u.photoURL||'',code,share:true,created:Date.now()};await m.setDoc(ref,p)}
  FB.profile=p;return p;
}
/* --- publicar entrenaments (sense notes ni molèsties) --- */
function feedDoc(w){
  const st=wkStats(w);
  return {name:w.name||'Entrenament',start:w.start,end:w.end||w.start,vol:st.vol,sets:st.sets,prs:workoutPRs(w).length,
    ex:w.exercises.slice(0,12).map(x=>{const e=exOf(x.exId);const ws=x.sets.filter(isWork);const best=ws.reduce((a,s)=>(!a||e1rm(s.w||0,s.r||0)>e1rm(a.w||0,a.r||0))?s:a,null);
      return {n:e.name,m:e.muscle,img:e.img||null,k:x.sets.length,b:best?fmtSet({...best,rpe:null},e.type):''}}),
    u:{name:FB.profile.name,photo:FB.profile.photo}};
}
async function publishWorkout(w){
  if(!FB.user||!FB.profile||!FB.profile.share)return;
  try{await FB.m.setDoc(D('users',FB.user.uid,'workouts',w.id),feedDoc(w))}catch(e){console.warn(e)}
}
async function backfillFeed(){if(!FB.profile||!FB.profile.share)return;for(const w of S.workouts.slice(0,15))await publishWorkout(w)}
async function unpublishAll(){const m=FB.m;const s=await m.getDocs(m.collection(FB.db,'users',FB.user.uid,'workouts'));for(const d of s.docs)await m.deleteDoc(d.ref)}
/* --- còpia de seguretat al núvol (privada) --- */
let _cbT=null;
function cloudBackupSoon(){if(!FB.user)return;clearTimeout(_cbT);_cbT=setTimeout(cloudBackup,4000)}
async function cloudBackup(){
  if(!FB.user)return false;const m=FB.m;
  const data={app:'ferro',version:1,exported:Date.now(),settings:S.settings,exercises:[...S.ex.values()].filter(e=>e.custom||e.notes||e.edited),routines:S.routines,folders:S.folders,workouts:S.workouts,measures:S.measures};
  const b=b64u.enc(await zip(JSON.stringify(data)));const CH=800000;const n=Math.ceil(b.length/CH);
  for(let i=0;i<n;i++)await m.setDoc(D('users',FB.user.uid,'private','b'+i),{d:b.slice(i*CH,(i+1)*CH)});
  await m.setDoc(D('users',FB.user.uid,'private','meta'),{n,at:Date.now(),workouts:S.workouts.length});
  S.settings.lastCloud=Date.now();S.settings.lastBackup=Date.now();await saveSettings();return true;
}
async function cloudRestore(){
  if(!FB.user){toast('Primer entra amb Google a Amics');return}
  const m=FB.m;const meta=await m.getDoc(D('users',FB.user.uid,'private','meta'));
  if(!meta.exists()){toast('Encara no hi ha cap còpia al núvol');return}
  const M=meta.data();if(!await confirmSheet('Restaurar des del núvol?',`Còpia del ${fDateS(M.at)} amb ${M.workouts} entrenaments. Es combinarà amb el que tens al mòbil.`,'Restaura'))return;
  let b='';for(let i=0;i<M.n;i++){const d=await m.getDoc(D('users',FB.user.uid,'private','b'+i));b+=d.data().d}
  const d=cleanBackup(JSON.parse(await unzip(b64u.dec(b))));
  await DB.putMany('ex',d.exercises||[]);await DB.putMany('routines',d.routines||[]);await DB.putMany('folders',d.folders||[]);await DB.putMany('workouts',d.workouts||[]);await DB.putMany('measures',d.measures||[]);
  S.ex=new Map();await loadAll();_prCache.clear();render();toast(`Restaurat ✓ ${d.workouts.length} entrenaments`);
}
/* --- amics --- */
async function addFriendByCode(code){
  const m=FB.m;code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6){toast('El codi té 6 lletres o números');return}
  if(code===FB.profile.code){toast('Aquest és el teu codi 😄');return}
  const c=await m.getDoc(D('codes',code));if(!c.exists()){toast('No trobo cap usuari amb aquest codi');return}
  const to=c.data().uid;const already=await m.getDoc(D('users',FB.user.uid,'friends',to));if(already.exists()){toast('Ja sou amics');return}
  // si l'altre ja m'havia enviat sol·licitud, l'accepto directament
  const back=await m.getDoc(D('requests',to+'_'+FB.user.uid)).catch(()=>null);
  if(back&&back.exists()){await acceptRequest(to);return}
  await m.setDoc(D('requests',FB.user.uid+'_'+to),{from:FB.user.uid,to,fromName:FB.profile.name,fromPhoto:FB.profile.photo,at:Date.now()});
  toast('Sol·licitud enviada ✓');render(true);
}
async function acceptRequest(from){
  const m=FB.m,me=FB.user.uid;
  await m.setDoc(D('users',me,'friends',from),{since:Date.now()});
  await m.setDoc(D('users',from,'friends',me),{since:Date.now()});
  await m.deleteDoc(D('requests',from+'_'+me));toast('Ara sou amics 🤝');await loadSocial(true);render(true);
}
async function declineRequest(from){await FB.m.deleteDoc(D('requests',from+'_'+FB.user.uid));await loadSocial(true);render(true)}
async function removeFriend(fid){const m=FB.m,me=FB.user.uid;await m.deleteDoc(D('users',me,'friends',fid));await m.deleteDoc(D('users',fid,'friends',me)).catch(()=>{});await loadSocial(true);render(true)}
const SOC={friends:[],requests:[],sent:[],feed:[],at:0,loading:false};
async function loadSocial(force){
  if(!FB.user||SOC.loading)return;if(!force&&Date.now()-SOC.at<60000)return;SOC.loading=true;
  try{const m=FB.m,me=FB.user.uid;
    const fr=await m.getDocs(m.collection(FB.db,'users',me,'friends'));
    SOC.friends=await Promise.all(fr.docs.map(async d=>{const u=await m.getDoc(D('users',d.id));return {uid:d.id,...(u.exists()?u.data():{name:'?'})}}));
    const rq=await m.getDocs(m.query(m.collection(FB.db,'requests'),m.where('to','==',me)));SOC.requests=rq.docs.map(d=>d.data());
    const sn=await m.getDocs(m.query(m.collection(FB.db,'requests'),m.where('from','==',me)));SOC.sent=sn.docs.map(d=>d.data());
    const since=Date.now()-45*DAY;const feed=[];
    for(const f of SOC.friends){try{const q=m.query(m.collection(FB.db,'users',f.uid,'workouts'),m.where('start','>=',since),m.orderBy('start','desc'),m.limit(15));
      const s=await m.getDocs(q);s.docs.forEach(d=>feed.push({id:d.id,uid:f.uid,...d.data()}))}catch(e){}}
    SOC.feed=feed.sort((a,b)=>b.start-a.start);SOC.at=Date.now();
  }catch(e){console.warn(e);toast('No s\'han pogut carregar els amics')}
  SOC.loading=false;
}
async function likeWorkout(uid,wid,btn){
  const m=FB.m;const ref=D('users',uid,'workouts',wid,'likes',FB.user.uid);
  try{await m.setDoc(ref,{at:Date.now(),name:FB.profile.name});btn.textContent='💪 Fet!';btn.disabled=true}catch(e){toast('No s\'ha pogut enviar')}
}
VIEWS.friends=()=>{
  const head=`<div class="vhead">${backBtn()}<h1 class="grow">Amics</h1>${FB.user?`<button class="ibtn" data-a="friendsMenu">${ic('dots')}</button>`:''}</div>`;
  if(!FB_CONFIG)return head+`<div class="card empty"><div class="big">🤝</div><b>Aviat!</b><p class="small">Els amics s'activaran quan connectem el projecte de Firebase.</p></div>`;
  if(!FB.user)return head+`<div class="card center" style="padding:24px 18px"><div style="font-size:48px">🤝</div><h2 style="margin:6px 0">Entrena amb els amics</h2>
    <p class="muted small">Afegeix amics amb un codi i mireu-vos els entrenaments i els rècords. Només els teus amics veuen el que fas, i mai no es comparteixen les notes ni les molèsties.</p>
    <p class="muted small">També es fa una <b>còpia de seguretat automàtica</b> al núvol, només per a tu.</p>
    <button class="btn pri block" data-a="fbSignIn">Entra amb Google</button></div>`;
  const P=FB.profile||{};
  return head+`<div class="card row"><img src="${esc(P.photo||'icon2-192.png')}" class="avatar-u" referrerpolicy="no-referrer"><div class="grow"><b>${esc(P.name||'')}</b><div class="small muted">El teu codi d'amic</div><div class="fcode">${esc(P.code||'')}</div></div>
    <button class="btn sm" data-a="shareCode">${ic('share')}</button></div>
  <div class="row" style="margin-bottom:10px"><input class="inp grow" id="fcode" placeholder="Codi d'un amic (ex: K7P2QX)" maxlength="8" style="text-transform:uppercase" value="${esc(S.ui.pendingCode||'')}"><button class="btn pri" data-a="addFriend">Afegeix</button></div>
  ${SOC.requests.length?`<div class="sec"><h2>Sol·licituds</h2></div><div class="card list">${SOC.requests.map(r=>`<div class="li"><img src="${esc(r.fromPhoto||'icon2-192.png')}" class="avatar-u sm" referrerpolicy="no-referrer"><b class="grow">${esc(r.fromName)}</b><button class="btn sm" data-a="declineReq" data-id="${r.from}">No</button><button class="btn sm pri" data-a="acceptReq" data-id="${r.from}">Accepta</button></div>`).join('')}</div>`:''}
  ${SOC.sent.length?`<p class="small muted">Esperant resposta: ${SOC.sent.length} ${SOC.sent.length===1?'sol·licitud enviada':'sol·licituds enviades'}</p>`:''}
  <div class="sec"><h2>Activitat</h2><button data-a="refreshSocial">Actualitza</button></div>
  ${SOC.loading&&!SOC.at?'<div class="empty">Carregant…</div>':SOC.feed.length?SOC.feed.map(feedCard).join(''):`<div class="card empty small">${SOC.friends.length?'Els teus amics encara no han entrenat aquests dies.':'Encara no tens amics. Comparteix el teu codi!'}</div>`}
  ${SOC.friends.length?`<div class="sec"><h2>Amics (${SOC.friends.length})</h2></div><div class="card list">${SOC.friends.map(f=>`<div class="li"><img src="${esc(f.photo||'icon2-192.png')}" class="avatar-u sm" referrerpolicy="no-referrer"><b class="grow">${esc(f.name)}</b><button class="ibtn" data-a="friendMenu" data-id="${f.uid}">${ic('dots')}</button></div>`).join('')}</div>`:''}`;
};
AFTER.friends=async()=>{if(!FB.user)return;const was=SOC.at;await loadSocial();if(SOC.at!==was)render(true)};
function feedCard(f){
  const d=(f.end-f.start)/1000;
  return `<div class="card"><div class="row" style="margin-bottom:8px"><img src="${esc(f.u&&f.u.photo||'icon2-192.png')}" class="avatar-u sm" referrerpolicy="no-referrer"><div class="grow"><b>${esc(f.u&&f.u.name||'')}</b><div class="small muted">${relDay(f.start)} · ${fTime(f.start)}</div></div>${f.prs?`<span class="pill gold">${ic('trophy')} ${esc(f.prs)}</span>`:''}</div>
  <h3>${esc(f.name)}</h3><div class="row small" style="gap:14px;margin:6px 0 8px"><span>${ic('clock','dim')} ${fDurLong(d)}</span><span>${ic('dumb','dim')} ${fVol(+f.vol||0)}</span><span class="muted">${esc(f.sets)} sèries</span></div>
  ${(f.ex||[]).slice(0,5).map(x=>`<div class="row small" style="gap:8px;margin:3px 0"><span class="dim" style="width:24px">${esc(x.k)}×</span><span class="grow ell">${esc(x.n)}</span><span class="muted">${esc(x.b)}</span></div>`).join('')}
  <button class="btn sm" style="margin-top:8px" data-a="likeW" data-u="${esc(f.uid)}" data-w="${esc(f.id)}">💪 Ànims</button></div>`;
}
Object.assign(ACT,{
  friends:()=>{pushView({v:'friends'});if(FB_CONFIG&&!FB.ready)fbInit().then(()=>render(true))},
  fbSignIn:()=>fbSignIn(),
  addFriend:()=>{const v=$('#fcode').value;S.ui.pendingCode='';addFriendByCode(v)},
  acceptReq:el=>acceptRequest(el.dataset.id),
  declineReq:el=>declineRequest(el.dataset.id),
  refreshSocial:async()=>{await loadSocial(true);render(true)},
  likeW:el=>likeWorkout(el.dataset.u,el.dataset.w,el),
  shareCode:()=>{const url=location.origin+location.pathname+'#f='+FB.profile.code;const t=`Afegeix-me a Ferro 💪 El meu codi és ${FB.profile.code}`;if(navigator.share)navigator.share({text:t,url}).catch(()=>{});else navigator.clipboard.writeText(t+' '+url).then(()=>toast('Copiat'))},
  friendMenu:async el=>{const f=SOC.friends.find(x=>x.uid===el.dataset.id);const v=await menuSheet(esc(f.name),[{label:'Deixa de ser amics',icon:'x',v:'rm',bad:true}]);if(v==='rm'&&await confirmSheet('Deixar de ser amics?',`${esc(f.name)} ja no veurà els teus entrenaments ni tu els seus.`,'Elimina',true))removeFriend(f.uid)},
  friendsMenu:async()=>{const P=FB.profile;const v=await menuSheet('Amics',[{label:P.share?'Deixa de compartir els meus entrenaments':'Comparteix els meus entrenaments',icon:'share',v:'sh'},{label:'Fes una còpia al núvol ara',icon:'upload',v:'bk'},{label:'Restaura des del núvol',icon:'download',v:'rs'},{label:'Tanca la sessió',icon:'x',v:'out',bad:true}]);
    if(v==='sh'){P.share=!P.share;await FB.m.setDoc(D('users',FB.user.uid),P);if(P.share)await backfillFeed();else await unpublishAll();toast(P.share?'Comparteixes els entrenaments amb els amics':'Ja no comparteixes res')}
    else if(v==='bk'){toast('Desant al núvol…');if(await cloudBackup())toast('Còpia al núvol feta ✓')}
    else if(v==='rs')cloudRestore();else if(v==='out')fbSignOut()},
});
/* enganxa al final d'un entrenament i a l'inici */
async function socialAfterSave(w){if(!FB_CONFIG||!localStorage.getItem('ferro-fb'))return;try{await fbInit();if(FB.user){await publishWorkout(w);cloudBackupSoon()}}catch(e){}}
async function socialBoot(){
  const m=location.hash.match(/#f=([A-Za-z0-9]{6})/);
  if(m){history.replaceState(null,'',location.pathname);S.ui.pendingCode=m[1].toUpperCase();ACT.friends();toast('Toca "Afegeix" per afegir l\'amic')}
  if(FB_CONFIG&&localStorage.getItem('ferro-fb')){try{await fbInit();if(FB.user&&(!S.settings.lastCloud||Date.now()-S.settings.lastCloud>3*DAY))cloudBackupSoon()}catch(e){}}
}
