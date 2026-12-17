'use strict';
/* ===== El teu any a Ferro (resum anual per compartir) ===== */
function wrapYears(){const y=new Set(S.workouts.map(w=>new Date(w.start).getFullYear()));return [...y].sort((a,b)=>b-a)}
function wrapStats(year,mo){const M=mo!=null&&mo>=0;
  const a=M?new Date(year,mo,1).getTime():new Date(year,0,1).getTime(),b=M?new Date(year,mo+1,1).getTime():new Date(year+1,0,1).getTime();
  const W=S.workouts.filter(w=>w.start>=a&&w.start<b).sort((x,y)=>x.start-y.start);
  const st={year,W,n:W.length,dur:0,vol:0,sets:0,km:0,up:0,kcal:0,ex:{},mus:{},days:[0,0,0,0,0,0,0],hours:new Array(24).fill(0),months:new Array(12).fill(0),sports:{},prs:0,longest:null,heaviest:null};
  for(const w of W){const s=wkStats(w);const d=w.gps?(w.gps.moving||0):Math.max(0,(w.end-w.start)/1000);st.dur+=d;st.vol+=s.vol||0;st.sets+=s.sets||0;
    if(w.gps){st.km+=w.gps.dist||0;st.up+=w.gps.up||0;st.sports[w.gps.sport]=(st.sports[w.gps.sport]||0)+1}
    try{st.kcal+=typeof wkKcal==='function'?wkKcal(w):0}catch(e){}
    const dt=new Date(w.start);st.days[(dt.getDay()+6)%7]++;st.hours[dt.getHours()]++;st.months[dt.getMonth()]++;
    if(!st.longest||d>st.longest.d)st.longest={d,w};
    w.exercises.forEach(x=>{const e=exOf(x.exId);const n=x.sets.filter(isWork).length;if(!n)return;st.ex[x.exId]=(st.ex[x.exId]||0)+n;
      if(e.cat!=='mob'){st.mus[e.muscle]=(st.mus[e.muscle]||0)+n;(e.sec||[]).forEach(m=>st.mus[m]=(st.mus[m]||0)+n*.5)}
      x.sets.forEach(z=>{if(z.w&&isWork(z)&&(!st.heaviest||z.w>st.heaviest.w))st.heaviest={w:z.w,id:x.exId}})});
    try{st.prs+=workoutPRs(w).length}catch(e){}}
  const wk=new Set(W.map(w=>weekStart(w.start)));let best=0,cur=0;const y0=weekStart(a);for(let t0=y0;t0<b;t0=weekAgo(t0,-1)){if(wk.has(t0)){cur++;best=Math.max(best,cur)}else cur=0}
  st.weeks=wk.size;st.bestStreak=best;
  st.topEx=Object.entries(st.ex).sort((x,y)=>y[1]-x[1]).slice(0,5);
  st.topMus=Object.entries(st.mus).filter(([m])=>!['cardio','full','other'].includes(m)).sort((x,y)=>y[1]-x[1]);
  const di=st.days.indexOf(Math.max(...st.days));st.favDay=di;
  const slot=[[5,12,'al matí','🌅'],[12,16,'al migdia','☀️'],[16,21,'a la tarda','🌇'],[21,29,'al vespre','🌙']].map(([f,to,l,e])=>{let n=0;for(let h=f;h<to;h++)n+=st.hours[h%24];return {n,l,e}}).sort((x,y)=>y.n-x.n)[0];
  st.favSlot=slot;st.mo=M?mo:null;st.label=M?cap(monthName(mo))+' '+year:String(year);return st}
const WR_DAYS=()=>LANG==='en'?['Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays','Sundays']:LANG==='es'?['los lunes','los martes','los miércoles','los jueves','los viernes','los sábados','los domingos']:['els dilluns','els dimarts','els dimecres','els dijous','els divendres','els dissabtes','els diumenges'];
const WR_MON=()=>LANG==='en'?'JFMAMJJASOND'.split(''):'GFMAMJJASOND'.split('').map((c,i)=>LANG==='es'&&i===0?'E':c);
async function wrCards(st){const cards=[];const Y=st.label||String(st.year);const isM=st.mo!=null;
  // 1. portada
  {const [cv,c]=shCanvas();shTxt(c,t(isM?'El meu mes a Ferro':'El meu any a Ferro'),SH_W/2,250,{size:50,w:600,align:'center',col:'rgba(255,255,255,.7)'});
    if(isM){shTxt(c,cap(monthName(st.mo)),SH_W/2,470,{size:150,w:900,align:'center',col:'#ff6b2c',max:SH_W-100});shTxt(c,String(st.year),SH_W/2,580,{size:70,w:700,align:'center',col:'rgba(255,255,255,.6)'})}
    else shTxt(c,Y,SH_W/2,520,{size:260,w:900,align:'center',col:'#ff6b2c'});
    shStat(c,90,760,String(st.n),t('entrenaments'),110);shStat(c,560,760,fDurLong(st.dur),t('entrenant'),st.dur>=360000?64:76);
    shStat(c,90,980,String(st.weeks),t('setmanes actives'),80);shStat(c,560,980,String(st.bestStreak),t('setmanes seguides (rècord)'),80);
    await shFooter(c,SH_W,SH_H);cards.push({n:t('Portada'),cv})}
  // 2. volum i distància
  if(st.vol||st.km){const [cv,c]=shCanvas();shHead(c,SH_W,t('Si ho comparem…'),Y);
    if(st.vol){const e=shEquiv(st.vol,SH_OBJ);shBig(c,e.emo,fVol(st.vol),`${t('aixecats en total')} = ${e.txt}`,400)}
    const rows=[];if(st.km){const d=shEquiv(st.km,SH_DIST);rows.push([d.emo,`${fKm(st.km)} ${t('recorreguts')}: ${d.txt}`])}
    if(st.up>50){const u=shEquiv(st.up,SH_UP);rows.push([u.emo,`${fmtN(st.up,0)} m ${t('de desnivell')}: ${u.txt}`])}
    if(st.kcal>500){const k=shEquiv(st.kcal,SH_KCAL);rows.push([k.emo,`${fmtN(st.kcal,0)} kcal: ${k.txt}`])}
    if(st.sets)rows.push(['🔁',`${fmtN(st.sets,0)} ${t('sèries fetes')}`]);
    shRows(c,rows.slice(0,4),st.vol?700:320);await shFooter(c,SH_W,SH_H);cards.push({n:t('Comparacions'),cv})}
  // 3. exercicis preferits
  if(st.topEx.length){const [cv,c]=shCanvas();shHead(c,SH_W,t('Els meus exercicis'),Y);
    const mx=st.topEx[0][1];st.topEx.forEach(([id,n],i)=>{const y=330+i*170;shTxt(c,String(i+1),90,y+52,{size:64,w:900,col:i?'rgba(255,255,255,.35)':'#ff6b2c'});
      shTxt(c,exOf(id).name,180,y+30,{size:44,w:700,max:SH_W-260});shRound(c,180,y+62,(SH_W-260)*n/mx,22,11);c.fillStyle=i?'rgba(255,255,255,.25)':'#ff6b2c';c.fill();
      shTxt(c,`${n} ${t('sèries')}`,180,y+128,{size:28,w:500,col:'rgba(255,255,255,.6)'})});
    await shFooter(c,SH_W,SH_H);cards.push({n:t('Exercicis'),cv})}
  // 4. músculs
  if(st.topMus.length){const [cv,c]=shCanvas();shHead(c,SH_W,t('Els meus músculs'),Y);const mx=st.topMus[0][1];const M=Object.fromEntries(st.topMus);
    shBody(c,60,240,4.4,m=>M[m]?`rgba(255,107,44,${(0.25+0.75*M[m]/mx).toFixed(2)})`:null);
    st.topMus.slice(0,3).forEach(([m,n],i)=>shTxt(c,`${['🥇','🥈','🥉'][i]} ${t(MUSCLES[m])} · ${fmtN(n,0)} ${t('sèries')}`,90,1060+i*62,{size:40,w:700}));
    await shFooter(c,SH_W,SH_H);cards.push({n:t('Músculs'),cv})}
  // 5. hàbits
  {const [cv,c]=shCanvas();shHead(c,SH_W,t('Els meus hàbits'),Y);
    const rows=[['📅',`${t('El meu dia preferit')}: ${WR_DAYS()[st.favDay]}`],[st.favSlot.e,`${t('Entreno sobretot')} ${t(st.favSlot.l)}`],['🔥',`${st.bestStreak} ${t('setmanes actives seguides')}`]];
    if(st.longest)rows.push(['⏱️',`${t('Sessió més llarga')}: ${fDurLong(st.longest.d)}`]);
    if(st.heaviest)rows.push(['🏋️',`${t('Pes més alt')}: ${fW(st.heaviest.w)} · ${exOf(st.heaviest.id).name}`]);
    if(st.prs)rows.push(['🏆',`${st.prs} ${t('rècords personals')}`]);
    shRows(c,rows.slice(0,6),300);await shFooter(c,SH_W,SH_H);cards.push({n:t('Hàbits'),cv})}
  // 6. mes a mes (només al resum de l'any)
  if(!isM){const [cv,c]=shCanvas();shHead(c,SH_W,t('Mes a mes'),Y);const mx=Math.max(1,...st.months);const L=WR_MON();const bw=62,gap=(SH_W-120-12*bw)/11;
    st.months.forEach((n,i)=>{const h=Math.max(8,640*n/mx);const x=60+i*(bw+gap);shRound(c,x,1000-h,bw,h,14);c.fillStyle=n===mx?'#ff6b2c':'rgba(255,255,255,.18)';c.fill();
      if(n)shTxt(c,String(n),x+bw/2,1000-h-18,{size:30,w:700,align:'center'});shTxt(c,L[i],x+bw/2,1050,{size:30,w:600,align:'center',col:'rgba(255,255,255,.6)'})});
    const bm=st.months.indexOf(mx);shTxt(c,`${t('Millor mes')}: ${cap(monthName(bm))} (${mx})`,SH_W/2,1140,{size:40,w:700,align:'center'});
    await shFooter(c,SH_W,SH_H);cards.push({n:t('Mes a mes'),cv})}
  return cards}
function monthName(i){return new Date(2000,i,15).toLocaleDateString(LOC,{month:'long'})}
async function wrappedSheet(year,mo){try{await loadJS('share.js')}catch(e){toast(errMsg(e));return}
  const Ys=wrapYears();if(!Ys.length){toast(t('Encara no tens entrenaments'));return}
  const M=mo!=null&&mo>=0;
  // resum mensual: els últims mesos amb entrenaments
  const Ms=[];if(M){const d=new Date();d.setDate(1);for(let i=0;i<12&&Ms.length<4;i++){const y=d.getFullYear(),m=d.getMonth();if(S.workouts.some(w=>{const x=new Date(w.start);return x.getFullYear()===y&&x.getMonth()===m}))Ms.push([y,m]);d.setMonth(d.getMonth()-1)}}
  year=year||Ys[0];const st=wrapStats(year,M?mo:null);
  const L=openSheet({title:`🎁 ${t('El teu')} ${M?monthName(mo):year}`,full:true,body:`${M?(Ms.length>1?`<div class="seg" style="margin-bottom:10px">${Ms.map(([y,m])=>`<button data-ym="${y}-${m}" class="${y===year&&m===mo?'on':''}">${cap(monthName(m)).slice(0,3)}</button>`).join('')}</div>`:''):Ys.length>1?`<div class="seg" style="margin-bottom:10px">${Ys.slice(0,4).map(y=>`<button data-y="${y}" class="${y===year?'on':''}">${y}</button>`).join('')}</div>`:''}
    <div class="shcar" id="wrcar"><div class="small muted" style="padding:40px;text-align:center">${t('Preparant les imatges…')}</div></div><div class="shdots" id="wrdots"></div>
    <div class="col" style="margin-top:12px"><button class="btn pri block" id="wrgo">${ic('share')} Comparteix aquesta</button><button class="btn block" id="wrsave">Desa la imatge</button></div>`});
  $$('[data-y]',L.body).forEach(b=>b.onclick=()=>{closeSheet(L);setTimeout(()=>wrappedSheet(+b.dataset.y),300)});
  $$('[data-ym]',L.body).forEach(b=>b.onclick=()=>{const [y,m]=b.dataset.ym.split('-').map(Number);closeSheet(L);setTimeout(()=>wrappedSheet(y,m),300)});
  const cards=await wrCards(st);
  const car=L.body.querySelector('#wrcar');car.innerHTML=cards.map(k=>`<div class="shc"><img src="${k.cv.toDataURL('image/png')}" alt=""><div class="small muted" style="text-align:center;margin-top:6px">${esc(k.n)}</div></div>`).join('');
  const dots=L.body.querySelector('#wrdots');dots.innerHTML=cards.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('');
  const cur=()=>Math.round(car.scrollLeft/car.clientWidth);car.onscroll=()=>{const i=cur();[...dots.children].forEach((d,j)=>d.classList.toggle('on',i===j))};
  const blob=i=>new Promise(r=>cards[i].cv.toBlob(r,'image/png'));const fname=i=>`ferro-${year}${M?'-'+String(mo+1).padStart(2,'0'):''}-${i+1}.png`;
  L.body.querySelector('#wrgo').onclick=async()=>{const i=cur();shareImage(await blob(i),fname(i))};
  L.body.querySelector('#wrsave').onclick=async()=>{const i=cur();shareImage(await blob(i),fname(i),'',true)};
}
/* bàner a l'inici del 15 de desembre al 15 de gener */
function wrappedBanner(){const d=new Date();const m=d.getMonth(),day=d.getDate();if(!((m===11&&day>=15)||(m===0&&day<=15)))return '';
  const y=m===11?d.getFullYear():d.getFullYear()-1;if(!S.workouts.some(w=>new Date(w.start).getFullYear()===y))return '';
  if((S.settings.wrapSeen||0)===y)return '';
  return `<div class="card row" style="gap:10px;background:linear-gradient(135deg,rgba(255,107,44,.22),rgba(255,107,44,.05))"><span style="font-size:30px">🎁</span><div class="grow"><b>${t('El teu')} ${y} ${t('a Ferro')}</b><div class="small muted">${t('Mira el resum del teu any i comparteix-lo')}</div></div><button class="btn pri sm" data-a="wrapped" data-y="${y}">${t('Mira-ho')}</button></div>`}

/* bàner del resum del mes, els primers 7 dies de cada mes */
function monthBanner(){const d=new Date();if(d.getDate()>7)return '';const p=new Date(d.getFullYear(),d.getMonth()-1,15);const y=p.getFullYear(),m=p.getMonth();
  if(typeof wrappedBanner==='function'&&wrappedBanner())return '';
  if(S.settings.monthSeen===`${y}-${m}`)return '';
  const n=S.workouts.filter(w=>{const x=new Date(w.start);return x.getFullYear()===y&&x.getMonth()===m}).length;if(n<2)return '';
  return `<div class="card row" style="gap:10px"><span style="font-size:28px">📆</span><div class="grow"><b>${t('El teu')} ${monthName(m)}</b><div class="small muted">${n} ${t('entrenaments')} · ${t('mira el resum i comparteix-lo')}</div></div><button class="btn pri sm" data-a="monthly" data-y="${y}" data-m="${m}">${t('Mira-ho')}</button></div>`}
