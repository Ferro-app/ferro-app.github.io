'use strict';
/* ===== Benvinguda: configuració inicial i mini tutorial pas a pas (només la primera vegada) ===== */
function needsOnboarding(){return !S.settings.onboarded&&!S.workouts.length&&!S.routines.length}
const WHY=[['health','Per la salut'],['feel','Per sentir-me bé'],['strong','Per guanyar força'],['sport','Per rendir en el meu esport'],['habit','Per tenir un hàbit'],['look','Per veure\'m millor']];
async function onboardDone(){S.settings.onboarded=Date.now();if(S.settings.bodyNums===undefined&&!S.workouts.length)S.settings.bodyNums=false;S.settings.lang=S.settings.lang||LANG;try{if(!localStorage.getItem('ferro-lang'))localStorage.setItem('ferro-lang',LANG)}catch(e){}await saveSettings()}
function onboarding(){
  const s=S.settings;const D={name:s.name||'',unit:s.unit||'kg',weight:'',height:s.heightCm||'',age:s.birth||'',goal:S.workouts.length?(s.weekGoal||3):2,rest:s.rest??90,sex:s.sex||''};
  let step=0;let done=false;
  const L=openSheet({full:true,cls:'obsheet',head:`<div class="sh-head"><span class="small muted" id="obn"></span><h2 style="flex:1;text-align:center">Benvinguda</h2><button class="btn sm" id="obskip">Salta</button></div>`,body:'<div id="ob"></div>',
    guard:()=>false,onClose:()=>{if(!done)onboardDone()}});
  const B=L.body;
  const tour=[['🏠','Inici','El resum de la setmana, el calendari i el botó per començar un entrenament o una activitat amb GPS.'],
    ['📋','Rutines','Les teves rutines, en carpetes i sense límit. També n\'hi ha de fetes: escalfaments, estiraments, ioga…'],
    ['👥','Social','Els entrenaments dels amics, ànims, comentaris i nivells. Els exercicis (més de 650, amb músculs en 3D) són a la icona de la manuella de dalt.'],
    ['🕒','Historial','Tots els entrenaments, per sempre. Pots editar-los, repetir-los o compartir-los.'],
    ['📈','Progrés','Gràfiques, rècords, músculs treballats, mesures corporals i còpies de seguretat.']];
  const steps=[
    ()=>`<div class="seg" id="oblang" data-notr style="margin-bottom:6px">${Object.entries(LANGS).map(([k,v])=>`<button data-l="${k}" class="${LANG===k?'on':''}">${v}</button>`).join('')}</div><div class="obhero">💪</div><h2>Benvingut a Ferro</h2><p class="muted">Registra el gimnàs, l'esport i les activitats. Sense anuncis, sense límits i amb les dades al teu mòbil.</p>
      <div class="field" style="text-align:left;margin-top:18px"><label>Com et dius?</label><input class="inp" id="obname" value="${esc(D.name)}" placeholder="El teu nom" autocomplete="given-name"></div>`,
    ()=>FB_CONFIG?(FB.user?`<div class="obhero">✅</div><h2>Ja has entrat</h2><p class="muted">Les teves dades se sincronitzaran amb tots els dispositius on entris amb aquest compte.</p>`
      :`<div class="obhero">☁️</div><h2>Entra amb Google</h2><p class="muted">Tindràs les teves dades a tots els dispositius, i podràs afegir amics, veure els seus entrenaments i pujar de nivell. Si ja feies servir Ferro, ho recuperaràs tot.</p>
      <div class="col" style="gap:10px;margin-top:16px"><button class="btn pri block big" data-ob="google">Entra amb Google</button>
      <p class="small muted" style="margin:0">És opcional: pots fer servir Ferro sense compte i entrar més tard des de Social.</p></div>`)
      :`<div class="obhero">📱</div><h2>Tot al teu mòbil</h2><p class="muted">Les dades es guarden en aquest dispositiu.</p>`,
    ()=>`<div class="obhero">🚀</div><h2>Comencem?</h2><p class="muted">Tria per on vols començar. Ho pots fer més tard des de Progrés i Rutines.</p>
      <div class="col" style="gap:10px;margin-top:16px">
        <button class="btn block" data-ob="hevy">📥 Importa el meu historial de Hevy</button>
        <button class="btn block" data-ob="backup">♻️ Restaura una còpia de Ferro</button>
        <button class="btn block" data-ob="tut">📖 ${t('Mira el tutorial')}</button>
        <button class="btn block" data-ob="tpl">🌱 Programes per començar i rutines fetes</button>
        ${!isStandalone()?`<button class="btn block" data-ob="install">📲 Instal·la l'app al mòbil</button>`:''}
        <button class="btn pri block big" data-ob="go">${t('SOM-HI!')} 🔥</button></div>`];
  const save=async()=>{const q=x=>B.querySelector(x);
    if(step===0&&q('#obname'))D.name=q('#obname').value.trim();
    if(q('#obw')){D.weight=q('#obw').value;D.height=q('#obh').value;D.age=q('#oba').value}
    s.name=D.name;s.unit=D.unit;s.weekGoal=D.goal;s.rest=D.rest;
    const h=num(D.height);if(h)s.heightCm=h;if(D.age)setBirth(D.age)
    const wv=num(D.weight);if(wv&&wv>0){let m=D._mid&&S.measures.find(x=>x.id===D._mid);const kg=fromDisp(wv);if(!m){m={id:'m_'+uid(),date:Date.now(),weight:kg};D._mid=m.id;S.measures.unshift(m)}else if(m.weight===kg)m=null;else m.weight=kg;if(m)await DB.put('measures',m)}
    await saveSettings()};
  const draw=()=>{if(FB_CONFIG&&step===1&&!FB.ready&&typeof fbInit==='function')fbInit().catch(()=>{});B.querySelector('#ob').innerHTML=`<div class="ob">${steps[step]()}</div>
      <div class="obdots">${steps.map((_,i)=>`<i class="${i===step?'on':''}"></i>`).join('')}</div>
      ${step<steps.length-1?`<div class="row" style="gap:10px;margin-top:14px">${step?'<button class="btn grow" data-ob="prev">Enrere</button>':''}<button class="btn pri grow" data-ob="next">${step?'Següent':'Comença'}</button></div>`:''}`;
    L.sheet.querySelector('#obn').textContent=`${step+1}/${steps.length}`;bind()};
  const bind=()=>{const q=x=>B.querySelector(x);
    if(q('#oblang'))q('#oblang').onclick=e=>{const b=e.target.closest('[data-l]');if(b&&b.dataset.l!==LANG){try{localStorage.setItem('ferro-lang',b.dataset.l)}catch(x){}S.settings.lang=b.dataset.l;saveSettings().finally(()=>location.reload())}};
    if(q('#obu'))q('#obu').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;D.weight=q('#obw').value;D.height=q('#obh').value;D.age=q('#oba').value;D.unit=b.dataset.u;s.unit=D.unit;draw()};
    if(q('#obsx'))q('#obsx').onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;D.weight=q('#obw').value;D.height=q('#obh').value;D.age=q('#oba').value;s.sex=b.dataset.x||null;saveSettings();draw()};
    if(q('#obwhy'))q('#obwhy').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;S.settings.why=S.settings.why===b.dataset.w?null:b.dataset.w;draw()};
    if(q('#obg'))q('#obg').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;D.goal=+b.dataset.g;draw()};
    if(q('#obr'))q('#obr').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;D.rest=+b.dataset.r;draw()};
    if(q('#obnot'))q('#obnot').onclick=async()=>{if(!notifOk()){notifHelp();return}
      s.notify=await ntPermission();await saveSettings();if(!s.notify)toast('Sense permís: ho pots activar més tard a Configuració');draw()};
    [['#obsnd','sound'],['#obvib','vibrate'],['#obwake','wake']].forEach(([id,k])=>{if(q(id))q(id).onchange=e=>{s[k]=e.target.checked;saveSettings()}})};
  const finish=async()=>{done=true;await save();await onboardDone();closeSheet(L);render(true)};
  B.addEventListener('click',async e=>{const b=e.target.closest('[data-ob]');if(!b)return;const a=b.dataset.ob;
    if(a==='next'){await save();step++;draw()}
    else if(a==='prev'){await save();step--;draw()}
    else if(a==='go')await finish();
    else if(a==='google'){await save();await fbSignIn();
      if(FB.user){// si ja tenia dades al núvol, ja està tot configurat
        if(typeof syncStart==='function')await syncStart();
        if(S.workouts.length||S.routines.length||S.settings!==s){done=true;await onboardDone();closeSheet(L);render(true);toast(t('Hola de nou! Ja tens totes les teves dades.'));return}
        if(!D.name&&FB.user.displayName){D.name=FB.user.displayName.split(' ')[0];s.name=D.name}step++;draw()}}
    else if(a==='hevy'){await finish();importHevy()}
    else if(a==='tut'){await finish();tutorialSheet()}
    else if(a==='backup'){await finish();importJSON()}
    else if(a==='tpl'){await finish();goTab('routines');routineTemplates()}
    else if(a==='install'){if(_installEvt){_installEvt.prompt();try{await _installEvt.userChoice}catch(x){}_installEvt=null;draw()}else installHelp()}});
  L.sheet.querySelector('#obskip').onclick=finish;
  draw();
}
