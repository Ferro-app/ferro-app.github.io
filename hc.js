'use strict';
/* ===== Health Connect (només a l'APK d'Android) =====
   Les apps dels rellotges (Garmin, Coros, Polar, Samsung, Fitbit…) hi envien les activitats, i Ferro les importa
   d'allà, sense cap compte ni servidor. Només lectura. No es dupliquen: per id de Health Connect i per hora d'inici. */
const HC_MAP={running:'run',walking:'walk',hiking:'hike',cycling:'bike',bikingStationary:'spin',swimming:'swim',swimmingPool:'swimpool',swimmingOpenWater:'swim',
  rowing:'row',paddleSports:'row',elliptical:'elliptical',yoga:'yoga',pilates:'pilates',flexibility:'stretch',stretching:'stretch',tennis:'tennis',
  soccer:'football',basketball:'basket',volleyball:'volley',handball:'handball',climbing:'climb',martialArts:'martial',boxing:'boxing',kickboxing:'boxing',
  dance:'dance',cardioDance:'dance',socialDance:'dance',highIntensityIntervalTraining:'hiit',crossTraining:'hiit',mixedCardio:'hiit',bootCamp:'hiit',
  skiing:'ski',downhillSkiing:'ski',crossCountrySkiing:'xc',skatingSports:'skate',surfing:'sup',surfingSports:'sup',equestrianSports:'horse',
  stairClimbing:'hiit',stairs:'hiit',trackAndField:'run',wheelchairRunPace:'run',runningTreadmill:'treadmill',padel:'padel',pickleball:'padel',squash:'tennis',badminton:'tennis',racquetball:'tennis',tableTennis:'tennis'};
// sessions de força del rellotge: normalment ja les apuntes a Ferro amb sèries; s'importen com a «Altres» només si no coincideixen
const HC_STRENGTH=new Set(['strengthTraining','traditionalStrengthTraining','functionalStrengthTraining','weightlifting','coreTraining']);
const HC=()=>window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Health;
const hcOk=()=>IS_APK&&!!HC();

async function hcImport(){
  if(!IS_APK){toast(t('Health Connect només funciona a l\'APK d\'Android de Ferro.'));return}
  const H=HC();if(!H){toast(t('Actualitza l\'APK de Ferro per fer servir Health Connect.'));return}
  try{const a=await H.isAvailable();if(!a||a.available===false){
      if(await confirmSheet(t('Cal Health Connect'),t('Instal·la «Health Connect» de Google Play (als Android 14 o més nous ja hi és) i torna-ho a provar.'),t('Obre Google Play')))location.href='https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';return}}catch(e){}
  const v=await menuSheet(t('Importa de Health Connect'),[{label:t('Últims 30 dies'),v:30},{label:t('Últims 3 mesos'),v:90},{label:t('Últim any'),v:365},{label:t('Tot'),v:3650}]);if(!v)return;
  let st;try{st=await H.requestAuthorization({read:['workouts','heartRate','calories'],requestHistoryAccess:v>30})}catch(e){toast(t('No s\'ha pogut demanar permís')+'. '+errMsg(e));return}
  if(!st||!(st.readAuthorized||[]).includes('workouts')){
    if(await confirmSheet(t('Falta el permís'),t('Cal que permetis a Ferro llegir els exercicis a Health Connect.'),t('Obre Health Connect')))try{await H.openHealthConnectSettings()}catch(e){}return}
  const histOk=v<=30||st.historyAuthorized!==false&&st.historyAccessAuthorized!==false;
  toast(t('Llegint Health Connect…'));
  try{const from=new Date(Date.now()-(histOk?v:30)*DAY).toISOString(),to=new Date().toISOString();const all=[];let anchor;
    for(let i=0;i<50;i++){const r=await H.queryWorkouts({startDate:from,endDate:to,limit:100,ascending:false,...(anchor?{anchor}:{})});all.push(...(r.workouts||[]));anchor=r.anchor;if(!anchor)break}
    const known=new Set([...S.workouts.filter(w=>w.hc).map(w=>w.hc),...(S.settings.gone||[]).filter(x=>x.startsWith('hc:')).map(x=>x.slice(3))]);const nw=[];let skip=0; // les esborrades no tornen
    const hrOk=(st.readAuthorized||[]).includes('heartRate');
    for(const a of all){const w=hcToWorkout(a);if(!w){skip++;continue}if(typeof gearAuto==='function')gearAuto(w);
      if(known.has(w.hc)||S.workouts.some(x=>Math.abs(x.start-w.start)<3*60000)||nw.some(x=>Math.abs(x.start-w.start)<3*60000)){skip++;continue}
      if(hrOk)await hcHr(H,w);
      nw.push(w)}
    if(!nw.length){toast(t('No hi ha activitats noves')+(skip?` (${skip} ${t('ja hi eren')})`:''));return}
    await DB.putMany('workouts',nw);S.workouts.push(...nw);S.workouts.sort((a,b)=>b.start-a.start);invalidate();render();if(typeof gearCheck==='function')gearCheck();if(typeof remindSync==='function')remindSync();
    S.settings.hcLast=Date.now();await saveSettings();
    toast(`✓ ${nw.length} ${nw.length===1?t('activitat importada'):t('activitats importades')}${skip?' · '+skip+' '+t('ja hi eren'):''}${histOk?'':' · '+t('només els últims 30 dies')}`);
  }catch(e){logErr('Health Connect: '+(e.message||e));toast('Health Connect: '+errMsg(e))}}

/* pulsacions de l'activitat, amb les mostres (per a la gràfica i les zones), no només la mitjana */
async function hcHr(H,w){try{const r=await H.readSamples({dataType:'heartRate',startDate:new Date(w.start).toISOString(),endDate:new Date(w.end).toISOString(),limit:5000});
  const arr=(r.samples||[]).map(x=>[Math.round((Date.parse(x.startDate)-w.start)/1000),Math.round(+x.value)]).filter(x=>x[1]>30&&x[1]<240&&x[0]>=0).sort((a,b)=>a[0]-b[0]);
  const h=typeof hrSummary==='function'?hrSummary(arr):null;if(h)w.hr=h}catch(e){}}
function hcToWorkout(a){
  const start=Date.parse(a.startDate),end=Date.parse(a.endDate);if(!start||!end||end<=start)return null;
  const el=Math.round((end-start)/1000),mv=Math.round(+a.duration||el);const strength=HC_STRENGTH.has(a.workoutType);
  const sport=HC_MAP[a.workoutType]||'custom';const sp=typeof sportOf==='function'?sportOf(sport):{name:'Activitat'};if(strength)sp.name='Força';else if(sport==='custom')sp.name='Activitat';
  const src=String(a.sourceName||a.sourceId||'').replace(/^com\.|\.android$/g,'').slice(0,40);
  const id=String(a.platformId||(a.workoutType+'_'+start)).replace(/[^A-Za-z0-9_-]/g,'').slice(0,80);
  const w={id:'hc_'+id,hc:id,name:t(sp.name)+(src?' · '+src:''),start,end,notes:'',routineId:null,exercises:[],src:'hc',
    gps:{sport,dist:Math.round(+a.totalDistance||0),moving:mv,elapsed:el,up:0,down:0,tr:[]}};
  if(+a.totalEnergyBurned)w.kcal=Math.round(+a.totalEnergyBurned);
  return w}

/* després de la primera importació, en obrir l'app es miren els últims 14 dies sense preguntar res */
async function hcAuto(){const H=HC();if(!IS_APK||!H||!S.settings.hcLast)return;
  try{const st=await H.checkAuthorization({read:['workouts']});if(!(st.readAuthorized||[]).includes('workouts'))return;
    const r=await H.queryWorkouts({startDate:new Date(Math.max(S.settings.hcLast-2*DAY,Date.now()-14*DAY)).toISOString(),endDate:new Date().toISOString(),limit:100});
    const known=new Set([...S.workouts.filter(w=>w.hc).map(w=>w.hc),...(S.settings.gone||[]).filter(x=>x.startsWith('hc:')).map(x=>x.slice(3))]);const nw=[];
    const hrOk=((await H.checkAuthorization({read:['heartRate']}).catch(()=>({})))||{}).readAuthorized;const hrYes=Array.isArray(hrOk)&&hrOk.includes('heartRate');
    for(const a of r.workouts||[]){const w=hcToWorkout(a);if(w&&typeof gearAuto==='function')gearAuto(w);if(!w||known.has(w.hc)||S.workouts.some(x=>Math.abs(x.start-w.start)<3*60000)||nw.some(x=>Math.abs(x.start-w.start)<3*60000))continue;if(hrYes)await hcHr(H,w);nw.push(w)}
    S.settings.hcLast=Date.now();await saveSettings();
    if(nw.length){await DB.putMany('workouts',nw);S.workouts.push(...nw);S.workouts.sort((a,b)=>b.start-a.start);invalidate();render(true);if(typeof gearCheck==='function')gearCheck();if(typeof remindSync==='function')remindSync();
      toast(`⌚ ${nw.length} ${nw.length===1?t('activitat nova del rellotge'):t('activitats noves del rellotge')}`)}}catch(e){}}
setTimeout(()=>{if(typeof S!=='undefined'&&S.settings)hcAuto()},8000);
