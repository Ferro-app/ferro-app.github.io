'use strict';
/* ===== Replay d'un entrenament de força a càmera ràpida =====
   El cos 3D gira i va encenent els músculs de cada exercici, mentre pugen les sèries, el volum i el temps.
   Tot es dibuixa en un canvas 2D (el mateix que es pot desar com a vídeo). */
function rpTimeline(w){
  const ex=w.exercises.map(x=>{const e=exOf(x.exId);const ss=x.sets.filter(s=>s.done!==false);
    return {e,sets:ss.map(s=>({s,vol:s.type!=='w'?setVol(s,e.type):0,txt:fmtSet({...s,rpe:null},e.type),warm:s.type==='w'}))}}).filter(x=>x.sets.length);
  const per=Math.max(1.6,Math.min(3.2,22/Math.max(1,ex.length)));       // segons per exercici
  return {ex,per,total:ex.length*per+3.2};                              // +3.2 s de resum final
}
function rpState(T,t){
  const st={i:-1,k:0,vol:0,sets:0,heat:{},cur:null,end:false};
  for(let i=0;i<T.ex.length;i++){const X=T.ex[i],t0=i*T.per;if(t<t0)break;
    st.i=i;st.cur=X;const n=X.sets.length;const k=Math.min(n,Math.floor((t-t0)/(T.per*.85/n))+1);st.k=k;
    for(let j=0;j<k;j++){st.vol+=X.sets[j].vol;st.sets++}
    const add=(m,v)=>{if(m)st.heat[m]=(st.heat[m]||0)+v};add(X.e.muscle,k);(X.e.sec||[]).forEach(m=>add(m,k*.5))}
  st.end=t>=T.ex.length*T.per;return st}
async function replayWorkout(id){
  const w=S.workouts.find(x=>x.id===id);if(!w||!w.exercises.length)return;
  const T=rpTimeline(w);if(!T.ex.length){toast('Aquest entrenament no té sèries fetes');return}
  const st0=wkStats(w),prs=workoutPRs(w);
  const W=540,H=900;
  const L=openSheet({title:'Replay',full:true,body:`<canvas id="rpc" width="${W}" height="${H}" style="width:100%;max-width:420px;display:block;margin:0 auto;border-radius:16px;background:#0e0f12"></canvas>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn grow" id="rpagain">${ic('replay')} Torna-hi</button><button class="btn pri grow" id="rpvid">${ic('download')} Desa el vídeo</button></div>
    <div id="rpgl" style="position:fixed;left:-10000px;top:0;width:${W}px;height:600px" aria-hidden="true"></div>`,onClose:()=>{stop=true;const g=L.el.querySelector('#rpgl');if(g)g.innerHTML=''}});
  const cv=L.body.querySelector('#rpc'),cx=cv.getContext('2d');let stop=false;
  // cos 3D (si el mòbil ho permet)
  let B=null,heat={},cur=null;
  const accC=acc(),accR=accRGB();
  const fill=m=>{if(cur&&m===cur.muscle)return accC;if(cur&&(cur.sec||[]).includes(m))return '#f5a070';const v=heat[m]||0;if(!v)return null;
    const mx=Math.max(1,...Object.values(heat));return `rgba(${accR},${(0.22+0.45*v/mx).toFixed(2)})`};
  if(b3dSupported()&&localStorage.getItem('ferro-2d')!=='1'){
    try{const g=L.body.querySelector('#rpgl');B=await body3dMount(g,{fill,yaw:0,preserve:true});const c3=g.querySelector('canvas');c3.style.height='600px';c3.style.background='transparent';B.st.zoom=1.05}catch(e){B=null}}
  const prSet=new Set(prs.map(p=>p.exId));
  const ff=(px,wt=700)=>`${wt} ${px}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const txt=(s,x,y,px,col='#fff',al='left',wt=700)=>{cx.font=ff(px,wt);cx.fillStyle=col;cx.textAlign=al;cx.fillText(s,x,y)};
  const fit=(s,max,px)=>{cx.font=ff(px);if(cx.measureText(s).width<=max)return s;while(s.length>3&&cx.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…'};
  let lastKey='';
  function frame(tm){
    const s=rpState(T,tm);const key=s.i+':'+s.k;
    if(key!==lastKey){lastKey=key;heat=s.heat;cur=s.end?null:(s.cur&&s.cur.e);if(B)B.recolor()}
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#17191f');g.addColorStop(1,'#0b0c0f');cx.fillStyle=g;cx.fillRect(0,0,W,H);
    // capçalera
    txt('FERRO',28,46,20,accC);txt(fDate(w.start),W-28,46,16,'#9aa0ab','right',500);
    txt(fit(w.name||t('Entrenament'),W-56,30),28,88,30);
    // cos
    if(B){const c3=L.el.querySelector('#rpgl canvas');if(c3&&c3.width){const h=540,w2=h*c3.width/c3.height;cx.drawImage(c3,(W-w2)/2,104,w2,h)}}
    else{cx.save();cx.globalAlpha=.08;cx.fillStyle=accC;cx.beginPath();cx.arc(W/2,380,190,0,7);cx.fill();cx.restore();txt('💪',W/2,420,120,'#fff','center')}
    // comptadors
    const dur=st0.dur*Math.min(1,tm/(T.ex.length*T.per));
    const box=(x,v,l)=>{txt(v,x,690,30,'#fff','center');txt(l,x,716,15,'#9aa0ab','center',500)};
    box(W*.18,fDur(dur),t('Temps'));box(W*.5,fVol(s.vol),t('Volum'));box(W*.82,String(s.sets),t('Sèries'));
    // barra de progrés
    const pr=Math.min(1,tm/(T.ex.length*T.per));cx.fillStyle='#2a2d35';cx.fillRect(28,740,W-56,6);cx.fillStyle=accC;cx.fillRect(28,740,(W-56)*pr,6);
    if(!s.end&&s.cur){const X=s.cur;
      txt(`${s.i+1}/${T.ex.length}`,28,790,16,'#9aa0ab','left',500);
      txt(fit(X.e.name,W-90,26),28,824,26,'#fff');if(prSet.has(X.e.id))txt('🏆',W-28,824,26,'#fff','right');
      const set=X.sets[Math.max(0,s.k-1)];txt(`${t('Sèrie')} ${s.k}/${X.sets.length}${set.warm?' · '+t('escalfament'):''}  ·  ${set.txt}`,28,860,19,accC,'left',600);
    }else{
      const a=Math.min(1,(tm-T.ex.length*T.per)/.6);cx.globalAlpha=a;
      txt(t('Entrenament completat!'),W/2,800,28,'#fff','center');
      txt(`${T.ex.length} ${t('exercicis')} · ${st0.sets} ${t('sèries')}${prs.length?` · 🏆 ${prs.length} ${prs.length===1?t('rècord'):t('rècords')}`:''}`,W/2,840,18,'#c9ced8','center',500);
      cx.globalAlpha=1}
  }
  let t0=0,raf=0,onEnd=null;
  function play(cb){cancelAnimationFrame(raf);t0=performance.now();onEnd=cb||null;lastKey='';
    const step=now=>{if(stop||!cv.isConnected)return;const tm=(now-t0)/1000;frame(Math.min(tm,T.total));if(tm<T.total)raf=requestAnimationFrame(step);else if(onEnd){const f=onEnd;onEnd=null;f()}};
    raf=requestAnimationFrame(step)}
  play();
  L.body.querySelector('#rpagain').onclick=()=>play();
  L.body.querySelector('#rpvid').onclick=async e=>{
    const btn=e.currentTarget;if(!cv.captureStream||!window.MediaRecorder){toast('Aquest navegador no pot gravar vídeo');return}
    const types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];const mime=types.find(x=>MediaRecorder.isTypeSupported(x))||'';
    let rec;try{rec=new MediaRecorder(cv.captureStream(30),mime?{mimeType:mime,videoBitsPerSecond:4e6}:{})}catch(err){toast('No s\'ha pogut gravar');return}
    const chunks=[];rec.ondataavailable=ev=>{if(ev.data&&ev.data.size)chunks.push(ev.data)};
    btn.disabled=true;btn.textContent=t('Gravant…');
    rec.onstop=async()=>{btn.disabled=false;btn.innerHTML=`${ic('download')} ${t('Desa el vídeo')}`;if(stop)return;
      const type=(rec.mimeType||mime||'video/webm').split(';')[0];const blob=new Blob(chunks,{type});
      await saveFile(`ferro-replay-${new Date(w.start).toISOString().slice(0,10)}.${type.includes('mp4')?'mp4':'webm'}`,blob,type)};
    rec.start(250);play(()=>setTimeout(()=>{try{rec.stop()}catch(err){}},300))};
}
