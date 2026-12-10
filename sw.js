const V='ferro-v25',C=V,IMG='ferro-img',TILES='ferro-tiles',TILE_MAX=1500;
const FILES=['./','index.html','app.css','i18n.js','i18n-es.js','i18n-en.js','exercises.js','programs.js','gen.js','strength.js','badges.js','core.js','ui.js','workout.js','io.js','body.js','body3d.js','body3d.json','body3d.bin','tips.js','extra.js','hr.js','gps.js','strava.js','share.js','guided.js','onboard.js','lib/leaflet.js','lib/leaflet.css','media.js','mob.js','instr.json','app.js','social.js','qrcode.js','manifest.webmanifest','icon2-192.png','icon2-512.png','icon2-maskable.png','favicon.png','badge.png'];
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
    if(u.pathname.includes('/img/'))return e.respondWith(cacheFirst(e.request,IMG));
    return e.respondWith(appFile(e).catch(()=>fetch(e.request)));
  }
  if(/tile\.openstreetmap\.org$/.test(u.hostname))return e.respondWith(cacheFirst(e.request,TILES,TILE_MAX).catch(()=>Response.error()));
  // la resta (Strava, Firebase, CDN...) va directa a la xarxa i no es guarda
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>{if(cs[0])return cs[0].focus();return self.clients.openWindow('./')}));});
