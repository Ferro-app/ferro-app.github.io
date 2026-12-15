/* ===== Sincronització entre dispositius (quan has entrat amb Google) =====
   Cada registre (entrenament, rutina, carpeta, exercici, mesura i la configuració) és un document privat a
   users/{uid}/private/sync/items/{id}. Les regles fan que només el propietari el pugui llegir i escriure.
   Les fotos de progrés (una còpia reduïda) i les notes de veu també hi van, si no ho desactives. L'últim canvi guanya. */
const SYNC_STORES=['ex','routines','folders','workouts','measures'];
// opcions que són de cada dispositiu i no viatgen
const SYNC_MEDIA=['ph','vn'];
const syncMediaOn=()=>S.settings.syncMedia!==false;
const SYNC_LOCAL_KEYS=['sync','syncMedia','lang','notify','wake','lastBackup','lastCloud','cloudBk','lvlSeen','hrId','hrName','hcLast'];
const SYNC={applying:false,ap:new Set(),busy:false,t:null,pulledAt:0,
  q:new Set((()=>{try{return JSON.parse(localStorage.getItem('ferro-syncq')||'[]')}catch(e){return []}})())};
// hora de cada canvi local pendent: si al núvol n'hi ha un de més nou (p. ex. esborrat des d'un altre mòbil), guanya el del núvol
SYNC.qt=(()=>{try{return JSON.parse(localStorage.getItem('ferro-syncqt')||'{}')}catch(e){return {}}})();
// lt = hora de l'última versió coneguda de cada registre (pròpia o rebuda): una còpia antiga que arribi tard no la trepitja
SYNC.lt=(()=>{try{return JSON.parse(localStorage.getItem('ferro-synclt')||'{}')}catch(e){return {}}})();
const syncSaveQ=()=>{try{for(const k in SYNC.qt)if(!SYNC.q.has(k))delete SYNC.qt[k];const old=Date.now()-120*864e5;for(const k in SYNC.lt)if(SYNC.lt[k]<old)delete SYNC.lt[k];
  localStorage.setItem('ferro-syncq',JSON.stringify([...SYNC.q]));localStorage.setItem('ferro-syncqt',JSON.stringify(SYNC.qt));localStorage.setItem('ferro-synclt',JSON.stringify(SYNC.lt))}catch(e){}};
const syncWanted=()=>S.settings.sync!==false&&!!localStorage.getItem('ferro-fb');
const syncOn=()=>typeof FB!=='undefined'&&FB.ready&&!!FB.user&&S.settings.sync!==false;
const syncOk=(s,id)=>(SYNC_STORES.includes(s)||(s==='kv'&&id==='settings')||(SYNC_MEDIA.includes(s)&&syncMediaOn()))&&(typeof id==='string'||typeof id==='number')&&String(id).length<300;
const syncCol=()=>FB.m.collection(FB.db,'users',FB.user.uid,'private','sync','items');
const syncRef=(s,id)=>FB.m.doc(FB.db,'users',FB.user.uid,'private','sync','items',encodeURIComponent(s+'~'+id).replace(/\./g,'%2E'));
function syncMark(s,id){if(!syncOk(s,id))return;const k=JSON.stringify([s,id]);if(SYNC.ap.has(k))return;SYNC.q.add(k);SYNC.qt[k]=Date.now();clearTimeout(SYNC.sv);SYNC.sv=setTimeout(syncSaveQ,250);if(syncWanted())syncSoon()}
addEventListener('pagehide',()=>{clearTimeout(SYNC.sv);syncSaveQ()});
// cada escriptura a la base de dades local es marca per pujar-la
(()=>{const P=DB.put.bind(DB),PM=DB.putMany.bind(DB),DL=DB.del.bind(DB),CL=DB.clear.bind(DB);
  DB.put=async(s,o)=>{await P(s,o);if(s==='kv'&&o&&o.id==='settings'&&!SYNC.ap.has(SET_KEY))setTrack(o);syncMark(s,o&&o.id)};
  DB.putMany=async(s,a)=>{await PM(s,a);(a||[]).forEach(o=>syncMark(s,o&&o.id))};
  DB.del=async(s,id)=>{await DL(s,id);syncMark(s,id)};
  DB.clear=async s=>{if(!SYNC.applying&&SYNC_STORES.includes(s)&&syncWanted()){try{(await DB.all(s)).forEach(o=>syncMark(s,o.id))}catch(e){}}await CL(s)};
  // fotos de progrés i notes de veu (bases de dades a part)
  if(typeof PH!=='undefined'){const pp=PH.put.bind(PH),pd=PH.del.bind(PH),pc=PH.clear.bind(PH);
    PH.put=async o=>{await pp(o);syncMark('ph',o&&o.id)};PH.del=async id=>{await pd(id);syncMark('ph',id)};
    PH.clear=async()=>{if(!SYNC.applying&&syncWanted()){try{(await PH.all()).forEach(o=>syncMark('ph',o.id))}catch(e){}}await pc()}}
  if(typeof VN!=='undefined'){const vp=VN.put,vd=VN.del,vc=VN.clear;VN.all=()=>VN.op('readonly',s=>s.getAll());
    VN.put=async o=>{const r=await vp(o);syncMark('vn',o&&o.id);return r};VN.del=async id=>{const r=await vd(id);syncMark('vn',id);return r};
    VN.clear=async()=>{if(!SYNC.applying&&syncWanted()){try{(await VN.all()).forEach(o=>syncMark('vn',o.id))}catch(e){}}return vc()}}
})();
const blobB64=async b=>syncB64(new Uint8Array(await b.arrayBuffer()));
const b64Blob=(s,type)=>new Blob([syncUnB64(s)],{type});
// còpia reduïda de la foto per al núvol (la de qualitat completa es queda al mòbil)
async function syncShrink(blob,max=1080,q=.7){const bm=await createImageBitmap(blob);const s=Math.min(1,max/Math.max(bm.width,bm.height));
  const c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
  return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
async function syncMediaDoc(s,id,u){
  if(s==='ph'){const o=(await PH.all()).find(p=>p.id===id);if(!o)return {s,k:id,u,del:true};
    let b=o.blob?await syncShrink(o.blob):null,bb=b?await blobB64(b):'';if(bb.length>700000){b=await syncShrink(o.blob,800,.6);bb=await blobB64(b)}
    const th=o.th?await blobB64(o.th):'';if(bb.length+th.length>900000)return null;
    return {s,k:id,u,m:{id:o.id,at:o.at,pose:o.pose||'',w:o.w??null},b:bb,t:th}}
  const o=await VN.get(id);if(!o)return {s,k:id,u,del:true};
  const bb=o.blob?await blobB64(o.blob):'';if(bb.length>900000)return null;
  return {s,k:id,u,m:{id:o.id,at:o.at,d:o.d},b:bb,bt:(o.blob&&o.blob.type)||'audio/webm'}}
async function syncApplyMedia(r){
  if(r.s==='ph'){if(r.del){await PH.del(r.k);return 1}const m=r.m||{};if(m.id!==r.k)return 0;
    // si ja la tens, només s'actualitzen les dades (la foto de qualitat completa del mòbil no es toca)
    const cur=(await PH.all()).find(p=>p.id===r.k);
    if(cur){if(cur.at===+m.at&&(cur.pose||'')===(m.pose||'')&&(cur.w??null)===(m.w??null))return 0;await PH.put({...cur,at:+m.at||cur.at,pose:m.pose||'',w:m.w??null});return 1}
    await PH.put({id:m.id,at:+m.at||Date.now(),pose:m.pose||'',w:m.w??null,blob:r.b?b64Blob(r.b,'image/jpeg'):null,th:r.t?b64Blob(r.t,'image/jpeg'):null,cloud:1});return 1}
  if(r.del){if(!await VN.get(r.k))return 0;await VN.del(r.k);return 1}const m=r.m||{};if(m.id!==r.k||await VN.get(r.k))return 0;
  await VN.put({id:m.id,at:+m.at||Date.now(),d:+m.d||0,blob:r.b?b64Blob(r.b,String(r.bt||'audio/webm').slice(0,40)):null});return 1}
function syncSoon(ms=3000){clearTimeout(SYNC.t);syncPaint();if(syncOn()&&!fbQuotaWait())SYNC.t=setTimeout(()=>syncPush().then(()=>{SYNC.err=null;syncPaint()}).catch(e=>{console.warn('sync',e);SYNC.err=e;syncPaint();fbQuotaHit(e)}),ms)}
/* estat visible: núvol a l'inici (sincronitzat, pendent o error) */
function syncBadge(){if(!syncWanted())return'';const n=SYNC.q.size,st=SYNC.err?'err':(SYNC.busy||SYNC.pulling)?'busy':n?'pend':'ok';
  const lbl={ok:t('Sincronitzat'),pend:`${n} ${t('canvis per pujar')}`,busy:t('Sincronitzant…'),err:t('Error de sincronització: toca per tornar-ho a provar')}[st];
  return `<button class="ibtn syncb ${st}" id="syncb" data-a="syncNow" aria-label="${esc(lbl)}" title="${esc(lbl)}">☁<small>${st==='ok'?'✓':st==='pend'?n:st==='busy'?'…':'!'}</small></button>`}
function syncPaint(){const b=document.getElementById('syncb');if(b)b.outerHTML=syncBadge()}
const syncB64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const syncUnB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function syncCleanSettings(o){const c={...o};SYNC_LOCAL_KEYS.forEach(k=>delete c[k]);delete c._ct;return c}
/* La configuració és un sol document: per no perdre canvis fets a la vegada en dos dispositius (p. ex. l'objectiu
   setmanal en un i un altre ajust a l'altre), es recorda quan ha canviat cada camp i en rebre-la es combina camp a camp. */
const SET_KEY=JSON.stringify(['kv','settings']),SET_CT='ferro-set-ct',SET_SNAP='ferro-set-snap';
const setPlain=o=>{const c=syncCleanSettings(o||{});delete c.id;return c};
function setCt(){try{return JSON.parse(localStorage.getItem(SET_CT))||{}}catch(e){return {}}}
function setTrack(o){try{const c=setPlain(o);let snap=null;try{snap=JSON.parse(localStorage.getItem(SET_SNAP))}catch(e){}
  if(snap){const ct=setCt(),now=Date.now();let ch=false;for(const k of new Set([...Object.keys(c),...Object.keys(snap)]))if(JSON.stringify(c[k])!==JSON.stringify(snap[k])){ct[k]=now;ch=true}
    if(ch)localStorage.setItem(SET_CT,JSON.stringify(ct))}
  localStorage.setItem(SET_SNAP,JSON.stringify(c))}catch(e){}}
async function syncMergeSettings(o,rc){const k=SET_KEY;
  const rct=o._ct&&typeof o._ct==='object'?o._ct:{};const lc=setCt();const pend=SYNC.q.has(k)?(SYNC.qt[k]||Date.now()):0;
  const hasSnap=!!localStorage.getItem(SET_SNAP);const cur=S.settings,R=setPlain(o),L=setPlain(cur),out={...L};let changed=false,localNewer=false;
  for(const key of new Set([...Object.keys(R),...Object.keys(L)])){if(key==='gone'||JSON.stringify(R[key])===JSON.stringify(L[key]))continue;
    // hora del canvi de cada costat; un document nou sense hora per a un camp vol dir que aquell camp no ha canviat (0)
    const rt=key in rct?+rct[key]||0:(o._ct?0:rc),lt=key in lc?+lc[key]||0:(hasSnap?0:pend);
    if(rt>lt||(rt===lt&&!(key in lc))){if(key in R)out[key]=R[key];else delete out[key];changed=true}else localNewer=true}
  // activitats importades que has esborrat: s'ajunten les dels dos dispositius (que no en tornin cap)
  if(Array.isArray(R.gone)||Array.isArray(L.gone)){const g=[...new Set([...(Array.isArray(R.gone)?R.gone:[]),...(Array.isArray(L.gone)?L.gone:[])])].slice(-300);
    if(JSON.stringify(g)!==JSON.stringify(L.gone||[])){out.gone=g;changed=true}if(JSON.stringify(g)!==JSON.stringify(R.gone||[]))localNewer=true}
  const nct={...lc};for(const key in rct)if(+rct[key]>(+nct[key]||0))nct[key]=+rct[key];try{localStorage.setItem(SET_CT,JSON.stringify(nct))}catch(e){}
  if(changed){SYNC_LOCAL_KEYS.forEach(x=>{if(x in cur)out[x]=cur[x]});out.id='settings';await DB.put('kv',out)}
  try{localStorage.setItem(SET_SNAP,JSON.stringify(setPlain(out)))}catch(e){}
  if(localNewer){if(!SYNC.q.has(k)){SYNC.q.add(k);SYNC.qt[k]=Date.now()}}else if(SYNC.q.has(k)){SYNC.q.delete(k);delete SYNC.qt[k]}
  SYNC.lt[k]=Math.max(rc,SYNC.lt[k]||0);return changed}
async function syncDoc(s,id){const d=await syncDoc0(s,id);if(d)d.c=SYNC.qt[JSON.stringify([s,id])]||d.u;return d}
async function syncDoc0(s,id){const u=Date.now();if(SYNC_MEDIA.includes(s))return syncMediaDoc(s,id,u);let o=await DB.get(s,id);
  if(!o)return {s,k:id,u,del:true};
  if(s==='kv'){o=syncCleanSettings(o);o._ct=setCt()}
  const j=JSON.stringify(o);if(j.length<600000)return {s,k:id,u,j};
  const z=syncB64(await zip(j));return z.length<900000?{s,k:id,u,z}:null}
async function syncPush(){
  if(!syncOn()||SYNC.busy||!SYNC.q.size||fbQuotaWait())return;
  if(Date.now()-SYNC.pulledAt>20000&&!S.active&&!SYNC.pulling)try{await syncPull(false)}catch(e){}
  if(SYNC.busy||!SYNC.q.size)return;SYNC.busy=true;
  try{const m=FB.m;const keys=[...SYNC.q];
    for(let i=0;i<keys.length;){const b=m.writeBatch(FB.db);const done=[];let size=0;
      while(i<keys.length&&done.length<100&&size<3000000){const key=keys[i++];let s,id;try{[s,id]=JSON.parse(key)}catch(e){SYNC.q.delete(key);continue}
        if(!syncOk(s,id)){SYNC.q.delete(key);continue}
        const qt0=SYNC.qt[key];const d=await syncDoc(s,id);if(!d){console.warn('sync: massa gran',s,id);SYNC.q.delete(key);continue}
        size+=(d.j||d.z||'').length+(d.b||'').length+(d.t||'').length+200;b.set(syncRef(s,id),d);done.push([key,qt0])}
      if(done.length){syncPaint();await b.commit();
        // si el registre ha canviat mentre s'enviava, es queda pendent per pujar la versió nova
        done.forEach(([k,q0])=>{if(SYNC.qt[k]!==q0){if(q0)SYNC.lt[k]=q0;return}if(q0)SYNC.lt[k]=q0;SYNC.q.delete(k)});syncSaveQ()}}
  }finally{SYNC.busy=false}
}
async function syncPull(full,keepLocalSettings){
  if(!syncOn()||S.active||fbQuotaWait()||SYNC.pulling)return {ch:0,seen:new Set()};SYNC.pulling=true;try{return await _syncPull(full,keepLocalSettings)}finally{SYNC.pulling=false}}
async function _syncPull(full,keepLocalSettings){const m=FB.m;
  const last=full?0:+localStorage.getItem('ferro-sync-at')||0;
  // marge de 10 minuts per si els rellotges dels dispositius no van igual
  const since=last?last-600000:0;
  const snap=await m.getDocs(since?m.query(syncCol(),m.where('u','>',since)):syncCol());
  let max=last,ch=0;const seen=new Set();SYNC.applying=true;
  try{for(const d of snap.docs){const r=d.data();if(!r||!syncOk(r.s,r.k))continue;
      max=Math.max(max,+r.u||0);seen.add(JSON.stringify([r.s,r.k]));
      if(r.s==='kv'){if(keepLocalSettings||r.del)continue;let o;try{o=JSON.parse(r.j!=null?r.j:await unzip(syncUnB64(r.z)))}catch(e){continue}
        if(!o||typeof o!=='object'||o.id!==r.k)continue;SYNC.ap.add(SET_KEY);try{if(await syncMergeSettings(o,+(r.c||r.u)||0))ch++}finally{SYNC.ap.delete(SET_KEY)}continue}
      {const k=JSON.stringify([r.s,r.k]),rc=+(r.c||r.u)||0;
        if(SYNC.q.has(k)){ // el canvi més recent guanya (un pendent sense hora, d'abans d'aquesta versió, també)
          if(!SYNC.qt[k]||SYNC.qt[k]>=rc)continue;SYNC.q.delete(k);delete SYNC.qt[k]}
        else if(SYNC.lt[k]&&SYNC.lt[k]>rc){SYNC.q.add(k);SYNC.qt[k]=SYNC.lt[k];syncSaveQ();continue} // al núvol hi ha una versió més vella que la nostra: la tornem a pujar
        SYNC.lt[k]=rc}
      if(r.s==='kv'&&keepLocalSettings)continue;
      const ak=JSON.stringify([r.s,r.k]);SYNC.ap.add(ak);try{
      if(SYNC_MEDIA.includes(r.s)){try{if(await syncApplyMedia(r))ch++}catch(e){console.warn(e)}continue}
      if(r.del){if(await DB.get(r.s,r.k)){await DB.del(r.s,r.k);ch++}continue}
      let o;try{o=JSON.parse(r.j!=null?r.j:await unzip(syncUnB64(r.z)))}catch(e){continue}
      if(!o||typeof o!=='object'||o.id!==r.k)continue;
      if(r.s==='kv'){const cur=S.settings;o=syncCleanSettings(o);SYNC_LOCAL_KEYS.forEach(k=>{if(k in cur)o[k]=cur[k]});o.id='settings';
        // activitats importades que has esborrat: s'ajunten les dels dos dispositius (que no en tornin cap)
        if(Array.isArray(cur.gone)&&cur.gone.length){const g=[...new Set([...(Array.isArray(o.gone)?o.gone:[]),...cur.gone])].slice(-300);if(g.length!==(o.gone||[]).length){o.gone=g;setTimeout(()=>syncMark('kv','settings'),0)}}}
      const prev=await DB.get(r.s,r.k);if(prev&&JSON.stringify(r.s==='kv'?syncCleanSettings(prev):prev)===JSON.stringify(r.s==='kv'?syncCleanSettings(o):o))continue;
      await DB.put(r.s,o);ch++}finally{SYNC.ap.delete(ak)}}
  }finally{SYNC.applying=false;SYNC.ap.clear();syncSaveQ()}
  localStorage.setItem('ferro-sync-at',String(max));SYNC.pulledAt=Date.now();SYNC.err=null;setTimeout(syncPaint,0);
  if(ch){await loadAll();render(true)}
  return {ch,seen};
}
// primera vegada en aquest dispositiu: baixa-ho tot i puja el que només hi ha aquí
function syncStart(){if(!SYNC.startP)SYNC.startP=_syncStart().finally(()=>{SYNC.startP=null});return SYNC.startP}
async function _syncStart(){
  if(!syncOn()||fbQuotaWait())return;const uid=FB.user.uid;
  try{
    if(localStorage.getItem('ferro-sync-init')!==uid){
      toast(t('Sincronitzant les teves dades…'));
      // un dispositiu que ja té dades conserva la seva configuració; un de nou agafa la del núvol
      const hasData=S.workouts.length>0||S.routines.length>0;
      const {ch,seen}=await syncPull(true,hasData)||{ch:0,seen:new Set()};
      if(hasData)seen.delete(JSON.stringify(['kv','settings']));
      for(const s of SYNC_STORES)for(const o of await DB.all(s))if(!seen.has(JSON.stringify([s,o.id])))syncMark(s,o.id);
      if(!seen.has(JSON.stringify(['kv','settings'])))syncMark('kv','settings');
      if(syncMediaOn()){try{for(const o of await PH.all())if(!seen.has(JSON.stringify(['ph',o.id])))syncMark('ph',o.id);
        for(const o of await VN.all())if(!seen.has(JSON.stringify(['vn',o.id])))syncMark('vn',o.id)}catch(e){}}
      await syncPush();localStorage.setItem('ferro-sync-init',uid);
      toast(ch?t('Dades sincronitzades ✓'):t('Sincronització activada ✓'));
    }else{await syncPull(false);await syncPush()}
  }catch(e){console.warn('sync',e);SYNC.err=e;syncPaint();fbQuotaHit(e)}
}
document.addEventListener('visibilitychange',()=>{if(!syncOn())return;
  if(document.visibilityState==='hidden')syncPush().catch(()=>{});
  else if(Date.now()-SYNC.pulledAt>30000)syncPull(false).catch(()=>{})});
async function toggleSync(){
  if(S.settings.sync===false){S.settings.sync=true;await saveSettings();localStorage.removeItem('ferro-sync-init');await syncStart()}
  else{if(!await confirmSheet(t('Desactivar la sincronització?'),t('Aquest dispositiu deixarà d\'enviar i rebre canvis. Les dades del núvol i les d\'aquí no s\'esborren.'),t('Desactiva')))return;
    S.settings.sync=false;await saveSettings();toast(t('Sincronització desactivada'))}
}
async function toggleSyncMedia(){
  if(S.settings.syncMedia===false){S.settings.syncMedia=true;await saveSettings();localStorage.removeItem('ferro-sync-init');await syncStart();toast(t('Les fotos i notes de veu també se sincronitzen'))}
  else{S.settings.syncMedia=false;await saveSettings();[...SYNC.q].forEach(k=>{if(/^\["(ph|vn)"/.test(k))SYNC.q.delete(k)});syncSaveQ();
    if(await confirmSheet(t('Esborrar-les del núvol?'),t('Les fotos i notes de veu ja no se sincronitzaran. Vols esborrar també les que ja hi ha al núvol? Al mòbil es queden.'),t('Esborra-les'),true)){
      try{const m=FB.m;const s=await m.getDocs(m.query(syncCol(),m.where('s','in',['ph','vn'])));for(let i=0;i<s.docs.length;i+=300){const b=m.writeBatch(FB.db);s.docs.slice(i,i+300).forEach(d=>b.delete(d.ref));await b.commit()}toast(t('Esborrades del núvol'))}catch(e){toast('No s\'ha pogut esborrar')}}
    else toast(t('Ja no se sincronitzen'))}
}
async function syncDeleteCloud(){const m=FB.m;let n=0;
  for(;;){const s=await m.getDocs(m.query(syncCol(),m.limit(300)));if(!s.docs.length)break;const b=m.writeBatch(FB.db);s.docs.forEach(d=>b.delete(d.ref));await b.commit();n+=s.docs.length}
  return n}

Object.assign(ACT,{noLoginNag:async()=>{S.settings.noLoginNag=true;await saveSettings();render(true)},
  syncNow:async()=>{if(!syncOn()){toast(t('Primer entra amb Google'));return}toast(t('Comprovant…'));SYNC.err=null;try{SYNC.pulledAt=0;await syncPush();const r=await syncPull(false);await syncPush();SYNC.err=null;syncPaint();
    toast(r&&r.ch?t('Dades sincronitzades ✓'):SYNC.q.size?t('Encara queden canvis per pujar'):t('Tot sincronitzat ✓'))}catch(e){SYNC.err=e;syncPaint();fbQuotaHit(e)||toast(t('No s\'ha pogut sincronitzar')+'. '+errMsg(e))}}});
