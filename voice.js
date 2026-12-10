'use strict';
/* ===== Notes de veu durant l'entrenament =====
   L'àudio es guarda només en aquest mòbil (base de dades 'ferro-veu'), com les fotos. L'entrenament només guarda
   la referència {id, d (segons)} a cada exercici (x.voice). No surt a les còpies ni als amics. */
const VN={db:null,
  open(){if(VN.db)return Promise.resolve();return new Promise((res,rej)=>{const r=indexedDB.open('ferro-veu',1);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('a'))d.createObjectStore('a',{keyPath:'id'})};
    r.onsuccess=()=>{VN.db=r.result;res()};r.onerror=()=>rej(r.error)})},
  async op(m,fn){await VN.open();return new Promise((res,rej)=>{const r=fn(VN.db.transaction('a',m).objectStore('a'));r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  get:id=>VN.op('readonly',s=>s.get(id)),put:o=>VN.op('readwrite',s=>s.put(o)),del:id=>VN.op('readwrite',s=>s.delete(id)),clear:()=>VN.op('readwrite',s=>s.clear()),
};
const VN_MAX=120;
const vnOk=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
function vnChips(x,live){const V=x.voice||[];if(!V.length)return '';
  return V.map((v,i)=>`<button class="exrest vchip" data-vplay="${esc(v.id)}"${live?` data-vxi="1" data-vi="${i}"`:''}>▶ ${fDur(v.d||0)}</button>`).join('')}
/* grava una nota; retorna {id,d} o null */
function vnRecord(title){return new Promise(async res=>{
  if(!vnOk()){toast(t('Aquest navegador no pot gravar àudio'));return res(null)}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
  catch(e){toast(t('Cal donar permís al micròfon'));return res(null)}
  const type=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x))||'';
  const rec=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:32000}:undefined);const chunks=[];let t0=Date.now(),tick,done=false,keep=true;
  rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  rec.onstop=async()=>{clearInterval(tick);stream.getTracks().forEach(tr=>tr.stop());
    const d=Math.max(1,Math.round((Date.now()-t0)/1000));
    if(!keep||!chunks.length){done=true;closeSheet(L);return res(null)}
    const blob=new Blob(chunks,{type:rec.mimeType||type||'audio/webm'});const id='vn_'+uid();
    try{await VN.put({id,at:Date.now(),d,blob});done=true;closeSheet(L);toast(t('Nota de veu desada ✓'));res({id,d})}
    catch(e){done=true;closeSheet(L);toast(t('No s\'ha pogut desar la nota'));res(null)}};
  const L=openSheet({title:title||t('Nota de veu'),onClose:()=>{if(!done){keep=false;if(rec.state!=='inactive')rec.stop();else res(null)}},
    body:`<div style="text-align:center;padding:8px 0 4px"><div class="vnrec"><span></span></div><div id="vnt" style="font-size:34px;font-weight:800;margin:12px 0 2px;font-variant-numeric:tabular-nums">0:00</div>
      <div class="small muted" style="margin-bottom:16px">${t('Gravant… màxim 2 minuts')}</div>
      <div class="row" style="gap:8px"><button class="btn grow" id="vnx">Cancel·la</button><button class="btn pri grow" id="vnok">⏹ Atura i desa</button></div>
      <p class="tiny dim" style="margin:12px 0 0">🔒 ${t('L\'àudio es guarda només en aquest mòbil.')}</p></div>`});
  L.body.querySelector('#vnok').onclick=()=>{if(rec.state!=='inactive')rec.stop()};
  L.body.querySelector('#vnx').onclick=()=>{keep=false;if(rec.state!=='inactive')rec.stop()};
  tick=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);const el=L.body.querySelector('#vnt');if(el)el.textContent=fDur(s);if(s>=VN_MAX&&rec.state!=='inactive')rec.stop()},250);
  rec.start(1000);t0=Date.now();if(navigator.vibrate&&S.settings.vibrate)navigator.vibrate(40);
})}
let _vnAudio=null,_vnUrl=null;
async function vnPlay(id,btn){
  if(_vnAudio){_vnAudio.pause();URL.revokeObjectURL(_vnUrl);const same=_vnAudio._id===id;_vnAudio=null;$$('.vchip.on').forEach(b=>b.classList.remove('on'));if(same)return}
  let r;try{r=await VN.get(id)}catch(e){}
  if(!r){toast(t('Aquesta nota de veu no és en aquest mòbil'));return}
  _vnUrl=URL.createObjectURL(r.blob);const a=new Audio(_vnUrl);a._id=id;_vnAudio=a;btn&&btn.classList.add('on');
  a.onended=()=>{btn&&btn.classList.remove('on');URL.revokeObjectURL(_vnUrl);_vnAudio=null};
  a.play().catch(()=>{toast(t('No s\'ha pogut reproduir'));_vnAudio=null})}
/* clic global per als botons ▶ (historial i entrenament) */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-vplay]');if(!b)return;e.stopPropagation();
  if(b.dataset.vxi&&S.active){const xb=b.closest('[data-xi]');const x=xb&&S.active.exercises[+xb.dataset.xi];
    const v=await menuSheet(t('Nota de veu')+' · '+b.textContent.replace('▶','').trim(),[{label:'▶ Escolta',v:'p'},{label:'Esborra',icon:'trash',v:'d',bad:true}]);
    if(v==='p')vnPlay(b.dataset.vplay,null);
    else if(v==='d'&&x){x.voice=(x.voice||[]).filter(y=>y.id!==b.dataset.vplay);VN.del(b.dataset.vplay).catch(()=>{});if(typeof renderWorkoutBody==='function')renderWorkoutBody();if(typeof saveActive==='function')saveActive()}
    return}
  vnPlay(b.dataset.vplay,b)},true);
