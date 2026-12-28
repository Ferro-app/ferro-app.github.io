'use strict';
/* ===== Amics i còpia al núvol (Firebase, pla gratuït) ===== */
// Projecte Firebase de Ferro (pla gratuït Spark). Aquesta configuració és pública per disseny: la seguretat la donen les regles de Firestore (firestore.rules).
// FB_SELFAUTH: l'ajudant d'inici de sessió de Firebase és a ferro-app.github.io/__/auth/ (cal per a Safari/iPhone)
const FB_SELFAUTH=true;
const FB_CONFIG={apiKey:"AIzaSyBH3LFuMOTsYqRx2w3L2F06Tfm8uQrmawo",authDomain:FB_SELFAUTH?"ferro-app.github.io":"ferro-app-1.firebaseapp.com",projectId:"ferro-app-1",storageBucket:"ferro-app-1.firebasestorage.app",messagingSenderId:"970073776884",appId:"1:970073776884:web:7b57881f4f7696ec0134a1"};
const FB={ready:false,user:null,m:null,auth:null,db:null,profile:null};
async function fbInit(){
  if(FB.ready)return true;if(!FB_CONFIG)return false;
  FB.m=await import('./fb.js');const m=FB.m;
  const app=m.initializeApp(FB_CONFIG);FB.app=app;FB.auth=m.getAuth(app);FB.db=m.getFirestore(app);
  await new Promise(res=>{let first=true;m.onAuthStateChanged(FB.auth,u=>{FB.user=u;if(u)localStorage.setItem('ferro-fb','1');if(first){first=false;res()}else render(true)})});
  const redir=+localStorage.getItem('ferro-auth-redir')||0;localStorage.removeItem('ferro-auth-redir');
  try{const r=await m.getRedirectResult(FB.auth);if(r&&r.user)FB.user=r.user}catch(e){if(redir)toast(t('No s\'ha pogut entrar')+'. '+errMsg(e))}
  if(redir&&Date.now()-redir<15*60e3&&!FB.user)toast(t('No s\'ha pogut entrar amb Google. Torna-ho a provar des de Social.'));
  FB.ready=true;if(FB.user){await ensureProfile();if(typeof syncStart==='function')syncStart();if(typeof ntBoot==='function')ntBoot()}return true;
}
const D=(...p)=>FB.m.doc(FB.db,...p);
/* --- seguretat: ids i fotos que venen del núvol --- */
const okId=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
const okPhoto=u=>(typeof u==='string'&&((u.length<400&&/^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//.test(u))||(u.length<24000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u))))?u:'';
const nm=v=>String(v||'').slice(0,40);
const uAvatar=(u,sm,st='')=>`<img src="${esc(okPhoto(u)||'icon2-192.png')}" class="avatar-u${sm?' sm':''}" alt="" referrerpolicy="no-referrer" ${st?`style="${st}"`:''}>`;
const cleanStats=s=>{s=s&&typeof s==='object'?s:{};const n=(v,max)=>Math.max(0,Math.min(max,Math.floor(+v)||0));return {w:n(s.w,1e5),streak:n(s.streak,5200),since:n(s.since,4e12),lvl:n(s.lvl,500)||1,xp:n(s.xp,1e8),wk:n(s.wk,50),goal:n(s.goal,14)||3,wks:n(s.wks,4e12)}};
const myStats=()=>{const I=myLvl();return {w:S.workouts.length,streak:weekStreak(),since:S.workouts.length?Math.min(...S.workouts.map(w=>w.start)):0,lvl:I.lvl,xp:Math.round(I.xp),...weekNow()}};
const weekNow=()=>{const ws=weekStart(Date.now());return {wk:Math.min(50,S.workouts.filter(w=>w.start>=ws).length),goal:Math.max(1,Math.min(14,+S.settings.weekGoal||3)),wks:ws}};
/* consentiment explícit abans de pujar res (RGPD: hi pot haver dades de salut) */
const CONSENT_V=1;
function consentSheet(){return new Promise(res=>{let done=false;
  const L=openSheet({title:'Abans d\'entrar',body:`<p class="small muted" style="margin:0 0 10px">En entrar amb Google, Ferro guardarà al teu compte el nom, la foto i les teves dades d'entrenament (entrenaments, rutines, mesures, pes i molèsties) per sincronitzar-les entre dispositius i, si ho tries, compartir-ne un resum amb els amics. No hi ha anuncis ni es venen dades. Pots exportar-ho o esborrar-ho tot quan vulguis.</p>
    <p class="small" style="margin:0 0 12px"><a href="privacitat.html" target="_blank" rel="noopener" style="color:var(--ac)">Llegeix la política de privadesa</a></p>
    <label class="row" style="gap:10px;align-items:flex-start;margin-bottom:10px"><input type="checkbox" data-c1 style="margin-top:3px"><span class="small">Accepto que es guardin aquestes dades, que poden incloure dades de salut, per fer servir aquestes funcions.</span></label>
    <label class="row" style="gap:10px;align-items:flex-start;margin-bottom:10px"><input type="checkbox" data-c2 style="margin-top:3px"><span class="small">Tinc 14 anys o més.</span></label>
    <label class="row" style="gap:10px;align-items:flex-start;margin-bottom:16px"><input type="checkbox" data-c3 style="margin-top:3px"><span class="small">${t('Opcional: comparteix un resum dels meus entrenaments amb els amics que afegeixi (mai les notes ni les molèsties). Ho pots canviar quan vulguis.')}</span></label>
    <div class="col"><button class="btn block pri" data-ok disabled>Continua amb Google</button><button class="btn block" data-close>Cancel·la</button></div>`,onClose:()=>{if(!done)res(false)}});
  const ok=L.body.querySelector('[data-ok]'),c1=L.body.querySelector('[data-c1]'),c2=L.body.querySelector('[data-c2]');
  const up=()=>{ok.disabled=!(c1.checked&&c2.checked)};c1.onchange=up;c2.onchange=up;
  ok.onclick=()=>{done=true;FB.shareChoice=L.body.querySelector('[data-c3]').checked;closeSheet(L);res(true)}})}
/* a l'APK, el compte de Google es tria amb la finestra nativa d'Android i el testimoni passa a Firebase */
async function apkGoogleCred(){const FA=window.Capacitor.Plugins.FirebaseAuthentication;if(!FA)throw new Error(t("A l'APK encara no es pot entrar amb Google: fes-ho des de la web"));
  const r=await FA.signInWithGoogle({skipNativeAuth:true});const tok=r&&r.credential&&r.credential.idToken;if(!tok)throw new Error('cancel·lat');return FB.m.GoogleAuthProvider.credential(tok)}
async function fbSignIn(){
  if(!FB_CONFIG){toast('Els amics encara no estan configurats');return}
  if((S.settings.consentV||0)<CONSENT_V){if(!await consentSheet())return;S.settings.consentV=CONSENT_V;S.settings.consentAt=Date.now();await saveSettings()}
  if(!await fbInit()){toast('Els amics encara no estan configurats');return}
  const m=FB.m,p=new m.GoogleAuthProvider();
  if(IS_APK){try{await m.signInWithCredential(FB.auth,await apkGoogleCred())}catch(e){toast(t('No s\'ha pogut entrar')+'. '+errMsg(e));return}}
  else if(IS_IOS&&FB_SELFAUTH){// a l'iPhone la finestra emergent no torna bé a l'app instal·lada: anem i tornem
    localStorage.setItem('ferro-auth-redir',String(Date.now()));await m.signInWithRedirect(FB.auth,p);return}
  else try{await m.signInWithPopup(FB.auth,p)}catch(e){const c=e.code||'';
    if(/popup-closed|cancelled-popup/.test(c))return;
    if(/popup-blocked/.test(c)){toast(t('El navegador ha bloquejat la finestra de Google. Torna a tocar «Entra amb Google».'));return}
    if(FB_SELFAUTH&&/operation-not-supported|web-storage/.test(c)){localStorage.setItem('ferro-auth-redir',String(Date.now()));await m.signInWithRedirect(FB.auth,p);return}
    toast(t('No s\'ha pogut entrar')+'. '+errMsg(c||e));return}
  FB.user=FB.auth.currentUser;await ensureProfile();await backfillFeed();render(true);if(typeof syncStart==='function')syncStart();toast('Hola, '+esc(FB.user.displayName||'')+' 👋');
}
async function fbSignOut(){if(!FB.ready)return;await FB.m.signOut(FB.auth);FB.user=null;FB.profile=null;localStorage.removeItem('ferro-fb');render(true)}
function genCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.random()*a.length|0];return s}
let _stT=null;
function saveStatsSoon(){clearTimeout(_stT);_stT=setTimeout(async()=>{if(!FB.user||!FB.profile)return;const st=myStats();const o=FB.profile.stats||{};
  const lc=liftsSync();
  if(!lc&&o.w===st.w&&o.streak===st.streak&&o.lvl===st.lvl&&o.wk===st.wk&&o.wks===st.wks&&o.goal===st.goal)return;const hit=st.wk>=st.goal&&!((o.wk||0)>=(o.goal||99)&&o.wks===st.wks);FB.profile.stats=st;try{await FB.m.setDoc(D('users',FB.user.uid),FB.profile);await dirSync();if(hit&&typeof ntSend==='function')ntSend('chal','')}catch(e){console.warn(e)}},3000)}
async function saveProfile(){await FB.m.setDoc(D('users',FB.user.uid),FB.profile);await dirSync()}
/* --- directori opcional per trobar gent pel nom (només qui ho activa) --- */
const normName=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function namePrefixes(name){const out=new Set();normName(name).split(' ').filter(Boolean).slice(0,5).forEach(w=>{for(let i=2;i<=Math.min(12,w.length);i++)out.add(w.slice(0,i))});return [...out].slice(0,40)}
async function dirSync(){if(!FB.user||!FB.profile)return;const ref=D('directory',FB.user.uid);
  try{if(FB.profile.findable){const P=FB.profile;await FB.m.setDoc(ref,{name:nm(P.name),p:namePrefixes(P.name),photo:okPhoto(P.photo),code:P.code,alias:P.alias||'',lvl:(P.stats&&P.stats.lvl)||1})}
    else await FB.m.deleteDoc(ref)}catch(e){console.warn(e)}}
async function searchPeople(q){const w=normName(q).split(' ').filter(x=>x.length>=2);if(!w.length)return [];const m=FB.m;
  const first=w[0].slice(0,12);const s=await m.getDocs(m.query(m.collection(FB.db,'directory'),m.where('p','array-contains',first),m.limit(20)));
  return s.docs.map(d=>({uid:d.id,...d.data()})).filter(r=>okId(r.uid)&&r.uid!==FB.user.uid&&w.every(x=>(r.p||[]).includes(x.slice(0,12))))}
/* àlies únic: el tria cadascú; aliases/{àlies} només es pot crear si no existeix */
const normAlias=s=>String(s||'').trim().replace(/^@/,'').toLowerCase();
const RESERVED_ALIAS=['admin','administrador','ferro','ferroapp','ferro_app','ferro.app','suport','support','soporte','ajuda','help','oficial','official','moderador','moderator','staff','team','equip','root','system','sistema'];
const okAlias=a=>/^[a-z0-9_.]{3,20}$/.test(a)&&!/^[.]|[.]$|[.]{2}/.test(a);
const freeAlias=a=>okAlias(a)&&!RESERVED_ALIAS.includes(a);
async function findAlias(q){const a=normAlias(q);if(!okAlias(a))return null;const d=await FB.m.getDoc(D('aliases',a));if(!d.exists())return null;const r=d.data();
  return okId(r.uid)&&r.uid!==FB.user.uid?{uid:r.uid,code:r.code,alias:a}:null}
async function setAlias(v){const a=normAlias(v),m=FB.m,me=FB.user.uid,old=FB.profile.alias||'';
  if(a===old)return true;
  if(a!==''&&!okAlias(a)){toast(t('L\'àlies ha de tenir de 3 a 20 caràcters: lletres, números, _ o .'));return false}
  if(a!==''&&!freeAlias(a)){toast(t('Aquest àlies està reservat. Prova\'n un altre.'));return false}
  let d=null;if(a){d=await m.getDoc(D('aliases',a));if(d.exists()&&d.data().uid!==me){toast(t('Aquest àlies ja està agafat. Prova\'n un altre.'));return false}}
  // un sol àlies per persona: el nou, el perfil i l'antic es canvien en el mateix lot
  const P={...FB.profile,alias:a};const b=m.writeBatch(FB.db);
  if(a&&!d.exists())b.set(D('aliases',a),{uid:me,code:FB.profile.code});
  b.set(D('users',me),P);if(old)b.delete(D('aliases',old));
  try{await b.commit()}catch(e){toast(t('Aquest àlies ja està agafat. Prova\'n un altre.'));return false}
  FB.profile=P;await dirSync().catch(()=>{});return true}
/* foto de perfil pròpia: quadrada, 160 px, JPEG (uns 10 KB) desada al perfil */
async function pickProfilePhoto(){const f=await pickFile('image/*');if(!f)return null;
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});
  const c=document.createElement('canvas');c.width=c.height=160;const s=Math.min(img.width,img.height);
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);URL.revokeObjectURL(img.src);
  for(const q of [.8,.7,.6,.5]){const d=c.toDataURL('image/jpeg',q);if(d.length<22000)return d}return null}
async function ensureProfile(){
  const m=FB.m,u=FB.user;const ref=D('users',u.uid);const snap=await m.getDoc(ref);
  let p=snap.exists()?snap.data():null;
  if(!p){let code;for(let i=0;i<5;i++){code=genCode();const c=await m.getDoc(D('codes',code));if(!c.exists())break}
    await m.setDoc(D('codes',code),{uid:u.uid});
    p={name:nm(S.settings.name||u.displayName||'Atleta'),photo:okPhoto(u.photoURL),code,share:FB.shareChoice===true,created:Date.now(),bio:'',stats:myStats()};await m.setDoc(ref,p)}
  FB.profile=p;saveStatsSoon();return p;
}
/* --- publicar entrenaments (sense notes ni molèsties) --- */
function feedDoc(w){
  const st=wkStats(w);
  const g=w.gps?{sport:String(w.gps.sport||'').slice(0,20),dist:+w.gps.dist||0}:{};
  return {...g,name:String(w.name||'Entrenament').slice(0,120),start:w.start,end:w.end||w.start,vol:st.vol,sets:st.sets,prs:workoutPRs(w).length,
    ex:w.exercises.slice(0,12).map(x=>{const e=exOf(x.exId);const ws=x.sets.filter(isWork);const best=ws.reduce((a,s)=>(!a||e1rm(s.w||0,s.r||0)>e1rm(a.w||0,a.r||0))?s:a,null);
      return {n:e.name,m:e.muscle,img:e.img||null,k:x.sets.length,b:best?fmtSet({...best,rpe:null},xType(x)):''}}),
    u:{name:nm(FB.profile.name),photo:okPhoto(FB.profile.photo),lvl:myLvl().lvl}};
}
async function publishWorkout(w){
  if(!FB.user||!FB.profile||!FB.profile.share)return;
  if(!okId(w.id))return;try{const ref=D('users',FB.user.uid,'workouts',w.id);if(w.priv){await FB.m.deleteDoc(ref).catch(()=>{});SOC.feed=SOC.feed.filter(f=>f.id!==w.id);SOC.at=0;return}await FB.m.setDoc(ref,feedDoc(w));SOC.at=0}catch(e){console.warn(e);fbQuotaHit(e)}saveStatsSoon();
}
async function backfillFeed(all){if(!FB.profile||!FB.profile.share)return;const L=S.workouts.filter(w=>!w.priv&&okId(w.id));
  if(!all){for(const w of L.slice(0,15))await publishWorkout(w);return}
  const m=FB.m;for(let i=0;i<L.length;i+=400){const b=m.writeBatch(FB.db);L.slice(i,i+400).forEach(w=>b.set(D('users',FB.user.uid,'workouts',w.id),feedDoc(w)));await b.commit()}
  S.settings.sharedAll=Date.now();await saveSettings()}
async function unpublishAll(){const m=FB.m;const s=await m.getDocs(m.collection(FB.db,'users',FB.user.uid,'workouts'));for(const d of s.docs)await m.deleteDoc(d.ref)}
/* --- còpia de seguretat al núvol (privada) --- */
let _cbT=null;
function cloudBackupSoon(){} // substituïda per la sincronització (sync.js)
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
  const to=c.data().uid;if(!okId(to)){toast('Codi no vàlid');return}const already=await m.getDoc(D('users',FB.user.uid,'friends',to));if(already.exists()){toast('Ja sou amics');return}
  // si l'altre ja m'havia enviat sol·licitud, l'accepto directament
  const back=await m.getDoc(D('requests',to+'_'+FB.user.uid)).catch(()=>null);
  if(back&&back.exists()){await acceptRequest(to);return}
  await m.setDoc(D('requests',FB.user.uid+'_'+to),{from:FB.user.uid,to,fromName:nm(FB.profile.name),fromPhoto:'',at:Date.now()});if(typeof ntSend==='function')ntSend('freq',to);
  toast('Sol·licitud enviada ✓');render(true);
}
async function acceptRequest(from){
  if(!okId(from))return;const m=FB.m,me=FB.user.uid;
  const b=m.writeBatch(FB.db);b.set(D('users',me,'friends',from),{since:Date.now()});b.set(D('users',from,'friends',me),{since:Date.now()});
  b.delete(D('requests',from+'_'+me));await b.commit();if(typeof ntSend==='function')ntSend('facc',from);toast('Ara sou amics 🤝');await loadSocial(true);render(true);
}
async function declineRequest(from){if(!okId(from))return;await FB.m.deleteDoc(D('requests',from+'_'+FB.user.uid));await loadSocial(true);render(true)}
async function removeFriend(fid){if(!okId(fid))return;const m=FB.m,me=FB.user.uid;await m.deleteDoc(D('users',me,'friends',fid));await m.deleteDoc(D('users',fid,'friends',me)).catch(()=>{});for(const r of [me+'_'+fid,fid+'_'+me])await m.deleteDoc(D('requests',r)).catch(()=>{});await loadSocial(true);render(true)}
/* --- bloquejar i denunciar --- */
async function blockUser(uid,name){if(!okId(uid)||uid===FB.user.uid)return;const m=FB.m,me=FB.user.uid;
  if(!await confirmSheet(t('Bloquejar')+' '+esc(nm(name))+'?',t('Deixareu de ser amics, no et podrà enviar sol·licituds ni comentar els teus entrenaments. No l\'avisarem.'),t('Bloqueja'),true))return false;
  try{const b=m.writeBatch(FB.db);b.set(D('users',me,'blocked',uid),{at:Date.now(),name:nm(name)});
    b.delete(D('users',me,'friends',uid));b.delete(D('users',uid,'friends',me));for(const r of [uid+'_'+me,me+'_'+uid]){const x=await m.getDoc(D('requests',r)).catch(()=>null);if(x&&x.exists())b.delete(D('requests',r))}
    await b.commit();toast(t('Bloquejat'));await loadSocial(true);render(true);return true}catch(e){toast(t('No s\'ha pogut bloquejar'));return false}}
async function unblockUser(uid){if(!okId(uid))return;try{await FB.m.deleteDoc(D('users',FB.user.uid,'blocked',uid));SOC.blocked=SOC.blocked.filter(b=>b.uid!==uid);toast(t('Desbloquejat'))}catch(e){toast(t('No s\'ha pogut desar'))}}
const REPORT_WHY=[['spam','Correu brossa o publicitat'],['abus','Assetjament o insults'],['fals','Es fa passar per una altra persona'],['inap','Contingut inadequat'],['menor','Sembla menor de 14 anys'],['altre','Una altra cosa']];
async function reportUser(uid,name,ctx){if(!okId(uid))return;const m=FB.m;
  const why=await menuSheet(t('Per què el denuncies?'),REPORT_WHY.map(([v,l])=>({label:t(l),v})));if(!why)return;
  const note=why==='altre'?await promptSheet(t('Explica-ho breument'),'',''):'';if(note==null)return;
  try{await m.setDoc(m.doc(m.collection(FB.db,'reports')),{by:FB.user.uid,about:uid,why,note:String(note||'').slice(0,300),ctx:String(ctx||'').slice(0,200),at:Date.now()});
    toast(t('Gràcies. Ho revisarem.'));if(await confirmSheet(t('Vols bloquejar-lo també?'),'',t('Bloqueja'),true))blockUser(uid,name)}catch(e){toast(t('No s\'ha pogut enviar'))}}
const SOC={friends:[],requests:[],sent:[],feed:[],blocked:[],at:0,loading:false};
/* Per gastar poques lectures del pla gratuït: els perfils i el mur es guarden al dispositiu,
   i només es demanen els entrenaments nous de cada amic. «Actualitza» ho torna a llegir tot. */
const socCacheKey=()=>'ferro-soc-'+FB.user.uid;
function socCacheLoad(){try{const c=JSON.parse(localStorage.getItem(socCacheKey())||'null');return c&&c.v===1?c:null}catch(e){return null}}
function socCacheSave(c){try{localStorage.setItem(socCacheKey(),JSON.stringify(c))}catch(e){}}
function fbQuotaHit(e){if(!e||e.code!=='resource-exhausted')return false;localStorage.setItem('ferro-quota',String(Date.now()));
  toast(t('El núvol de Ferro ha arribat al límit gratuït d\'avui. Les teves dades estan segures al mòbil i es tornarà a provar més tard.'));return true}
const fbQuotaWait=()=>Date.now()-(+localStorage.getItem('ferro-quota')||0)<3*3600e3;
async function loadSocial(force){
  if(!FB.user||SOC.loading)return;if(!force&&Date.now()-SOC.at<5*60000)return;
  if(!force&&fbQuotaWait()){const c=socCacheLoad();if(c&&!SOC.at){SOC.friends=c.friends;SOC.feed=c.feed;SOC.at=Date.now()}return}
  SOC.loading=true;
  if(!SOC.at&&!SOC.friends.length){const c0=socCacheLoad();if(c0&&c0.friends&&c0.friends.length){SOC.friends=c0.friends;SOC.feed=c0.feed||[];try{render(true)}catch(e){}}}
  try{const m=FB.m,me=FB.user.uid;const now=Date.now(),since=now-45*DAY;
    let c=force?null:socCacheLoad();if(!c)c={v:1,prof:{},feed:[],last:{}};
    const fr=await m.getDocs(m.collection(FB.db,'users',me,'friends'));const ids=fr.docs.map(d=>d.id).filter(okId);
    SOC.friends=await Promise.all(ids.map(async id=>{const p=c.prof[id];
      if(p&&now-p.at<6*3600e3)return {uid:id,...p.d};
      const u=await m.getDoc(D('users',id));const d=u.exists()?u.data():{name:'?'};d.stats=cleanStats(d.stats);c.prof[id]={d,at:now};return {uid:id,...d}}));
    Object.keys(c.prof).forEach(id=>{if(!ids.includes(id))delete c.prof[id]});
    const bl=await m.getDocs(m.collection(FB.db,'users',me,'blocked'));SOC.blocked=bl.docs.map(d=>({uid:d.id,name:nm(d.data().name)})).filter(b=>okId(b.uid));const isBl=new Set(SOC.blocked.map(b=>b.uid));
    const rq=await m.getDocs(m.query(m.collection(FB.db,'requests'),m.where('to','==',me)));SOC.requests=rq.docs.map(d=>d.data()).filter(r=>okId(r.from)&&!isBl.has(r.from));
    const sn=await m.getDocs(m.query(m.collection(FB.db,'requests'),m.where('from','==',me)));SOC.sent=sn.docs.map(d=>d.data());
    const keep=new Set([me,...ids]);let feed=c.feed.filter(f=>keep.has(f.uid)&&f.start>=since);
    for(const uid of [me,...ids]){try{const from=Math.max(since,(c.last[uid]||0)+1);
      const q=m.query(m.collection(FB.db,'users',uid,'workouts'),m.where('start','>=',from),m.orderBy('start','desc'),m.limit(15));
      const s=await m.getDocs(q);s.docs.forEach(d=>{if(!okId(d.id))return;feed=feed.filter(f=>!(f.uid===uid&&f.id===d.id));feed.push({...d.data(),id:d.id,uid})});
      const mx=Math.max(0,...feed.filter(f=>f.uid===uid).map(f=>+f.start||0));if(mx)c.last[uid]=mx}catch(e){if(fbQuotaHit(e))break}}
    SOC.feed=feed.sort((a,b)=>b.start-a.start).slice(0,200);SOC.at=Date.now();
    c.feed=SOC.feed;c.friends=SOC.friends;socCacheSave(c);
  }catch(e){console.warn(e);if(!fbQuotaHit(e))toast('No s\'han pogut carregar els amics')}
  SOC.loading=false;
}
async function likeWorkout(uid,wid,btn){
  if(!okId(uid)||!okId(wid))return;if(myComLocal().some(x=>x[0]===uid&&x[1]===wid&&x[2]==='like')){btn.disabled=true;return}const m=FB.m;const ref=D('users',uid,'workouts',wid,'likes',FB.user.uid);
  try{await m.setDoc(ref,{at:Date.now(),name:nm(FB.profile.name)});rememberComment(uid,wid,'like');if(typeof ntSend==='function')ntSend('like',uid,{wid});btn.innerHTML=`👊 ${esc(t('Xocada!'))}`;btn.classList.add('bumped');btn.disabled=true}catch(e){toast('No s\'ha pogut enviar')}
}
const sentNames=()=>{try{return JSON.parse(localStorage.getItem('ferro-sentn')||'{}')}catch(e){return {}}};
function rememberSent(uid,name){if(!okId(uid)||!name)return;const m=sentNames();m[uid]=nm(name);const k=Object.keys(m);if(k.length>50)delete m[k[0]];localStorage.setItem('ferro-sentn',JSON.stringify(m))}
function friendsView(tab){
  const head=`<div class="vhead">${tab?'':backBtn()}<h1 class="grow">${tab?'Social':'Amics'}</h1>${FB.user?`<button class="ibtn" data-a="friendsMenu">${ic('dots')}</button>`:''}</div>`;
  if(!FB_CONFIG)return head+`<div class="card empty"><div class="big">🤝</div><b>Aviat!</b><p class="small">Els amics s'activaran quan connectem el projecte de Firebase.</p></div>`;
  // ja has entrat abans: mentre es comprova la sessió, no ensenyem «Entra amb Google»
  if(!FB.user&&!FB.ready&&localStorage.getItem('ferro-fb')){fbInit().then(()=>{if(S.ui.tab==='social'||(S.ui.stack||[]).some(v=>v.v==='friends'))render(true)}).catch(()=>{});return head+`<div class="card empty small">${t('Carregant…')}</div>`}
  if(!FB.user)return head+`<div class="card center" style="padding:24px 18px"><div style="font-size:48px">🤝</div><h2 style="margin:6px 0">Entrena amb els amics</h2>
    <p class="muted small">Afegeix amics amb un codi i mireu-vos els entrenaments i els rècords. Els amics no veuen mai les teves notes ni les molèsties.</p>
    <p class="muted small">A més, les teves dades se sincronitzen entre tots els teus dispositius. <a href="#" data-a="privacy" style="color:var(--ac)">Com es tracten les dades</a></p>
    <button class="btn pri block" data-a="fbSignIn">Entra amb Google</button></div>`;
  const P=FB.profile||{};const co=typeof coachOn==='function'&&coachOn();const sub=S.ui.socTab==='friends'?'friends':S.ui.socTab==='coach'&&co?'coach':'feed';const nReq=SOC.requests.length;
  const seg=`<div class="seg" style="margin-bottom:12px"><button data-a="socTab" data-t="feed" class="${sub==='feed'?'on':''}">${t('Activitat')}</button><button data-a="socTab" data-t="friends" class="${sub==='friends'?'on':''}">${t('Amics')}${SOC.at||SOC.friends.length?` (${SOC.friends.length})`:''}${nReq?` <span class="nbadge">${nReq}</span>`:''}</button>${co?`<button data-a="socTab" data-t="coach" class="${sub==='coach'?'on':''}">${t('Alumnes')}</button>`:''}</div>`;
  const reqs=nReq?`<div class="sec"><h2>${t('Sol·licituds')}</h2></div><div class="card list">${SOC.requests.map(r=>`<div class="li">${uAvatar('',1)}<b class="grow">${esc(nm(r.fromName))}</b><button class="ibtn" data-a="reqMenu" data-id="${r.from}" aria-label="${t('Més opcions')}">${ic('dots')}</button><button class="btn sm" data-a="declineReq" data-id="${r.from}">No</button><button class="btn sm pri" data-a="acceptReq" data-id="${r.from}">Accepta</button></div>`).join('')}</div>`:'';
  if(sub==='coach')return head+seg+coachView();
  if(sub==='feed')return head+seg+(nReq?`<button class="card row" data-a="socTab" data-t="friends" style="width:100%;text-align:left;gap:10px;border:1px solid var(--ac)"><span style="font-size:22px">🤝</span><b class="grow">${nReq===1?t('Tens 1 sol·licitud d\'amistat'):t('Tens')+' '+nReq+' '+t('sol·licituds d\'amistat')}</b>${ic('right','dim')}</button>`:'')+`
  ${weekChallenge()}
  ${liftRankCard()}
  <div class="sec"><h2>Activitat</h2><button data-a="refreshSocial">Actualitza</button></div>
  ${!SOC.at&&!SOC.feed.length?'<div class="empty">Carregant…</div>':SOC.feed.length?SOC.feed.map(feedCard).join(''):`<div class="card empty small">${SOC.friends.length?'Els teus amics encara no han entrenat aquests dies.':`${t('Encara no tens amics.')} <a href="#" data-a="socTab" data-t="friends" style="color:var(--ac)">${t('Afegeix-ne')}</a>`}</div>`}`;
  const names=sentNames();const wait=!SOC.at&&!SOC.friends.length;
  return head+seg+`<div class="card row"><button class="ibtn" data-a="myProfile" style="padding:0;width:auto;height:auto" aria-label="Perfil">${uAvatar(P.photo)}</button><div class="grow"><b>${esc(P.name||'')}</b><div class="small muted">El teu codi d'amic</div><div class="fcode">${esc(P.code||'')}</div>${P.alias?`<div class="small muted">@${esc(P.alias)}</div>`:''}</div>
    <button class="btn sm" data-a="shareCode">${ic('share')}</button></div>
  ${!P.findable&&!localStorage.getItem('ferro-fd-ask')?`<div class="card" style="border:1px solid var(--ac)"><b>${t('Vols que els amics et trobin pel nom?')}</b><p class="small muted" style="margin:4px 0 10px">${t('Ara només et poden afegir amb el teu codi o el teu @àlies.')}</p><div class="row" style="gap:8px"><button class="btn sm pri" data-a="findMe" data-v="1">${t('Sí, que em trobin')}</button><button class="btn sm" data-a="findMe" data-v="0">${t('Ara no')}</button></div></div>`:''}
  ${reqs}
  ${typeof myCoachCard==='function'?myCoachCard():''}
  <div class="sec"><h2>${t('Afegeix amics')}</h2></div>
  <div class="row" style="margin-bottom:10px"><input class="inp grow" id="fcode" placeholder="Codi d'un amic (ex: K7P2QX)" maxlength="8" style="text-transform:uppercase" value="${esc(S.ui.pendingCode||'')}"><button class="btn pri" data-a="addFriend">Afegeix</button></div>
  <div class="row" style="margin-bottom:6px"><input class="inp grow" id="fsearch" placeholder="Busca per nom, cognom o @àlies" autocomplete="off"><button class="btn" data-a="searchPeople">${ic('search')}</button></div>
  <div id="fsres"></div>
  ${SOC.sent.length?`<div class="sec"><h2>${t('Esperant resposta')}</h2></div><div class="card list">${SOC.sent.map(r=>`<div class="li">${uAvatar('',1)}<b class="grow">${esc(names[r.to]||t('Sol·licitud enviada'))}</b><button class="btn sm" data-a="cancelReq" data-id="${r.to}">${t('Cancel·la')}</button></div>`).join('')}</div>`:''}
  <div class="sec"><h2>${t('Els teus amics')}${wait?'':` (${SOC.friends.length})`}</h2>${SOC.blocked.length?`<button data-a="blockedList">${t('Bloquejats')} (${SOC.blocked.length})</button>`:''}</div>
  ${SOC.friends.length?`<div class="card list">${SOC.friends.map(f=>`<div class="li"><button class="row grow" data-a="profile" data-id="${f.uid}" style="background:none;border:0;color:inherit;padding:0;text-align:left;gap:10px">${uAvatar(f.photo,1)}<span class="grow"><b>${esc(nm(f.name))} ${f.stats&&f.stats.lvl?lvlBadge(f.stats.lvl,1):''}</b>${f.stats&&f.stats.w?`<div class="small muted">${f.stats.w} ${t('entrenaments')}${f.stats.streak?` · 🔥 ${f.stats.streak}`:''}</div>`:''}</span></button><button class="ibtn" data-a="friendMenu" data-id="${f.uid}" aria-label="${t('Opcions de l\'amic')}">${ic('dots')}</button></div>`).join('')}</div>`:wait?`<div class="empty small">${t('Carregant…')}</div>`:`<div class="card empty small">${t('Encara no tens amics. Comparteix el teu codi o busca\'ls pel nom.')}</div>`}`;
}
/* Repte de la setmana entre amics: % del propi objectiu setmanal (així pot guanyar qualsevol nivell) */
function weekChallenge(){if(!SOC.friends.length)return '';const ws=weekStart(Date.now());
  const me={uid:FB.user.uid,name:t('Tu'),photo:FB.profile&&FB.profile.photo,...weekNow()};
  const rows=[me,...SOC.friends.map(f=>{const s=cleanStats(f.stats);return {uid:f.uid,name:nm(f.name),photo:f.photo,wk:s.wks===ws?s.wk:0,goal:s.goal}})]
    .map(r=>({...r,p:Math.min(1,r.wk/r.goal)})).sort((a,b)=>b.p-a.p||b.wk-a.wk).slice(0,10);
  return `<div class="sec"><h2>${t('Repte de la setmana')}</h2><span class="small muted">${t('% del propi objectiu')}</span></div><div class="card list">${rows.map((r,i)=>`<div class="li">${uAvatar(r.photo,1)}<div class="grow" style="min-width:0"><div class="row between"><b class="ell">${esc(r.name)}</b><span class="small ${r.p>=1?'':'muted'}">${r.p>=1?'✓ ':''}${r.wk}/${r.goal}</span></div><div class="wbar" style="margin-top:4px"><i style="width:${Math.round(r.p*100)}%"></i></div></div></div>`).join('')}</div>
  <p class="tiny dim" style="margin:-4px 0 10px">${t('Els números dels amics s\'actualitzen quan obren l\'app.')}</p>`}
VIEWS.friends=()=>friendsView(false);VIEWS.social=()=>friendsView(true);
AFTER.friends=async()=>{if(!FB.user)return;const was=SOC.at;await loadSocial();if(SOC.at!==was)render(true)};AFTER.social=async()=>{if(FB_CONFIG&&!FB.ready){try{await fbInit()}catch(e){}if(S.ui.tab==='social'&&!S.ui.stack.length)render(true);return}return AFTER.friends()};
function feedCard(f){
  const d=(f.end-f.start)/1000;
  return `<div class="card"><div class="row" style="margin-bottom:8px"><button class="row grow" data-a="profile" data-id="${f.uid}" style="background:none;border:0;color:inherit;padding:0;text-align:left">${uAvatar(f.u&&f.u.photo,1)}<div class="grow"><b>${esc(f.uid===FB.user.uid?'Tu':nm(f.u&&f.u.name))}</b>${f.u&&f.u.lvl?' '+lvlBadge(f.u.lvl,1):''}<div class="small muted">${relDay(f.start)} · ${fTime(f.start)}</div></div></button>${f.prs?`<span class="pill gold">${ic('trophy')} ${esc(f.prs)}</span>`:''}</div>
  <div class="tap" data-a="feedOpen" data-u="${esc(f.uid)}" data-w="${esc(f.id)}" role="button"><h3>${esc(f.name)}</h3><div class="row small" style="gap:14px;margin:6px 0 8px"><span>${ic('clock','dim')} ${fDurLong(d)}</span>${+f.vol?`<span>${ic('dumb','dim')} ${fVol(+f.vol)}</span>`:''}${+f.sets?`<span class="muted">${esc(f.sets)} sèries</span>`:''}${f.dist?`<span>${fKm(+f.dist||0)}</span>`:''}</div>
  ${(f.ex||[]).slice(0,3).map(x=>`<div class="row small" style="gap:8px;margin:3px 0"><span class="dim" style="width:24px">${esc(x.k)}×</span><span class="grow ell">${esc(x.n)}</span><span class="muted">${esc(x.b)}</span></div>`).join('')}${(f.ex||[]).length>3?`<div class="tiny dim" style="margin-top:2px">+${(f.ex||[]).length-3} ${t('exercicis més')}</div>`:''}</div>
  <div class="row" style="margin-top:8px;gap:6px">${f.uid!==FB.user.uid?`${myComLocal().some(x=>x[0]===f.uid&&x[1]===f.id&&x[2]==='like')?`<button class="btn sm fistb" disabled style="color:var(--ac)">👊 ${t('Xocada!')}</button>`:`<button class="btn sm fistb" data-a="likeW" data-u="${esc(f.uid)}" data-w="${esc(f.id)}" aria-label="${t('Xoca-la')}">👊 ${t('Xoca-la')}</button>`}`:''}<button class="btn sm grow" data-a="comments" data-u="${esc(f.uid)}" data-w="${esc(f.id)}">💬 ${t('Ànims i comentaris')}</button></div></div>`;
}
/* --- comentaris --- */
function commentsSheet(uid,wid){
  if(!FB.user||!okId(uid)||!okId(wid))return;const m=FB.m,me=FB.user.uid,mine=uid===me;
  const L=openSheet({title:'Comentaris',body:'<div class="empty small">Carregant…</div>'});
  const col=s=>m.collection(FB.db,'users',uid,'workouts',wid,s);
  const load=async()=>{let likes=[],coms=[];
    try{const [ls,cs]=await Promise.all([m.getDocs(col('likes')),m.getDocs(m.query(col('comments'),m.orderBy('at','asc'),m.limit(100)))]);
      likes=ls.docs.map(d=>d.data());coms=cs.docs.map(d=>({...d.data(),id:d.id}))}
    catch(e){L.body.innerHTML='<div class="empty small">No s\'han pogut carregar</div>';return}
    L.body.innerHTML=`${likes.length?`<p class="small muted" style="margin-top:0">👊 ${likes.map(l=>esc(nm(l.name))).join(', ')}</p>`:''}
      <div class="list">${coms.length?coms.map(c=>{const who=c.by===me?FB.profile:SOC.friends.find(f=>f.uid===c.by)||{name:c.name,photo:''};return `<div class="li" style="align-items:flex-start">${uAvatar(who.photo,1)}<div class="grow"><b class="small">${esc(nm(who.name))}</b> <span class="small dim">${relDay(+c.at||0)}</span><div style="white-space:pre-wrap;word-break:break-word">${esc(String(c.text||'').slice(0,300))}</div></div>${(mine||c.by===me)&&okId(c.id)?`<button class="ibtn" data-del="${c.id}" aria-label="Esborra">${ic('x')}</button>`:''}${c.by!==me&&okId(c.by)&&okId(c.id)?`<button class="ibtn" data-rep="${c.by}" data-cid="${c.id}" aria-label="${t('Denuncia')}">⚑</button>`:''}</div>`}).join(''):'<div class="empty small">Encara no hi ha comentaris</div>'}</div>
      <div class="row" style="margin-top:12px"><input class="inp grow" id="cmt" maxlength="300" placeholder="Escriu un comentari…" autocomplete="off"><button class="btn pri" data-send>Envia</button></div><p class="tiny dim" style="margin:6px 0 0">${t('Sigues amable: ànims i consells, res d\'insults ni comentaris sobre el cos de ningú.')}</p>`;
    const i=L.body.querySelector('#cmt');
    const send=async()=>{const t=i.value.trim().slice(0,300);if(!t)return;i.disabled=true;
      try{const ref=m.doc(col('comments'));await m.setDoc(ref,{by:me,name:nm(FB.profile.name),photo:okPhoto(FB.profile.photo),text:t,at:Date.now()});if(!mine){rememberComment(uid,wid,ref.id);if(typeof ntSend==='function')ntSend('comment',uid,{wid,cid:ref.id})}await load()}
      catch(e){toast('No s\'ha pogut enviar');i.disabled=false}};
    L.body.querySelector('[data-send]').onclick=send;i.onkeydown=e=>{if(e.key==='Enter')send()};
    L.body.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!await confirmSheet('Esborrar el comentari?','','Esborra',true))return;
      try{await m.deleteDoc(D('users',uid,'workouts',wid,'comments',b.dataset.del));await load()}catch(e){toast('No s\'ha pogut esborrar')}});
    L.body.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>{const c=coms.find(x=>x.id===b.dataset.cid);reportUser(b.dataset.rep,(SOC.friends.find(f=>f.uid===b.dataset.rep)||c||{}).name,'comentari: '+String(c&&c.text||'').slice(0,180))});
  };
  load();
}
/* comentaris i ànims que deixo als altres: es recorden (al núvol privat) per esborrar-los si esborro el compte */
const myComKey=()=>'ferro-mycom-'+FB.user.uid;
function myComLocal(){try{return JSON.parse(localStorage.getItem(myComKey())||'[]').filter(x=>Array.isArray(x)&&x.length===3&&x.every(okId))}catch(e){return []}}
async function rememberComment(uid,wid,cid){const L=myComLocal();L.push([uid,wid,cid]);const keep=L.slice(-400);localStorage.setItem(myComKey(),JSON.stringify(keep));
  try{await FB.m.setDoc(D('users',FB.user.uid,'private','mycom'),{l:keep.map(x=>x.join('/'))})}catch(e){}}
/* --- perfils (només els veuen els amics) --- */
function profileSheet(uid){
  if(!FB.user||!okId(uid))return;const mine=uid===FB.user.uid;
  const P=mine?FB.profile:SOC.friends.find(f=>f.uid===uid);if(!P)return;
  const st=mine?myStats():cleanStats(P.stats);const ws=SOC.feed.filter(f=>f.uid===uid).slice(0,10);const I=lvlInfo(+st.xp||0);
  const box=(v,l)=>`<div class="card center" style="flex:1;margin:0;padding:10px 4px"><b style="font-size:20px">${v}</b><div class="small muted">${l}</div></div>`;
  const L=openSheet({title:mine?'El meu perfil':esc(nm(P.name)),full:true,body:`<div class="center" style="margin-bottom:12px"><div style="position:relative;display:inline-block">${uAvatar(P.photo,0,'width:96px;height:96px')}<span style="position:absolute;right:-4px;bottom:-2px">${lvlBadge(st.lvl||1)}</span></div>
    ${mine?`<div><button class="btn sm" data-pp style="margin-top:8px">${ic('edit')} ${t('Canvia la foto')}</button></div>`:''}
    <h2 style="margin:8px 0 2px">${esc(nm(P.name))}</h2>${P.alias&&okAlias(P.alias)?`<div class="small muted">@${esc(P.alias)}</div>`:''}<div class="small" style="color:var(--ac);font-weight:700">${t('Nivell')} ${st.lvl||1} · ${t(I.title)}</div>
    ${P.bio?`<p class="muted" style="margin:6px 0;white-space:pre-wrap;word-break:break-word">${esc(String(P.bio).slice(0,160))}</p>`:mine?'<p class="small dim">Encara no tens cap presentació</p>':''}</div>
    ${mine?xpCard():''}
    <div class="row" style="gap:8px;margin:12px 0">${box(+st.w||0,'entrenaments')}${box(+st.streak||0,'setmanes seguides')}${box(st.since?new Date(+st.since).getFullYear():'–','des de')}</div>
    ${mine?`<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn grow" data-a="editProfile" data-f="name">Canvia el nom</button><button class="btn grow" data-a="editProfile" data-f="bio">Presentació</button></div>
      <button class="btn" style="width:100%;margin-bottom:12px" data-a="editAlias">@ ${P.alias?t('Canvia l\'àlies'):t('Tria un àlies')}</button>
      <div class="card row" style="margin-bottom:8px;gap:12px;align-items:center"><div class="grow"><b>${t('Deixa que em trobin pel nom')}</b><div class="small muted">${t('Qualsevol usuari de Ferro podrà trobar el teu nom, foto i nivell per enviar-te una sol·licitud. Els entrenaments continuen sent només per als amics.')}</div></div><label class="switch"><input type="checkbox" data-fd ${P.findable?'checked':''}><span></span></label></div>
      <p class="small muted">Només els teus amics veuen el teu perfil.</p>`:''}
    <div class="sec"><h2>${t('Entrenaments')}</h2></div><div id="pfw">${ws.length?ws.map(feedCard).join(''):''}</div><div id="pfmore"><div class="small muted center">${t('Carregant…')}</div></div>`});
  const box2=L.body.querySelector('#pfw'),more=L.body.querySelector('#pfmore');let last=Infinity,got=[];
  const page=async()=>{more.innerHTML=`<div class="small muted center">${t('Carregant…')}</div>`;
    try{const m=FB.m;const s=await m.getDocs(m.query(m.collection(FB.db,'users',uid,'workouts'),m.where('start','<',last===Infinity?4e12:last),m.orderBy('start','desc'),m.limit(20)));
      const L2=s.docs.filter(d=>okId(d.id)).map(d=>({...d.data(),id:d.id,uid}));if(last===Infinity)got=[];got=got.concat(L2);if(L2.length)last=Math.min(...L2.map(x=>+x.start||0));
      box2.innerHTML=got.length?got.map(feedCard).join(''):`<div class="card empty small">${mine?t('No comparteixes cap entrenament amb els amics.'):t('Encara no ha compartit cap entrenament.')}</div>`;
      more.innerHTML=L2.length===20?`<button class="btn block" data-pm>${t('Carrega\'n més')}</button>`:(got.length?`<p class="tiny dim center">${got.length} ${t('entrenaments compartits')}</p>`:'');
      const b=more.querySelector('[data-pm]');if(b)b.onclick=page}catch(e){more.innerHTML=`<div class="small muted center">${t('No s\'han pogut carregar')}</div>`}};
  page();
  if(mine){
    const pp=L.body.querySelector('[data-pp]');pp.onclick=async()=>{try{const d=await pickProfilePhoto();if(!d){toast(t('No s\'ha pogut fer servir aquesta imatge'));return}
      FB.profile.photo=d;await saveProfile();toast('Desat ✓');closeSheet(L);profileSheet(uid);render(true)}catch(e){toast('No s\'ha pogut desar')}};
    const fd=L.body.querySelector('[data-fd]');fd.onchange=async()=>{FB.profile.findable=fd.checked;try{await saveProfile();toast(fd.checked?t('Ara et poden trobar pel nom'):t('Ja no et poden trobar pel nom'))}catch(e){toast('No s\'ha pogut desar')}}}
}
/* --- esborrar el compte i totes les dades del núvol --- */
async function deleteAccount(){
  if(!FB.user)return;
  if(!await confirmSheet('Esborrar el compte?','S\'esborraran del núvol el teu perfil, els entrenaments compartits (amb els ànims i comentaris), els comentaris i ànims que has deixat als altres, les amistats, les sol·licituds i la còpia de seguretat. Les dades del mòbil es queden. No es pot desfer.','Esborra-ho tot',true))return;
  const m=FB.m,me=FB.user.uid;
  try{if(IS_APK)await m.reauthenticateWithCredential(FB.user,await apkGoogleCred());else await m.reauthenticateWithPopup(FB.user,new m.GoogleAuthProvider())}catch(e){toast('Cal tornar a confirmar amb Google per esborrar el compte');return}
  toast('Esborrant…');
  try{const all=async(...p)=>(await m.getDocs(m.collection(FB.db,...p))).docs;
    if(typeof coachWipe==='function')await coachWipe();
    for(const w of await all('users',me,'workouts')){for(const c of ['likes','comments'])for(const d of await all('users',me,'workouts',w.id,c))await m.deleteDoc(d.ref);await m.deleteDoc(w.ref)}
    for(const f of await all('users',me,'friends')){await m.deleteDoc(D('users',f.id,'friends',me)).catch(()=>{});await m.deleteDoc(f.ref)}
    for(const k of ['from','to']){const q=await m.getDocs(m.query(m.collection(FB.db,'requests'),m.where(k,'==',me)));for(const d of q.docs)await m.deleteDoc(d.ref)}
    let mine=myComLocal();try{const pc=await m.getDoc(D('users',me,'private','mycom'));if(pc.exists())mine=mine.concat((pc.data().l||[]).map(s=>String(s).split('/')).filter(x=>x.length===3&&x.every(okId)))}catch(e){}
    for(const [u,w,c] of mine)await m.deleteDoc(c==='like'?D('users',u,'workouts',w,'likes',me):D('users',u,'workouts',w,'comments',c)).catch(()=>{});
    localStorage.removeItem(myComKey());
    if(typeof syncDeleteCloud==='function')await syncDeleteCloud();
    for(const d of await all('users',me,'private'))await m.deleteDoc(d.ref);
    await m.deleteDoc(D('notif',me)).catch(()=>{});localStorage.removeItem('ferro-nt-tok');localStorage.removeItem('ferro-nt-at');
    await m.deleteDoc(D('directory',me)).catch(()=>{});if(FB.profile&&FB.profile.code)await m.deleteDoc(D('codes',FB.profile.code)).catch(()=>{});if(FB.profile&&FB.profile.alias)await m.deleteDoc(D('aliases',FB.profile.alias)).catch(()=>{});
    await m.deleteDoc(D('users',me));await m.deleteUser(FB.user);
  }catch(e){toast(t('No s\'ha pogut acabar')+'. '+errMsg(e));return}
  FB.user=null;FB.profile=null;localStorage.removeItem('ferro-fb');S.settings.cloudBk=false;S.settings.lastCloud=0;await saveSettings();
  SOC.friends=[];SOC.feed=[];SOC.requests=[];SOC.sent=[];render(true);toast('Compte esborrat ✓');
}
async function toggleCloudBk(){
  if(!S.settings.cloudBk){
    if(!await confirmSheet('Activar la còpia al núvol?','Es desarà una còpia de totes les teves dades (també notes, molèsties i mesures; les fotos no) al teu compte de Ferro a Firebase. Les regles fan que només tu la puguis llegir des de l\'app, però l\'administrador del projecte Firebase hi podria accedir tècnicament. Es pot desactivar i esborrar quan vulguis.','Activa'))return;
    S.settings.cloudBk=true;await saveSettings();toast('Desant al núvol…');if(await cloudBackup())toast('Còpia al núvol feta ✓');
  }else{
    S.settings.cloudBk=false;await saveSettings();
    if(await confirmSheet('Esborrar la còpia del núvol?','La còpia automàtica queda desactivada. Vols esborrar també la que ja hi ha?','Esborra-la',true)){
      try{const m=FB.m;const s=await m.getDocs(m.collection(FB.db,'users',FB.user.uid,'private'));for(const d of s.docs)await m.deleteDoc(d.ref);S.settings.lastCloud=0;await saveSettings();toast('Còpia del núvol esborrada')}catch(e){toast('No s\'ha pogut esborrar')}
    }else toast('Còpia automàtica desactivada');
  }
}
function privacySheet(){
  const B=(t,x)=>`<h3 style="margin:14px 0 4px">${t}</h3><p class="small muted" style="margin:0">${x}</p>`;
  openSheet({title:'Privadesa',full:true,body:
    B('📱 Al teu mòbil','Si no entres amb Google, tot es guarda només al teu mòbil. Ferro no té anuncis, ni analítiques, ni cap servidor propi.')+
    B('🔄 Sincronització entre dispositius','Si entres amb Google, els entrenaments, rutines, exercicis, mesures i la configuració es guarden al teu compte perquè els tinguis a tots els dispositius. Només tu els pots llegir des de l\'app, però l\'administrador del projecte Firebase hi podria accedir tècnicament. També s\'hi guarda una còpia reduïda de les fotos de progrés i les notes de veu (es pot desactivar a part). Es pot desactivar al menú de Social.')+
    B('🤝 Amics (opcional)','Els teus amics veuen el teu nom, la foto, el nivell, la presentació i uns números (entrenaments i setmanes seguides). Si comparteixes els entrenaments, en veuen un resum: nom, durada, volum, sèries, exercicis i la millor sèrie. Mai les notes, les molèsties, les mesures ni les fotos de progrés.')+
    B('🔎 Et poden trobar?','Només amb el teu codi d\'amic o el teu @àlies, si en tries un. Pel nom, només si actives «Deixa que em trobin pel nom»: llavors qualsevol usuari veu el teu nom, foto i nivell per enviar-te una sol·licitud.')+
    B('💬 Comentaris i ànims','Els veuen el propietari de l\'entrenament i els seus amics. Pots esborrar els teus comentaris, i els que et deixin a tu.')+
    B('🚫 Bloquejar i denunciar','Pots bloquejar qualsevol persona: deixeu de ser amics i no et pot tornar a enviar sol·licituds ni comentar. Les denúncies les revisa el responsable de Ferro, i només hi consta qui denuncia, a qui i el motiu.')+
    B('🔗 Enllaços de rutines','La rutina va dins del mateix enllaç; no passa per cap servidor. Les notes només hi van si ho tries.')+
    B('🗺️ Mapes i Strava','Per veure el mapa, OpenStreetMap rep quina zona mires. La clau d\'Strava només es guarda al teu mòbil i no entra a les còpies.')+
    B('🌐 La web','La pàgina és a GitHub Pages, que com qualsevol web veu l\'adreça IP de qui l\'obre.')+
    B('📦 Els teus drets','Pots exportar totes les teves dades en un fitxer, corregir-les a l\'app o esborrar el compte i tot el que hi ha al núvol des d\'aquí mateix.')+
    `<button class="btn block" style="margin-top:16px" data-a="exportJSON">${ic('download')} Exporta totes les meves dades</button><a class="btn block" style="margin-top:16px" href="privacitat.html" target="_blank" rel="noopener">Política de privadesa completa</a>`+
    (FB.user?`<button class="btn bad block" style="margin-top:20px" data-a="deleteAccount">Esborra el meu compte d'amics</button>`:'')});
}
Object.assign(ACT,{
  friends:()=>{goTab('social');if(FB_CONFIG&&!FB.ready)fbInit().then(()=>render(true))},
  fbSignIn:()=>fbSignIn(),
  addFriend:()=>{const v=$('#fcode').value;S.ui.pendingCode='';addFriendByCode(v)},
  acceptReq:el=>acceptRequest(el.dataset.id),
  declineReq:el=>declineRequest(el.dataset.id),
  refreshSocial:async()=>{await loadSocial(true);render(true)},
  likeW:el=>likeWorkout(el.dataset.u,el.dataset.w,el),
  comments:el=>commentsSheet(el.dataset.u,el.dataset.w),
  // tocar un entrenament: el teu s'obre sencer; el d'un amic obre els ànims i comentaris
  feedOpen:el=>{const u=el.dataset.u,id=el.dataset.w;if(FB.user&&u===FB.user.uid&&S.workouts.some(w=>w.id===id)){while(topSheet())closeSheet();pushView({v:'workout',id})}else commentsSheet(u,id)},
  searchPeople:async()=>{const q=$('#fsearch').value;const box=$('#fsres');if(!box)return;if(normName(q).length<2&&normAlias(q).length<3){toast(t('Escriu almenys 2 lletres'));return}
    box.innerHTML='<div class="small muted" style="margin-bottom:8px">Carregant…</div>';
    try{const al=await findAlias(q).catch(()=>null);const R=(q.trim().startsWith('@')?[]:await searchPeople(q).catch(e=>{if(!al)throw e;return []})).filter(r=>!al||r.uid!==al.uid);
      if(al){R.unshift({uid:al.uid,code:al.code,alias:al.alias,name:'@'+al.alias,photo:'',lvl:0})}const fr=new Set(SOC.friends.map(f=>f.uid));
      box.innerHTML=R.length?`<div class="card list" style="margin-bottom:10px">${R.map(r=>`<div class="li">${uAvatar(r.photo,1)}<b class="grow">${esc(nm(r.name))} ${r.lvl?lvlBadge(r.lvl,1):''}${r.alias&&!String(r.name).startsWith('@')?`<div class="small muted">@${esc(r.alias)}</div>`:''}</b>${fr.has(r.uid)?`<span class="small muted">${t('Amic')}</span>`:/^[A-Z0-9]{6}$/.test(r.code||'')?`<button class="btn sm pri" data-a="addByCode" data-code="${r.code}" data-uid="${r.uid}" data-name="${esc(nm(r.name))}">Afegeix</button>`:''}</div>`).join('')}</div>`:`<div class="card small" style="margin-bottom:10px"><b>${t('No he trobat ningú amb aquest nom')}</b><div class="muted" style="margin-top:4px">${t('Pel nom només surt qui ha activat «Deixa que em trobin pel nom» al seu perfil. Si no, demana-li el codi d\'amic (és a Social → Amics) o el seu @àlies.')}</div></div>`}
    catch(e){box.innerHTML='';toast(t('No s\'ha pogut buscar'))}},
  addByCode:el=>{if(/^[A-Z0-9]{6}$/.test(el.dataset.code||'')){rememberSent(el.dataset.uid,el.dataset.name);addFriendByCode(el.dataset.code)}},
  socTab:el=>{S.ui.socTab=['friends','coach'].includes(el.dataset.t)?el.dataset.t:'feed';render()},
  findMe:async el=>{localStorage.setItem('ferro-fd-ask','1');if(el.dataset.v==='1'){FB.profile.findable=true;try{await saveProfile();toast(t('Ara et poden trobar pel nom'))}catch(e){FB.profile.findable=false;toast(t('No s\'ha pogut desar'))}}render(true)},
  cancelReq:async el=>{const to=el.dataset.id;if(!okId(to))return;try{await FB.m.deleteDoc(D('requests',FB.user.uid+'_'+to));await loadSocial(true);render(true);toast(t('Sol·licitud cancel·lada'))}catch(e){toast(t('No s\'ha pogut cancel·lar'))}},
  profile:el=>profileSheet(el.dataset.id),
  myProfile:()=>FB.user&&profileSheet(FB.user.uid),
  privacy:()=>privacySheet(),
  deleteAccount:()=>{closeSheet();deleteAccount()},
  editAlias:async()=>{const v=await promptSheet('El teu àlies (únic, 3-20 caràcters)',FB.profile.alias||'','ex: arnau_fort');if(v==null)return;
    try{if(await setAlias(v)){toast('Desat ✓');closeSheet();profileSheet(FB.user.uid)}}catch(e){toast('No s\'ha pogut desar')}},
  editProfile:async el=>{const f=el.dataset.f,P=FB.profile;const v=await promptSheet(f==='name'?'El teu nom':'Presentació (160 lletres)',P[f]||'',f==='name'?'Nom':'Ex: Aprenent a fer dominades');if(v==null)return;
    P[f]=f==='name'?(nm(v)||P.name):String(v).slice(0,160);try{await saveProfile();if(f==='name'){S.settings.name=P.name;await saveSettings()}toast('Desat ✓');closeSheet();profileSheet(FB.user.uid);render(true)}catch(e){toast('No s\'ha pogut desar')}},
  shareCode:()=>{const url=location.origin+location.pathname+'#f='+FB.profile.code;const t=`Afegeix-me a Ferro 💪 El meu codi és ${FB.profile.code}`;shareText(t,url)},
  friendMenu:async el=>{const f=SOC.friends.find(x=>x.uid===el.dataset.id);if(!f)return;const v=await menuSheet(esc(f.name),[{label:t('Veure el perfil'),icon:'user',v:'pf'},{label:'Deixa de ser amics',icon:'x',v:'rm',bad:true},{label:t('Bloqueja'),icon:'lock',v:'bl',bad:true},{label:t('Denuncia'),icon:'note',v:'rp',bad:true}]);if(v==='pf')profileSheet(f.uid);else if(v==='rm'&&await confirmSheet('Deixar de ser amics?',`${esc(f.name)} ja no veurà els teus entrenaments ni tu els seus.`,'Elimina',true))removeFriend(f.uid);else if(v==='bl')blockUser(f.uid,f.name);else if(v==='rp')reportUser(f.uid,f.name,'perfil')},
  reqMenu:async el=>{const r=SOC.requests.find(x=>x.from===el.dataset.id);if(!r)return;const v=await menuSheet(esc(nm(r.fromName)),[{label:t('Bloqueja'),icon:'lock',v:'bl',bad:true},{label:t('Denuncia'),icon:'note',v:'rp',bad:true}]);if(v==='bl')blockUser(r.from,r.fromName);else if(v==='rp')reportUser(r.from,r.fromName,'sol·licitud: '+nm(r.fromName))},
  blockedList:()=>{const L=openSheet({title:t('Usuaris bloquejats'),body:SOC.blocked.length?`<div class="list">${SOC.blocked.map(b=>`<div class="li"><b class="grow">${esc(b.name||'?')}</b><button class="btn sm" data-ub="${b.uid}">${t('Desbloqueja')}</button></div>`).join('')}</div>`:`<div class="empty small">${t('No has bloquejat ningú')}</div>`});
    L.body.querySelectorAll('[data-ub]').forEach(b=>b.onclick=async()=>{await unblockUser(b.dataset.ub);b.closest('.li').remove()})},
  friendsMenu:async()=>{const P=FB.profile;const v=await menuSheet('Amics',[{label:P.share?'Deixa de compartir els meus entrenaments':'Comparteix els meus entrenaments',icon:'share',v:'sh'},P.share&&!S.settings.sharedAll?{label:t('Comparteix també tot l\'historial'),icon:'share',v:'sha'}:null,{label:'El meu perfil',icon:'user',v:'pr'},{label:S.settings.sync===false?'Sincronització entre dispositius: desactivada':'Sincronització entre dispositius: activada',icon:'replay',v:'sy'},S.settings.sync===false?null:{label:S.settings.syncMedia===false?'Fotos i notes de veu: només al mòbil':'Fotos i notes de veu: se sincronitzen',icon:'replay',v:'sm'},{label:S.settings.coachOn?t('Mode entrenador: activat'):t('Sóc entrenador: activa el mode entrenador'),icon:'users',v:'coach'},{label:'Privadesa',icon:'lock',v:'pv'},{label:t('Usuaris bloquejats'),icon:'x',v:'blk'},{label:'Tanca la sessió',icon:'x',v:'out'},{label:'Esborra el meu compte',icon:'trash',v:'del',bad:true}]);
    if(v==='sha'){toast(t('Compartint…'));try{await backfillFeed(true);toast(t('Fet: els amics ja poden veure tot el teu historial'))}catch(e){toast(t('No s\'ha pogut compartir'))}}
    if(v==='coach')coachToggle(!S.settings.coachOn);else if(v==='pr')profileSheet(FB.user.uid);else if(v==='sy')toggleSync();else if(v==='sm')toggleSyncMedia();else if(v==='cb')toggleCloudBk();else if(v==='pv')privacySheet();else if(v==='blk')ACT.blockedList();else if(v==='del')deleteAccount();
    else if(v==='sh'){P.share=!P.share;await saveProfile();if(P.share){if(await confirmSheet(t('Compartir també els entrenaments d\'abans?'),t('Els amics veuran un resum de tot el teu historial (no les notes ni les molèsties, ni els entrenaments privats). Si dius que no, només veuran els nous.'),t('Sí, comparteix-los')))await backfillFeed(true)}else await unpublishAll();toast(P.share?'Comparteixes els entrenaments amb els amics':'Ja no comparteixes res')}
    else if(v==='bk'){toast('Desant al núvol…');if(await cloudBackup())toast('Còpia al núvol feta ✓')}
    else if(v==='rs')cloudRestore();else if(v==='out')fbSignOut()},
});
/* enganxa al final d'un entrenament i a l'inici */
async function socialAfterSave(w){if(!FB_CONFIG||!localStorage.getItem('ferro-fb'))return;try{await fbInit();if(FB.user){await publishWorkout(w);saveStatsSoon();if(typeof ntSync==='function')ntSync(true)}}catch(e){}}
async function socialBoot(){
  const m=location.hash.match(/#f=([A-Za-z0-9]{6})/);
  if(m){history.replaceState(null,'',location.pathname);S.ui.pendingCode=m[1].toUpperCase();ACT.friends();toast('Toca "Afegeix" per afegir l\'amic')}
  if(FB_CONFIG&&localStorage.getItem('ferro-fb')){try{await fbInit();}catch(e){}}
}

/* --- rànquing de força entre amics (opcional): 1RM estimat dels exercicis que més fas, només per als amics --- */
const cleanLifts=l=>{const o={};if(!l||typeof l!=='object'||Array.isArray(l))return o;let n=0;
  for(const [k,v] of Object.entries(l)){if(n>=12)break;if(!/^x_[a-z0-9_]{1,60}$/.test(k))continue;const x=Math.floor(+v);if(x>0&&x<=10000){o[k]=x;n++}}return o};
function myLifts(){const from=Date.now()-180*DAY;const best={},cnt={};
  for(const w of S.workouts){if(w.start<from)continue;for(const x of w.exercises||[]){const e=exOf(x.exId);if(e.custom||e.cat==='mob'||!/^x_/.test(x.exId))continue;
    let any=false;for(const s of x.sets){if(!isWork(s)||s.done===false||!(+s.w>0)||!(+s.r>0)||+s.r>12)continue;any=true;const v=e1rm(+s.w,+s.r);if(!best[x.exId]||v>best[x.exId])best[x.exId]=v}
    if(any)cnt[x.exId]=(cnt[x.exId]||0)+1}}
  const top=Object.keys(best).sort((a,b)=>cnt[b]-cnt[a]).slice(0,12);const o={};top.forEach(k=>o[k]=Math.round(best[k]*10));return o}
function liftsSync(){if(!FB.profile)return false;const before=JSON.stringify(FB.profile.lifts||null);
  if(S.settings.shareLifts)FB.profile.lifts=myLifts();else delete FB.profile.lifts;return JSON.stringify(FB.profile.lifts||null)!==before}
function liftRankCard(){if(!SOC.friends.length)return '';const T=window.t;
  if(!S.settings.shareLifts)return `<div class="card row" style="gap:10px"><span style="font-size:26px">🏋️</span><div class="grow"><b>${T('Rànquing de força')}</b><div class="small muted">${T('Compara el teu 1RM estimat amb els amics que també el comparteixen.')}</div></div><button class="btn sm pri" data-a="liftsOn">${T('Hi entro')}</button></div>`;
  const ppl=[{uid:FB.user.uid,name:T('Tu'),photo:FB.profile&&FB.profile.photo,l:cleanLifts(FB.profile&&FB.profile.lifts)},...SOC.friends.map(f=>({uid:f.uid,name:nm(f.name),photo:f.photo,l:cleanLifts(f.lifts)}))];
  const ex={};ppl.forEach(p=>Object.keys(p.l).forEach(k=>(ex[k]=ex[k]||[]).push(p)));
  const top=Object.entries(ex).filter(([,a])=>a.length>1&&a.some(p=>p.uid===FB.user.uid)).sort((a,b)=>b[1].length-a[1].length).slice(0,4);
  const off=`<div class="tiny dim" style="margin-top:6px">${T('1RM estimat amb la millor sèrie dels últims 6 mesos.')} <a href="#" data-a="liftsOff">${T('Deixa de compartir')}</a></div>`;
  if(!top.length)return `<div class="sec"><h2>${T('Rànquing de força')}</h2></div><div class="card small muted">${T('Quan algun amic comparteixi les seves marques dels mateixos exercicis, sortirà aquí.')}${off}</div>`;
  return `<div class="sec"><h2>${T('Rànquing de força')}</h2></div><div class="card">${top.map(([k,a])=>`<div style="margin-bottom:10px"><b>${esc(exOf(k).name)}</b>${a.sort((x,y)=>y.l[k]-x.l[k]).slice(0,5).map((p,i)=>`<div class="row small" style="gap:8px;margin-top:4px${p.uid===FB.user.uid?';color:var(--ac);font-weight:700':''}"><span style="width:22px">${['🥇','🥈','🥉'][i]||i+1}</span><span class="grow ell">${esc(p.name)}</span><span>${fW(p.l[k]/10,0)}</span></div>`).join('')}</div>`).join('')}${off}</div>`}
ACT.liftsOn=async()=>{S.settings.shareLifts=true;await saveSettings();liftsSync();try{await saveProfile();toast(t('Ara els amics veuen les teves marques'))}catch(e){S.settings.shareLifts=false;await saveSettings();delete FB.profile.lifts;toast(t('No s\'ha pogut desar'))}render(true)};
ACT.liftsOff=async()=>{S.settings.shareLifts=false;await saveSettings();liftsSync();try{await saveProfile()}catch(e2){}toast(t('Ja no comparteixes les marques'));render(true)};
