'use strict';
/* ===== Insígnies i fites: es calculen a partir de l'historial (no cal desar res més) ===== */
function badgeStats(){
  const W=S.workouts;let vol=0,prs=0,km=0,early=0,late=0,mob=0,gps=0;const weeks=new Set();
  for(const w of W){const st=wkStats(w);vol+=st.vol||0;if(w.gps){km+=(w.gps.dist||0)/1000;gps++}
    const h=new Date(w.start).getHours();if(h<7)early++;if(h>=22)late++;
    if(w.exercises.some(x=>exOf(x.exId).cat==='mob'))mob++;weeks.add(weekStart(w.start))}
  try{for(const w of W.slice(0,600))prs+=workoutPRs(w).length}catch(e){}
  const wk=[...weeks].sort((a,b)=>a-b);let best=0,cur=0,prev=null;for(const t of wk){cur=prev!=null&&Math.abs(t-prev-7*DAY)<2*3600e3?cur+1:1;best=Math.max(best,cur);prev=t}
  const str=typeof strengthRows==='function'?strengthRows():[];const ratio=k=>{const r=str.find(x=>x.L.k===k);return r?r.ratio:0};
  const exs=new Set();W.forEach(w=>w.exercises.forEach(x=>exs.add(x.exId)));
  const asc=[...W].sort((a,b)=>a.start-b.start);let back=0;for(let i=1;i<asc.length;i++)if(asc[i].start-asc[i-1].start>=21*DAY)back++;
  let quests=0;if(typeof questDone==='function')weeks.forEach(ws=>{if(questDone(ws))quests++});
  return {n:W.length,vol,prs,km,early,late,mob,gps,best,ex:exs.size,back,quests,bench:ratio('bench'),squat:ratio('squat'),dead:ratio('dead')}}
const BADGES=[
  ...[[1,'🎉','Primer entrenament'],[10,'🔟','10 entrenaments'],[25,'🥉','25 entrenaments'],[50,'🥈','50 entrenaments'],[100,'🥇','100 entrenaments'],[250,'🏆','250 entrenaments'],[500,'👑','500 entrenaments']].map(([v,e,n])=>({id:'n'+v,e,n,k:'n',v})),
  ...[[4,'🔥','4 setmanes seguides'],[12,'⚡','12 setmanes seguides'],[26,'🌗','26 setmanes actives seguides'],[52,'🌍','Un any de constància']].map(([v,e,n])=>({id:'s'+v,e,n,k:'best',v})),
  ...[[10000,'🏗️','10 tones aixecades'],[100000,'🚛','100 tones aixecades'],[500000,'🚢','500 tones aixecades'],[1000000,'🗼',(LANG==='en'?'1,000':'1.000')+' tones aixecades']].map(([v,e,n])=>({id:'v'+v,e,n,k:'vol',v})),
  ...[[10,'📈','10 rècords'],[50,'🚀','50 rècords'],[200,'🌟','200 rècords']].map(([v,e,n])=>({id:'p'+v,e,n,k:'prs',v})),
  ...[[10,'👟','10 km amb GPS'],[100,'🏃','100 km amb GPS'],[500,'🗺️','500 km amb GPS'],[1000,'🌄',(LANG==='en'?'1,000':'1.000')+' km amb GPS']].map(([v,e,n])=>({id:'k'+v,e,n,k:'km',v})),
  {id:'ex20',e:'🧭',n:'20 exercicis diferents',k:'ex',v:20},{id:'back',e:'🔁',n:'Has tornat després d\'una pausa',k:'back',v:1},{id:'q4',e:'🎯',n:'4 missions setmanals',k:'quests',v:4},
  {id:'mob10',e:'🧘',n:'10 sessions de mobilitat',k:'mob',v:10},
  {id:'bench1',e:'💪',n:'Press de banca amb el teu pes',k:'bench',v:1},{id:'squat15',e:'🦵',n:'Esquat amb 1'+(LANG==='en'?'.':',')+'5 vegades el teu pes',k:'squat',v:1.5},{id:'dead2',e:'🏋️',n:'Pes mort amb el doble del teu pes',k:'dead',v:2},
];
function badgeList(st=badgeStats()){return BADGES.map(b=>({...b,got:(st[b.k]||0)>=b.v,p:Math.min(1,(st[b.k]||0)/b.v)}))}
function badgesCard(){const L=badgeList();const got=L.filter(b=>b.got).length;
  return `<div class="sec"><h2>Insígnies</h2><span class="small muted">${got}/${L.length}</span></div><div class="card"><div class="badges">${L.map(b=>`<div class="badge ${b.got?'on':''}" title="${esc(b.n)}"><span>${b.e}</span><small>${esc(b.n)}</small>${b.got?'':`<i style="width:${Math.round(b.p*100)}%"></i>`}</div>`).join('')}</div></div>`}
// després de desar un entrenament: avisa de les insígnies noves
function badgesAfterSave(){try{const seen=new Set(S.settings.badges||[]);const L=badgeList();const now=L.filter(b=>b.got).map(b=>b.id);
  const fresh=L.filter(b=>b.got&&!seen.has(b.id));S.settings.badges=now;saveSettings();
  if(seen.size||S.workouts.length<=1)fresh.slice(0,2).forEach((b,i)=>setTimeout(()=>toast(`${b.e} ${t('Insígnia nova')}: ${t(b.n)}`),1800+i*2200))}catch(e){}}
