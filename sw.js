const C='ferro-v13';
const FILES=['./','index.html','app.css','exercises.js','core.js','ui.js','workout.js','io.js','body.js','body3d.js','body3d.json','body3d.bin','tips.js','extra.js','hr.js','gps.js','strava.js','share.js','lib/leaflet.js','lib/leaflet.css','media.js','mob.js','instr.json','app.js','social.js','qrcode.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const same=new URL(e.request.url).origin===self.location.origin;
 e.respondWith(fetch(same?new Request(e.request,{cache:'no-cache'}):e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>{if(cs[0])return cs[0].focus();return self.clients.openWindow('./')}));});
