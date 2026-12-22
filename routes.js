'use strict';
/* ===== Creador de rutes (Arnau, 18/12) =====
   Toques el mapa i la ruta segueix camins reals amb BRouter (brouter.de, gratuït, dades d'OpenStreetMap; també dona l'altitud).
   Es desa a S.settings.routes (punts codificats com a polyline) i s'exporta en GPX per obrir-lo amb l'app de Suunto
   (o la de qualsevol rellotge), que la passa al rellotge. Sense connexió o si BRouter falla: línia recta. */
const RT_PROF={trail:['Camins i corriols','hiking-mountain'],road:['Asfalt i pistes','trekking'],free:['Línia recta',null]};
function polyEnc(pts){let o='',pa=0,pb=0;const e=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=0x20){s+=String.fromCharCode((0x20|(v&0x1f))+63);v>>=5}return s+String.fromCharCode(v+63)};
  for(const p of pts){const a=Math.round(p[0]*1e5),b=Math.round(p[1]*1e5);o+=e(a-pa)+e(b-pb);pa=a;pb=b}return o}
function rtStats(pts){let d=0,up=0,down=0,ref=null;
  for(let i=0;i<pts.length;i++){if(i)d+=hav({lat:pts[i-1][0],lon:pts[i-1][1]},{lat:pts[i][0],lon:pts[i][1]});const z=pts[i][2];
    if(z!=null){if(ref==null)ref=z;else if(z-ref>=3){up+=z-ref;ref=z}else if(ref-z>=3){down+=ref-z;ref=z}}}
  return {d:Math.round(d),up:Math.round(up),down:Math.round(down)}}
async function rtSegment(a,b,mode){const p=RT_PROF[mode]&&RT_PROF[mode][1];if(!p)return null;
  const r=await fetch(`https://brouter.de/brouter?lonlats=${a[1].toFixed(6)},${a[0].toFixed(6)}|${b[1].toFixed(6)},${b[0].toFixed(6)}&profile=${p}&alternativeidx=0&format=geojson`);
  if(!r.ok)throw new Error('brouter '+r.status);const j=await r.json();const c=j&&j.features&&j.features[0]&&j.features[0].geometry&&j.features[0].geometry.coordinates;
  if(!Array.isArray(c)||c.length<2)throw new Error('brouter buit');
  return c.filter(x=>isFinite(x[0])&&isFinite(x[1])).map(x=>[+(+x[1]).toFixed(6),+(+x[0]).toFixed(6),isFinite(x[2])?Math.round(x[2]):null])}
function rtGPX(r){const pts=r.pts||[];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Ferro" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(r.name)}</name></metadata><trk><name>${esc(r.name)}</name><trkseg>${pts.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}">${p[2]!=null?`<ele>${p[2]}</ele>`:''}</trkpt>`).join('')}</trkseg></trk></gpx>`}
function rtPts(r){if(r.pts)return r.pts;const ll=polyDecode(r.poly||'');const z=r.ele||[];return ll.map((p,i)=>[p[0],p[1],z[i]!=null?z[i]:null])}
async function rtSend(r){const R={...r,pts:rtPts(r)};const fn=(r.name||'ruta').replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'-').slice(0,40)||'ruta';
  await saveFile(fn+'.gpx',rtGPX(R),'application/gpx+xml');
  toast(window.t('Obre el fitxer amb l\'app de Suunto (o la del teu rellotge) i sincronitza.'))}
function rtEditor(){const T=window.t;let mode=S.settings.rtMode||'trail';const wp=[],segs=[];let M=null,line=null,marks=null;
  const L0=openSheet({title:'🗺️ '+T('Crea una ruta'),full:true,body:`<div class="chips" id="rtm" style="margin-bottom:8px">${Object.entries(RT_PROF).map(([k,v])=>`<button class="chip ${k===mode?'on':''}" data-k="${k}">${T(v[0])}</button>`).join('')}</div>
    <div id="rtmap" class="gmap" style="height:52vh"></div>
    <div class="stats" id="rtst" style="margin:10px 0"></div>
    <div class="row" style="gap:8px;margin-bottom:8px"><button class="btn sm grow" id="rtu">↩ ${T('Desfés')}</button><button class="btn sm grow" id="rtl">🔁 ${T('Torna a l\'inici')}</button></div>
    <button class="btn pri block" id="rts">${ic('check')} ${T('Desa la ruta')}</button>
    <p class="tiny dim" style="margin-top:8px">${T('Toca el mapa per afegir punts. La ruta segueix camins i carrers reals (BRouter, OpenStreetMap).')}</p>`});
  const B=L0.body;const all=()=>segs.reduce((a,s,i)=>a.concat(i?s.slice(1):s),wp.length?[[wp[0][0],wp[0][1],null]]:[]).filter((p,i,A)=>i===0||p[0]!==A[i-1][0]||p[1]!==A[i-1][1]);
  const draw=()=>{const P=all();if(line)line.setLatLngs(P.map(p=>[p[0],p[1]]));if(marks){marks.clearLayers();wp.forEach((p,i)=>window.L.circleMarker(p,{radius:i?5:7,color:'#fff',weight:2,fillColor:i?acc():'#2a2',fillOpacity:1}).addTo(marks))}
    const s=rtStats(P);B.querySelector('#rtst').innerHTML=`<div class="stat"><b>${fKm(s.d)}</b><span>${T('Distància')}</span></div><div class="stat"><b>${s.up} m</b><span>${T('Desnivell +')}</span></div><div class="stat"><b>${wp.length}</b><span>${T('punts')}</span></div>`};
  let busy=false;
  const add=async ll=>{if(busy)return;busy=true;const b=[+ll[0].toFixed(6),+ll[1].toFixed(6)];
    if(!wp.length){wp.push(b);segs.push([[b[0],b[1],null]]);draw();busy=false;return}
    const a=wp[wp.length-1];let seg=null;
    try{seg=await rtSegment(a,b,mode)}catch(e){if(mode!=='free')toast(T('No s\'ha pogut seguir el camí: línia recta'))}
    if(!seg)seg=[[a[0],a[1],null],[b[0],b[1],null]];wp.push(b);segs.push(seg);draw();busy=false};
  B.querySelector('#rtm').onclick=e=>{const c=e.target.closest('.chip');if(!c)return;mode=c.dataset.k;S.settings.rtMode=mode;saveSettings();$$('#rtm .chip',B).forEach(x=>x.classList.toggle('on',x===c))};
  B.querySelector('#rtu').onclick=()=>{if(!wp.length)return;wp.pop();segs.pop();draw()};
  B.querySelector('#rtl').onclick=()=>{if(wp.length>1)add(wp[0])};
  B.querySelector('#rts').onclick=async()=>{const P=all();if(P.length<2){toast(T('Afegeix almenys dos punts'));return}
    const name=await promptSheet(T('Nom de la ruta'),'',T('Ex.: Volta pel bosc'));if(name==null)return;const s=rtStats(P);
    const r={id:'r_'+uid(),name:String(name).trim().slice(0,60)||T('Ruta'),ts:Date.now(),d:s.d,up:s.up,down:s.down,poly:polyEnc(P),ele:P.map(p=>p[2])};
    S.settings.routes=[r,...(S.settings.routes||[])].slice(0,40);await saveSettings();closeSheet(L0);toast('✓ '+T('Ruta desada'));rtActions(r)};
  // centre inicial: l'última activitat amb GPS
  const last=S.workouts.find(w=>w.gps&&w.gps.tr&&w.gps.tr.length);
  makeMap(B.querySelector('#rtmap'),[]).then(o=>{M=o.m;line=o.line;marks=window.L.layerGroup().addTo(M);
    if(last)M.setView([last.gps.tr[0][0],last.gps.tr[0][1]],14);
    else if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>M.setView([p.coords.latitude,p.coords.longitude],14),()=>{},{timeout:8000});
    M.on('click',e=>add([e.latlng.lat,e.latlng.lng]));draw()}).catch(()=>{B.querySelector('#rtmap').innerHTML=`<div class="empty"><p>${T('El mapa necessita connexió.')}</p></div>`});
  draw()}
async function rtActions(r){const T=window.t;
  const v=await menuSheet(esc(r.name),[{label:'⌚ '+T('Envia al rellotge (GPX)'),v:'gpx'},{label:'🗺️ '+T('Mostra al mapa'),v:'map'},{label:'🗑 '+T('Esborra'),v:'del'}]);
  if(v==='gpx')rtSend(r);
  else if(v==='map'){const L0=openSheet({title:'🗺️ '+esc(r.name),full:true,body:`<div id="rvmap" class="gmap" style="height:60vh"></div><div class="small muted" style="margin-top:8px">${fKm(r.d)} · +${r.up} m</div><button class="btn pri block" id="rvg" style="margin-top:10px">⌚ ${T('Envia al rellotge (GPX)')}</button>`});
    makeMap(L0.body.querySelector('#rvmap'),rtPts(r).map(p=>[p[0],p[1]])).catch(()=>{});L0.body.querySelector('#rvg').onclick=()=>rtSend(r)}
  else if(v==='del'){if(!await confirmSheet(T('Esborrar la ruta?'),esc(r.name),T('Esborra'),true))return;S.settings.routes=(S.settings.routes||[]).filter(x=>x.id!==r.id);await saveSettings();toast(T('Ruta esborrada'))}}
function routesSheet(){const T=window.t;const R=S.settings.routes||[];
  const L0=openSheet({title:'🗺️ '+T('Les meves rutes'),body:`<button class="btn pri block" id="rtn" style="margin-bottom:12px">+ ${T('Crea una ruta')}</button>
    ${R.length?`<div class="card list">${R.map(r=>`<div class="li" data-r="${r.id}" style="cursor:pointer"><div class="grow"><b>${esc(r.name)}</b><div class="small muted">${fKm(r.d)} · +${r.up} m</div></div>${ic('dots','dim')}</div>`).join('')}</div>`:`<div class="empty"><p>${T('Encara no tens cap ruta. Crea\'n una i envia-la al rellotge.')}</p></div>`}`});
  L0.body.querySelector('#rtn').onclick=()=>{closeSheet(L0);rtEditor()};
  L0.body.querySelectorAll('[data-r]').forEach(el=>el.onclick=()=>{const r=R.find(x=>x.id===el.dataset.r);if(r){closeSheet(L0);rtActions(r)}})}

/* ===== Ubicació en directe (tipus Beacon) =====
   Durant una activitat amb GPS, cada minut es desa a Firestore live/{clau} la posició (com a molt 300 punts del recorregut).
   La clau és aleatòria (22 caràcters) i només qui té l'enllaç la pot llegir (live.html, sense compte). En acabar s'esborren els punts. */
const LIVE={t:null};
function liveKey(){const a=new Uint8Array(16);crypto.getRandomValues(a);return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function liveUrl(k){return 'https://ferro-app.github.io/live.html#'+k}
function liveReady(){return typeof FB!=='undefined'&&FB.user&&FB.db&&FB.m}
async function livePush(end){if(typeof G==='undefined'||!G||!G.live||!liveReady())return;
  const tr=G.tr||[];const st=Math.max(1,Math.ceil(tr.length/149));const pts=end?[]:tr.filter((p,i)=>i%st===0||i===tr.length-1).slice(-150).flatMap(p=>[p[0],p[1]]); // Firestore no admet llistes dins de llistes
  const nm=String(FB.profile&&FB.profile.name||S.settings.name||'').split(' ')[0].slice(0,40);
  try{await FB.m.setDoc(FB.m.doc(FB.db,'live',G.live),{uid:FB.user.uid,name:nm,sport:G.sport,pts,at:Date.now(),start:G.start,dist:Math.round(G.dist||0),end:!!end})}catch(e){logErr('live: '+e.message)}}
function liveTimer(){clearInterval(LIVE.t);LIVE.t=null;if(typeof G!=='undefined'&&G&&G.live){LIVE.t=setInterval(()=>livePush(),60000);livePush()}}
async function liveToggle(){const T=window.t;if(typeof G==='undefined'||!G||G.nogps)return;
  if(G.live){if(!await confirmSheet(T('Deixar de compartir la ubicació?'),T('L\'enllaç deixarà de mostrar on ets.'),T('Atura')))return;await livePush(true);G.live=null;liveTimer();gpsSave();liveBtn();toast(T('Ja no comparteixes la ubicació'));return}
  if(!liveReady()){toast(T('Per compartir la ubicació, primer entra amb Google a Social.'));return}
  G.live=liveKey();gpsSave();liveTimer();liveBtn();
  await shareText(T('Segueix-me en directe a Ferro')+': '+liveUrl(G.live),liveUrl(G.live),'Ferro')}
async function liveEnd(){if(typeof G!=='undefined'&&G&&G.live){await livePush(true);G.live=null}clearInterval(LIVE.t);LIVE.t=null}
function liveBtn(){const b=document.getElementById('gLive');if(!b||typeof G==='undefined'||!G)return;b.innerHTML=G.live?'📍 '+window.t('En directe · atura'):'📍 '+window.t('Comparteix la ubicació');b.classList.toggle('pri',!!G.live)}
