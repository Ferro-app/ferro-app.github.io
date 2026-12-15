/* ===== Material (sabates i bicis) i gimnasos =====
   S.settings.gear: [{id,name,kind:'shoe'|'bike',sports:[...],base(km),limit(km),retired,warned}]
   S.settings.gyms: [{id,name,eq:[...]}] · S.settings.gymId = el gimnàs habitual
   w.gear = id del material d'aquella activitat · w.gym = id del gimnàs */
const GEAR_KIND={shoe:['👟','Sabates'],bike:['🚲','Bici']};
const GEAR_SP={shoe:['run','trail','walk','hike'],bike:['bike','mtb']};
const GEAR_LIMIT={shoe:700,bike:0};
const GYM_EQ=[['bar','Barra i discos'],['db','Manuelles'],['kb','Kettlebell'],['mach','Màquines'],['cable','Politges'],['smith','Smith'],['band','Gomes'],['susp','TRX'],['pull','Barra de dominades'],['bench','Banc']];
const gearList=()=>Array.isArray(S.settings.gear)?S.settings.gear:[];
const gymList=()=>Array.isArray(S.settings.gyms)?S.settings.gyms:[];
const gearById=id=>gearList().find(g=>g.id===id);
const gymById=id=>gymList().find(g=>g.id===id);
function gearKm(g){let m=0;for(const w of S.workouts)if(w.gear===g.id&&w.gps)m+=+w.gps.dist||0;return (+g.base||0)+m/1000}
function gearSports(g){return Array.isArray(g.sports)&&g.sports.length?g.sports:GEAR_SP[g.kind]||[]}
function gearKindFor(sport){return Object.keys(GEAR_SP).find(k=>GEAR_SP[k].includes(sport))||null}
function gearDefault(sport){return gearList().find(g=>!g.retired&&gearSports(g).includes(sport))}
/* assigna el material per defecte (activitats gravades o importades); no toca les que ja en tenen */
function gearAuto(w){if(!w||!w.gps||w.gear)return;const g=gearDefault(w.gps.sport);if(g)w.gear=g.id}
/* avisa un sol cop quan un material passa del límit de km */
function gearCheck(){let ch=false;
  for(const g of gearList()){if(g.retired||!(+g.limit>0))continue;const km=gearKm(g);
    if(km>=+g.limit&&!g.warned){g.warned=true;ch=true;toast(`${GEAR_KIND[g.kind]?GEAR_KIND[g.kind][0]:'⚙️'} ${esc(g.name)}: ${Math.round(km)} km. ${window.t(g.kind==='bike'?'Potser toca revisar-la.':'Potser toca canviar-les.')}`)}
    else if(km<+g.limit&&g.warned){g.warned=false;ch=true}}
  if(ch)saveSettings()}
/* fila al detall d'una activitat */
function gearRow(w){if(!w.gps)return '';const kind=gearKindFor(w.gps.sport);const g=w.gear&&gearById(w.gear);
  if(!g&&!kind)return '';
  const k=g?g.kind:kind;const em=GEAR_KIND[k][0];
  return `<button class="card li" data-a="pickGear" data-id="${w.id}" style="width:100%;display:flex;align-items:center;gap:10px;text-align:left;margin-bottom:12px"><span style="font-size:22px">${em}</span><span class="grow">${g?`<b>${esc(g.name)}</b><div class="small muted">${Math.round(gearKm(g))} km${+g.limit?' / '+g.limit+' km':''}</div>`:`<span class="muted">${window.t(k==='bike'?'Quina bici has fet servir?':'Quines sabates has fet servir?')}</span>`}</span>${ic('right')}</button>`}
async function gearPick(id){const w=S.workouts.find(x=>x.id===id);if(!w||!w.gps)return;const kind=gearKindFor(w.gps.sport);
  const opts=gearList().filter(g=>!g.retired&&(!kind||g.kind===kind||gearSports(g).includes(w.gps.sport)));
  const v=await menuSheet(window.t('Material'),[...opts.map(g=>({label:`${GEAR_KIND[g.kind][0]} ${esc(g.name)}`,right:`<span class="small muted">${Math.round(gearKm(g))} km</span>`,v:g.id})),
    w.gear?{label:window.t('Cap'),icon:'x',v:'-'}:null,{label:window.t('Afegeix material…'),icon:'plus',v:'+'}]);
  if(!v)return;if(v==='+'){const g=await gearEdit(null,kind||'shoe');if(!g)return;w.gear=g.id}else w.gear=v==='-'?null:v;
  if(!w.gear)delete w.gear;await DB.put('workouts',w);gearCheck();render(true)}
/* formulari de material (nou o editar) */
function gearEdit(g,kind='shoe'){return new Promise(res=>{const nw=!g;g=g?{...g}:{id:'g'+uid(),name:'',kind,base:0,limit:GEAR_LIMIT[kind]||0,sports:[...GEAR_SP[kind]]};let done=false;
  const allSp=[...new Set([...GEAR_SP.shoe,...GEAR_SP.bike,...(typeof SPORTS!=='undefined'?SPORTS.map(s=>s[0]):[])])].filter(s=>s!=='other');
  const L=openSheet({title:nw?window.t('Material nou'):esc(g.name),body:`
    <div class="field"><label>${window.t('Tipus')}</label><div class="seg" id="gek">${Object.entries(GEAR_KIND).map(([k,[e,l]])=>`<button data-k="${k}" class="${g.kind===k?'on':''}">${e} ${window.t(l)}</button>`).join('')}</div></div>
    <div class="field"><label>${window.t('Nom')}</label><input class="inp" id="gen" maxlength="40" value="${esc(g.name)}" placeholder="${window.t('Ex: Pegasus 40')}"></div>
    <div class="row"><div class="field grow"><label>${window.t('Km que ja tenien')}</label><input class="inp" id="geb" type="number" inputmode="decimal" min="0" value="${+g.base||0}"></div>
    <div class="field grow"><label>${window.t('Avisa als (km)')}</label><input class="inp" id="gel" type="number" inputmode="numeric" min="0" value="${+g.limit||''}" placeholder="${window.t('Sense avís')}"></div></div>
    <div class="field"><label>${window.t('Per defecte a')}</label><div class="chips" id="ges" style="flex-wrap:wrap">${allSp.map(s=>{const sp=typeof sportOf==='function'?sportOf(s):{name:s,emo:''};return `<button class="chip ${gearSports(g).includes(s)?'on':''}" data-s="${s}">${sp.emo||''} ${esc(window.t(sp.name))}</button>`}).join('')}</div>
      <div class="tiny dim" style="margin-top:4px">${window.t('Les activitats d\'aquests esports (també les importades) s\'hi apunten soles.')}</div></div>
    ${nw?'':`<label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" id="ger" ${g.retired?'checked':''}> <span class="small">${window.t('Retirat (ja no el faig servir)')}</span></label>`}
    <div class="row" style="margin-top:10px">${nw?'':`<button class="btn bad" id="ged">${ic('trash')}</button>`}<button class="btn pri grow" id="geo">${window.t('Desa')}</button></div>`,onClose:()=>{if(!done)res(null)}});
  const B=L.body;
  B.querySelector('#gek').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;g.kind=b.dataset.k;$$('#gek button',B).forEach(z=>z.classList.toggle('on',z===b));
    g.sports=[...GEAR_SP[g.kind]];$$('#ges .chip',B).forEach(z=>z.classList.toggle('on',g.sports.includes(z.dataset.s)));const l=B.querySelector('#gel');if(nw)l.value=GEAR_LIMIT[g.kind]||''};
  B.querySelector('#ges').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=new Set(gearSports(g));s.has(b.dataset.s)?s.delete(b.dataset.s):s.add(b.dataset.s);g.sports=[...s];b.classList.toggle('on',s.has(b.dataset.s))};
  const d=B.querySelector('#ged');if(d)d.onclick=async()=>{if(!await confirmSheet(window.t('Esborrar el material?'),window.t('Les activitats es queden, però sense aquest material.'),window.t('Esborra'),true))return;
    S.settings.gear=gearList().filter(x=>x.id!==g.id);const ws=S.workouts.filter(w=>w.gear===g.id);ws.forEach(w=>delete w.gear);if(ws.length)await DB.putMany('workouts',ws);await saveSettings();done=true;closeSheet(L);res(null);render(true)};
  B.querySelector('#geo').onclick=async()=>{const name=B.querySelector('#gen').value.trim();if(!name){B.querySelector('#gen').focus();return}
    g.name=name.slice(0,40);g.base=Math.max(0,+B.querySelector('#geb').value||0);g.limit=Math.max(0,Math.round(+B.querySelector('#gel').value||0));const r=B.querySelector('#ger');g.retired=!!(r&&r.checked);
    // un esport només pot tenir un material per defecte: el nou mana
    if(!g.retired)for(const o of gearList())if(o.id!==g.id&&o.sports)o.sports=o.sports.filter(s=>!g.sports.includes(s));
    const L2=gearList().filter(x=>x.id!==g.id);const i=gearList().findIndex(x=>x.id===g.id);if(i>=0)L2.splice(i,0,g);else L2.push(g);S.settings.gear=L2;
    await saveSettings();gearCheck();done=true;closeSheet(L);res(g);render(true)}})}
/* formulari de gimnàs */
function gymEdit(g){return new Promise(res=>{const nw=!g;g=g?{...g,eq:[...(g.eq||[])]}:{id:'y'+uid(),name:'',eq:GYM_EQ.map(x=>x[0])};let done=false;
  const L=openSheet({title:nw?window.t('Gimnàs nou'):esc(g.name),body:`
    <div class="field"><label>${window.t('Nom')}</label><input class="inp" id="gyn" maxlength="40" value="${esc(g.name)}" placeholder="${window.t('Ex: Gimnàs del barri, Casa')}"></div>
    <div class="field"><label>${window.t('Què hi ha?')}</label><div class="chips" id="gyq" style="flex-wrap:wrap">${GYM_EQ.map(([k,l])=>`<button class="chip ${g.eq.includes(k)?'on':''}" data-q="${k}">${window.t(l)}</button>`).join('')}</div>
      <div class="tiny dim" style="margin-top:4px">${window.t('El pes corporal sempre hi és. El generador i el cercador d\'exercicis només et proposaran el que es pot fer aquí.')}</div></div>
    <div class="row" style="margin-top:10px">${nw?'':`<button class="btn bad" id="gyd">${ic('trash')}</button>`}<button class="btn pri grow" id="gyo">${window.t('Desa')}</button></div>`,onClose:()=>{if(!done)res(null)}});
  const B=L.body;
  B.querySelector('#gyq').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;const s=new Set(g.eq);s.has(b.dataset.q)?s.delete(b.dataset.q):s.add(b.dataset.q);g.eq=[...s];b.classList.toggle('on',s.has(b.dataset.q))};
  const d=B.querySelector('#gyd');if(d)d.onclick=async()=>{S.settings.gyms=gymList().filter(x=>x.id!==g.id);if(S.settings.gymId===g.id)S.settings.gymId=(gymList()[0]||{}).id||null;await saveSettings();done=true;closeSheet(L);res(null)};
  B.querySelector('#gyo').onclick=async()=>{const name=B.querySelector('#gyn').value.trim();if(!name){B.querySelector('#gyn').focus();return}g.name=name.slice(0,40);
    const L2=gymList().filter(x=>x.id!==g.id);const i=gymList().findIndex(x=>x.id===g.id);if(i>=0)L2.splice(i,0,g);else L2.push(g);S.settings.gyms=L2;if(!S.settings.gymId||!gymById(S.settings.gymId))S.settings.gymId=g.id;
    await saveSettings();done=true;closeSheet(L);res(g)}})}
/* si un exercici es pot fer amb el material d'un gimnàs */
function gymAllows(e,eq){const m=new Set(eq||[]);const n=(e.en||e.name||'');
  const ok={bw:1,none:1,other:1,db:m.has('db'),bar:m.has('bar'),ez:m.has('bar'),plate:m.has('bar'),kb:m.has('kb'),band:m.has('band'),susp:m.has('susp'),mach:m.has('mach'),cable:m.has('cable'),smith:m.has('smith')}[e.equip];
  if(!ok)return false;
  if(/pull ?up|chin ?up|hang|muscle up|toes to bar|knee raise/i.test(n)&&!m.has('pull'))return false;
  if(/bench|incline|decline|chest supported|seated|hip thrust/i.test(n)&&!/floor/i.test(n)&&!m.has('bench')&&!m.has('mach'))return false;
  return true}
/* tria de gimnàs en començar, només si n'hi ha més d'un */
async function gymPick(){const G=gymList();if(G.length<2)return G[0]?G[0].id:null;
  const v=await menuSheet(window.t('On entrenes avui?'),G.map(g=>({label:`🏋️ ${esc(g.name)}`,right:g.id===S.settings.gymId?'<span class="small muted">✓</span>':'',v:g.id})));
  if(v&&v!==S.settings.gymId){S.settings.gymId=v;saveSettings()}return v||null}
/* panell de Configuració */
function gearSettingsHTML(){const G=gearList(),Y=gymList();
  return `<div class="sec"><h3>${window.t('Sabates i bicis')}</h3></div><div class="card list" style="padding:0 12px;margin-bottom:8px">${G.length?G.map(g=>{const km=gearKm(g);const pct=+g.limit?Math.min(100,km/g.limit*100):0;
      return `<button class="li" data-gear="${g.id}" style="width:100%;text-align:left;${g.retired?'opacity:.55':''}"><span style="font-size:22px;width:30px">${GEAR_KIND[g.kind][0]}</span><div class="grow"><b>${esc(g.name)}</b>${g.retired?` <span class="tiny dim">${window.t('retirat')}</span>`:''}<div class="small muted">${Math.round(km)} km${+g.limit?' / '+g.limit+' km':''}</div>${+g.limit?`<div style="height:5px;border-radius:3px;background:var(--line);margin-top:4px"><div style="height:5px;border-radius:3px;width:${pct}%;background:${pct>=100?'var(--bad)':pct>=85?'var(--gold)':'var(--ac)'}"></div></div>`:''}</div>${ic('right')}</button>`}).join(''):`<div class="li small muted">${window.t('Afegeix les teves sabates o bicis i Ferro en sumarà els km.')}</div>`}</div>
    <button class="btn block" id="gearAdd" style="margin-bottom:16px">${ic('plus')} ${window.t('Afegeix material')}</button>
    <div class="sec"><h3>${window.t('Gimnasos')}</h3></div><div class="card list" style="padding:0 12px;margin-bottom:8px">${Y.length?Y.map(g=>`<div class="li"><button class="grow" data-gym="${g.id}" style="text-align:left;background:none;border:0;color:inherit;padding:0"><b>🏋️ ${esc(g.name)}</b><div class="small muted">${g.eq&&g.eq.length?g.eq.map(k=>window.t((GYM_EQ.find(x=>x[0]===k)||[k,k])[1])).join(', '):window.t('Només pes corporal')}</div></button>${Y.length>1?`<button class="chip ${g.id===S.settings.gymId?'on':''}" data-gymdef="${g.id}">${window.t(g.id===S.settings.gymId?'Habitual':'Fes habitual')}</button>`:''}</div>`).join(''):`<div class="li small muted">${window.t('Digues quin material hi ha on entrenes i només et proposarem exercicis que hi puguis fer.')}</div>`}</div>
    <button class="btn block" id="gymAdd">${ic('plus')} ${window.t('Afegeix un gimnàs')}</button>`}
function bindGear(B){const box=B.querySelector('#gearbox');if(!box)return;const paint=()=>{box.innerHTML=gearSettingsHTML()};paint();
  box.onclick=async e=>{let b;
    if(e.target.closest('#gearAdd')){await gearEdit(null,'shoe');paint()}
    else if(e.target.closest('#gymAdd')){await gymEdit(null);paint()}
    else if(b=e.target.closest('[data-gear]')){const g=gearById(b.dataset.gear);if(g){await gearEdit(g);paint()}}
    else if(b=e.target.closest('[data-gymdef]')){S.settings.gymId=b.dataset.gymdef;await saveSettings();paint()}
    else if(b=e.target.closest('[data-gym]')){const g=gymById(b.dataset.gym);if(g){await gymEdit(g);paint()}}}}
