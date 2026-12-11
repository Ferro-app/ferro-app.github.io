/* ===== Sincronització entre dispositius (quan has entrat amb Google) =====
   Cada registre (entrenament, rutina, carpeta, exercici, mesura i la configuració) és un document privat a
   users/{uid}/private/sync/items/{id}. Les regles fan que només el propietari el pugui llegir i escriure.
   Les fotos de progrés i les notes de veu es queden al dispositiu. L'últim canvi guanya. */
const SYNC_STORES=['ex','routines','folders','workouts','measures'];
// opcions que són de cada dispositiu i no viatgen
const SYNC_LOCAL_KEYS=['sync','notify','wake','lastBackup','lastCloud','cloudBk','lvlSeen'];
const SYNC={applying:false,busy:false,t:null,pulledAt:0,
  q:new Set((()=>{try{return JSON.parse(localStorage.getItem('ferro-syncq')||'[]')}catch(e){return []}})())};
const syncSaveQ=()=>{try{localStorage.setItem('ferro-syncq',JSON.stringify([...SYNC.q]))}catch(e){}};
const syncWanted=()=>S.settings.sync!==false&&!!localStorage.getItem('ferro-fb');
const syncOn=()=>typeof FB!=='undefined'&&FB.ready&&!!FB.user&&S.settings.sync!==false;
const syncOk=(s,id)=>(SYNC_STORES.includes(s)||(s==='kv'&&id==='settings'))&&(typeof id==='string'||typeof id==='number')&&String(id).length<300;
const syncCol=()=>FB.m.collection(FB.db,'users',FB.user.uid,'private','sync','items');
const syncRef=(s,id)=>FB.m.doc(FB.db,'users',FB.user.uid,'private','sync','items',encodeURIComponent(s+'~'+id).replace(/\./g,'%2E'));
function syncMark(s,id){if(SYNC.applying||!syncWanted()||!syncOk(s,id))return;SYNC.q.add(JSON.stringify([s,id]));syncSaveQ();syncSoon()}
// cada escriptura a la base de dades local es marca per pujar-la
(()=>{const P=DB.put.bind(DB),PM=DB.putMany.bind(DB),DL=DB.del.bind(DB),CL=DB.clear.bind(DB);
  DB.put=async(s,o)=>{await P(s,o);syncMark(s,o&&o.id)};
  DB.putMany=async(s,a)=>{await PM(s,a);(a||[]).forEach(o=>syncMark(s,o&&o.id))};
  DB.del=async(s,id)=>{await DL(s,id);syncMark(s,id)};
  DB.clear=async s=>{if(!SYNC.applying&&SYNC_STORES.includes(s)&&syncWanted()){try{(await DB.all(s)).forEach(o=>syncMark(s,o.id))}catch(e){}}await CL(s)};
})();
function syncSoon(ms=3000){clearTimeout(SYNC.t);if(syncOn())SYNC.t=setTimeout(()=>syncPush().catch(e=>console.warn('sync',e)),ms)}
const syncB64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const syncUnB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function syncCleanSettings(o){const c={...o};SYNC_LOCAL_KEYS.forEach(k=>delete c[k]);return c}
async function syncDoc(s,id){let o=await DB.get(s,id);const u=Date.now();
  if(!o)return {s,k:id,u,del:true};
  if(s==='kv')o=syncCleanSettings(o);
  const j=JSON.stringify(o);if(j.length<600000)return {s,k:id,u,j};
  const z=syncB64(await zip(j));return z.length<900000?{s,k:id,u,z}:null}
async function syncPush(){
  if(!syncOn()||SYNC.busy||!SYNC.q.size)return;SYNC.busy=true;
  try{const m=FB.m;const keys=[...SYNC.q];
    for(let i=0;i<keys.length;){const b=m.writeBatch(FB.db);const done=[];let size=0;
      while(i<keys.length&&done.length<100&&size<3000000){const key=keys[i++];let s,id;try{[s,id]=JSON.parse(key)}catch(e){SYNC.q.delete(key);continue}
        if(!syncOk(s,id)){SYNC.q.delete(key);continue}
        const d=await syncDoc(s,id);if(!d){console.warn('sync: massa gran',s,id);SYNC.q.delete(key);continue}
        size+=(d.j||d.z||'').length+200;b.set(syncRef(s,id),d);done.push(key)}
      if(done.length){await b.commit();done.forEach(k=>SYNC.q.delete(k));syncSaveQ()}}
  }finally{SYNC.busy=false}
}
async function syncPull(full){
  if(!syncOn()||S.active)return 0;const m=FB.m;
  const last=full?0:+localStorage.getItem('ferro-sync-at')||0;
  // marge de 10 minuts per si els rellotges dels dispositius no van igual
  const since=last?last-600000:0;
  const snap=await m.getDocs(since?m.query(syncCol(),m.where('u','>',since)):syncCol());
  let max=last,ch=0;const seen=new Set();SYNC.applying=true;
  try{for(const d of snap.docs){const r=d.data();if(!r||!syncOk(r.s,r.k))continue;
      max=Math.max(max,+r.u||0);seen.add(JSON.stringify([r.s,r.k]));
      if(SYNC.q.has(JSON.stringify([r.s,r.k])))continue; // el canvi local pendent guanya
      if(r.del){if(await DB.get(r.s,r.k)){await DB.del(r.s,r.k);ch++}continue}
      let o;try{o=JSON.parse(r.j!=null?r.j:await unzip(syncUnB64(r.z)))}catch(e){continue}
      if(!o||typeof o!=='object'||o.id!==r.k)continue;
      if(r.s==='kv'){const cur=S.settings;o=syncCleanSettings(o);SYNC_LOCAL_KEYS.forEach(k=>{if(k in cur)o[k]=cur[k]});o.id='settings'}
      const prev=await DB.get(r.s,r.k);if(prev&&JSON.stringify(r.s==='kv'?syncCleanSettings(prev):prev)===JSON.stringify(r.s==='kv'?syncCleanSettings(o):o))continue;
      await DB.put(r.s,o);ch++}
  }finally{SYNC.applying=false}
  localStorage.setItem('ferro-sync-at',String(max));SYNC.pulledAt=Date.now();
  if(ch){await loadAll();render(true)}
  return {ch,seen};
}
// primera vegada en aquest dispositiu: baixa-ho tot i puja el que només hi ha aquí
async function syncStart(){
  if(!syncOn())return;const uid=FB.user.uid;
  try{
    if(localStorage.getItem('ferro-sync-init')!==uid){
      toast(t('Sincronitzant les teves dades…'));
      const {ch,seen}=await syncPull(true)||{ch:0,seen:new Set()};
      for(const s of SYNC_STORES)for(const o of await DB.all(s))if(!seen.has(JSON.stringify([s,o.id])))syncMark(s,o.id);
      if(!seen.has(JSON.stringify(['kv','settings'])))syncMark('kv','settings');
      await syncPush();localStorage.setItem('ferro-sync-init',uid);
      toast(ch?t('Dades sincronitzades ✓'):t('Sincronització activada ✓'));
    }else{await syncPush();await syncPull(false)}
  }catch(e){console.warn('sync',e)}
}
document.addEventListener('visibilitychange',()=>{if(!syncOn())return;
  if(document.visibilityState==='hidden')syncPush().catch(()=>{});
  else if(Date.now()-SYNC.pulledAt>30000)syncPull(false).catch(()=>{})});
async function toggleSync(){
  if(S.settings.sync===false){S.settings.sync=true;await saveSettings();localStorage.removeItem('ferro-sync-init');await syncStart()}
  else{if(!await confirmSheet(t('Desactivar la sincronització?'),t('Aquest dispositiu deixarà d\'enviar i rebre canvis. Les dades del núvol i les d\'aquí no s\'esborren.'),t('Desactiva')))return;
    S.settings.sync=false;await saveSettings();SYNC.q.clear();syncSaveQ();toast(t('Sincronització desactivada'))}
}
async function syncDeleteCloud(){const m=FB.m;let n=0;
  for(;;){const s=await m.getDocs(m.query(syncCol(),m.limit(300)));if(!s.docs.length)break;const b=m.writeBatch(FB.db);s.docs.forEach(d=>b.delete(d.ref));await b.commit();n+=s.docs.length}
  return n}
