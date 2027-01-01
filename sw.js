const V='ferro-v169',C=V,IMG='ferro-img',TILES='ferro-tiles',TILE_MAX=1500;
const FILES=['./','index.html','app.css','fonts/fraunces-bold.woff2','fonts/fraunces-italic.woff2','i18n.js','i18n-load.js','emoji.js','i18n-es.js','i18n-en.js','exercises.js','programs.js','gear.js','routes.js','load.js','plan.js','gen.js','strength.js','badges.js','xp.js','photos.js','recovery.js','remind.js','voice.js','wrapped.js','apkupd.js','notif.js','hc.js','daily.js','core.js','ui.js','workout.js','io.js','body.js','body3d.js','body3d.json','body3d.bin','tips.js','extra.js','hr.js','gps.js','strava.js','replay.js','share.js','guided.js','onboard.js','tutorial.js','lib/leaflet.js','lib/leaflet.css','media.js','mob.js','instr.json','app.js','social.js','coach.js','cast.js','sync.js','privacitat.html','qrcode.js','manifest.webmanifest','icon2-192.png','icon2-512.png','icon2-maskable.png','favicon.png','badge.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==IMG&&x!==TILES).map(x=>caches.delete(x)))));self.clients.claim();});
let restId=0;
self.addEventListener('message',e=>{const d=e.data;if(d==='version'&&e.source)return e.source.postMessage({version:V});
  if(d&&d.t==='restCancel'){restId++;return}
  if(d&&d.t==='rest'){const id=++restId;const ms=Math.max(0,d.at-Date.now());if(ms>295000)return;
    e.waitUntil(new Promise(r=>setTimeout(r,ms)).then(async()=>{if(id!==restId)return;
      const cs=await self.clients.matchAll({type:'window'});if(cs.some(c=>c.visibilityState==='visible'))return;
      return self.registration.showNotification(d.title,{body:d.body,tag:'rest',renotify:true,requireInteraction:false,vibrate:d.vib?[300,120,300,120,300]:undefined,icon:'icon2-192.png',badge:'badge.png'})}))}});
async function trim(name,max){const c=await caches.open(name);const k=await c.keys();if(k.length>max)for(const r of k.slice(0,k.length-max))await c.delete(r)}
// Fitxers de l'app: sempre de la mateixa versió (la que s'ha instal·lat sencera), així mai es barregen fitxers vells i nous.
// Les versions noves arriben amb un sw.js nou: s'instal·la tot de cop i la pàgina es recarrega.
async function appFile(e){const c=await caches.open(C);const hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;
  try{const r=await fetch(new Request(e.request,{cache:'no-cache'}));if(r.ok)c.put(e.request,r.clone());return r}catch(x){return (await caches.match(e.request,{ignoreSearch:true}))||Response.error()}}
// Imatges i trossos de mapa: primer la còpia guardada (no canvien)
async function cacheFirst(req,name,max){const c=await caches.open(name);const hit=await c.match(req);if(hit)return hit;
  const r=await fetch(req);if(r.ok||r.type==='opaque'){c.put(req,r.clone());if(max)trim(name,max)}return r}
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin===self.location.origin){
    if(u.pathname.startsWith('/__/'))return;// ajudant d'inici de sessió de Firebase: sempre de la xarxa
    if(u.pathname.includes('/img/'))return e.respondWith(cacheFirst(e.request,IMG));
    return e.respondWith(appFile(e).catch(()=>fetch(e.request)));
  }
  if(/tile\.openstreetmap\.org$/.test(u.hostname))return e.respondWith(cacheFirst(e.request,TILES,TILE_MAX).catch(()=>Response.error()));
  // la resta (Strava, Firebase, CDN...) va directa a la xarxa i no es guarda
});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>{if(cs[0]){if(u!=='./'&&cs[0].navigate)return cs[0].focus().then(c=>c.navigate(u)).catch(()=>cs[0].focus());return cs[0].focus()}return self.clients.openWindow(u)}));});
// avisos dels amics (Firebase Cloud Messaging, missatges només de dades)
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){}const m=d.data||d;if(!m||!m.title)return;
  e.waitUntil(self.registration.showNotification(m.title,{body:m.body||'',tag:m.tag||'ferro',icon:'icon2-192.png',badge:'badge.png',data:{url:m.url||'./'}}))});
// Recordatori dels dies d'entrenament (Chrome desperta el SW de tant en tant si l'app està instal·lada)
function kvGet(db,id){return new Promise((res,rej)=>{const r=db.transaction('kv','readonly').objectStore('kv').get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function kvPut(db,o){return new Promise((res,rej)=>{const r=db.transaction('kv','readwrite').objectStore('kv').put(o);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
async function remindCheck(){const db=await new Promise((res,rej)=>{const r=indexedDB.open('ferro');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  try{if(!db.objectStoreNames.contains('kv'))return;const R=await kvGet(db,'remind');if(!R)return;
    if(R.stAt&&!R.stDone&&Date.now()>=R.stAt&&Date.now()<R.stAt+5*3600e3){const cs0=await self.clients.matchAll({type:'window'});
      if(!cs0.some(c=>c.visibilityState==='visible')){await self.registration.showNotification(R.stTitle||'Ferro',{body:R.stBody||'',tag:'streak',icon:'icon2-192.png',badge:'badge.png'});R.stDone=Date.now();await kvPut(db,R)}}
    if(!R.on)return;
    const now=new Date();const d0=new Date(now);d0.setHours(0,0,0,0);const t0=d0.getTime();
    if(!(R.days||[]).includes(now.getDay())||now.getHours()<R.hour||now.getHours()>=23)return;
    if((R.last||0)>=t0||(R.notified||0)>=t0)return;
    const act=await kvGet(db,'active').catch(()=>null);if(act&&act.w)return;
    const cs=await self.clients.matchAll({type:'window'});if(cs.some(c=>c.visibilityState==='visible'))return;
    await self.registration.showNotification(R.title||'Ferro',{body:R.body||'',tag:'remind',icon:'icon2-192.png',badge:'badge.png'});
    R.notified=Date.now();await kvPut(db,R)}finally{db.close()}}
self.addEventListener('periodicsync',e=>{if(e.tag==='ferro-remind')e.waitUntil(remindCheck().catch(()=>{}))});
