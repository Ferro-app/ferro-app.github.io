'use strict';
/* ===== Banda de pulsacions per Bluetooth (servei estàndard Heart Rate 0x180D) ===== */
// a l'APK, Bluetooth natiu d'Android (plugin @capacitor-community/bluetooth-le); al navegador, Web Bluetooth
const HR_SV='0000180d-0000-1000-8000-00805f9b34fb',HR_CH='00002a37-0000-1000-8000-00805f9b34fb';
const BLE=()=>IS_APK&&window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.BluetoothLe;
const hexDV=h=>{const b=(String(h||'').replace(/[^0-9a-f]/gi,'').match(/../g)||[]).map(x=>parseInt(x,16));return new DataView(new Uint8Array(b).buffer)};
/* cerca pròpia a l'APK: mostra les bandes a mesura que apareixen (el diàleg d'Android només filtrava pel servei
   i moltes bandes no l'anuncien fins que t'hi connectes, per això no en trobava cap) */
const HR_NAMES=/\b(hr|hrm|heart|pulse|polar|h10|h9|oh1|verity|suunto|smart sensor|garmin|wahoo|tickr|coospo|magene|kalenji|decathlon|xoss|moofit|cyclus|igpsport|bryton|scosche|rhythm|amazfit|chileaf|geonaute)\b/i;
function hrScanSheet(B){return new Promise(async res=>{let done=false;const seen=new Map();let lis=null,to=null;
  const stop=async()=>{clearTimeout(to);try{await B.stopLEScan()}catch(e){}try{lis&&await lis.remove()}catch(e){}};
  const finish=d=>{if(done)return;done=true;stop();closeSheet(L);res(d)};
  const L=openSheet({title:'❤ '+window.t('Busca la banda'),body:`<p class="small muted" style="margin:0 0 10px">${window.t('Posa\'t la banda (amb la pell una mica humida) i espera uns segons.')}</p>
    <div id="hrloc"></div><div class="card list" style="padding:0 12px" id="hrlist"><div class="li small muted" id="hrwait">📡 ${window.t('Buscant…')}</div></div>
    <details class="small muted" style="margin-top:12px"><summary>${window.t('No la trobo')}</summary><ul style="margin:6px 0 0 18px;padding:0">
      <li>${window.t('Treu-la de l\'app del rellotge o de Suunto/Garmin: si hi està connectada, no es deixa veure.')}</li>
      <li>${window.t('Activa el Bluetooth i la ubicació del mòbil (Android ho demana per buscar dispositius).')}</li>
      <li>${window.t('Mulla els elèctrodes i apreta-la bé al pit: sense contacte, moltes bandes s\'apaguen.')}</li></ul></details>`,
    onClose:()=>{if(!done){done=true;stop();res(null)}}});
  const paint=()=>{const box=L.body.querySelector('#hrlist');if(!box)return;const arr=[...seen.values()].sort((a,b)=>(b.hr-a.hr)||((b.rssi||-200)-(a.rssi||-200)));
    if(!arr.length)return;box.innerHTML=arr.map(d=>`<button class="li" data-dev="${esc(d.id)}" style="width:100%;text-align:left"><span style="font-size:20px;width:28px">${d.hr?'❤':'🔵'}</span><div class="grow"><b>${esc(d.name||window.t('Sense nom'))}</b><div class="tiny dim">${d.hr?window.t('Banda de pulsacions'):window.t('Altres dispositius')}${d.rssi?` · ${d.rssi>-65?window.t('a prop'):d.rssi>-85?window.t('mitjà'):window.t('lluny')}`:''}</div></div>${ic('right')}</button>`).join('')};
  L.body.onclick=e=>{const b=e.target.closest('[data-dev]');if(!b)return;const d=seen.get(b.dataset.dev);if(d)finish({deviceId:d.id,name:d.name})};
  try{const le=await B.isLocationEnabled();if(le&&le.value===false){const box=L.body.querySelector('#hrloc');box.innerHTML=`<div class="card" style="border:1px solid var(--warm);margin-bottom:10px"><b>📍 ${window.t('La ubicació del mòbil està apagada')}</b><div class="small muted" style="margin:4px 0 8px">${window.t('Sense ubicació, Android no deixa trobar la banda.')}</div><button class="btn sm" id="hrlocb">${window.t('Activa la ubicació')}</button></div>`;box.querySelector('#hrlocb').onclick=()=>B.openLocationSettings().catch(()=>{})}}catch(e){}
  try{lis=await B.addListener('onScanResult',r=>{const dv=r&&r.device;if(!dv||!dv.deviceId)return;const uu=(r.uuids||[]).map(x=>String(x).toLowerCase());
      const name=r.localName||dv.name||'';const hr=uu.includes(HR_SV)||HR_NAMES.test(name);if(!name&&!hr)return;
      const o=seen.get(dv.deviceId)||{id:dv.deviceId};o.name=name||o.name;o.hr=o.hr||hr;o.rssi=r.rssi;seen.set(dv.deviceId,o);paint()});
    await B.requestLEScan({allowDuplicates:false,scanMode:2});
    to=setTimeout(()=>{stop();const w=L.body.querySelector('#hrwait');if(w)w.textContent=window.t('No n\'he trobat cap. Mira els consells de sota i torna-ho a provar.');},45000)}
  catch(e){const w=L.body.querySelector('#hrwait');if(w)w.textContent=errMsg('bluetooth '+(e&&e.message||e))}})}
const HR={dev:null,ch:null,bpm:0,on:false,lastT:0,
  supported(){return !!(BLE()||navigator.bluetooth&&navigator.bluetooth.requestDevice)},
  async _nInit(){const B=BLE();if(!this._ni){await B.initialize({androidNeverForLocation:false});this._ni=1}
    try{const e=await B.isEnabled();if(e&&e.value===false){try{await B.requestEnable()}catch(x){}}}catch(x){}return B},
  async _nLink(id){const B=await this._nInit();
    if(this._nl!==id){this._nl=id;await B.addListener('disconnected|'+id,()=>{if(this.dev&&this.dev.id===id)this._lost()})}
    await B.connect({deviceId:id,timeout:12000});
    if(this._nn)try{await this._nn.remove()}catch(e){}
    this._nn=await B.addListener(`notification|${id}|${HR_SV}|${HR_CH}`,ev=>this._val(hexDV(ev&&ev.value)));
    await B.startNotifications({deviceId:id,service:HR_SV,characteristic:HR_CH});this.dev={id,native:1};this.on=true;hrPill()},
  async connect(){
    if(BLE()){try{if(await this.auto())return true;const B=await this._nInit();
        const d=await hrScanSheet(B);if(!d||!d.deviceId)return false;
        S.settings.hrName=d.name||S.settings.hrName||'Banda';S.settings.hrId=d.deviceId;saveSettings();this._nl=0;
        await this._nLink(d.deviceId);toast(`❤ Connectat a ${esc(d.name||'la banda')}`);return true}
      catch(e){const m=String(e&&e.message||e);if(!/cancel/i.test(m))toast(errMsg('bluetooth '+m));return false}}
    if(!this.supported()){toast('Aquest navegador no permet Bluetooth. Fes servir Chrome a Android.');return false}
    try{
      if(await this.auto())return true;
      const nm=S.settings.hrName;let dev;
      try{dev=await navigator.bluetooth.requestDevice({filters:nm?[{services:['heart_rate'],name:nm},{services:['heart_rate']}]:[{services:['heart_rate']}]})}
      catch(e){if(e&&e.name==='NotFoundError')throw e;dev=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]})}
      if(dev.name&&dev.name!==S.settings.hrName){S.settings.hrName=dev.name;S.settings.hrId=dev.id;saveSettings()}
      this.dev=dev;dev.addEventListener('gattserverdisconnected',()=>this._lost());
      await this._link();toast(`❤ Connectat a ${esc(dev.name||'la banda')}`);return true
    }catch(e){if(e&&e.name!=='NotFoundError')toast(errMsg('bluetooth '+(e&&e.message||e)));return false}},
  // connexió sense tocar res: només si el navegador recorda el dispositiu (getDevices)
  async auto(){if(BLE()){if(!S.settings.hrId)return false;try{await this._nLink(S.settings.hrId);toast(`❤ Connectat a ${esc(S.settings.hrName||'la banda')}`);return true}catch(e){return false}}
    try{if(!navigator.bluetooth||!navigator.bluetooth.getDevices||!S.settings.hrName)return false;
    const ds=await navigator.bluetooth.getDevices();const dev=ds.find(d=>d.id===S.settings.hrId)||ds.find(d=>d.name===S.settings.hrName);if(!dev)return false;
    this.dev=dev;if(!dev._ferro){dev._ferro=1;dev.addEventListener('gattserverdisconnected',()=>this._lost())}await this._link();toast(`❤ Connectat a ${esc(dev.name||'la banda')}`);return true}catch(e){return false}},
  async _link(){if(this.dev&&this.dev.native)return this._nLink(this.dev.id);const srv=await this.dev.gatt.connect();const s=await srv.getPrimaryService('heart_rate');this.ch=await s.getCharacteristic('heart_rate_measurement');
    if(!this._vh)this._vh=e=>this._val(e.target.value);this.ch.removeEventListener('characteristicvaluechanged',this._vh);await this.ch.startNotifications();this.ch.addEventListener('characteristicvaluechanged',this._vh);this.on=true;hrPill()},
  _val(v){const f=v.getUint8(0);const bpm=f&1?v.getUint16(1,true):v.getUint8(1);if(!bpm)return;this.bpm=bpm;const now=Date.now();
    if(now-this.lastT>=5000){this.lastT=now;hrRecord(bpm)}hrPill();if(typeof gpsRender==='function')gpsRender();
    const el=document.querySelector('[data-hrlive]');if(el)el.textContent=bpm},
  async _lost(){this.on=false;this.bpm=0;hrPill();if(!this.dev||this._manual)return;
    for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,2000+i*2000));try{await this._link();toast('❤ Banda reconnectada');return}catch(e){}}
    toast('S\'ha perdut la connexió amb la banda')},
  disconnect(){this._manual=true;try{if(this.dev&&this.dev.native)BLE().disconnect({deviceId:this.dev.id}).catch(()=>{});else this.dev&&this.dev.gatt.disconnect()}catch(e){}this.dev=null;this.on=false;this.bpm=0;this._manual=false;hrPill()}
};
function hrRecord(bpm){
  if(typeof G!=='undefined'&&G){if(!G.paused&&!G.wait){(G.hr=G.hr||[]).push([Math.round(gpsElapsed()),bpm]);gpsSave()}return}
  if(S.active){(S.active.hr=S.active.hr||[]).push([Math.round((Date.now()-S.active.start)/1000),bpm]);saveActiveSoon()}}
function hrSummary(arr){if(!arr||!arr.length)return null;const v=arr.map(x=>x[1]);
  const step=Math.max(1,Math.ceil(arr.length/400));return {avg:Math.round(v.reduce((a,b)=>a+b,0)/v.length),max:Math.max(...v),min:Math.min(...v),s:arr.filter((_,i)=>i%step===0)}}
/* Mostres netes: sense les d'abans de tocar Comença (temps d'un altre inici) i ordenades */
function hrClean(h){const s=h&&h.s||[];let cut=0;for(let i=1;i<s.length;i++)if(s[i][0]<s[i-1][0]-5)cut=i;return s.slice(cut).filter(x=>x&&x[0]>=0&&x[1]>30).sort((a,b)=>a[0]-b[0])}
/* Zones: si saps les pulsacions en repòs, es calculen amb la reserva (Karvonen), que s'ajusta més a cada persona */
function hrZones(h){const mx=S.settings.hrMax||190,rs=+S.settings.hrRest||0;const z=[0,0,0,0,0];if(!h||!h.s)return z;hrClean(h).forEach(([,b])=>{const p=rs>30&&rs<mx-40?(b-rs)/(mx-rs):b/mx;z[p<.6?0:p<.7?1:p<.8?2:p<.9?3:4]++});return z}
function hrCard(w){const h=w.hr;if(!h||!h.s||!h.s.length)return'';
  // ordenades per temps (els entrenaments antics podien tenir mostres desordenades)
  const sm=hrClean(h);if(sm.length<2)return'';
  const t0=sm[0][0],t1=Math.max(1,sm[sm.length-1][0]-t0),bs=sm.map(x=>x[1]),mn=Math.min(...bs),mx=Math.max(...bs),lo=Math.max(30,mn-5),hi=mx+5;
  const W=320,H=110,L0=30,B0=16,PW=W-L0-4,PH=H-B0-4;const X=t=>L0+(t-t0)/t1*PW,Y=b=>4+PH-(b-lo)/(hi-lo)*PH;
  const P=sm.map(([t,b])=>`${X(t).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');
  const yt=[lo+5,Math.round((lo+hi)/2),hi-5].map(Math.round),mins=t1/60,xt=[0,.5,1].map(f=>({x:L0+f*PW,l:Math.round(mins*f)+' min'}));
  const grid=yt.map(v=>`<line x1="${L0}" x2="${W-4}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/><text x="${L0-4}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--tx3)">${v}</text>`).join('')
    +xt.map((o,i)=>`<text x="${o.x.toFixed(1)}" y="${H-3}" text-anchor="${i?i===2?'end':'middle':'start'}" font-size="9" fill="var(--tx3)">${o.l}</text>`).join('');
  const data=sm.length>400?sm.filter((_,i)=>i%Math.ceil(sm.length/400)===0):sm;
  const z=hrZones(h),tot=z.reduce((a,b)=>a+b,0)||1,zc=['#64748b','#3b82f6','#22c55e','#eab308','#ef4444'],zn=['Z1 Suau','Z2 Base','Z3 Aeròbic','Z4 Llindar','Z5 Màxim'];
  return `<div class="card"><div class="row between"><h3>❤ Pulsacions</h3><span class="small muted">mitjana <b>${h.avg}</b> · màx <b>${h.max}</b></span></div>
  <div class="hrch" data-hrch='${esc(JSON.stringify({t0,t1,lo,hi,W,H,L0,PW,PH,d:data.map(x=>[x[0],x[1]])}))}'><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin:8px 0;touch-action:pan-y">${grid}<polyline points="${P}" fill="none" stroke="#ef4444" stroke-width="2" vector-effect="non-scaling-stroke"/><g class="hrcur" style="display:none"><line y1="4" y2="${4+PH}" stroke="var(--tx2)" stroke-width="1" vector-effect="non-scaling-stroke"/><circle r="3.5" fill="#ef4444" stroke="#fff" stroke-width="1.5"/></g></svg><div class="hrtip small" hidden></div></div>
  ${z.map((n,i)=>`<div class="row small" style="gap:8px;margin:3px 0"><span style="width:84px" class="muted">${zn[i]}</span><div class="grow"><div style="height:8px;border-radius:4px;background:${zc[i]};width:${Math.round(n/tot*100)}%"></div></div><span style="width:36px;text-align:right">${Math.round(n/tot*100)}%</span></div>`).join('')}
  <div class="small dim" style="margin-top:6px">${+S.settings.hrRest>30?t('Zones amb la reserva cardíaca')+` (${S.settings.hrRest}–${S.settings.hrMax||190})`:`Zones calculades amb una freqüència màxima de ${S.settings.hrMax||190} (la pots canviar a Configuració).`}</div></div>`}
// en començar un entrenament o activitat: connecta sol si es pot; si no, deixa un botó d'un sol toc
async function hrAutoStart(){if(!S.settings.hrAuto||HR.on||!HR.supported())return;if(await HR.auto())return;HR.offer=true;hrPill()}
function hrPill(){let p=document.getElementById('hrPill');
  // la píndola només té sentit amb un entrenament o activitat en marxa
  if(!S.active&&!(typeof G!=='undefined'&&G)){p&&p.remove();return}
  if(!HR.on&&HR.offer&&(S.active||(typeof G!=='undefined'&&G))){if(!p){p=document.createElement('button');p.id='hrPill';document.body.appendChild(p)}p.className='hrpill off';
    p.innerHTML=`❤ Connecta ${esc(S.settings.hrName||'la banda')}`;p.onclick=async()=>{if(await HR.connect()){HR.offer=false;p.remove();hrPill()}};return}
  if(!HR.on){p&&p.remove();return}
  if(p&&p.classList.contains('off')){p.remove();p=null}
  if(!p){p=document.createElement('button');p.id='hrPill';p.className='hrpill';p.onclick=async()=>{const v=await menuSheet('Banda de pulsacions',[{label:'Desconnecta',icon:'trash',v:'off',bad:true}]);if(v==='off')HR.disconnect()};document.body.appendChild(p)}
  p.innerHTML=`❤ <b data-hrlive>${HR.bpm||'…'}</b>`}

/* tocar o arrossegar el gràfic de pulsacions: mostra el valor i el minut de cada punt */
document.addEventListener('pointerdown',e=>{const box=e.target.closest('.hrch');if(!box)return;let D;try{D=JSON.parse(box.dataset.hrch)}catch(x){return}
  const svg=box.querySelector('svg'),g=box.querySelector('.hrcur'),tip=box.querySelector('.hrtip');
  const show=ev=>{const r=svg.getBoundingClientRect();const vx=(ev.clientX-r.left)/r.width*D.W;const tt=D.t0+Math.max(0,Math.min(1,(vx-D.L0)/D.PW))*D.t1;
    let best=D.d[0];for(const p of D.d)if(Math.abs(p[0]-tt)<Math.abs(best[0]-tt))best=p;
    const x=D.L0+(best[0]-D.t0)/D.t1*D.PW,y=4+D.PH-(best[1]-D.lo)/(D.hi-D.lo)*D.PH;g.style.display='';g.querySelector('line').setAttribute('x1',x);g.querySelector('line').setAttribute('x2',x);
    const c=g.querySelector('circle');c.setAttribute('cx',x);c.setAttribute('cy',y);tip.hidden=false;tip.innerHTML=`❤ <b>${best[1]}</b> bpm · ${fDur(Math.round(best[0]-D.t0))}`};
  show(e);const mv=ev=>show(ev);const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
