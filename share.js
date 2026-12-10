'use strict';
/* ===== Targetes per compartir (xarxes socials) ===== */
const SH_W=1080,SH_H=1350;// format 4:5 (Instagram); la de stories és 1080×1920
const SH_FONT='-apple-system,"Segoe UI",Roboto,"Inter",sans-serif';
let _shLogo=null;function shLogo(){if(_shLogo)return _shLogo;_shLogo=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='icon2-192.png'});return _shLogo}
function shBg(c,w,h){const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#16120f');g.addColorStop(1,'#0b0c10');c.fillStyle=g;c.fillRect(0,0,w,h);
  const r=c.createRadialGradient(w*.85,h*.08,10,w*.85,h*.08,w*.9);r.addColorStop(0,'rgba(255,107,44,.38)');r.addColorStop(1,'rgba(255,107,44,0)');c.fillStyle=r;c.fillRect(0,0,w,h)}
function shTxt(c,t,x,y,{size=40,w=600,col='#fff',align='left',max=0}={}){c.font=`${w} ${size}px ${SH_FONT}`;c.fillStyle=col;c.textAlign=align;c.textBaseline='alphabetic';
  if(max){while(c.measureText(t).width>max&&t.length>3)t=t.slice(0,-2)+'…'}c.fillText(t,x,y);return c.measureText(t).width}
async function shFooter(c,w,h,dark=true){const L=await shLogo();if(L)c.drawImage(L,60,h-118,64,64);shTxt(c,'FERRO',140,h-72,{size:38,w:800,col:dark?'#fff':'#fff'});shTxt(c,'ferro-app.github.io',w-60,h-72,{size:28,w:500,col:'rgba(255,255,255,.55)',align:'right'})}
function shHead(c,w,title,sub){shTxt(c,sub,60,110,{size:32,w:500,col:'rgba(255,255,255,.6)'});shTxt(c,title,60,180,{size:64,w:800,max:w-120})}
function shStat(c,x,y,v,l,sz=74){shTxt(c,v,x,y,{size:sz,w:800});shTxt(c,l,x,y+46,{size:30,w:500,col:'rgba(255,255,255,.6)'})}
function shRound(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function shBody(c,x,y,scale,fill){// dibuixa el mapa 2D (davant i darrere)
  const fig=(R,dx,sc)=>{R.forEach(([k,ps])=>{const keys=k?k.split(','):[];let col='rgba(255,255,255,.10)';for(const m of keys){const f=fill(m);if(f){col=f;break}}
    ps.forEach(p=>{const v=p.split(' ').map(Number);const P=new Path2D();for(let i=0;i<v.length;i+=2){const px=x+(dx+(v[i]-50)*sc+50)*scale,py=y+(v[i+1]*sc+4)*scale;i?P.lineTo(px,py):P.moveTo(px,py)}P.closePath();c.fillStyle=col;c.fill(P)})})};
  fig(BODY_POLY.f,0,1);fig(BODY_POLY.b,112,.89)}
function shMusclesOf(w){const m={};w.exercises.forEach(x=>{const e=exOf(x.exId);const n=x.sets.filter(s=>s.type!=='w').length;if(!n)return;m[e.muscle]=(m[e.muscle]||0)+n;(e.sec||[]).forEach(s=>m[s]=(m[s]||0)+n*.5)});return m}
/* --- targetes --- */
async function cardSummary(w){const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');shBg(c,SH_W,SH_H);
  const st=wkStats(w),prs=workoutPRs(w);shHead(c,SH_W,w.name||'Entrenament',cap(fDate(w.start)));
  shStat(c,60,380,fDurLong(st.dur),'Durada');shStat(c,560,380,fVol(st.vol),'Volum');shStat(c,60,560,String(st.sets),'Sèries');shStat(c,560,560,String(prs.length),prs.length===1?'Rècord':'Rècords');
  if(w.hr)shStat(c,60,740,`❤ ${w.hr.avg}`,'Pulsacions mitjanes'),shStat(c,560,740,String(w.hr.max),'Pulsacions màximes');
  const map=shMusclesOf(w);const mx=Math.max(1,...Object.values(map));shBody(c,w.hr?328:285,w.hr?800:670,w.hr?2.0:2.4,m=>map[m]?`rgba(255,107,44,${(.3+.7*map[m]/mx).toFixed(2)})`:null);
  await shFooter(c,SH_W,SH_H);return cv}
async function cardExercises(w){const n=w.exercises.length;const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');shBg(c,SH_W,SH_H);
  shHead(c,SH_W,w.name||'Entrenament',cap(fDate(w.start))+' · '+fDurLong(wkStats(w).dur));
  const rowH=Math.min(110,(SH_H-380)/Math.max(1,Math.min(n,9)));let y=270;const prs=new Set(workoutPRs(w).map(p=>p.exId));
  w.exercises.slice(0,9).forEach(x=>{const e=exOf(x.exId);const ws=x.sets.filter(s=>s.type!=='w');
    let best=ws[0];ws.forEach(s=>{if(e.type==='wr'&&(s.w||0)*(1+(s.r||0)/30)>(best.w||0)*(1+(best.r||0)/30))best=s});
    shRound(c,60,y,SH_W-120,rowH-16,22);c.fillStyle='rgba(255,255,255,.06)';c.fill();
    shTxt(c,`${ws.length}×`,90,y+rowH/2+6,{size:34,w:800,col:'#ff6b2c'});
    shTxt(c,(prs.has(e.id)?'🏆 ':'')+e.name,180,y+rowH/2-6,{size:34,w:700,max:600});
    shTxt(c,best?fmtSet(best,e.type):'',180,y+rowH/2+32,{size:28,w:500,col:'rgba(255,255,255,.6)',max:600});
    shTxt(c,MUSCLES[e.muscle]||'',SH_W-90,y+rowH/2+12,{size:28,w:500,col:'rgba(255,255,255,.5)',align:'right'});y+=rowH});
  if(n>9)shTxt(c,`i ${n-9} exercicis més`,60,y+30,{size:30,w:500,col:'rgba(255,255,255,.6)'});
  await shFooter(c,SH_W,SH_H);return cv}
async function cardMuscles(w){const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');shBg(c,SH_W,SH_H);
  shHead(c,SH_W,'Músculs treballats',w.name||'Entrenament');const map=shMusclesOf(w);const mx=Math.max(1,...Object.values(map));
  shBody(c,40,230,4.6,m=>map[m]?`rgba(255,107,44,${(.3+.7*map[m]/mx).toFixed(2)})`:null);
  const top=Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,4);let x=60;top.forEach(([m,v])=>{shTxt(c,MUSCLES[m],x,1180,{size:30,w:700});shTxt(c,`${Math.round(v)} sèries`,x,1220,{size:26,w:500,col:'rgba(255,255,255,.6)'});x+=245});
  await shFooter(c,SH_W,SH_H);return cv}
async function cardPRs(w){const prs=workoutPRs(w);if(!prs.length)return null;const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');shBg(c,SH_W,SH_H);
  shTxt(c,'🏆',SH_W/2,330,{size:180,align:'center'});shTxt(c,prs.length===1?'Rècord nou!':`${prs.length} rècords nous!`,SH_W/2,470,{size:80,w:800,align:'center'});
  let y=600;prs.slice(0,6).forEach(p=>{shTxt(c,exOf(p.exId).name,SH_W/2,y,{size:40,w:700,align:'center',max:SH_W-120});shTxt(c,p.txt,SH_W/2,y+50,{size:30,w:500,col:'#ffc83d',align:'center',max:SH_W-120});y+=120});
  await shFooter(c,SH_W,SH_H);return cv}
async function cardRoute(w,transparent){const g=w.gps,sp=sportOf(g.sport);const H=transparent?1920:SH_H;const cv=document.createElement('canvas');cv.width=SH_W;cv.height=H;const c=cv.getContext('2d');
  if(!transparent)shBg(c,SH_W,H);
  if(g.tr&&g.tr.length>1){let a=1e9,b=-1e9,cc=1e9,d=-1e9;g.tr.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);cc=Math.min(cc,p[1]);d=Math.max(d,p[1])});
    const k=Math.cos((a+b)/2*Math.PI/180);const bw=SH_W-160,bh=transparent?900:640,by=transparent?380:300;const sx=(d-cc)*k||1e-6,sy=(b-a)||1e-6;const s=Math.min(bw/sx,bh/sy);
    const ox=80+(bw-sx*s)/2,oy=by+(bh-sy*s)/2;c.lineWidth=12;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#ff6b2c';c.shadowColor='rgba(255,107,44,.6)';c.shadowBlur=transparent?8:24;
    c.beginPath();g.tr.forEach((p,i)=>{const X=ox+(p[1]-cc)*k*s,Y=oy+bh-(sy*s)-((p[0]-a)*s)+(sy*s)-(sy*s);const YY=oy+(b-p[0])*s;i?c.lineTo(X,YY):c.moveTo(X,YY)});c.stroke();c.shadowBlur=0}
  const yS=transparent?1420:1030;
  if(!transparent)shHead(c,SH_W,w.name||sp.name,`${sp.emo} ${cap(fDate(w.start))}`);
  const stats=[[g.dist?fKm(g.dist):fDur(g.moving),g.dist?'Distància':'Durada'],[fDur(g.moving),'Temps'],[g.dist?fPace(g.dist,g.moving,sp.mode):(w.hr?'❤ '+w.hr.avg:'–'),g.dist?paceLbl(sp.mode):'Pulsacions']];
  stats.forEach(([v,l],i)=>{const x=60+i*340;shTxt(c,v,x,yS,{size:transparent?64:58,w:800,max:320});shTxt(c,l,x,yS+44,{size:28,w:500,col:transparent?'rgba(255,255,255,.85)':'rgba(255,255,255,.6)'})});
  if(transparent){shTxt(c,'FERRO',SH_W/2,H-160,{size:40,w:800,align:'center'})}else await shFooter(c,SH_W,H);return cv}
async function cardStory(w){// transparent per posar sobre una foto a les històries
  if(w.gps)return cardRoute(w,true);
  const cv=document.createElement('canvas');cv.width=SH_W;cv.height=1920;const c=cv.getContext('2d');const st=wkStats(w);
  c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=12;
  shTxt(c,w.name||'Entrenament',SH_W/2,1300,{size:64,w:800,align:'center',max:SH_W-120});
  [[fDurLong(st.dur),'Durada'],[fVol(st.vol),'Volum'],[String(st.sets),'Sèries']].forEach(([v,l],i)=>{const x=200+i*340;shTxt(c,v,x,1440,{size:60,w:800,align:'center'});shTxt(c,l,x,1488,{size:30,w:600,align:'center',col:'rgba(255,255,255,.9)'})});
  shTxt(c,'FERRO',SH_W/2,1700,{size:40,w:800,align:'center'});return cv}
async function shareCards(w){
  const L=openSheet({title:'Comparteix',full:true,body:`<div class="shcar" id="shcar"><div class="small muted" style="padding:40px;text-align:center">Preparant les imatges…</div></div><div class="shdots" id="shdots"></div>
    <div class="col" style="margin-top:12px"><button class="btn pri block" id="shgo">${ic('share')} Comparteix aquesta</button><button class="btn block" id="shsave">Desa la imatge</button><button class="btn block" id="shtext">Comparteix com a text</button></div>`});
  const makers=w.gps?[['Ruta',()=>cardRoute(w)],['Història (transparent)',()=>cardStory(w)]]:[['Resum',()=>cardSummary(w)],['Exercicis',()=>cardExercises(w)],['Músculs',()=>cardMuscles(w)],['Rècords',()=>cardPRs(w)],['Història (transparent)',()=>cardStory(w)]];
  const cards=[];for(const [n,f] of makers){try{const cv=await f();if(cv)cards.push({n,cv})}catch(e){console.warn(e)}}
  const car=L.body.querySelector('#shcar');car.innerHTML=cards.map((k,i)=>`<div class="shc"><img src="${k.cv.toDataURL('image/png')}" alt="" class="${k.n.includes('transparent')?'tr':''}"><div class="small muted" style="text-align:center;margin-top:6px">${k.n}</div></div>`).join('');
  const dots=L.body.querySelector('#shdots');dots.innerHTML=cards.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('');
  const cur=()=>Math.round(car.scrollLeft/car.clientWidth);car.onscroll=()=>{const i=cur();[...dots.children].forEach((d,j)=>d.classList.toggle('on',i===j))};
  const blob=i=>new Promise(r=>cards[i].cv.toBlob(r,'image/png'));const fname=i=>`ferro-${cards[i].n.toLowerCase().replace(/[^a-z]+/g,'-')}-${new Date(w.start).toISOString().slice(0,10)}.png`;
  L.body.querySelector('#shgo').onclick=async()=>{const i=cur();const f=new File([await blob(i)],fname(i),{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:w.name}).catch(()=>{})}else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();toast('Imatge desada')}};
  L.body.querySelector('#shsave').onclick=async()=>{const i=cur();const a=document.createElement('a');a.href=URL.createObjectURL(await blob(i));a.download=fname(i);a.click();toast('Imatge desada')};
  L.body.querySelector('#shtext').onclick=()=>{if(w.gps){const g=w.gps,sp=sportOf(g.sport);const t=`${sp.emo} ${w.name}\n${fDate(w.start)} · ${g.dist?fKm(g.dist)+' · ':''}${fDur(g.moving)}${g.dist?' · '+fPace(g.dist,g.moving,sp.mode):''}\n\n— Ferro`;if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>toast('Copiat'))}else shareWorkout(w)};
}
