'use strict';
/* ===== fitxers ===== */
function pickFile(accept){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>res(i.files[0]||null);i.click()})}
/* compartir text: a l'APK amb el menú natiu d'Android (el WebView no té navigator.share); si no, Web Share o porta-retalls */
async function shareText(text,url,title){const P=IS_APK&&window.Capacitor&&Capacitor.Plugins||{};
  if(P.Share){try{await P.Share.share({title:title||'Ferro',text,...(url?{url}:{}),dialogTitle:title||'Ferro'})}catch(e){}return}
  if(navigator.share){navigator.share({text,...(url?{url}:{}),...(title?{title}:{})}).catch(()=>{});return}
  try{await navigator.clipboard.writeText(url?text+' '+url:text);toast(window.t('Copiat al porta-retalls'))}catch(e){toast(errMsg(e))}}
/* compartir o desar una imatge */
async function shareImage(blob,name,title,save){
  if(IS_APK)return saveFile(name,blob,blob.type||'image/png');
  const f=new File([blob],name,{type:blob.type||'image/png'});
  if(!save&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],...(title?{title}:{})}).catch(()=>{});return true}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast(window.t('Imatge desada'));return true}
async function saveFile(name,text,type){
  const blob=text instanceof Blob?text:new Blob([text],{type});
  // a l'APK el WebView no descarrega fitxers: es desa a la memòria cau i s'obre el menú de compartir d'Android
  if(typeof IS_APK!=='undefined'&&IS_APK){const P=window.Capacitor&&Capacitor.Plugins||{};
    if(!P.Filesystem||!P.Share){toast(window.t('Actualitza l\'APK de Ferro per poder desar fitxers.'));return false}
    const fn=name.replace(/[^\w.\-]+/g,'_');let uri=null;
    try{toast(window.t('Preparant el fitxer…'));
      // text (còpies, GPX, CSV): s'escriu a trossos, sense base64, perquè una còpia gran no bloquegi el pont amb Android
      if(typeof text==='string'){const CH=400000;const w=await P.Filesystem.writeFile({path:fn,data:text.slice(0,CH),directory:'CACHE',encoding:'utf8'});uri=w.uri;
        for(let i=CH;i<text.length;i+=CH)await P.Filesystem.appendFile({path:fn,data:text.slice(i,i+CH),directory:'CACHE',encoding:'utf8'})}
      else{const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(blob)});
        uri=(await P.Filesystem.writeFile({path:fn,data:b64,directory:'CACHE'})).uri}}
    catch(e){logErr('saveFile write: '+(e&&e.message||e));toast(errMsg(e));return false}
    try{await P.Share.share({title:name,files:[uri],dialogTitle:name});return true}
    catch(e){const m=String(e&&e.message||e);if(/cancel/i.test(m))return false;logErr('saveFile share: '+m);
      // si el menú de compartir falla, es desa a Documents del mòbil
      try{if(typeof text==='string'){const CH=400000;await P.Filesystem.writeFile({path:'Ferro/'+fn,data:text.slice(0,CH),directory:'DOCUMENTS',encoding:'utf8',recursive:true});
          for(let i=CH;i<text.length;i+=CH)await P.Filesystem.appendFile({path:'Ferro/'+fn,data:text.slice(i,i+CH),directory:'DOCUMENTS',encoding:'utf8'})}
        else return false;
        toast(window.t('Desat a Documents/Ferro')+': '+fn);return true}
      catch(e2){logErr('saveFile docs: '+(e2&&e2.message||e2));toast(errMsg(e));return false}}}
  const f=new File([blob],name,{type});
  if(navigator.canShare&&navigator.canShare({files:[f]})&&/Android|iPhone|iPad/i.test(navigator.userAgent)){
    const v=await menuSheet('On la vols desar?',[{label:'Descarrega al mòbil',icon:'download',v:'dl'},{label:'Comparteix (Drive, correu, WhatsApp…)',icon:'share',v:'sh'}]);
    if(!v)return false;
    if(v==='sh'){try{await navigator.share({files:[f],title:name});return true}catch(e){return false}}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return true;
}
const stamp=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};

/* ===== còpia de seguretat JSON ===== */
async function exportJSON(){
  const data={app:'ferro',version:1,exported:Date.now(),settings:S.settings,
    exercises:[...S.ex.values()].filter(e=>e.custom||e.notes||e.edited),routines:S.routines,folders:S.folders,workouts:S.workouts,measures:S.measures,
    active:S.active||null,gpsLive:await DB.get('kv','gps').catch(()=>null)||null};
  const ok=await saveFile(`ferro-copia-${stamp()}.json`,JSON.stringify(data),'application/json');
  if(ok){S.settings.lastBackup=Date.now();await saveSettings();toast('Còpia desada ✓');render(true)}
}
async function importJSON(file){
  file=file||await pickFile('.json,application/json');if(!file)return;
  let d;try{d=JSON.parse(await file.text())}catch(e){toast('El fitxer no és vàlid');return}
  if(!d||d.app!=='ferro'){toast('No és una còpia de Ferro');return}
  // pickObj només copia valors simples: les rutes, el material, els gimnasos, el calendari… es copien a part (com a JSON net)
  const setObjs=o=>{const r={};for(const k of ['badges','cal','gear','gen','gone','gyms','nt','program','race','routes','sore','why','favEx','exRest','remind','painZone']){const v=o[k];if(v&&typeof v==='object'){try{const j=JSON.stringify(v);if(j.length<2e6)r[k]=JSON.parse(j)}catch(e){}}}return r};
  const settingsIn=d.settings;d={...d,...cleanBackup(d)};
  const v=await menuSheet(`Còpia del ${fDateS(d.exported||Date.now())} · ${d.workouts?.length||0} entrenaments`,[
    {label:'Combina amb les dades actuals',icon:'copy',v:'merge'},{label:'Substitueix-ho tot',icon:'trash',v:'replace',bad:true}]);
  if(!v)return;
  if(v==='replace'){if(!await confirmSheet('Substituir-ho tot?','S\'esborraran les dades actuals i es posaran les de la còpia.','Substitueix',true))return;
    for(const s of ['ex','routines','folders','workouts','measures'])await DB.clear(s)}
  // combinar: només s'afegeix el que no tens; el que ja tens (potser editat després de la còpia) no es trepitja
  const keep=(arr,cur)=>{if(v!=='merge')return arr||[];const ids=new Set(cur.map(o=>o.id));return (arr||[]).filter(o=>!ids.has(o.id))};
  await DB.putMany('ex',keep(d.exercises,[...S.ex.values()].filter(e=>e.custom||e.notes||e.edited)));await DB.putMany('routines',keep(d.routines,S.routines));await DB.putMany('folders',keep(d.folders,S.folders));
  await DB.putMany('workouts',keep(d.workouts,S.workouts));await DB.putMany('measures',keep(d.measures,S.measures));
  if(v==='replace'&&d.active&&!S.active){const aw=cleanWorkout(d.active);if(aw){aw.started=d.active.started!==false;await DB.put('kv',{id:'active',w:aw})}}
  if(v==='replace'&&d.gpsLive&&d.gpsLive.g&&!(await DB.get('kv','gps')))await DB.put('kv',{id:'gps',g:d.gpsLive.g});
  if(v==='replace'&&settingsIn&&typeof settingsIn==='object'){S.settings={...DEF_SETTINGS,...pickObj(settingsIn,Object.keys(settingsIn)),...setObjs(settingsIn),plates:Array.isArray(settingsIn.plates)?settingsIn.plates.map(Number).filter(Number.isFinite):DEF_SETTINGS.plates,id:'settings'};await saveSettings()}
  S.ex=new Map();await loadAll();_prCache.clear();applyTheme();render();toast(`Importat ✓ ${d.routines?.length||0} rutines · ${d.workouts?.length||0} entrenaments`);
}

/* ===== CSV ===== */
function parseCSV(text){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else if(c!=='\r')f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.length>1||r[0]);
}
const MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11,gen:0,febr:1,'març':2,abr:3,maig:4,juny:5,jul:6,ag:7,set:8,oct:9,nov:10,des:11,ene:0,abr_:3,ago:7,dic:11};
function parseHevyDate(s){
  if(!s)return null;s=s.trim();
  if(/^\d{4}-\d{2}-\d{2}/.test(s)){const t=Date.parse(s.replace(' ','T'));return isNaN(t)?null:t}
  // "15 Mar 2024, 18:30" o "Mar 15, 2024, 6:30 PM"
  let m=s.match(/^(\d{1,2})\s+([A-Za-zçà\.]+)\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if(m){let h=+m[4];if(m[6]){if(/pm/i.test(m[6])&&h<12)h+=12;if(/am/i.test(m[6])&&h===12)h=0}const mo=MON[m[2].toLowerCase().replace('.','').slice(0,4)]??MON[m[2].toLowerCase().slice(0,3)];if(mo==null)return null;return new Date(+m[3],mo,+m[1],h,+m[5]).getTime()}
  m=s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if(m){let h=+m[4];if(m[6]){if(/pm/i.test(m[6])&&h<12)h+=12;if(/am/i.test(m[6])&&h===12)h=0}const mo=MON[m[1].toLowerCase().slice(0,3)];if(mo==null)return null;return new Date(+m[3],mo,+m[2],h,+m[5]).getTime()}
  const t=Date.parse(s);return isNaN(t)?null:t;
}
function findExByName(name){
  const n=norm(name);
  for(const e of S.ex.values()){if(norm(e.en)===n||norm(e.name)===n)return e}
  const al=typeof EX_ALIAS!=="undefined"&&Object.keys(EX_ALIAS).find(k=>norm(k)===n);if(al)return findExByName(EX_ALIAS[al]);
  return null;
}
async function importHevy(){
  const info=openSheet({title:'Importa de Hevy',body:`<p class="muted" style="margin-top:0">Així portes tot el teu historial de Hevy a Ferro:</p>
    <ol class="small" style="padding-left:20px;line-height:1.7"><li>A Hevy, ves a <b>Perfil → ⚙️ Configuració → Exporta i importa dades</b>.</li><li>Toca <b>Exporta entrenaments</b> i desa el fitxer <b>.csv</b>.</li><li>Torna aquí i tria aquest fitxer.</li></ol>
    <p class="small dim">Els exercicis es reconeixen pel nom. Els que no trobi es creen com a exercicis personalitzats. Si importes el mateix fitxer dues vegades, no es dupliquen.</p>
    <button class="btn pri block" id="hgo">${ic('upload')} Tria el fitxer CSV</button>`});
  info.body.querySelector('#hgo').onclick=async()=>{const f=await pickFile('.csv,text/csv,text/comma-separated-values');if(!f)return;closeSheet(info);await importHevyFile(f)};
}
async function importHevyFile(file){
  const rows=parseCSV(await file.text());if(rows.length<2){toast('Fitxer buit');return}
  const H=rows[0].map(h=>h.trim().toLowerCase());const col=n=>H.indexOf(n);
  const ci={title:col('title'),start:col('start_time'),end:col('end_time'),desc:col('description'),ex:col('exercise_title'),ss:col('superset_id'),notes:col('exercise_notes'),si:col('set_index'),type:col('set_type'),kg:col('weight_kg'),lb:col('weight_lbs'),reps:col('reps'),km:col('distance_km'),mi:col('distance_miles'),dur:col('duration_seconds'),rpe:col('rpe')};
  if(ci.ex<0||ci.start<0){toast('No sembla un CSV de Hevy');return}
  const byKey=new Map();const newEx=new Map();let nsets=0;
  for(const r of rows.slice(1)){
    const start=parseHevyDate(r[ci.start]);const exName=(r[ci.ex]||'').trim();if(!start||!exName)continue;
    const key=start+'|'+(r[ci.title]||'');
    if(!byKey.has(key))byKey.set(key,{id:'h_'+start.toString(36)+'_'+norm(r[ci.title]||'').replace(/ /g,'').slice(0,12),name:r[ci.title]||'Entrenament',start,end:parseHevyDate(r[ci.end])||start+3600e3,notes:ci.desc>=0?r[ci.desc]||'':'',routineId:null,exercises:[],_ex:new Map(),src:'hevy'});
    const w=byKey.get(key);
    let e=findExByName(exName)||newEx.get(norm(exName));
    const val=i=>i>=0?num(r[i]):null;
    let kg=val(ci.kg);if(kg==null&&ci.lb>=0&&val(ci.lb)!=null)kg=val(ci.lb)/LB;
    let km=val(ci.km);if(km==null&&ci.mi>=0&&val(ci.mi)!=null)km=val(ci.mi)*1.609344;
    const reps=val(ci.reps),dur=val(ci.dur);
    if(!e){e={id:'c_'+uid(),name:exName,en:exName,muscle:'other',equip:'other',type:'wr',sec:[],custom:true,_seen:{w:0,r:0,t:0,d:0}};newEx.set(norm(exName),e)}
    if(e._seen){if(kg)e._seen.w++;if(reps)e._seen.r++;if(dur)e._seen.t++;if(km)e._seen.d++}
    const exKey=exName+'|'+(ci.ss>=0?r[ci.ss]:'')+'|'+(w.exercises.length&&w._last===exName?'':w.exercises.length);
    const si=ci.si>=0?num(r[ci.si]):null;const ssv=ci.ss>=0&&r[ci.ss]!==''?+r[ci.ss]:null;
    // el mateix exercici dues vegades seguides (p. ex. sèries soles i després en supersèrie) són dos blocs: set_index torna a 0
    let x=w._last===exName&&!(si===0&&w.exercises[w.exercises.length-1].sets.length)&&w.exercises[w.exercises.length-1].ss===ssv?w.exercises[w.exercises.length-1]:null;
    if(!x){x={exId:e.id,notes:ci.notes>=0?r[ci.notes]||'':'',ss:ssv,sets:[]};w.exercises.push(x);w._last=exName}
    const tp=(r[ci.type]||'normal').toLowerCase();
    const s={type:tp.startsWith('warm')?'w':tp.startsWith('fail')?'f':tp.startsWith('drop')?'d':'n'};
    if(kg!=null)s.w=round(kg,3);if(reps!=null)s.r=reps;if(dur!=null&&dur>0)s.t=dur;if(km!=null&&km>0)s.d=Math.round(km*1000);
    const rp=val(ci.rpe);if(rp)s.rpe=rp;
    x.sets.push(s);nsets++;
  }
  // tipus dels exercicis nous segons les dades
  newEx.forEach(e=>{const z=e._seen;delete e._seen;
    e.type=z.d?(z.w?'wd':'dist'):z.t&&!z.r?(z.w?'wt':'dur'):z.w?'wr':'bw';
    const n=norm(e.name);
    const guess=[['chest','bench|chest|fly|push up|pec'],['lats','pull|lat|chin'],['upper','row|face'],['shoulders','shoulder|lateral|overhead|press'],['biceps','curl'],['triceps','tricep|skull|dip'],['quads','squat|leg press|lunge|extension|step'],['hams','deadlift|leg curl|hamstring'],['glutes','glute|hip thrust|bridge'],['calves','calf'],['abs','crunch|plank|ab |abs|core|sit up|leg raise'],['cardio','run|bike|cycl|row(ing)? machine|walk|swim|elliptical|rope']];
    for(const [m,re] of guess)if(new RegExp(re).test(n)){e.muscle=m;break}});
  // un exercici de repeticions que a Hevy es va fer per temps (p. ex. hollow rock 30 s): el bloc es marca "per temps"
  byKey.forEach(w=>w.exercises.forEach(x=>{const e=S.ex.get(x.exId)||[...newEx.values()].find(n=>n.id===x.exId);if(!e||e.type!=='bw')return;
    if(x.sets.length&&x.sets.every(s=>s.t&&!s.r))x.tmode='dur'}));
  const W=[...byKey.values()].map(w=>{delete w._ex;delete w._last;return w});
  const existing=new Set(S.workouts.map(w=>w.id));const existingStarts=new Set(S.workouts.map(w=>Math.round(w.start/60000)));
  const fresh=W.filter(w=>!existing.has(w.id)&&!existingStarts.has(Math.round(w.start/60000)));
  const v=await confirmSheet('Importar de Hevy',`${t('He trobat')} <b>${W.length}</b> ${t('entrenaments')} (${nsets} ${t('sèries')})${W.length?`, <span data-notr>${t('del')} ${fDateS(Math.min(...W.map(w=>w.start)))} ${t('al')} ${fDateS(Math.max(...W.map(w=>w.start)))}</span>`:''}.<br><br><b>${fresh.length}</b> ${t('són nous')}${W.length-fresh.length?` (${W.length-fresh.length} ${t('ja hi eren')})`:''}.${newEx.size?` ${newEx.size===1?'Es crearà <b>1</b> exercici personalitzat':'Es crearan <b>'+newEx.size+'</b> exercicis personalitzats'} que no he reconegut.`:''}`,`Importa ${fresh.length} entrenaments`);
  if(!v||!fresh.length)return;
  const usedNew=[...newEx.values()].filter(e=>fresh.some(w=>w.exercises.some(x=>x.exId===e.id)));
  usedNew.forEach(e=>S.ex.set(e.id,e));await DB.putMany('ex',usedNew);
  await DB.putMany('workouts',fresh);S.workouts.push(...fresh);S.workouts.sort((a,b)=>b.start-a.start);invalidate();_prCache.clear();
  render();toast(`✓ ${fresh.length} entrenaments importats`);confetti();
  if(usedNew.length)setTimeout(()=>toast(`${usedNew.length===1?'1 exercici nou':usedNew.length+' exercicis nous'}: revisa'n el múscul a Exercicis`),2600);
}
async function exportCSV(){const T=window.t;const dec=v=>v==null||v===''?'':String(Math.round(+v*100)/100).replace('.',',');
  const q=v=>{v=v==null?'':String(v);return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const H=[T('Data'),T('Hora'),T('Entrenament'),T('Exercici'),T('Sèrie'),T('Tipus'),`${T('Pes')} (${U()})`,T('Repeticions'),`${T('Temps')} (s)`,`${T('Distància')} (km)`,'RPE',T('Notes')];
  const rows=[H];const TY={n:'normal',w:T('escalfament'),d:'drop',f:T('fallada')};
  [...S.workouts].sort((a,b)=>a.start-b.start).forEach(w=>{const d=new Date(w.start);const day=ymdL(w.start),hr=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    if(w.gps){const sp=sportOf(w.gps.sport);rows.push([day,hr,w.name||sp.name,T(sp.name),1,'',  '','',Math.round(w.gps.moving||0),dec((w.gps.dist||0)/1000),'',w.notes||''])}
    w.exercises.forEach(x=>{let k=0;x.sets.forEach(s=>{if(s.done===false)return;k++;
      rows.push([day,hr,w.name||'',T(exOf(x.exId).name),k,TY[s.type]||s.type||'normal',s.w!=null?dec(toDisp(+s.w)):'',s.r??'',s.t??'',s.d!=null?dec(s.d/1000):'',s.rpe??'',k===1?(x.notes||''):''])})})});
  const csv='\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n');
  await saveFile(`ferro-entrenaments-${stamp()}.csv`,csv,'text/csv;charset=utf-8')}

/* ===== mesures ===== */
function measureForm(m){
  const isNew=!m;m=m?{...m}:{id:'m_'+uid(),date:Date.now()};
  const last=S.measures[0]||{};
  const dt=t=>{const d=new Date(t);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
  const L=openSheet({title:isNew?'Noves mesures':'Edita les mesures',body:`<div class="field"><label>Data</label><input class="inp" type="date" id="md" value="${dt(m.date)}"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 10px">${MEASURE_FIELDS.map(([k,l,u])=>`<div class="field"><label>${l} (${u==='kg'?U():u})</label><input class="inp" data-k="${k}" inputmode="decimal" value="${m[k]!=null?fmtN(u==='kg'?toDisp(m[k]):m[k],1):''}" placeholder="${last[k]!=null?fmtN(u==='kg'?toDisp(last[k]):last[k],1):''}"></div>`).join('')}</div>
    <button class="btn pri block" id="mok">Desa</button>${isNew?'':`<button class="btn bad block" id="mdel" style="margin-top:10px">Elimina</button>`}`});
  const B=L.body;
  B.querySelector('#mok').onclick=async()=>{m.date=new Date(B.querySelector('#md').value+'T12:00').getTime()||Date.now();
    $$('[data-k]',B).forEach(i=>{const k=i.dataset.k,v=num(i.value);const f=MEASURE_FIELDS.find(x=>x[0]===k);m[k]=v==null?null:f[2]==='kg'?fromDisp(v):v});
    if(!MEASURE_FIELDS.some(f=>m[f[0]]!=null)){toast('Omple almenys una mesura');return}
    const i=S.measures.findIndex(x=>x.id===m.id);if(i>=0)S.measures[i]=m;else S.measures.push(m);S.measures.sort((a,b)=>b.date-a.date);
    await DB.put('measures',m);closeSheet(L);render(true);toast('Mesures desades')};
  const d=B.querySelector('#mdel');if(d)d.onclick=async()=>{S.measures=S.measures.filter(x=>x.id!==m.id);await DB.del('measures',m.id);closeSheet(L);render(true)};
}

/* ===== configuració ===== */
function settingsSheet(){
  const s=S.settings;
  const sw=(k,l,sub='')=>`<div class="li"><div class="grow"><b>${l}</b>${sub?`<div class="small muted">${sub}</div>`:''}</div><label class="switch"><input type="checkbox" data-sw="${k}" ${s[k]?'checked':''}><span></span></label></div>`;
  const panel=(k,body)=>`<div class="spanel" data-p="${k}" hidden><div class="sec spt"><h2>${t(PT[k]||'')}</h2></div>${body}</div>`;
  const SEC=[['me','👤','Perfil i aparença','Nom, edat, pulsacions, idioma, tema'],['train','🏋️','Entrenament i avisos','Objectiu, material, gimnasos, avisos'],
    ['devices','🔗','Connectivitat','Strava, Health Connect, pulsòmetre, importar i còpies'],['adv','🛠️','Avançat','Sense connexió, privadesa, errors']];
  const GRP={me:['profile','app'],train:['train','gear','alerts'],devices:['devices'],adv:['offline','adv']};
  const PT={app:'Idioma i aparença',profile:'Perfil',train:'Entrenament',alerts:'Notificacions',gear:'Material i gimnasos',offline:'Sense connexió',adv:'Avançat',devices:'Connexions'};
  const L=openSheet({title:'Configuració',full:true,body:`
    <div id="smenu" class="card menu" style="padding:2px 12px">${SEC.map(([k,e,l,d])=>`<button data-sp="${k}"><span style="font-size:22px;width:30px;text-align:center">${e}</span><span class="grow" style="text-align:left"><b style="display:block">${l}</b><span class="small muted">${d}</span></span>${ic('right','dim')}</button>`).join('')}</div>
    <div class="card menu" id="stut" style="padding:2px 12px;margin-top:10px"><button data-tut><span style="font-size:22px;width:30px;text-align:center">📖</span><span class="grow" style="text-align:left"><b style="display:block">${t('Tutorial')}</b><span class="small muted">${t('Com funciona tota l\'app, pas a pas')}</span></span>${ic('right','dim')}</button></div>
    <p class="tiny dim center" style="margin-top:16px" id="sver">Ferro ${APP_VERSION}</p>
    <button class="btn ghost sm" data-sback id="sbackb" hidden style="margin:-4px 0 4px;padding-left:0">${ic('back')} Configuració</button>
    ${panel('app',`<div class="card list" style="padding:0 12px;margin-bottom:12px"><div class="li"><div class="grow"><b>${t('Lletra gran i botons grossos')}</b><div class="small muted">${t('Més fàcil de llegir i tocar mentre entrenes')}</div></div><label class="switch"><input type="checkbox" id="sbig" ${s.bigUi?'checked':''}><span></span></label></div></div><div class="field"><label data-notr>Idioma · Language</label><div class="seg" id="slang" data-notr>${Object.entries(LANGS).map(([k,v])=>`<button data-l="${k}" class="${LANG===k?'on':''}">${v}</button>`).join('')}</div></div>
    <div class="field"><label>Unitats de pes</label><div class="seg" id="su"><button data-u="kg" class="${s.unit==='kg'?'on':''}">Quilos (kg)</button><button data-u="lb" class="${s.unit==='lb'?'on':''}">Lliures (lb)</button></div></div>
    <div class="field"><label>Tema</label><div class="seg" id="sth"><button data-t="dark" class="${s.theme==='dark'?'on':''}">Fosc</button><button data-t="light" class="${s.theme==='light'?'on':''}">Clar</button><button data-t="auto" class="${s.theme==='auto'?'on':''}">Automàtic</button><button data-t="trenc" class="${s.theme==='trenc'?'on':''}">Trencadís</button></div></div>
<details class="smore"><summary>${t('Més opcions')}</summary>
    <div class="field"><label>Icones</label><div class="seg" id="sico">${[['line','Línia'],['duo','Farcides'],['tile','Rajola'],['emoji','Emojis']].map(([k,l])=>`<button data-ico="${k}" class="${(s.icons||'line')===k?'on':''}">${l}</button>`).join('')}</div></div>
    <div class="field"><label>Color</label><div class="acrow" id="sacc"><button class="chip ${(s.accent||'daily')==='daily'?'on':''}" data-acc="daily">🎨 Canvia cada dia</button>${Object.entries(ACCENTS).map(([k,v])=>`<button class="acsw ${s.accent===k?'on':''}" data-acc="${k}" style="background:${v[0]}" aria-label="${v[3]}" title="${v[3]}"></button>`).join('')}</div></div></details>`)}
    ${panel('profile',`<div class="field"><label>El teu nom</label><input class="inp" id="sn" value="${esc(s.name||'')}" placeholder="Per saludar-te"></div>
    <div class="row"><div class="field grow"><label>Data de naixement</label><input class="inp" id="sage" type="date" min="1920-01-01" max="${todayISO()}" value="${esc(s.birth||'')}">${!s.birth&&s.age?`<div class="tiny dim">${t('Ara tens posada l\'edat')}: ${s.age}</div>`:''}</div>
    <div class="field grow"><label>Alçada (cm)</label><input class="inp" id="sh" inputmode="numeric" value="${s.heightCm||''}" placeholder="Per a l'IMC"></div></div>
    <div class="field"><label>Sexe (per a les calories i el nivell de força)</label><select class="inp" id="ssex"><option value="">Prefereixo no dir-ho</option><option value="m" ${s.sex==='m'?'selected':''}>Home</option><option value="f" ${s.sex==='f'?'selected':''}>Dona</option></select></div>
<details class="smore"><summary>${t('Més opcions')}</summary>
    <div class="field"><label>${t('Per què entrenes?')}</label><select class="inp" id="swhy"><option value="">–</option>${(typeof WHY!=='undefined'?WHY:[]).map(([k,l])=>`<option value="${k}" ${s.why===k?'selected':''}>${t(l)}</option>`).join('')}</select></div>
    <div class="row"><div class="field grow"><label>Freqüència cardíaca màxima (per a les zones)</label><input class="inp" id="shr" inputmode="numeric" value="${s.hrMax||''}" placeholder="190 (o 220 menys l'edat)"></div>
    <div class="field grow"><label>${t('En repòs (opcional)')}</label><input class="inp" id="shrr" inputmode="numeric" value="${s.hrRest||''}" placeholder="60"></div></div></details>
    <div class="card list" style="padding:0 12px;margin-bottom:8px"><div class="li"><div class="grow"><b>${t('Mostra calories i IMC')}</b><div class="small muted">${t('Són estimacions. Si comptar calories no et fa bé, deixa-ho apagat: Ferro se centra en el que fas, no en el que cremes.')}</div></div><label class="switch"><input type="checkbox" data-sw="bodyNums" ${bodyOn()?'checked':''}><span></span></label></div></div>
    <p class="tiny dim">El pes el registres a Progrés → Mesures.</p>`)}
    ${panel('train',`<div class="row"><div class="field grow"><label>Objectiu setmanal</label><select class="inp" id="sg">${[1,2,3,4,5,6,7].map(n=>`<option ${n===s.weekGoal?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="field grow"><label>Descans per defecte</label><select class="inp" id="sr"><option value="auto" ${!restFixed()?'selected':''}>${t('Automàtic (segons l\'exercici)')}</option>${[0,30,45,60,75,90,120,150,180,240].map(n=>`<option value="${n}" ${restFixed()&&n===s.rest?'selected':''}>${n?fDur(n):'Cap'}</option>`).join('')}</select></div></div>
    <div class="card list" style="padding:0 12px">${sw('wake','Pantalla sempre encesa','Mentre entrenes')}${sw('rpe','Columna d\'esforç','Per saber com de dur ha estat cada sèrie. El coach ho fa servir per decidir si pujar pes.')}</div>
    <details class="smore"><summary>${t('Més opcions')}</summary><div class="field"><label>Barra (${U()})</label><input class="inp" id="sb" inputmode="decimal" value="${fmtN(toDisp(s.bar),1)}"></div>
    <div class="card list" style="padding:0 12px">${sw('rir','Fes servir RIR en lloc de RPE','RIR: repeticions que et quedaven a la reserva (0 = al límit). RPE: esforç de 1 a 10.')}</div></details>`)}
    ${panel('gear','<div id="gearbox"></div>')}
    ${panel('alerts',`<div class="card list" style="padding:0 12px">${sw('sound','So en acabar el descans')}${sw('vibrate','Vibració')}${sw('notify','Notificació de descans','Avisa encara que el mòbil estigui bloquejat')}${IS_APK?sw('liveNotif','Entrenament a la pantalla de bloqueig','Exercici, sèrie següent i botó «Fet ✓» quan surts de l\'app (cal la notificació de descans)'):''}${sw('autoPause','Pausa automàtica amb GPS','El temps s\'atura sol quan t\'atures (semàfors…) i continua quan tornes a moure\'t')}${sw('ready','Pregunta com et trobes abans d\'entrenar','Son, energia i cos; si vas just, proposa fer-la més suau')}${sw('weather','El temps a les sortides','Temperatura i vent de l\'hora i el lloc (Open-Meteo, posició aproximada)')+(IS_APK?sw('gpsRaw','GPS directe','Més precís als revolts i al bosc. Desactiva-ho si el traç surt amb salts.'):'')+sw('dem','Desnivell amb mapa d\'elevació','Més exacte que l\'altitud del GPS del mòbil (Open-Meteo, punts del recorregut sense hora)')}</div>
    ${typeof remindSettingsHTML==='function'?remindSettingsHTML():''}${typeof ntSettingsHTML==='function'?ntSettingsHTML():''}`)}
    ${panel('devices',`<div class="card list" style="padding:0 12px;margin-bottom:12px">${sw('hrAuto','Connecta la banda de pulsacions en començar','Entrenaments i activitats')}<div class="li"><div class="grow"><b>Banda predefinida</b><div class="small muted">${s.hrName?esc(s.hrName):'Cap. Connecta-la un cop i quedarà desada.'}</div></div><button class="btn sm" id="shrb">${s.hrName?'Canvia':'Connecta'}</button></div></div>
    ${stravaSettingsHTML()}
    <div class="sec"><h2>${t('Importa')}</h2></div>
    <div class="card menu" style="padding:2px 12px">
      ${IS_APK?`<button data-a="hcImport">${ic('download')}<span class="grow">${t('Importa del rellotge (Health Connect)')}<span class="small muted" style="display:block">Garmin, Coros, Polar, Samsung, Fitbit…</span></span>${ic('right','dim')}</button>`:''}
      <details class="smore"><summary>${t('Més opcions')}</summary><button data-a="importHevy">${ic('upload')}<span class="grow">Importa l'historial de Hevy (CSV)</span>${ic('right','dim')}</button>
      <button data-a="importGPX">${ic('upload')}<span class="grow">Importa una activitat GPX (rellotge)</span>${ic('right','dim')}</button></details>
      <button data-a="importJSON">${ic('upload')}<span class="grow">Restaura una còpia</span>${ic('right','dim')}</button></div>
    <div class="sec"><h2>${t('Exporta')}</h2></div>
    <div class="card menu" style="padding:2px 12px">
      <button data-a="exportJSON">${ic('download')}<span class="grow">Desa una còpia de seguretat</span>${ic('right','dim')}</button>
      <button data-a="exportCSV">${ic('share')}<span class="grow">Exporta a Excel (CSV)</span>${ic('right','dim')}</button></div>`)}
    ${panel('offline',`<div class="card" style="margin-bottom:12px"><div class="small muted" style="margin-bottom:8px">L'app ja funciona sense cobertura. Les imatges dels exercicis es guarden quan les veus; si vols, descarrega-les totes ara (uns 15 MB).</div>
      <button class="btn block" id="soff">📥 Descarrega totes les imatges</button><div class="tiny dim" id="soffst" style="margin-top:6px"></div></div>`)}
    ${panel('adv',`<button class="btn block" data-a="privacy">${ic('lock')} Privadesa i dades</button>
    <button class="btn block" id="sob" style="margin-top:8px">Torna a veure la benvinguda</button>
    <button class="btn block" id="serr" style="margin-top:8px">Registre d'errors (${errLog().length})</button>
    <p class="tiny dim" style="margin-top:12px">${t('Crèdits')}: ${t('imatges d\'exercicis')} free-exercise-db (Unlicense) · ${t('il·lustracions')} <a href="https://repdb.co" target="_blank" rel="noopener nofollow">RepDB (repdb.co)</a> · ${t('cos 3D')} BodyParts3D © DBCLS, CC BY 4.0 · ${t('mapes')} © OpenStreetMap · ${t('rutes')} BRouter · ${t('elevació i temps')} Open-Meteo</p>
    <div class="sec"><h2>Perill</h2></div>
    <button class="btn bad block" id="swipe">${ic('trash')} Esborra totes les dades</button>`)}`,onClose:()=>render(true)});
  const B=L.body;const save=()=>saveSettings();if(typeof bindRemind==='function')bindRemind(B);if(typeof bindNotif==='function')bindNotif(B);if(typeof bindGear==='function')bindGear(B);
  const show=k=>{if(k&&!GRP[k])k=Object.keys(GRP).find(g=>GRP[g].includes(k))||null;const ps=k?GRP[k]:[];
    B.querySelector('#smenu').hidden=!!k;B.querySelector('#sver').hidden=!!k;B.querySelector('#stut').hidden=!!k;B.querySelector('#sbackb').hidden=!k;
    $$('.spanel',B).forEach(p=>{p.hidden=!ps.includes(p.dataset.p);p.querySelector('.spt').hidden=ps.length<2});
    const h=L.el.querySelector('.sh-head h2');if(h){const sec=SEC.find(x=>x[0]===k);h.textContent=sec?t(sec[2]):t('Configuració')}L.sheet.scrollTop=0;B.scrollTop=0;S.ui.setPanel=k||null};
  B.addEventListener('click',e=>{if(e.target.closest('[data-tut]')){closeSheet(L);tutorialSheet();return}const m=e.target.closest('[data-sp]');if(m){show(m.dataset.sp);return}if(e.target.closest('[data-sback]'))show(null)});
  if(S.ui.openPanel){show(S.ui.openPanel);S.ui.openPanel=null}
  B.querySelector('#slang').onclick=e=>{const b=e.target.closest('[data-l]');if(b&&b.dataset.l!==LANG)setLang(b.dataset.l)};
  B.querySelector('#sn').onchange=e=>{s.name=e.target.value.trim();save()};
  B.querySelector('#su').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;s.unit=b.dataset.u;$$('#su button',B).forEach(z=>z.classList.toggle('on',z===b));B.querySelector('#sb').value=fmtN(toDisp(s.bar),1);save()};
  B.querySelector('#sico').onclick=async e=>{const b=e.target.closest('[data-ico]');if(!b)return;const was=s.icons||'line';s.icons=b.dataset.ico;await save();if(was==='emoji'||s.icons==='emoji'){location.reload();return}$$('#sico [data-ico]',B).forEach(z=>z.classList.toggle('on',z===b));applyAccent()};
  B.querySelector('#sacc').onclick=e=>{const b=e.target.closest('[data-acc]');if(!b)return;s.accent=b.dataset.acc;$$('#sacc [data-acc]',B).forEach(z=>z.classList.toggle('on',z===b));applyAccent();save()};
  B.querySelector('#sth').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;s.theme=b.dataset.t;$$('#sth button',B).forEach(z=>z.classList.toggle('on',z===b));applyTheme();save()};
  B.querySelector('#sbig').onchange=e=>{s.bigUi=e.target.checked;applyTheme();save()};
  B.querySelector('#sg').onchange=e=>{s.weekGoal=+e.target.value;save()};
  B.querySelector('#sr').onchange=e=>{if(e.target.value==='auto')s.restAuto=true;else{s.restAuto=false;s.rest=+e.target.value}save()};
  B.querySelector('#sb').onchange=e=>{const v=num(e.target.value);if(v!=null){s.bar=fromDisp(v);save()}};
  B.querySelector('#sh').onchange=e=>{s.heightCm=num(e.target.value);save()};
  B.querySelector('#shrb').onclick=async()=>{const old=s.hrName;if(HR.on)HR.disconnect();s.hrName=null;s.hrId=null;if(!await HR.connect()){s.hrName=old}save();const d=B.querySelector('#shrb').previousElementSibling.querySelector('.small');d.textContent=s.hrName||'Cap'};
  stravaSettingsBind(B);
  B.querySelector('#soff').onclick=()=>downloadAllImages(B.querySelector('#soff'),B.querySelector('#soffst'));
  imgCacheCount().then(n=>{const el=B.querySelector('#soffst');if(el&&n!=null)el.textContent=`${n} de ${allImageUrls().length} imatges guardades al mòbil`});
  B.querySelector('#serr').onclick=()=>showErrLog();
  B.querySelector('#sob').onclick=()=>{closeSheet(L);onboarding()};
  B.querySelector('#sage').onchange=e=>{setBirth(e.target.value);save()};
  B.querySelector('#ssex').onchange=e=>{s.sex=e.target.value||null;save()};
  B.querySelector('#shr').onchange=e=>{const v=num(e.target.value);s.hrMax=v&&v>=100&&v<=230?Math.round(v):null;if(v&&!s.hrMax){e.target.value='';toast(t('Posa un valor entre 100 i 230'))}save()};
  B.querySelector('#swhy').onchange=e=>{s.why=e.target.value||null;save()};
  B.querySelector('#shrr').onchange=e=>{const v=num(e.target.value);s.hrRest=v&&v>30&&v<120?Math.round(v):null;save()};
  $$('[data-sw]',B).forEach(i=>i.onchange=async()=>{s[i.dataset.sw]=i.checked;
    if(i.dataset.sw==='notify'&&i.checked&&!notifOk()){i.checked=false;s.notify=false;notifHelp();return}
    if(i.dataset.sw==='notify'&&i.checked&&IS_APK){if(!(await ntPermission())){i.checked=false;s.notify=false;toast(t('Sense permís de notificacions, només veuràs l\'avís dins l\'app'))}}
    else if(i.dataset.sw==='notify'&&i.checked&&'Notification' in window){const p=await Notification.requestPermission();if(p!=='granted'){i.checked=false;s.notify=false;toast('Cal donar permís de notificacions')}}
    save()});
  B.querySelector('#swipe').onclick=async()=>{if(!await confirmSheet('Esborrar-ho tot?',typeof syncWanted==='function'&&syncWanted()?'S\'esborraran tots els entrenaments, rutines i mesures d\'aquest mòbil i també del núvol i dels altres dispositius on hagis entrat. Fes abans una còpia de seguretat!':'S\'esborraran tots els entrenaments, rutines i mesures d\'aquest mòbil. Fes abans una còpia de seguretat!','Esborra-ho tot',true))return;
    if(!await confirmSheet('N\'estàs segur del tot?','Aquesta acció no es pot desfer.','Sí, esborra-ho',true))return;
    for(const st of STORES)await DB.clear(st);try{await PH.clear()}catch(e){}try{await VN.clear()}catch(e){}location.reload()};
}
/* colors del trencadís: el color principal pot canviar cada dia */
const ACCENTS={orange:['#ff6b2c','#ff9a3d','#ffc03d','Taronja'],blue:['#3d8bff','#5fb0ff','#8fd3ff','Blau'],green:['#22c55e','#5ad98a','#b5e86b','Verd'],
  yellow:['#f5b82e','#ffd45c','#fff09a','Groc'],red:['#f04848','#ff7a59','#ffb15c','Vermell'],teal:['#14b8a6','#3fd0c0','#8ee8d8','Turquesa'],
  purple:['#9f7aea','#b794f6','#e3a8ff','Lila'],pink:['#ec4899','#ff6fae','#ffb0c8','Rosa']};
/* tema Trencadís: colors del mosaic de la icona (prou foscos per a text blanc a sobre) */
const TRENC_AC={tblue:['#1f6f8b','#3f8ea8','#8bb8c9','Blau trencadís'],tred:['#c8553d','#d9775f','#e9b44c','Vermell trencadís'],tgreen:['#3d8b5f','#5aa57a','#a9cf8f','Verd trencadís'],tochre:['#b07a1f','#c9963d','#e9b44c','Ocre trencadís']};
const isTrenc=()=>S.settings.theme==='trenc';
function accentKey(){const a=S.settings.accent||'daily';if(a!=='daily'&&ACCENTS[a])return a;
  if(isTrenc()){const d=new Date();const doy=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5);const K=Object.keys(TRENC_AC);return K[doy%K.length]}const d=new Date();const doy=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5);const K=Object.keys(ACCENTS);return K[doy%K.length]}
function applyAccent(){const ic=S.settings.icons||'line';const D=document.documentElement;D.classList.toggle('diada',typeof isDiada==='function'&&isDiada());['line','duo','tile','emoji'].forEach(k=>D.classList.toggle('ico-'+k,k===ic));const [a,b,c]=ACCENTS[accentKey()]||TRENC_AC[accentKey()];const r=document.documentElement.style;const rgb=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)).join(',');
  r.setProperty('--ac',a);r.setProperty('--ac2',b);r.setProperty('--acrgb',rgb);r.setProperty('--hero1',a);r.setProperty('--hero2',b);r.setProperty('--hero3',c)}
const acc=()=>(ACCENTS[accentKey()]||TRENC_AC[accentKey()])[0];const accRGB=()=>getComputedStyle(document.documentElement).getPropertyValue('--acrgb').trim()||'255,107,44';
function applyTheme(){applyAccent();const D=document.documentElement;D.classList.toggle('bigui',!!S.settings.bigUi);const t=S.settings.theme;const tr=t==='trenc';const light=tr||t==='light'||(t==='auto'&&matchMedia('(prefers-color-scheme: light)').matches);
  D.classList.toggle('light',light);D.classList.toggle('trenc',tr);if(tr&&!D.style.getPropertyValue('--mosaic'))D.style.setProperty('--mosaic',`url("${mosaicSVG()}")`);
  const m=$('meta[name=theme-color]');if(m)m.content=tr?'#f4ede1':light?'#f3f4f7':'#0e0f12'}
/* mosaic de trencadís: peces de ceràmica irregulars (sempre el mateix dibuix) */
function mosaicSVG(){let sd=11;const r=()=>{sd=(sd*9301+49297)%233280;return sd/233280};const C=['#1f6f8b','#e9b44c','#c8553d','#3d8b5f','#f4ede1','#8bb8c9','#2a4d6e','#d98c5f'];
  let g='';for(let i=0;i<150;i++){const x=r()*420-10,y=r()*150-10,n=4+Math.floor(r()*3),R=9+r()*18,a0=r()*6.28;let pts=[];for(let k=0;k<n;k++){const a=a0+k*6.28/n+(r()-.5)*.6,rr=R*(.7+r()*.5);pts.push(`${(x+Math.cos(a)*rr).toFixed(1)},${(y+Math.sin(a)*rr).toFixed(1)}`)}
    g+=`<polygon points='${pts.join(' ')}' fill='${C[Math.floor(r()*C.length)]}' stroke='%23f4ede1' stroke-width='2.5' stroke-linejoin='round'/>`}
  return "data:image/svg+xml;utf8,"+`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 130' preserveAspectRatio='xMidYMid slice'><rect width='400' height='130' fill='%231f6f8b'/>${g}</svg>`.replace(/#/g,'%23').replace(/%23f4ede1'/g,"%23f4ede1'")}

/* ===== imatges sense connexió ===== */
function allImageUrls(){const set=new Set();S.ex.forEach(e=>{if(e.img&&/^[\w\-]+$/.test(e.img)){set.add(`img/${e.img}_0.jpg`);set.add(`img/${e.img}_1.jpg`)}});return [...set]}
async function imgCacheCount(){try{if(!('caches' in window))return null;const c=await caches.open('ferro-img');return (await c.keys()).length}catch(e){return null}}
async function downloadAllImages(btn,st){
  if(!('caches' in window)){toast('Aquest navegador no ho permet');return}
  const urls=allImageUrls();const c=await caches.open('ferro-img');const have=new Set((await c.keys()).map(r=>new URL(r.url).pathname.split('/img/')[1]));
  const todo=urls.filter(u=>!have.has(u.slice(4)));let ok=0,fail=0;btn.disabled=true;
  const upd=()=>{st.textContent=`Descarregant… ${ok+fail}/${todo.length}`};upd();
  let i=0;const worker=async()=>{while(i<todo.length){const u=todo[i++];try{const r=await fetch(u);if(r.ok){await c.put(u,r);ok++}else fail++}catch(e){fail++}upd()}};
  await Promise.all([1,2,3,4,5,6].map(worker));
  btn.disabled=false;const n=await imgCacheCount();st.textContent=`${n} de ${urls.length} imatges guardades al mòbil${fail?` · ${fail} han fallat, torna-ho a provar amb connexió`:''}`;
  toast(fail?'Algunes imatges no s\'han pogut baixar':'Imatges descarregades ✓');
}
