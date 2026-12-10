'use strict';
/* ===== Fotos de progrés: només en aquest mòbil =====
   Es guarden en una base de dades a part ('ferro-fotos') perquè no es carreguin a l'inici ni surtin a les còpies JSON,
   a la còpia al núvol ni als amics. Cada foto: {id, at, pose, w (pes en kg aquell dia), blob, th (miniatura)} */
const PH={db:null,
  open(){if(PH.db)return Promise.resolve();return new Promise((res,rej)=>{const r=indexedDB.open('ferro-fotos',1);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('p'))d.createObjectStore('p',{keyPath:'id'})};
    r.onsuccess=()=>{PH.db=r.result;res()};r.onerror=()=>rej(r.error)})},
  st(m){return PH.db.transaction('p',m).objectStore('p')},
  async all(){await PH.open();return new Promise((res,rej)=>{const r=PH.st('readonly').getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.at-a.at));r.onerror=()=>rej(r.error)})},
  async put(o){await PH.open();return new Promise((res,rej)=>{const r=PH.st('readwrite').put(o);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  async del(id){await PH.open();return new Promise((res,rej)=>{const r=PH.st('readwrite').delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  async clear(){await PH.open();return new Promise((res,rej)=>{const r=PH.st('readwrite').clear();r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
};
const PH_POSES=[['front','De cara'],['side','De costat'],['back','D\'esquena'],['','Altres']];
const phPose=k=>(PH_POSES.find(p=>p[0]===k)||PH_POSES[3])[1];
function phImg(file,max,q){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();
  im.onload=()=>{const s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');
    c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    c.toBlob(b=>b?res(b):rej(new Error('foto')),'image/jpeg',q)};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('foto'))};im.src=u})}
function phWeightAt(at){const m=S.measures.filter(x=>x.weight&&x.date<=at+DAY).sort((a,b)=>b.date-a.date)[0];return m?m.weight:null}
let _phUrls=[];
const phUrl=b=>{const u=URL.createObjectURL(b);_phUrls.push(u);return u};
function phFree(){_phUrls.forEach(u=>URL.revokeObjectURL(u));_phUrls=[]}

async function photosSheet(){
  const L=openSheet({title:'Fotos de progrés',full:true,body:'<div class="empty small">…</div>',onClose:phFree});
  let pose=S.settings.phPose??'front',sel=[];
  const draw=async()=>{phFree();let P=[];try{P=await PH.all()}catch(e){}
    const F=P.filter(p=>pose==='*'||p.pose===pose);
    L.body.innerHTML=`<p class="tiny muted" style="margin:0 0 10px">🔒 ${t('Les fotos es guarden només en aquest mòbil. No surten a les còpies de seguretat ni les veuen els amics.')}</p>
      <div class="seg" style="margin-bottom:10px">${[['*','Totes'],...PH_POSES.slice(0,3)].map(([k,l])=>`<button class="${pose===k?'on':''}" data-pose="${k}">${l}</button>`).join('')}</div>
      <div class="row" style="gap:8px;margin-bottom:12px"><button class="btn pri grow" id="phadd">📷 Afegeix foto</button><button class="btn grow" id="phcmp" ${sel.length===2?'':'disabled'}>↔️ Compara (${sel.length}/2)</button></div>
      ${F.length?`<div class="phgrid">${F.map(p=>`<button class="ph ${sel.includes(p.id)?'on':''}" data-id="${p.id}"><img src="${phUrl(p.th||p.blob)}" alt=""><span>${fDateS(p.at)}${p.w?' · '+fW(p.w):''}</span></button>`).join('')}</div>
        <p class="tiny dim" style="margin:10px 0 0">${t('Toca dues fotos per comparar-les. Mantén premuda una foto per veure-la gran o esborrar-la.')}</p>`
      :`<div class="empty small">${t('Encara no tens fotos. Fes-te\'n una cada 2-4 setmanes, amb la mateixa llum i postura, i podràs veure el canvi.')}</div>`}`;
    const B=L.body;
    $$('[data-pose]',B).forEach(b=>b.onclick=()=>{pose=b.dataset.pose;S.settings.phPose=pose;saveSettings();sel=[];draw()});
    B.querySelector('#phadd').onclick=()=>phAdd(pose==='*'?'front':pose).then(ok=>ok&&draw());
    B.querySelector('#phcmp').onclick=()=>{const a=P.find(p=>p.id===sel[0]),b=P.find(p=>p.id===sel[1]);if(a&&b)phCompare(a.at<b.at?a:b,a.at<b.at?b:a)};
    $$('.ph',B).forEach(el=>{let lt=0,tm;
      const open=()=>{const p=P.find(x=>x.id===el.dataset.id);if(p)phView(p).then(ch=>ch&&(sel=sel.filter(x=>x!==p.id),draw()))};
      el.addEventListener('pointerdown',()=>{lt=0;tm=setTimeout(()=>{lt=1;open()},550)});
      ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>clearTimeout(tm)));
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.onclick=()=>{if(lt)return;const id=el.dataset.id;sel=sel.includes(id)?sel.filter(x=>x!==id):[...sel.slice(-1),id];draw()}});
  };
  draw();
}
async function phAdd(pose){
  const f=await pickFile('image/*');if(!f)return false;
  try{toast(t('Desant la foto…'));
    const blob=await phImg(f,1600,.82),th=await phImg(f,360,.7);
    const at=f.lastModified&&Math.abs(Date.now()-f.lastModified)<400*DAY?f.lastModified:Date.now();
    await PH.put({id:'ph_'+uid(),at,pose,w:phWeightAt(at),blob,th});
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
    toast(t('Foto desada en aquest mòbil ✓'));return true}
  catch(e){toast(t('No s\'ha pogut desar la foto'));return false}
}
function phView(p){return new Promise(res=>{let ch=false;
  const L=openSheet({title:fDate(p.at),full:true,onClose:()=>res(ch),body:`<img src="${phUrl(p.blob)}" alt="" style="width:100%;border-radius:14px;display:block">
    <p class="small muted" style="margin:8px 0 12px">${phPose(p.pose)}${p.w?' · '+fW(p.w):''}</p>
    <div class="field"><label>Data</label><input class="inp" type="date" id="phd" value="${(d=>{d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)})(new Date(p.at))}"></div>
    <div class="seg" style="margin-bottom:12px">${PH_POSES.map(([k,l])=>`<button class="${p.pose===k?'on':''}" data-pp="${k}">${l}</button>`).join('')}</div>
    <button class="btn bad block" id="phdel">Esborra la foto</button>`});
  $$('[data-pp]',L.body).forEach(b=>b.onclick=async()=>{p.pose=b.dataset.pp;await PH.put(p);ch=true;$$('[data-pp]',L.body).forEach(x=>x.classList.toggle('on',x===b))});
  L.body.querySelector('#phd').onchange=async e=>{const v=new Date(e.target.value+'T12:00').getTime();if(!v)return;p.at=v;p.w=phWeightAt(v);await PH.put(p);ch=true;toast(t('Data canviada'))};
  L.body.querySelector('#phdel').onclick=async()=>{if(!await confirmSheet('Esborrar la foto?','No es pot desfer.','Esborra',true))return;await PH.del(p.id);ch=true;closeSheet(L)}})}
function phLoad(b){return new Promise((res,rej)=>{const u=URL.createObjectURL(b);const im=new Image();im.onload=()=>{res(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=rej;im.src=u})}
async function phCompare(a,b){
  const days=Math.round((b.at-a.at)/DAY);const dw=a.w&&b.w?b.w-a.w:null;
  const L=openSheet({title:'Comparació',full:true,body:`<div class="phcmp"><figure><img src="${phUrl(a.blob)}" alt=""><figcaption>${fDateS(a.at)}${a.w?'<br>'+fW(a.w):''}</figcaption></figure><figure><img src="${phUrl(b.blob)}" alt=""><figcaption>${fDateS(b.at)}${b.w?'<br>'+fW(b.w):''}</figcaption></figure></div>
    <p class="small muted" style="text-align:center;margin:10px 0 14px">${days} ${t('dies')}${dw!=null?' · '+(dw>0?'+':'')+fW(dw):''}</p>
    <button class="btn pri block" id="phsave">Desa o comparteix la imatge</button>
    <p class="tiny dim" style="margin:8px 0 0;text-align:center">${t('La imatge només surt del mòbil si tu la comparteixes.')}</p>`});
  L.body.querySelector('#phsave').onclick=async()=>{try{const [ia,ib]=await Promise.all([phLoad(a.blob),phLoad(b.blob)]);
    const H=1200,wa=Math.round(ia.naturalWidth*H/ia.naturalHeight),wb=Math.round(ib.naturalWidth*H/ib.naturalHeight),pad=24,foot=110;
    const c=document.createElement('canvas');c.width=wa+wb+pad*3;c.height=H+pad*2+foot;const x=c.getContext('2d');
    x.fillStyle='#0e0f12';x.fillRect(0,0,c.width,c.height);x.drawImage(ia,pad,pad,wa,H);x.drawImage(ib,pad*2+wa,pad,wb,H);
    x.fillStyle='#fff';x.font='600 40px system-ui,sans-serif';x.textAlign='center';
    x.fillText(fDateS(a.at)+(a.w?' · '+fW(a.w):''),pad+wa/2,H+pad+62);x.fillText(fDateS(b.at)+(b.w?' · '+fW(b.w):''),pad*2+wa+wb/2,H+pad+62);
    x.fillStyle='#ff6a2b';x.font='700 30px system-ui,sans-serif';x.fillText('FERRO · '+days+' '+t('dies'),c.width/2,H+pad+104);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));await saveFile(`ferro-progres-${stamp()}.jpg`,blob,'image/jpeg')}catch(e){toast(t('No s\'ha pogut crear la imatge'))}};
}
