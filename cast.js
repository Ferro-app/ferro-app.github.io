'use strict';
/* Mode tele: el mòbil envia l'entrenament en curs a tv/{codi} (Firestore) i la pàgina tv.html el mostra en gran.
   El mòbil és el comandament; només s'escriu quan canvia alguna cosa (les pulsacions, com a molt cada 10 s). */
const TVK='ferro-tv';
const TVC={code:null,t:null,last:'',lastAt:0,hr:0,prSeen:null,prN:0,pr:null,wid:null,ended:null,busy:false};
const tvOk=c=>/^[A-HJ-NP-Z2-9]{6}$/.test(c||'');
function tvLoad(){try{const o=JSON.parse(localStorage.getItem(TVK)||'null');if(o&&tvOk(o.code)&&Date.now()-o.at<12*3600e3)TVC.code=o.code}catch(e){}}
function tvSave(){if(TVC.code)localStorage.setItem(TVK,JSON.stringify({code:TVC.code,at:Date.now()}));else localStorage.removeItem(TVK)}
function tvLabels(){const T=window.t;return {set:T('Sèrie'),of:T('de'),warm:T('Escalfament'),last:T('L\'últim dia'),next:T('Següent'),rest:T('Descans'),
  done:T('Fet!'),end:T('Entrenament acabat'),sets:T('Sèries'),vol:T('Pes total'),dur:T('Durada'),wait:T('Esperant que comenci l\'entrenament…'),
  pr:T('Nou rècord'),time:T('Temps!'),last1:T('Última sèrie'),go:T('Som-hi!'),paused:T('En pausa')}}
function tvSetTxt(s,type){if(!s)return '';const has=s.w!=null||s.r!=null||s.t!=null||s.d!=null;if(!has&&!s.rr)return '';
  if(s.r==null&&s.rr)return fmtSet({...s,r:0},type).replace(/×\s*0\b/,'× '+s.rr).replace(/^0 reps/,s.rr+' reps');
  return fmtSet(s,type)}
function tvSnap(){const w=S.active;if(!w)return null;
  const q=setOrder(w);const cur=q.find(([xi,si])=>!w.exercises[xi].sets[si].done);
  const done=q.filter(([xi,si])=>w.exercises[xi].sets[si].done).length;
  // rècords nous: confeti a la tele
  const keys=[];w.exercises.forEach((x,xi)=>x.sets.forEach((s,si)=>{if(s.done&&s.pr&&s.pr.length)keys.push(xi+'_'+si)}));
  if(TVC.wid!==w.id||!TVC.prSeen){TVC.wid=w.id;TVC.prSeen=new Set(keys)}
  for(const k of keys)if(!TVC.prSeen.has(k)){TVC.prSeen.add(k);const [xi,si]=k.split('_').map(Number);const x=w.exercises[xi];
    TVC.prN++;TVC.pr={n:TVC.prN,txt:exOf(x.exId).name+' · '+tvSetTxt(x.sets[si],exOf(x.exId).type)}}
  const exInfo=xi=>{const x=w.exercises[xi],e=exOf(x.exId);return {n:e.name,img:typeof imgSrc==='function'?imgSrc(e):null}};
  let c=null;
  if(cur){const [xi,si]=cur,x=w.exercises[xi],e=exOf(x.exId),s=x.sets[si];
    const work=x.sets.filter(z=>z.type!=='w'),wi=work.indexOf(s);
    const prev=x._prev&&x._prev[si];
    c={...exInfo(xi),xi,si,warm:s.type==='w',k:wi+1,of:work.length,txt:tvSetTxt(s,e.type),prev:prev?tvSetTxt(prev,e.type):'',
      sets:x.sets.map(z=>({d:!!z.done,w:z.type==='w',p:!!(z.pr&&z.pr.length),txt:tvSetTxt(z,e.type)})),
      ss:x.ss!=null?w.exercises.filter(o=>o.ss===x.ss).length:0}}
  let nx=null;if(cur){const i=q.indexOf(cur);const n=q.slice(i+1).find(([xi])=>xi!==cur[0]);if(n){const [xi,si]=n;nx={...exInfo(xi),txt:tvSetTxt(w.exercises[xi].sets[si],exOf(w.exercises[xi].exId).type)}}}
  const st=typeof stGet==='function'?stGet():null;let tm=null;
  if(st&&st.phases&&st.phases[st.pi]){const p=st.phases[st.pi];tm={title:st.title,lbl:p.label||'',up:!!st.up,start:st.phStart,end:st.up?0:st.phStart+p.secs*1000,secs:p.secs,paused:!!st.paused,pauseAt:st.pauseAt||0,kind:p.kind||''}}
  return {v:1,lang:(S.settings.lang||document.documentElement.lang||'ca'),L:tvLabels(),name:w.name||window.t('Entrenament'),
    start:w.started===false?0:w.start,prog:[done,q.length],cur:c,next:nx,
    rest:restEnd?{end:restEnd,tot:restTotal}:null,tm,pr:TVC.pr}}
function tvSummary(wid){const w=S.workouts.find(o=>o.id===wid);if(!w)return null;let sets=0,vol=0;
  w.exercises.forEach(x=>x.sets.forEach(s=>{if(s.done&&s.type!=='w'){sets++;if(s.w&&s.r)vol+=s.w*s.r}}));
  return {end:true,L:tvLabels(),name:w.name||'',dur:fDur(((w.end||Date.now())-w.start)/1000),sets,vol:vol?fW(vol,0):'',pr:TVC.pr}}
async function tvWrite(d){if(!TVC.code||!FB.user)return;TVC.busy=true;
  try{await FB.m.setDoc(D('tv',TVC.code),{uid:FB.user.uid,at:Date.now(),d:JSON.stringify(d).slice(0,19000)})}
  catch(e){logErr('tv: '+e.message);if(/permission/i.test(e.message)){let other=false;try{const g=await FB.m.getDoc(D('tv',TVC.code));other=g.exists()&&g.data().uid!==FB.user.uid}catch(x){}
    toast(window.t(other?'Aquest codi ja el fa servir una altra persona. Torna a carregar la tele.':'No s\'ha pogut connectar amb la tele'));tvStop(true)}}
  finally{TVC.busy=false}}
function tvTick(){if(!TVC.code||TVC.busy||typeof FB==='undefined'||!FB.user)return;
  let d=tvSnap();
  if(!d){if(TVC.wid&&!TVC.ended){TVC.ended=tvSummary(TVC.wid)||{idle:true}}d=TVC.ended||{idle:true,L:tvLabels()}}else TVC.ended=null;
  const hr=HR.on&&HR.bpm?HR.bpm:0;const k=JSON.stringify(d);const now=Date.now();
  if(k!==TVC.last||(hr!==TVC.hr&&now-TVC.lastAt>10000)||now-TVC.lastAt>600000){TVC.last=k;TVC.hr=hr;TVC.lastAt=now;tvWrite({...d,hr})}}
async function tvStart(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!tvOk(code)){toast(window.t('Aquest codi no és vàlid'));return}
  if(typeof coachReady==='function'?!await coachReady():true)return;
  TVC.code=code;TVC.last='';TVC.prSeen=null;TVC.pr=null;TVC.ended=null;TVC.wid=null;tvSave();clearInterval(TVC.t);TVC.t=setInterval(tvTick,1000);tvTick();
  toast('📺 '+window.t('Connectat a la tele'));if(S.active&&typeof renderWorkoutBody==='function'&&wkOpen())renderWorkoutBody()}
async function tvStop(quiet){const c=TVC.code;clearInterval(TVC.t);TVC.t=null;TVC.code=null;tvSave();
  if(c&&typeof FB!=='undefined'&&FB.user){try{await FB.m.deleteDoc(D('tv',c))}catch(e){}}
  if(!quiet)toast(window.t('La tele ja no mostra l\'entrenament'));if(S.active&&typeof renderWorkoutBody==='function'&&wkOpen())renderWorkoutBody()}
function tvBtn(){return TVC.code?`<button class="btn block" data-a="tvMenu">📺 ${esc(window.t('A la tele'))} · ${TVC.code}</button>`:`<button class="btn block" data-a="tvMenu">📺 ${esc(window.t('Mostra a la tele'))}</button>`}
Object.assign(ACT,{
  tvMenu:async()=>{const T=window.t;
    if(TVC.code){const v=await menuSheet(T('A la tele')+' · '+TVC.code,[{label:T('Deixa de mostrar-ho a la tele'),icon:'x',v:'stop'},{label:T('Connecta una altra tele'),icon:'plus',v:'new'}]);
      if(v==='stop')tvStop();if(v!=='new')return}
    const v=await promptSheet(T('Obre ferro-app.github.io/tv a la tele i escriu el codi que hi surt'),'','ABC234',T('Connecta'));
    if(v)tvStart(v)}});
function tvBoot(){const m=location.hash.match(/#tv=([A-Za-z0-9]{6})/);
  if(m){history.replaceState(null,'',location.pathname);tvStart(m[1]);return}
  tvLoad();if(TVC.code&&localStorage.getItem('ferro-fb'))(async()=>{try{await fbInit();if(FB.user){TVC.t=setInterval(tvTick,1000)}}catch(e){}})()}
