const APP_VERSION='v164';
// a l'APK d'Android (Capacitor) hi ha connectors natius: GPS en segon pla, inici de sessió amb Google
const IS_APK=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
/* veu: el WebView d'Android no parla (speechSynthesis no fa res), a l'APK es fa servir la veu del sistema */
function speak(txt,cut,rate){if(S.settings.sound===false||!txt)return;const T=IS_APK&&window.Capacitor.Plugins&&window.Capacitor.Plugins.TextToSpeech;
  if(T){(cut?T.stop().catch(()=>{}):Promise.resolve()).then(()=>T.speak({text:txt,lang:LOC,rate:rate||1,volume:1,category:'playback'})).catch(()=>{});return}
  if(!('speechSynthesis' in window))return;try{if(cut)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang=LOC;if(rate)u.rate=rate;speechSynthesis.speak(u)}catch(e){}}
if(IS_APK)document.documentElement.classList.add("apk");
/* ===== errors: registre local + avís amb botó de recàrrega (mai pantalla en blanc) ===== */
function errLog(){try{return JSON.parse(localStorage.getItem('ferro-err')||'[]')}catch(e){return []}}
function logErr(msg,stack){try{const L=errLog();L.push({t:Date.now(),v:APP_VERSION,m:String(msg).slice(0,300),s:String(stack||'').slice(0,800)});localStorage.setItem('ferro-err',JSON.stringify(L.slice(-30)))}catch(e){}
  showErrBanner()}
let _errShown=false;
function showErrBanner(){if(_errShown||!document.body)return;_errShown=true;
  const d=document.createElement('div');d.id='errbar';d.setAttribute('role','alert');
  d.innerHTML='<span>Alguna cosa ha fallat. Les teves dades estan bé.</span><button id="errdet">Detalls</button><button id="errre">Recarrega</button><button id="errx" aria-label="Tanca">✕</button>';
  document.body.appendChild(d);d.querySelector('#errre').onclick=()=>{try{flushActive()}catch(e){}location.reload()};d.querySelector('#errx').onclick=()=>{d.remove();_errShown=false};d.querySelector('#errdet').onclick=()=>{d.remove();_errShown=false;showErrLog()}}
addEventListener('error',e=>{if(e.message&&!/ResizeObserver|Script error/.test(e.message))logErr(e.message,(e.error&&e.error.stack)||`${e.filename}:${e.lineno}:${e.colno}`)});
addEventListener('unhandledrejection',e=>{const r=e.reason;const m=r&&r.message||String(r);if(/AbortError|NotAllowedError|NotFoundError|share|bluetooth|cancel/i.test(m))return;logErr(m,r&&r.stack)});
function showErrLog(){const L=errLog();const txt=L.map(x=>`${new Date(x.t).toLocaleString(LOC)} ${x.v}\n${x.m}\n${x.s}`).join('\n\n')||'Cap error registrat 👍';
  const S0=openSheet({title:'Registre d\'errors',full:true,body:`<p class="small muted">Si alguna cosa falla, copia això i envia-m'ho.</p><pre class="tiny" style="white-space:pre-wrap;word-break:break-all;max-height:55vh;overflow:auto">${esc(txt)}</pre>
    <div class="row"><button class="btn grow" id="ecp">Copia</button><button class="btn grow" id="ecl">Buida</button></div>`});
  S0.body.querySelector('#ecp').onclick=()=>navigator.clipboard.writeText(txt).then(()=>toast('Copiat'));
  S0.body.querySelector('#ecl').onclick=()=>{localStorage.removeItem('ferro-err');closeSheet(S0);toast('Registre buidat')}}
'use strict';
/* ===== utilitats ===== */
const $=(s,el=document)=>el.querySelector(s);
const $$=(s,el=document)=>[...el.querySelectorAll(s)];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:null};
const round=(n,d=1)=>{const p=10**d;return Math.round(n*p)/p};
const DEC=LANG==='en'?'.':',';
const _NF={};const fmtN=(n,d=1)=>n==null?'':(_NF[d]||(_NF[d]=new Intl.NumberFormat(LOC,{maximumFractionDigits:d}))).format(Math.round(n*10**d)/10**d);
const DAY=864e5;

/* ===== icones (traç) ===== */
const IC={filter:'<path d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/>',
home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
dumb:'<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
dots:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
back:'<path d="M15 5l-7 7 7 7"/>',
chev:'<path d="M6 9l6 6 6-6"/>',
right:'<path d="M9 5l7 7-7 7"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
play:'<path d="M7 4.5v15l12-7.5z"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
folder:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
down:'<path d="M12 5v14M19 12l-7 7-7-7"/>',
link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
swap:'<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
note:'<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
download:'<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>',
upload:'<path d="M12 20V8M6 13l6-6 6 6M4 4h16"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
ruler:'<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
fire:'<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z"/>',
share:'<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
minus:'<path d="M5 12h14"/>',
min:'<path d="M6 9l6 6 6-6"/>',
replay:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
};
const ic=(n,cls='')=>`<svg class="i ${cls}" viewBox="0 0 24 24">${IC[n]||''}</svg>`;

/* ===== base de dades (IndexedDB) ===== */
const STORES=['ex','routines','folders','workouts','measures','kv'];
const DB={
  db:null,
  open(){return new Promise((res,rej)=>{const r=indexedDB.open('ferro',1);
    r.onupgradeneeded=()=>{const d=r.result;STORES.forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})})};
    r.onsuccess=()=>{DB.db=r.result;res()};r.onerror=()=>rej(r.error)})},
  tx(s,m){return DB.db.transaction(s,m).objectStore(s)},
  all(s){return new Promise((res,rej)=>{const r=DB.tx(s,'readonly').getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  put(s,o){return new Promise((res,rej)=>{const r=DB.tx(s,'readwrite').put(clone(o));r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  putMany(s,arr){return new Promise((res,rej)=>{const t=DB.db.transaction(s,'readwrite');const st=t.objectStore(s);arr.forEach(o=>st.put(clone(o)));t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})},
  get(s,id){return new Promise((res,rej)=>{const r=DB.tx(s,'readonly').get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  del(s,id){return new Promise((res,rej)=>{const r=DB.tx(s,'readwrite').delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  clear(s){return new Promise((res,rej)=>{const r=DB.tx(s,'readwrite').clear();r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
};

/* ===== estat ===== */
const DEF_SETTINGS={id:'settings',unit:'kg',rest:90,sound:true,vibrate:true,wake:true,autoPause:true,liveNotif:true,weather:true,dem:true,gpsRaw:true,ready:true,notify:false,weekGoal:3,theme:'dark',rpe:false,bar:20,plates:[25,20,15,10,5,2.5,1.25],lastBackup:0,name:'',heightCm:null,inc:2.5};
const S={ex:new Map(),routines:[],folders:[],workouts:[],measures:[],settings:{...DEF_SETTINGS},active:null,ui:{tab:'home',stack:[]}};

const exName=(ca,en,es)=>LANG==='en'?en:LANG==='es'?(es||en):ca;
function buildLibrary(){
  const lib=[];
  EX_RAW.trim().split('\n').forEach(l=>{const [en,ca,m,e,t,sec]=l.split('|');
    lib.push({id:'x_'+norm(en).replace(/ /g,'_'),en,name:exName(ca,en,(typeof EX_ES!=='undefined'&&EX_ES[en])||''),ca,es:(typeof EX_ES!=='undefined'&&EX_ES[en])||'',img:(typeof EX_IMG!=='undefined'&&EX_IMG[en])||null,muscle:m,equip:e,type:t,sec:sec?sec.split(',').filter(Boolean):[],custom:false})});
  if(typeof EX_MOB_RAW!=='undefined')EX_MOB_RAW.trim().split('\n').forEach(l=>{const [en,ca,m,e,t]=l.split('|');
    lib.push({id:'x_'+norm(en).replace(/ /g,'_'),en,name:exName(ca,en,EX_ES[en]||''),ca,es:EX_ES[en]||'',img:EX_IMG[en]||null,muscle:m,equip:e,type:t,sec:[],cat:'mob',custom:false})});
  return lib;
}
async function loadAll(){
  if(!DB.db)await DB.open();
  const [ex,ro,fo,wo,me,kv]=await Promise.all(STORES.map(s=>DB.all(s)));
  const lib=buildLibrary();
  const stored=new Map(ex.map(e=>[e.id,e]));
  // biblioteca base + modificacions guardades + personalitzats
  lib.forEach(e=>{const s=stored.get(e.id);S.ex.set(e.id,s?{...e,...s,name:s.renamed?s.name:e.name,img:e.img,es:e.es,cat:e.cat,custom:false}:e)});
  ex.forEach(e=>{if(!S.ex.has(e.id))S.ex.set(e.id,e)});
  S.routines=ro.sort((a,b)=>(a.order??0)-(b.order??0));
  S.folders=fo.sort((a,b)=>(a.order??0)-(b.order??0));
  S.workouts=wo.sort((a,b)=>b.start-a.start);
  // activitats GPS d'abans de la v108: el temps en moviment podia sortir més gran que el total
  S.workouts.forEach(w=>{const g=w.gps;if(g&&g.elapsed>0&&g.moving>g.elapsed)g.moving=g.elapsed});
  S.measures=me.sort((a,b)=>b.date-a.date);
  const st=kv.find(k=>k.id==='settings');if(st)S.settings={...DEF_SETTINGS,...st};
  const act=kv.find(k=>k.id==='active');if(act&&act.w)S.active=act.w;
  await mergeCustomIntoLibrary(lib);
  invalidate();
}
// Exercicis personalitzats (p. ex. de la importació de Hevy) que ara ja són a la biblioteca: s'hi fusionen
async function mergeCustomIntoLibrary(lib){
  const idx=new Map();lib.forEach(e=>idx.set(norm(e.en),e.id));
  if(typeof EX_ALIAS!=='undefined')Object.entries(EX_ALIAS).forEach(([h,en])=>{const id=idx.get(norm(en));if(id)idx.set(norm(h),id)});
  const remap=new Map();
  // exercicis de la biblioteca que s'han fusionat amb un altre
  const LIB_RENAMED={x_dead_hang_mobility:'x_dead_hang'};
  const used=new Set();S.workouts.forEach(w=>(w.exercises||[]).forEach(x=>used.add(x.exId)));S.routines.forEach(r=>(r.exercises||[]).forEach(x=>used.add(x.exId)));
  Object.entries(LIB_RENAMED).forEach(([a,b])=>{if(used.has(a)&&!S.ex.has(a)&&S.ex.has(b))remap.set(a,b)});
  const keepType=[];
  [...S.ex.values()].forEach(e=>{if(!e.custom)return;const id=idx.get(norm(e.en||e.name))||idx.get(norm(e.name));if(id&&id!==e.id){remap.set(e.id,id);const L=S.ex.get(id);if(L&&e.type&&TYPES[e.type]&&e.type!==L.type)keepType.push([id,e.type])}});
  if(!remap.size)return;
  for(const [id,t] of keepType){const L=S.ex.get(id);const o={...L,type:t,edited:true};S.ex.set(id,o);await DB.put('ex',o)}
  const fix=list=>{let ch=false;(list||[]).forEach(x=>{const n=remap.get(x.exId);if(n){x.exId=n;ch=true}});return ch};
  const ws=S.workouts.filter(w=>fix(w.exercises));const rs=S.routines.filter(r=>fix(r.exercises));
  if(S.active&&fix(S.active.exercises))saveActive();
  if(ws.length)await DB.putMany('workouts',ws);if(rs.length)await DB.putMany('routines',rs);
  for(const id of remap.keys()){if(S.ex.has(id)&&S.ex.get(id).custom){S.ex.delete(id);await DB.del('ex',id)}}
  console.log('Ferro: fusionats',remap.size,'exercicis personalitzats amb la biblioteca');
}
const saveSettings=()=>DB.put('kv',S.settings);
const saveActive=()=>DB.put('kv',{id:'active',w:S.active});
let _saveT=null;
function saveActiveSoon(){clearTimeout(_saveT);_saveT=setTimeout(()=>{_saveT=null;saveActive()},250)}
function flushActive(){if(_saveT){clearTimeout(_saveT);_saveT=null;if(S.active)saveActive()}}
addEventListener('pagehide',flushActive);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushActive()});

/* ===== unitats ===== */
const LB=2.20462;
const U=()=>S.settings.unit;
const toDisp=kg=>kg==null?null:(U()==='lb'?round(kg*LB,1):round(kg,2));
const fromDisp=v=>v==null?null:(U()==='lb'?v/LB:v);
const fW=(kg,d=1)=>kg==null?'–':fmtN(toDisp(kg),d)+' '+U();
const fVol=kg=>{const v=toDisp(kg)||0;return v>=10000?fmtN(v/1000,1)+(U()==='lb'?'k lb':' t'):fmtN(v,0)+' '+U()};
const fDur=s=>{if(s==null)return'';s=Math.max(0,Math.round(+s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`};
const fDurLong=s=>{s=Math.max(0,Math.round((+s||0)/60));const h=Math.floor(s/60),m=s%60;return h?`${h} h ${m} min`:`${m} min`};
const parseDur=v=>{if(v==null||v==='')return null;v=String(v).trim();
  // al mòbil el teclat numèric no té «:»: també valen «.», «,» o espai (1.30 = 1:30)
  if(/[:.,' h]/.test(v)){const q=v.split(/[:.,' h]+/).filter(x=>x!=='');if(!q.length)return null;if(q.length===2&&q[1].length===1&&!v.includes(':'))return Math.round(parseFloat(q[0]+'.'+q[1])*60); // 1,5 = 1 min i mig
  const p=q.map(x=>parseInt(x)||0);return p.length>=3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]}
  if(!/^\d+$/.test(v))return null;
  // només xifres: 45 = 45 s, 130 = 1:30, 1230 = 12:30, 13000 = 1:30:00 (si els segons no passen de 59)
  const n=parseInt(v);if(v.length<=2)return n;const ss=n%100,mm=Math.floor(n/100)%100,hh=Math.floor(n/10000);
  if(ss>59||(v.length>4&&mm>59))return n;return hh*3600+mm*60+ss};
const fDist=m=>m==null?'–':(m>=1000?fmtN(m/1000,2)+' km':fmtN(m,0)+' m');

/* ===== dates ===== */
const MES=['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
const MESC=['gen','febr','març','abr','maig','juny','jul','ag','set','oct','nov','des'];
const DIES=['diumenge','dilluns','dimarts','dimecres','dijous','divendres','dissabte'];
const deMes=m=>(/^[aeiou]/.test(MES[m])?"d'":'de ')+MES[m];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fDate=t=>{const d=new Date(t);if(LANG!=='ca'){const y=d.getFullYear()!==new Date().getFullYear();return cap(dtf('dl'+y,{weekday:'long',day:'numeric',month:'long',...(y?{year:'numeric'}:{})}).format(d))}return cap(`${DIES[d.getDay()]} ${d.getDate()} ${deMes(d.getMonth())}${d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():''}`)};
const fDateS=t=>{const d=new Date(t);if(LANG!=='ca'){const y=d.getFullYear()!==new Date().getFullYear();return dtf('ds'+y,{day:'numeric',month:'short',...(y?{year:'2-digit'}:{})}).format(d)}return `${d.getDate()} ${MESC[d.getMonth()]}${d.getFullYear()!==new Date().getFullYear()?' '+String(d.getFullYear()).slice(2):''}`};
// formats de data reutilitzats: crear-ne un de nou a cada fila alentia molt les llistes
const _DF={};const dtf=(k,o)=>_DF[k]||(_DF[k]=new Intl.DateTimeFormat(LOC,o));
const fTime=t=>dtf('t',{hour:'2-digit',minute:'2-digit'}).format(t);
const weekStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()}; // amb setDate: els canvis d'hora (març/octubre) no parteixen la setmana
/* inici de la setmana de fa n setmanes (n negatiu = setmanes endavant), sense desquadrar-se amb el canvi d'hora */
const weekAgo=(ws,n)=>{const d=new Date(ws);d.setDate(d.getDate()-7*n);return d.getTime()};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const relDay=t=>{const a=new Date();a.setHours(0,0,0,0);const b=new Date(t);b.setHours(0,0,0,0);const n=Math.round((a-b)/DAY);const L=typeof LANG!=='undefined'?LANG:'ca';return n===0?({ca:'avui',es:'hoy',en:'today'})[L]||'avui':n===1?({ca:'ahir',es:'ayer',en:'yesterday'})[L]||'ahir':n<7?(L==='en'?`${n} days ago`:L==='es'?`hace ${n} días`:`fa ${n} dies`):fDateS(t)};

/* ===== exercicis ===== */
const exOf=id=>S.ex.get(id)||{id,name:'Exercici eliminat',muscle:'other',equip:'other',type:'wr',sec:[]};
const usesW=t=>['wr','wbw','abw','wd','wt'].includes(t);
const usesR=t=>['wr','bw','wbw','abw'].includes(t);
const usesT=t=>['dur','dist','wt'].includes(t);
const usesD=t=>['dist','wd'].includes(t);
const initials=n=>{const w=n.replace(/\(.*?\)/g,'').split(/\s+/).filter(x=>x.length>2||/^[A-Z]/.test(x));return ((w[0]||n)[0]+(w[1]?w[1][0]:'')).toUpperCase()};
const avatar=e=>e.img?`<div class="av img"><img src="img/${esc(e.img)}_0.jpg" loading="lazy" alt=""></div>`:`<div class="av" style="background:${MUSCLE_COL[e.muscle]||'#64748b'}">${esc(initials(e.name))}</div>`;

/* ===== càlculs ===== */
const e1rm=(w,r)=>(!w||!r)?0:r===1?w:w*(1+r/30);
const isWork=s=>s.done!==false&&s.type!=='w';
function setVol(s,t){if(!['wr','wbw'].includes(t))return 0;return (s.w||0)*(s.r||0)}
function wkStats(w){
  let vol=0,sets=0,reps=0;
  // exercicis d'un sol costat: les reps són per costat, i el volum compta els dos costats
  w.exercises.forEach(x=>{const t=exOf(x.exId).type,k=x.uni?2:1;x.sets.forEach(s=>{if(s.done===false)return;sets++;reps+=(s.r||0)*k;if(s.type!=='w')vol+=setVol(s,t)*k})});
  return {vol,sets,reps,dur:w.end&&w.start?Math.max(0,(w.end-w.start)/1000):0};
}
/* molèsties: músculs que l'usuari ha marcat; avisa quan un exercici els treballa */
const soreSet=()=>new Set(Array.isArray(S.settings.sore)?S.settings.sore:[]);
function soreHit(e){const s=soreSet();if(!s.size||!e)return [];return [e.muscle,...(e.sec||[])].filter((m,i,a)=>m&&s.has(m)&&a.indexOf(m)===i)}
/* tipus efectiu d'un exercici dins d'un entrenament: es pot registrar per temps (x.tmode='dur') */
const xType=x=>x&&(x.tmode==='dur'||x.tmode==='bw')?x.tmode:exOf(x.exId).type;
function fmtSet(s,t){
  const p=[];
  if(s&&s.t&&s.r==null&&['bw','wbw','abw'].includes(t))t='dur';else if(s&&s.r!=null&&!s.t&&t==='dur')t='bw';
  if(t==='wr')p.push(`${fmtN(toDisp(s.w||0),2)} ${U()} × ${s.r??0}`);
  else if(t==='bw')p.push(`${s.r??0} reps`);
  else if(t==='wbw')p.push(s.w?`+${fmtN(toDisp(s.w),2)} ${U()} × ${s.r??0}`:`${s.r??0} reps`);
  else if(t==='abw')p.push(s.w?`−${fmtN(toDisp(s.w),2)} ${U()} × ${s.r??0}`:`${s.r??0} reps`);
  else if(t==='dur')p.push(fDur(s.t||0));
  else if(t==='dist')p.push([s.d!=null?fDist(s.d):'',s.t?fDur(s.t):''].filter(Boolean).join(' · '));
  else if(t==='wd')p.push(`${fmtN(toDisp(s.w||0),2)} ${U()} · ${fDist(s.d)}`);
  else if(t==='wt')p.push(`${fmtN(toDisp(s.w||0),2)} ${U()} · ${fDur(s.t||0)}`);
  if(s.rpe)p.push(`@${s.rpe}`);
  return p.join(' ');
}
/* índex d'historial per exercici (lazy) */
let _hist=null;
function invalidate(){_hist=null;if(typeof _prCache!=='undefined')_prCache.clear();if(typeof _xpC!=='undefined')_xpC.n=-1}
function hist(){
  if(_hist)return _hist;
  _hist=new Map();
  for(let i=S.workouts.length-1;i>=0;i--){const w=S.workouts[i];
    w.exercises.forEach(x=>{if(!_hist.has(x.exId))_hist.set(x.exId,[]);_hist.get(x.exId).push({w,x})})}
  _hist.forEach(a=>a.reverse()); // més recent primer
  return _hist;
}
function exHistory(id){return hist().get(id)||[]}
function lastSets(id,excludeWid){const h=exHistory(id).find(e=>e.w.id!==excludeWid);return h?h.x.sets:null}
/* rècords d'un exercici; before=timestamp (exclusiu) per detectar PR durant l'entrenament */
function recNew(){return {w:null,e1:null,vol:null,r:null,t:null,d:null,sessVol:null,reps:{}}}
/* afegeix les sèries d'un exercici d'un entrenament als rècords R */
function recAdd(R,w,x,t){let sv=0;
    x.sets.forEach(s=>{if(!isWork(s))return;
      const vol=setVol(s,t);sv+=vol;
      if(usesW(t)&&s.w!=null&&(t!=='abw')&&(!R.w||s.w>R.w.v))R.w={v:s.w,r:s.r,at:w.start,wid:w.id};
      if(t==='abw'&&s.r&&s.w!=null&&(!R.w||s.w<R.w.v))R.w={v:s.w,r:s.r,at:w.start,wid:w.id};
      if(['wr','wbw'].includes(t)&&s.w&&s.r&&s.r<=15){const e=e1x(s.w,s.r,t);if(!R.e1||e>R.e1.v)R.e1={v:e,w:s.w,r:s.r,at:w.start,wid:w.id}}
      if(vol&&(!R.vol||vol>R.vol.v))R.vol={v:vol,w:s.w,r:s.r,at:w.start,wid:w.id};
      if(s.r&&(!R.r||s.r>R.r.v))R.r={v:s.r,w:s.w,at:w.start,wid:w.id};
      if(t==='wbw'&&s.r&&!s.w&&(!R.rbw||s.r>R.rbw.v))R.rbw={v:s.r,at:w.start,wid:w.id};
      if(s.t&&(!R.t||s.t>R.t.v))R.t={v:s.t,at:w.start,wid:w.id};
      if(s.d&&(!R.d||s.d>R.d.v))R.d={v:s.d,t:s.t,at:w.start,wid:w.id};
      if(usesW(t)&&t!=='abw'&&s.r&&s.w!=null){const k=Math.min(s.r,20);if(!R.reps[k]||s.w>R.reps[k].w)R.reps[k]={w:s.w,at:w.start}}
    });
    if(sv&&(!R.sessVol||sv>R.sessVol.v))R.sessVol={v:sv,at:w.start,wid:w.id}}
/* rècords d'un exercici; before=timestamp (exclusiu) per detectar PR durant l'entrenament */
function records(id,before=Infinity,excludeWid=null){
  const t=exOf(id).type;const R=recNew();
  const H=exHistory(id);for(let i=H.length-1;i>=0;i--){const {w,x}=H[i];if(w.start>=before||w.id===excludeWid)continue;recAdd(R,w,x,t)} // del més antic al més nou, com prAll
  return R;
}
/* comprova si una sèrie bat algun rècord; retorna llista de tipus */
function setPRs(s,t,R){
  if(!isWork(s))return[];const out=[];
  if(['wr','wbw'].includes(t)){
    if(s.w&&s.r&&R.w&&s.w>R.w.v)out.push('pes');
    if(s.w&&s.r&&s.r<=15&&R.e1&&e1x(s.w,s.r,t)>R.e1.v+0.01)out.push('màxim');
    const v=setVol(s,t);if(v&&R.vol&&v>R.vol.v)out.push('pes total');
    // dominades, fons…: sense llast també compten les repeticions
    if(t==='wbw'&&!s.w&&s.r&&R.rbw&&s.r>R.rbw.v)out.push('reps');
  }else if(['bw','abw'].includes(t)){if(s.r&&R.r&&s.r>R.r.v)out.push('reps');
    // assistides: menys ajuda amb les mateixes repeticions o més també és un rècord
    if(t==='abw'&&s.w!=null&&s.r&&R.w&&s.w<R.w.v&&s.r>=(R.w.r||0))out.push('assistència')}
  else if(t==='dur'){if(s.t&&R.t&&s.t>R.t.v)out.push('temps')}
  else if(t==='dist'){if(s.d&&R.d&&s.d>R.d.v)out.push('distància')}
  return out;
}
/* rècords d'un exercici dins un entrenament: per a cada tipus, la sèrie que el bat de veritat (la millor de la sessió).
   Abans es mostrava una sola sèrie amb tots els tipus (p. ex. "50 kg × 12 · pes" quan el pes màxim era la de 60 kg) */
function exPRs(x,t,R){let Rr;try{Rr=JSON.parse(JSON.stringify(R))}catch(e){Rr=R}const by={};
  x.sets.forEach(s=>{const p=setPRs(s,t,Rr);p.forEach(k=>by[k]=s);recAdd(Rr,{start:0,id:''},{sets:[s]},t)});
  const kinds=Object.keys(by);if(!kinds.length)return null;const g=new Map();kinds.forEach(k=>{const s=by[k];if(!g.has(s))g.set(s,[]);g.get(s).push(k)});
  return {kinds,txt:[...g].map(([s,ks])=>`${fmtSet(s,t)} · ${ks.join(', ')}`).join(' · ')}}
/* músculs treballats (sèries efectives, secundaris compten 0.5) */
function muscleSets(from,to=Infinity){
  const m={};
  S.workouts.forEach(w=>{if(w.start<from||w.start>=to)return;
    w.exercises.forEach(x=>{const e=exOf(x.exId);const n=x.sets.filter(isWork).length;if(!n)return;
      m[e.muscle]=(m[e.muscle]||0)+n;(e.sec||[]).forEach(s=>m[s]=(m[s]||0)+n*.5)})});
  return m;
}

/* ===== neteja de dades que venen de fora (enllaços, còpies, núvol) ===== */
const _ID=/^[\w.\-]{1,100}$/;
const safeId=(v,pre='x')=>typeof v==='string'&&_ID.test(v)?v:pre+'_'+uid();
const safeStr=(v,n=2000)=>v==null?'':String(v).slice(0,n);
const safeNum=v=>v==null||v===''?null:(Number.isFinite(+v)?+v:null);
function cleanEx(e){if(!e||typeof e!=='object')return null;
  return {...pickObj(e,['notes','edited','timer','rest','fav','hidden','unit','es']),id:safeId(e.id,'c'),name:safeStr(e.name,120)||'Exercici',en:safeStr(e.en||e.name,120),
    muscle:MUSCLES[e.muscle]?e.muscle:'other',equip:EQUIP[e.equip]?e.equip:'other',type:TYPES[e.type]?e.type:'wr',
    sec:Array.isArray(e.sec)?e.sec.filter(m=>MUSCLES[m]):[],img:typeof e.img==='string'&&/^[\w\-]{1,80}$/.test(e.img)?e.img:null,custom:!!e.custom,
    notes:safeStr(e.notes),es:safeStr(e.es,120)}}
function pickObj(o,keys){const r={};keys.forEach(k=>{if(o[k]!=null&&typeof o[k]!=='function'&&typeof o[k]!=='object')r[k]=o[k]});return r}
function cleanSet(z){const t=['n','w','f','d','x','dr'].includes(z&&z.type)?z.type:(z&&typeof z.type==='string'&&/^[a-z]{1,3}$/.test(z.type)?z.type:'n');
  const o={type:t,w:safeNum(z&&z.w),r:safeNum(z&&z.r),t:safeNum(z&&z.t),d:safeNum(z&&z.d)};
  ['r2','rpe','pain','pct'].forEach(k=>{if(z&&z[k]!=null)o[k]=safeNum(z[k])});if(z&&typeof z.note==='string'&&z.note.trim())o.note=safeStr(z.note,140);if(z&&'done' in z)o.done=!!z.done;if(z&&z.pr)o.pr=!!z.pr;return o}
const isCardio=id=>{const e=exOf(id);return !!e&&e.cat==='cardio'};
/* càrrega a demanda: mòduls que només calen en tocar un botó (fan l'arrencada més lleugera) */
const _lj={};function loadJS(src){return _lj[src]||(_lj[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{delete _lj[src];rej(new Error('network: '+src))};document.head.appendChild(s)}))}
function lazyFn(name,src){const stub=async(...a)=>{try{await loadJS(src)}catch(e){toast(errMsg(e));return}if(window[name]===stub){toast(errMsg(''));return}return window[name](...a)};window[name]=stub}
lazyFn('shareCards','share.js');lazyFn('replayWorkout','replay.js');
/* errors en llenguatge planer: què ha passat i què pots fer (el detall tècnic va al registre d'errors) */
function errMsg(e){const m=String(e&&(e.code||e.message)||e||'');try{logErr('[toast] '+m)}catch(x){}
  if(/network|failed to fetch|offline|unavailable|timeout|timed out|ERR_INTERNET|load failed/i.test(m))return t('Sense connexió o el servidor no respon. Torna-ho a provar d\'aquí a una estona.');
  if(/quota|resource-exhausted|429|rate/i.test(m))return t('S\'ha arribat al límit d\'ús gratuït. Torna-ho a provar demà.');
  if(/401|unauthori[sz]ed|invalid.grant|token|expired|requires-recent-login/i.test(m))return t('La sessió ha caducat. Torna a connectar el compte.');
  if(/403|permission|denied|not.allowed/i.test(m))return t('Falta un permís. Revisa\'l a la configuració del mòbil i torna-ho a provar.');
  if(/popup-closed|cancel+ed|user.cancel|abort/i.test(m))return t('Cancel·lat.');
  if(/popup-blocked/i.test(m))return t('El navegador ha bloquejat la finestra. Torna-ho a provar.');
  if(/bluetooth|gatt|ble/i.test(m))return t('No s\'ha pogut parlar amb la banda. Comprova que estigui posada i el Bluetooth activat.');
  return t('Alguna cosa ha fallat. Torna-ho a provar; si continua, mira Configuració → Avançat → Registre d\'errors.')}
/* descans automàtic: els multiarticulars pesats necessiten més recuperació que els d'aïllament (de Salles et al. 2009; Schoenfeld et al. 2016) */
function autoRest(id){const e=exOf(id);if(e.cat==='mob')return 30;if(e.type==='dur')return 45;
  const big=['quads','hams','glutes','chest','lats','upper','lower','full'].includes(e.muscle);
  if(big&&['bar','smith','ez'].includes(e.equip))return 150;if(big&&['mach','db','kb','plate','cable'].includes(e.equip))return 105;
  if(['biceps','triceps','forearms','calves','abs','neck','abduct','adduct','traps'].includes(e.muscle)||(e.muscle==='shoulders'&&e.equip!=='bar'))return 60;return 90}
// qui ja havia triat un descans fix diferent del de sèrie (90 s) el conserva
const restFixed=()=>S.settings.restAuto===false||(S.settings.restAuto==null&&S.settings.rest!==90);
const restFor=x=>x.rest??((S.settings.exRest||{})[x.exId]??(isCardio(x.exId)?0:restFixed()?S.settings.rest:autoRest(x.exId)));
function cleanTimer(t){if(!t||typeof t!=='object')return undefined;return {mode:t.mode==='int'?'int':'cd',rounds:Math.min(99,safeNum(t.rounds)||0),work:safeNum(t.work)||0,rest:safeNum(t.rest)||0,secs:safeNum(t.secs)||0}}
function cleanBlock(x){const o={...x,exId:safeId(x&&x.exId,'c'),notes:safeStr(x&&x.notes),rest:safeNum(x&&x.rest),ss:x&&x.ss!=null?(typeof x.ss==='number'&&isFinite(x.ss)?x.ss:safeStr(x.ss,40).replace(/[^\w\-]/g,'')):null,
  sets:Array.isArray(x&&x.sets)?x.sets.map(cleanSet):[]};
  // camps niats: només valors coneguts (dades que poden venir d'un enllaç o d'una còpia)
  if('timer' in o){const t=cleanTimer(o.timer);if(t)o.timer=t;else delete o.timer}
  if('tmode' in o&&!['dur','bw','reps'].includes(o.tmode))delete o.tmode;
  if('tempo' in o){if(!(typeof o.tempo==='string'&&/^[0-9X]{1,2}(-[0-9X]{1,2}){3}$/.test(o.tempo)))delete o.tempo}
  if('uni' in o)o.uni=o.uni===true;
  if('voice' in o)o.voice=Array.isArray(o.voice)?o.voice.filter(v=>v&&typeof v==='object').map(v=>({id:safeStr(v.id,60).replace(/[^\w\-]/g,''),d:safeNum(v.d)||0})):[];
  return o}
function cleanRoutine(r){if(!r||typeof r!=='object')return null;return {...r,id:safeId(r.id,'r'),name:safeStr(r.name,120),notes:safeStr(r.notes),folderId:r.folderId?safeId(r.folderId,'f'):null,
  order:safeNum(r.order)||0,exercises:Array.isArray(r.exercises)?r.exercises.map(cleanBlock):[]}}
function cleanWorkout(w){if(!w||typeof w!=='object')return null;const o={...w,id:safeId(w.id,'w'),name:safeStr(w.name,120),notes:safeStr(w.notes),start:safeNum(w.start)||Date.now(),end:safeNum(w.end),
  routineId:w.routineId?safeId(w.routineId,'r'):null,exercises:Array.isArray(w.exercises)?w.exercises.map(cleanBlock):[]};
  if(o.gps&&typeof o.gps==='object'){o.gps={...o.gps,sport:safeStr(o.gps.sport,30).replace(/[^\w]/g,''),unit:safeNum(o.gps.unit)||1000}}else delete o.gps;
  if(o.gps){const g=o.gps;['dist','moving','elapsed','up','down'].forEach(k=>g[k]=safeNum(g[k])||0);g.splits=Array.isArray(g.splits)?g.splits.map(x=>Array.isArray(x)?x.map(safeNum):safeNum(x)):[];
    g.tr=Array.isArray(g.tr)?g.tr.filter(Array.isArray).map(p=>p.map(safeNum)):[];if('splitHr' in g)g.splitHr=Array.isArray(g.splitHr)?g.splitHr.map(safeNum):undefined;if(g.laps)g.laps=Array.isArray(g.laps)?g.laps.slice(0,200).filter(l=>l&&typeof l==='object').map(l=>({t:safeNum(l.t)||0,d:safeNum(l.d)||0,...(['wu','work','rest','cd'].includes(l.k)?{k:l.k}:{})})):undefined}
  if(o.hr){const h=o.hr;o.hr=h&&typeof h==='object'&&!Array.isArray(h)?{avg:safeNum(h.avg),max:safeNum(h.max),min:safeNum(h.min),s:Array.isArray(h.s)?h.s.filter(Array.isArray).map(p=>p.map(safeNum)):[]}:null}
  if(o.strava)o.strava={id:String(safeNum(o.strava.id)||''),...(o.strava.imported?{imported:true}:{}),...(safeNum(o.strava.at)?{at:safeNum(o.strava.at)}:{}),...(o.strava.dev?{dev:safeStr(o.strava.dev,60)}:{}),...(safeNum(o.strava.ferroUp)?{ferroUp:String(safeNum(o.strava.ferroUp))}:{})};if('hc' in o)o.hc=safeStr(o.hc,80).replace(/[^\w\-]/g,'');
  if('pain' in o)o.pain=o.pain&&typeof o.pain==='object'?{lvl:o.pain.lvl==null?null:Math.max(0,Math.min(10,safeNum(o.pain.lvl)||0)),zone:safeStr(o.pain.zone,60),...(['l','r','b'].includes(o.pain.side)?{side:o.pain.side}:{})}:null;
  if('kcal' in o)o.kcal=safeNum(o.kcal);if('priv' in o)o.priv=o.priv===true;if('mood' in o)o.mood=o.mood==null?null:Math.max(1,Math.min(5,Math.round(safeNum(o.mood)||3)));return o}
function cleanFolder(f){return f&&typeof f==='object'?{id:safeId(f.id,'f'),name:safeStr(f.name,80),order:safeNum(f.order)||0}:null}
function cleanMeasure(m){if(!m||typeof m!=='object')return null;const o={id:safeId(m.id,'m'),date:safeNum(m.date)||Date.now()};
  Object.keys(m).forEach(k=>{if(k!=='id'&&k!=='date'&&/^[a-zA-Z]{1,20}$/.test(k))o[k]=typeof m[k]==='string'?safeStr(m[k],500):safeNum(m[k])});return o}
function cleanBackup(d){return {exercises:(d.exercises||[]).map(cleanEx).filter(Boolean),routines:(d.routines||[]).map(cleanRoutine).filter(Boolean),
  folders:(d.folders||[]).map(cleanFolder).filter(Boolean),workouts:(d.workouts||[]).map(cleanWorkout).filter(Boolean),measures:(d.measures||[]).map(cleanMeasure).filter(Boolean)}}

/* ===== calories =====
   Amb pulsòmetre: fórmula de Keytel (2005) amb FC mitjana, pes, edat i sexe (si no se sap el sexe, mitjana de les dues).
   Sense: MET de l'activitat × pes × hores (Compendium of Physical Activities). */
const SPORT_MET={walk:3.5,hike:6,run:9.8,trail:10,bike:7.5,mtb:8.5,skate:7,ski:7,xc:9,swim:8,row:7,sup:6,yoga:2.5,pilates:3,stretch:2.3,padel:6,tennis:7.3,football:7,basket:6.5,volley:4,handball:8,
  climb:8,martial:10,boxing:9,dance:5,hiit:8,spin:8.5,treadmill:9,elliptical:5,rowerg:7,swimpool:8,castells:4,custom:5};
/* 1RM estimat: en exercicis amb llast (dominades, fons) es calcula amb el pes corporal + el llast i es mostra només el llast */
/* pes a partir d'un % del 1RM estimat (rutines amb percentatges), arrodonit al salt de discos */
function pctW(exId,pct){const R=records(exId);if(!R.e1||!pct)return null;const v=R.e1.v*pct/100;return S.settings.unit==='lb'?Math.round(v*LB/5)*5/LB:Math.round(v/2.5)*2.5}
function e1x(w,r,t){if(t!=='wbw')return e1rm(w,r);const b=bodyKg();return Math.max(0,e1rm(w+b,r)-b)}
function bodyKg(){const m=S.measures.find(x=>x.weight);return m?m.weight:75}
function wkDurS(w){return w.gps?(w.gps.moving||w.gps.elapsed||0):Math.max(0,((w.end||Date.now())-w.start)/1000)}
/* edat a partir de la data de naixement (o l'edat antiga, si no n'hi ha) */
function userAge(){const b=S.settings.birth;if(b&&/^\d{4}-\d{2}-\d{2}$/.test(b)){const d=new Date(b+'T12:00'),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;if(a>8&&a<100)return a}return S.settings.age||null}
function setBirth(v){const s=S.settings;if(!v){s.birth=null;s.age=null;return}if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;s.birth=v;s.age=null;const a=userAge();if(!a){s.birth=null;return}s.age=a;if(!s.hrMax)s.hrMax=Math.round(208-0.7*a)}
function isBirthday(){const b=S.settings.birth;if(!b||!/^\d{4}-\d{2}-\d{2}$/.test(b))return false;const n=new Date();let m=+b.slice(5,7),d=+b.slice(8,10);
  const leap=y=>(y%4===0&&y%100!==0)||y%400===0;if(m===2&&d===29&&!leap(n.getFullYear()))d=28;return n.getMonth()+1===m&&n.getDate()===d}
const todayISO=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
function wkCalories(w){const dur=wkDurS(w);if(!dur)return null;if(+w.kcal>0)return {kcal:Math.round(+w.kcal),how:'hr'};const kg=bodyKg(),age=userAge()||35,sex=S.settings.sex;const min=dur/60;
  const h=w.hr;if(h&&h.avg&&h.s&&h.s.length>2){
    const M=(-55.0969+0.6309*h.avg+0.1988*kg+0.2017*age)/4.184,F=(-20.4022+0.4472*h.avg-0.1263*kg+0.074*age)/4.184;
    let perMin=sex==='m'?M:sex==='f'?F:(M+F)/2;
    // Keytel es va fer amb exercici aeròbic: en força el pols puja per l'esforç i les pauses i infla molt el resultat.
    // En entrenaments de força es limita entre 3,5 i 6 MET (Compendium: força moderada/intensa).
    const gym=!w.gps&&!(w.exercises&&w.exercises.length&&typeof isCardio==='function'&&w.exercises.every(x=>isCardio(x.exId)));
    if(gym)perMin=Math.min(Math.max(perMin,3.5*kg/60),6*kg/60);
    if(perMin>0)return {kcal:Math.round(perMin*min),how:'hr'}}
  if(w.gps&&['run','trail','treadmill'].includes(w.gps.sport)&&w.gps.dist)return {kcal:Math.round(w.gps.dist/1000*kg*1.03),how:'est'};
  const met=w.gps?(SPORT_MET[w.gps.sport]||5):5;return {kcal:Math.round(met*kg*dur/3600),how:'est'}}
/* calories i IMC: opcionals (a qui compta calories li poden fer mal; per defecte apagats als usuaris nous) */
const bodyOn=()=>S.settings.bodyNums!==false;
function kcalLine(w){if(!bodyOn())return '';const c=wkCalories(w);if(!c||!c.kcal)return '';return `<div class="small muted" style="margin:-4px 0 12px">🔥 <b style="color:var(--tx)">${fmtN(c.kcal,0)} kcal</b> · ${c.how==='hr'?'calculades amb les pulsacions':'estimació (sense pulsòmetre)'}</div>`}
