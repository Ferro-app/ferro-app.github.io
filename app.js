'use strict';
/* ===== accions (delegació de clics) ===== */
/* tornar un entrenament esborrat (Desfés) */
async function wkRestore(w){if(S.workouts.some(x=>x.id===w.id))return;S.workouts.push(w);S.workouts.sort((a,b)=>b.start-a.start);invalidate();_prCache.clear();await DB.put('workouts',w);render(true);if(typeof socialAfterSave==='function')try{socialAfterSave(w)}catch(e){}}
/* un sol botó per començar (Arnau, 23/12): la rutina que toca, una altra, buit, generat o amb GPS */
async function startMenu(){const T=window.t;const sug=(typeof calTodayRoutine==='function'&&calTodayRoutine())||suggestRoutine();
  const v=await menuSheet(T('Què fas avui?'),[sug?{label:`<b>${esc(sug.name)}</b><div class="small muted">${T('La rutina que et toca')}</div>`,icon:'play',v:'sug'}:null,
    S.routines.length?{label:T('Una altra rutina'),icon:'list',v:'rt'}:null,{label:T('Entrenament buit'),icon:'plus',v:'empty'},{label:'⚡ '+T('Genera un entrenament'),v:'gen'},{label:'📍 '+T('Activitat amb GPS o esport'),v:'gps'}]);
  if(v==='sug')ACT.startRoutine({dataset:{id:sug.id}});else if(v==='rt')goTab('routines');else if(v==='empty')ACT.startEmpty();else if(v==='gen')ACT.genWorkout();else if(v==='gps')ACT.gpsStart()}
const ACT={startMenu:()=>startMenu(),
  tab:el=>goTab(el.dataset.t),
  back:()=>{history.back()},
  settings:async()=>{if(typeof fbInit==='function'&&localStorage.getItem('ferro-fb')&&!FB.ready)try{await Promise.race([fbInit(),new Promise(r=>setTimeout(r,2500))])}catch(e){}settingsSheet()},
  homeMetric:el=>{S.ui.homeMetric=el.dataset.k;render(true)},
  calNav:el=>{const d=new Date(S.ui.calRef||Date.now());d.setDate(1);d.setMonth(d.getMonth()+ +el.dataset.d);S.ui.calRef=d.getTime();render(true)},
  calDay:el=>{const k=+el.dataset.k;const ws=S.workouts.filter(w=>dayKey(w.start)===k);if(ws.length===1)pushView({v:'workout',id:ws[0].id});else menuSheet('Entrenaments del dia',ws.map(w=>({label:esc(w.name),icon:'dumb',v:w.id}))).then(id=>id&&pushView({v:'workout',id}))},
  startEmpty:()=>startWorkout(null),
  gpsStart:()=>gpsPickSport(),
  genWorkout:()=>genSheet(),
  hrConnect:()=>HR.on?menuSheet('Banda de pulsacions',[{label:'Desconnecta',icon:'trash',v:'off',bad:true}]).then(v=>{if(v==='off')HR.disconnect()}):HR.connect(),
  importGPX:()=>importGPX(),
  shareCards:el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);if(w)shareCards(w)},
  strava:el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);if(w)stravaUpload(w)},
  gpsMenu:async el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);if(!w)return;
    const v=await menuSheet(esc(w.name),[{label:'Canvia el nom',icon:'edit',v:'name'},{label:'Notes',icon:'edit',v:'notes'},...(['run','trail','walk','hike','bike','mtb'].includes(w.gps.sport)||w.gps.dist>0?[{label:'Corregeix la distància',icon:'edit',v:'dist'}]:[]),...(w.strava&&w.strava.id&&!w.strava.imported&&typeof stravaReady==='function'&&stravaReady()?[{label:'Torna-la a pujar a Strava',icon:'share',v:'restrava'}]:[]),...(w.gps.tr&&w.gps.tr.length>1?[{label:'Exporta GPX',icon:'share',v:'gpx'}]:[]),...(Array.isArray(w.gps.raw)&&w.gps.raw.length>1?[{label:'Exporta els punts GPS originals',icon:'share',v:'raw'}]:[]),{label:'Elimina',icon:'trash',v:'del',bad:true}]);
    if(v==='name'){const n=await promptSheet('Nom de l\'activitat',w.name);if(n){w.name=n;await DB.put('workouts',w);render();if(typeof socialAfterSave==='function')socialAfterSave(w)}}
    else if(v==='notes'){const n=await promptSheet('Notes',w.notes||'','Com ha anat?');if(n!=null){w.notes=n;await DB.put('workouts',w);render()}}
    else if(v==='raw')await saveFile(`ferro-gps-original-${ymdL(w.start)}.json`,JSON.stringify({app:'ferro',v:APP_VERSION,sport:w.gps.sport,start:w.start,dist:w.gps.dist,moving:w.gps.moving,cols:['lat','lon','alt','acc','t','spd'],raw:w.gps.raw}),'application/json');
    else if(v==='dist'){const g=w.gps;const a=await promptSheet(window.t('Distància real (km)'),g.dist?String(Math.round(g.dist/10)/100).replace('.',','):'',window.t('Ex: 7,58'),window.t('Desa'));if(a==null||a==='')return;
      const km=num(String(a).replace(',','.'));if(!(km>0&&km<1000)){toast(window.t('Distància no vàlida'));return}
      const raw=g.tr&&g.tr.length>1?trackStats(g.tr,g.sport).dist:0;
      if(raw>0){g.scale=km*1000/raw;const st=trackStats(g.tr,g.sport,g.scale);g.splits=st.splits;g.unit=st.unit}else{delete g.splits}
      g.dist=Math.round(km*1000);await DB.put('workouts',w);invalidate();render();toast(window.t('Distància corregida ✓'));if(typeof socialAfterSave==='function')socialAfterSave(w);if(typeof gearCheck==='function')gearCheck()}
    else if(v==='restrava')stravaReupload(w);
    else if(v==='gpx')await saveFile(`ferro-${w.gps.sport}-${ymdL(w.start)}.gpx`,toGPX(w),'application/gpx+xml');
    else if(v==='del'){{S.workouts=S.workouts.filter(x=>x!==w);invalidate();await DB.del('workouts',w.id);
      // les importades (rellotge, Strava) no han de tornar a entrar soles
      const ext=w.hc?'hc:'+w.hc:w.strava&&w.strava.imported?'s:'+w.strava.id:null;if(ext){S.settings.gone=[...(S.settings.gone||[]).filter(x=>x!==ext),ext].slice(-300);saveSettings()}
      history.back();if(typeof FB!=='undefined'&&FB.user&&FB.m)FB.m.deleteDoc(D('users',FB.user.uid,'workouts',w.id)).catch(()=>{});
      undoToast(window.t('Activitat esborrada'),async()=>{if(ext){S.settings.gone=(S.settings.gone||[]).filter(x=>x!==ext);saveSettings()}await wkRestore(w)})}}},
  racePlan:()=>raceSheet(),raceGo:()=>raceGo(),calSheet:()=>calSheet(),wuAdd:()=>wuAdd(),wuNo:()=>wuNo(),hfToggle:()=>hfToggle(),heatMap:()=>heatSheet(),routes:()=>routesSheet(),
  startRoutine:el=>{const r=S.routines.find(x=>x.id===el.dataset.id);if(r)startWorkout({kind:'routine',r})},
  repeatWorkout:el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);if(w)startWorkout({kind:'workout',w})},
  openWorkout:el=>pushView({v:'workout',id:el.dataset.id}),
  openEx:el=>pushView({v:'exercise',id:el.dataset.id}),
  moreHist:()=>{S.ui.histLim=(S.ui.histLim||30)+50;render(true)},
  hfToggle:()=>{S.ui.hfOpen=!S.ui.hfOpen;render(true)},
  hfSet:el=>{const f=hfCfg();f[el.dataset.k]=el.dataset.v;S.ui.histLim=30;render(true)},
  hfClear:()=>{S.ui.hf=null;S.ui.histLim=30;render(true)},
  exTab:el=>{const t=S.ui.stack[S.ui.stack.length-1];t.tab=el.dataset.k;render()},
  exMetric:el=>{const t=S.ui.stack[S.ui.stack.length-1];t.metric=el.dataset.k;render(true)},
  exRange:el=>{const t=S.ui.stack[S.ui.stack.length-1];t.range=el.dataset.k;render(true)},
  exMuscle:el=>{S.ui.exm=el.dataset.k;$$('#exm .chip').forEach(c=>c.classList.toggle('on',c===el));fillExList()},
  exOrigin:el=>{S.ui.exo=el.dataset.k;$$('#exo .chip').forEach(c=>c.classList.toggle('on',c===el));fillExList()},
  exEquip:el=>{S.ui.exe=el.dataset.k;$$('#exe .chip').forEach(c=>c.classList.toggle('on',c===el));fillExList()},
  newExercise:async()=>{const e=await exerciseForm(null,(S.ui.tab==='exercises'||(S.ui.stack.at(-1)||{}).v==='exercises')?S.ui.exq||'':'');if(e){S.ui.exq='';render()}},
  editExercise:async el=>{const e=S.ex.get(el.dataset.id);if(!e)return;const n=await exerciseForm(e);if(n){n.edited=true;await DB.put('ex',n);render(true)}},
  deleteExercise:async el=>{const id=el.dataset.id;const n=exHistory(id).length;
    if(!await confirmSheet('Eliminar l\'exercici?',n?`Apareix en ${n} entrenaments. L'historial es mantindrà però l'exercici sortirà com a "eliminat".`:'No l\'has fet servir mai.','Elimina',true))return;
    S.ex.delete(id);await DB.del('ex',id);popView();toast('Exercici eliminat')},
  musclePer:el=>{S.ui.musclePer=+el.dataset.k;render(true)},
  progTab:el=>{S.ui.progTab=el.dataset.k;render(true);window.scrollTo(0,0);const m=document.querySelector('#view');if(m&&m.scrollTo)m.scrollTo(0,0)},
  mField:el=>{S.ui.mField=el.dataset.k;render(true)},
  addMeasure:()=>measureForm(null),
  photos:()=>photosSheet(),
  monthly:el=>{let y=+el.dataset.y,m=el.dataset.m!=null?+el.dataset.m:NaN;if(y&&m>=0){S.settings.monthSeen=`${y}-${m}`;saveSettings();render(true)}else{const d=new Date();d.setDate(1);if(!S.workouts.some(w=>w.start>=d.getTime()))d.setMonth(d.getMonth()-1);y=d.getFullYear();m=d.getMonth()}wrappedSheet(y,m)},
  wrapped:el=>{const y=+el.dataset.y||0;if(y){S.settings.wrapSeen=y;saveSettings();render(true)}wrappedSheet(y)},
  editMeasure:el=>measureForm(S.measures.find(m=>m.id===el.dataset.id)),
  measures:()=>pushView({v:'measures'}),
  calc1rm:()=>calc1rm(),
  plateCalc:()=>plateCalc(0),
  importHevy:()=>importHevy(),
  stravaImport:()=>stravaImport(),
  hcImport:()=>hcImport(),
  replay:el=>replayWorkout(el.dataset.id),
  exList:()=>pushView({v:'exercises'}),
  soreSheet:()=>soreSheet(),
  soreTog:async el=>{const s=soreSet();const k=el.dataset.k;if(!MUSCLES[k])return;s.has(k)?s.delete(k):s.add(k);S.settings.sore=[...s];S.settings.soreAt=Date.now();if(!s.has(k)&&S.settings.soreSide&&S.settings.soreSide[k]){const o={...S.settings.soreSide};delete o[k];S.settings.soreSide=o}await saveSettings();render(true)},
  exportJSON:()=>exportJSON(),
  bkSnooze:()=>{localStorage.setItem('ferro-bk-snooze',String(Date.now()+7*DAY));render(true)},
  importJSON:()=>importJSON(),
  exportCSV:()=>exportCSV(),
  /* rutines */
  newRoutine:()=>openRoutineEditor(null),
  editRoutine:el=>openRoutineEditor(S.routines.find(r=>r.id===el.dataset.id)),
  routineTemplates:()=>routineTemplates(),
  newFolder:async()=>{const n=await promptSheet('Nova carpeta','','Ex: Bloc d\'hivern','Crea');if(!n)return;const f={id:'f_'+uid(),name:n,order:S.folders.length};S.folders.push(f);await DB.put('folders',f);render(true)},
  toggleFolder:(el,ev)=>{if(ev.target.closest('[data-a="folderMenu"]'))return;S.ui.closedF=S.ui.closedF||{};S.ui.closedF[el.dataset.id]=!S.ui.closedF[el.dataset.id];render(true)},
  folderMenu:async el=>{const f=S.folders.find(x=>x.id===el.dataset.id);const i=S.folders.indexOf(f);
    const v=await menuSheet(esc(f.name),[{label:'Fes-ne un programa de setmanes',icon:'calc',v:'prog'},S.settings.coachOn&&!f.id.startsWith('f_co_')?{label:window.t('Assigna-la a alumnes'),icon:'users',v:'asg'}:null,{label:'Canvia el nom',icon:'edit',v:'ren'},i>0?{label:'Mou amunt',icon:'up',v:'up'}:null,i<S.folders.length-1?{label:'Mou avall',icon:'down',v:'down'}:null,{label:'Elimina la carpeta',icon:'trash',v:'del',bad:true}]);
    if(v==='prog'){programForm(f.id);return}
    if(v==='asg'){const L=S.routines.filter(r=>r.folderId===f.id).map(r=>r.id);if(L.length)coachAssignFlow(L,null);else toast(window.t('Aquesta carpeta és buida'));return}
    if(v==='ren'){const n=await promptSheet('Nom de la carpeta',f.name);if(n){f.name=n;await DB.put('folders',f)}}
    else if(v==='up'||v==='down'){S.folders.splice(i,1);S.folders.splice(v==='up'?i-1:i+1,0,f);S.folders.forEach((x,k)=>x.order=k);await DB.putMany('folders',S.folders)}
    else if(v==='del'){if(!await confirmSheet('Eliminar la carpeta?','Les rutines de dins no s\'esborren: passen a "Sense carpeta".','Elimina',true))return;
      S.routines.filter(r=>r.folderId===f.id).forEach(r=>{r.folderId=null;DB.put('routines',r)});S.folders=S.folders.filter(x=>x!==f);await DB.del('folders',f.id);if(S.settings.program&&S.settings.program.folderId===f.id){S.settings.program=null;await saveSettings()}}
    render(true)},
  routineMenu:async el=>{const r=S.routines.find(x=>x.id===el.dataset.id);
    const v=await menuSheet(esc(r.name),[{label:'Comença',icon:'play',v:'go'},{label:'Edita',icon:'edit',v:'edit'},{label:'Duplica',icon:'copy',v:'dup'},{label:'Programa-la',icon:'clock',v:'cal'},S.folders.length?{label:'Mou a una carpeta',icon:'folder',v:'move'}:null,
      {label:'Mou amunt',icon:'up',v:'up'},{label:'Mou avall',icon:'down',v:'down'},{label:'Comparteix amb enllaç o QR',icon:'share',v:'share'},S.settings.coachOn&&!r.coach?{label:window.t('Assigna a alumnes'),icon:'users',v:'asg'}:null,{label:'Elimina',icon:'trash',v:'del',bad:true}]);
    if(v==='asg')coachAssignFlow([r.id],null);
    if(v==='go')startWorkout({kind:'routine',r});
    else if(v==='edit')openRoutineEditor(r);
    else if(v==='cal')calAdd(r);
    else if(v==='dup'){const c={...clone(r),id:'r_'+uid(),name:r.name+' ('+window.t('còpia')+')'};S.routines.splice(S.routines.indexOf(r)+1,0,c);S.routines.forEach((x,k)=>x.order=k);await DB.putMany('routines',S.routines)}
    else if(v==='move'){const f=await menuSheet('Mou a…',[{label:'Sense carpeta',icon:'folder',v:'_'},...S.folders.map(f=>({label:esc(f.name),icon:'folder',v:f.id}))]);if(f){r.folderId=f==='_'?null:f;await DB.put('routines',r)}}
    else if(v==='up'||v==='down'){const same=S.routines.filter(x=>(x.folderId||null)===(r.folderId||null));const k=same.indexOf(r);const o=same[v==='up'?k-1:k+1];if(o){const a=S.routines.indexOf(r),b=S.routines.indexOf(o);S.routines[a]=o;S.routines[b]=r;S.routines.forEach((x,j)=>x.order=j);await DB.putMany('routines',S.routines)}}
    else if(v==='share'){shareRoutine(r);return}
    else if(v==='del'){const i=S.routines.indexOf(r);S.routines=S.routines.filter(x=>x!==r);await DB.del('routines',r.id);render();
      undoToast(window.t('Rutina esborrada'),async()=>{S.routines.splice(Math.max(0,i),0,r);await DB.put('routines',r);render()})}
    render(true)},
  workoutMenu:async el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);
    const v=await menuSheet(esc(w.name),[{label:'Edita',icon:'edit',v:'edit'},...((w.exercises||[]).length?[{label:'Repeteix',icon:'replay',v:'rep'},{label:'Desa com a rutina',icon:'list',v:'rout'}]:[]),{label:'Comparteix el resum',icon:'share',v:'share'},{label:'Elimina',icon:'trash',v:'del',bad:true}]);
    if(v==='edit')openWorkoutEditor(w);
    else if(v==='rep')startWorkout({kind:'workout',w});
    else if(v==='rout'){const r=routineFromWorkout(w);S.routines.push(r);await DB.put('routines',r);toast('Rutina creada: '+esc(r.name))}
    else if(v==='share')shareCards(w);
    else if(v==='del'){S.workouts=S.workouts.filter(x=>x!==w);invalidate();_prCache.clear();await DB.del('workouts',w.id);history.back();if(typeof FB!=='undefined'&&FB.user)FB.m.deleteDoc(D('users',FB.user.uid,'workouts',w.id)).catch(()=>{});
      undoToast(window.t('Entrenament esborrat'),()=>wkRestore(w))}},
  /* entrenament en directe */
  wkMin:()=>{history.back()},
  wkFinish:()=>finishWorkout(),
  wkBegin:()=>wkBegin(),
  guided:()=>guidedStart(),
  installApp:async()=>{if(!_installEvt){installHelp();return}_installEvt.prompt();try{await _installEvt.userChoice}catch(e){}_installEvt=null;render(true)},
  wkDiscard:()=>discardWorkout(),
  wkAddEx:()=>addExercisesLive(),
  wkTimer:()=>menuSheet('Eines',[{label:'Temporitzadors',icon:'timer',v:'t'},{label:'Calculadora de discos',icon:'dumb',v:'p'},{label:'Calculadora d\'escalfament',icon:'fire',v:'w'},{label:'Calculadora de 1RM',icon:'calc',v:'r'},{label:(typeof HF!=='undefined'&&HF.on)?'Atura el mode mans lliures':'Mans lliures (digues «fet»)',icon:'bolt',v:'hf'}]).then(v=>{if(v==='hf'){hfToggle();return}if(v==='t')timerTool();else if(v==='p')plateCalc(0);else if(v==='w')warmupCalc(0);else if(v==='r')calc1rm()}),
  favEx:async el=>{const id=el.dataset.id,f=S.settings.favEx=(S.settings.favEx||[]).filter(x=>S.ex.has(x));const i=f.indexOf(id);i<0?f.push(id):f.splice(i,1);await saveSettings();toast(i<0?t('Afegit als preferits ★'):t('Tret dels preferits'));render(true)},
  profNag:()=>{S.ui.openPanel='me';settingsSheet()},
  noProfNag:async()=>{S.settings.noProfNag=true;await saveSettings();render(true)},
  histCompact:()=>{S.ui.histCompact=!S.ui.histCompact;render(true)},
  connectHub:()=>{S.ui.openPanel='devices';settingsSheet()},
  timerTool:()=>timerTool(),
  setTimer:el=>setTimer(+el.dataset.xi,+el.dataset.si),
  wkRename:async()=>{const n=await promptSheet('Nom de l\'entrenament',S.active.name);if(n){S.active.name=n;saveActive();renderWorkout()}},
  check:el=>checkSet(+el.dataset.xi,+el.dataset.si),
  usePrev:el=>{const x=S.active.exercises[+el.dataset.xi],si=+el.dataset.si,p=(x._prev||[])[si];if(!p)return;const s=x.sets[si];['w','r','t','d'].forEach(f=>{if(p[f]!=null)s[f]=p[f]});renderWorkoutBody();saveActiveSoon()},
  restAdj:el=>{restEnd+=(+el.dataset.d)*1000;restTotal=Math.max(1,restTotal+ +el.dataset.d);if(restEnd<=Date.now())restDone();else{scheduleRestNotif();tick()}},
  restSkip:()=>{restNotifClear();restEnd=0;restKeep();swRest();renderRest();renderMini()},
  mini:()=>openWorkout(),
  programMenu:async()=>{const p=S.settings.program;const v=await menuSheet(esc(p.name),[{label:'Edita el programa',icon:'edit',v:'e'},{label:'Reinicia (setmana 1)',icon:'replay',v:'r'},{label:'Acaba el programa',icon:'x',v:'x',bad:true}]);
    if(v==='e')programForm(p.folderId);else if(v==='r'){p.start=Date.now();await saveSettings();render(true)}else if(v==='x'){S.settings.program=null;await saveSettings();render(true)}},
  applyCoach:el=>applyCoach(+el.dataset.xi),
  hideCoach:el=>{S.active.exercises[+el.dataset.xi]._noCoach=true;renderWorkoutBody()},
  monthReport:()=>monthReportSheet(),
  warmupCalc:()=>warmupCalc(0),
  enableNotif:async()=>{if(!notifOk()){notifHelp();return}if(await ntPermission()){S.settings.notify=true;saveSettings();toast('Avisos activats ✓ T\'avisaré encara que bloquegis el mòbil')}else toast('Sense permís no puc avisar amb el mòbil bloquejat');renderRest()},
};
document.addEventListener('click',async e=>{
  const tabB=e.target.closest('#tabs [data-tab]');if(tabB){goTab(tabB.dataset.tab);return}
  if(e.target.closest('#mini')){openWorkout();return}
  const el=e.target.closest('[data-a]');if(!el)return;
  // dins de l'entrenament en directe, les accions de l'editor van primer
  if(el.closest('#wked')){if(await editorAction(el.dataset.a,el,liveCtx()))return}
  if(el.closest('.sheet')&&el.closest('#red,#wed'))return;
  const f=ACT[el.dataset.a];if(f){e.preventDefault();f(el,e)}
});

/* ===== instal·lació ===== */

/* ===== inici ===== */
(async function init(){
  try{await loadAll()}catch(e){document.body.innerHTML='<p style="padding:30px">No es pot obrir la base de dades: '+esc(e.message)+'</p>';return}
  setTimeout(()=>{if(typeof remindSync==='function')remindSync()},3000);
  // idioma: qui ja feia servir Ferro (en català) es queda en català encara que el mòbil estigui en un altre idioma
  try{if(!localStorage.getItem('ferro-lang')){const want=S.settings.lang||((S.workouts.length||S.routines.length||S.settings.onboarded)?'ca':null);
    if(want){localStorage.setItem('ferro-lang',want);if(want!==LANG){location.reload();return}}}}catch(e){}
  applyTheme();matchMedia('(prefers-color-scheme: light)').addEventListener('change',applyTheme);
  window._ferroReady=true;render();
  try{checkIncomingRoutine();}catch(e){logErr(e.message,e.stack)}
  const _redir=Date.now()-(+localStorage.getItem('ferro-auth-redir')||0)<15*60e3;
  if(_redir&&typeof fbInit==='function')fbInit().then(async()=>{if(FB.user){if(typeof syncStart==='function')await syncStart();if(typeof needsOnboarding==='function'&&needsOnboarding())await onboardDone();render(true);toast('Hola, '+esc(FB.user.displayName||'')+' 👋')}
    else if(typeof needsOnboarding==='function'&&needsOnboarding())onboarding()}).catch(()=>{});
  else if(typeof needsOnboarding==='function'&&needsOnboarding()&&!location.hash.includes('r='))setTimeout(onboarding,300);else if(!S.settings.onboarded&&(S.workouts.length||S.routines.length)){S.settings.onboarded=Date.now();saveSettings()}
  try{gpsBoot();}catch(e){logErr(e.message,e.stack)}
  try{stravaCheckReturn();}catch(e){logErr(e.message,e.stack)}
  if(typeof socialBoot==='function')socialBoot();
  if(typeof coachBoot==='function')coachBoot();
  if(typeof tvBoot==='function')tvBoot();
  const qa=new URLSearchParams(location.search).get('a');if(qa){history.replaceState(null,'',location.pathname);if(qa==='empty')setTimeout(()=>startWorkout(null),300);else if(qa==='timer')setTimeout(timerTool,300);else if(qa==='routines')goTab('routines')}
  if(S.active){S.active.exercises.forEach(x=>{if(!x._prev)x._prev=lastSets(x.exId,S.active.id)});
    // el descans que corria abans de tancar o recarregar l'app continua
    const rq=S.active.rest_;if(rq&&rq.e>Date.now()){restEnd=rq.e;restTotal=rq.t||60;restName=rq.n||'';renderRest()}else delete S.active.rest_;
    renderMini();startTick()}
  try{if(navigator.storage&&navigator.storage.persist&&S.workouts.length)navigator.storage.persist()}catch(e){}
  if(typeof apkCheck==='function')setTimeout(apkCheck,4000);
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update().catch(()=>{});
    let had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!S.active&&!(typeof G!=='undefined'&&G)){had=false;location.reload()}})}).catch(()=>{});
  // obrir un fitxer compartit amb ?import (opcional)
})();

/* ===== accessibilitat: nom per als botons d'icona (lectors de pantalla) ===== */
const A11Y={addMeasure:'Afegeix una mesura',calNav:'Canvia de mes',exMenu:'Opcions de l\'exercici',folderMenu:'Opcions de la carpeta',friendMenu:'Opcions de l\'amic',friends:'Amics',
  friendsMenu:'Opcions d\'amics',gpsMenu:'Opcions de l\'activitat',hideCoach:'Amaga el suggeriment',newExercise:'Nou exercici',newFolder:'Nova carpeta',programMenu:'Opcions del programa',
  routineMenu:'Opcions de la rutina',settings:'Configuració',wkMin:'Minimitza l\'entrenament',workoutMenu:'Opcions de l\'entrenament',hrConnect:'Pulsòmetre',wkTimer:'Eines',back:'Enrere'};
function a11yFix(root){root.querySelectorAll('button:not([aria-label])').forEach(b=>{const t=b.title||A11Y[b.dataset.a]||(b.hasAttribute('data-close')?'Tanca':b.classList.contains('back')?'Enrere':'');
  if(t&&(!b.textContent.trim()||b.classList.contains('ibtn')))b.setAttribute('aria-label',t)});
  root.querySelectorAll('img:not([alt])').forEach(i=>i.setAttribute('alt',''))}
new MutationObserver(()=>{clearTimeout(a11yFix._t);a11yFix._t=setTimeout(()=>a11yFix(document.body),60)}).observe(document.documentElement,{childList:true,subtree:true});
/* sense gestors en línia (CSP sense 'unsafe-inline'): data-tog alterna una classe, data-rmerr treu la imatge si no carrega */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-tog]');if(el)el.classList.toggle(el.dataset.tog)});
document.addEventListener('error',e=>{const el=e.target;if(el&&el.tagName==='IMG'&&el.hasAttribute('data-rmerr'))el.remove()},true);
ACT.pickGear=el=>gearPick(el.dataset.id);
ACT.freezeInfo=()=>{const I=weekStreakInfo();openSheet({title:'❄️ '+t('Pausa de ratxa'),body:`<p class="muted" style="margin-top:0">${t('Cada 4 setmanes actives guanyes una setmana de pausa. Si una setmana no pots entrenar (vacances, feina, malaltia), la pausa s\'usa sola i la ratxa no es trenca.')}</p>
  <div class="card center"><b style="font-size:20px">${I.ready?t('Tens una pausa disponible'):I.toNext+' '+t('setmanes actives més per guanyar-ne una')}</b>${I.frozen?`<div class="small muted" style="margin-top:4px">${t('Pauses usades en aquesta ratxa')}: ${I.frozen}</div>`:''}</div>
  <p class="small muted">${t('Fallar una setmana no desfà l\'hàbit: el que compta és tornar-hi.')}</p>`})};
ACT.soreKeep=async()=>{S.settings.soreAt=Date.now();await saveSettings();render(true)};
ACT.soreClear=async()=>{S.settings.sore=[];S.settings.soreSide={};S.settings.soreAt=Date.now();await saveSettings();toast(t('Que bé! 💪'));render(true)};
ACT.editWorkout=el=>{const w=S.workouts.find(x=>x.id===el.dataset.id);if(w)openWorkoutEditor(w)};
