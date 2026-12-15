'use strict';
/* ===== Experiència (XP) i nivells =====
   Cada entrenament suma: 50 XP per fer-lo (si té almenys 3 sèries de treball o 10 minuts) + 3 per sèrie de treball
   amb dades (fins a 40) + 1 per minut (fins a 120) + 25 per rècord. Les activitats amb GPS sumen 10 XP per km (fins a 300).
   Com a molt compten 2 entrenaments per dia. Tot es calcula al mòbil a partir de l'historial. */
const XP_TITLES=['Primers passos','Aprenentatge','Constància','Força','Atleta','Experiència','Elit','Mestria','Llegenda'];
let _xpC={n:-1,v:0};
function wkXP(w){
  const st=wkStats(w);
  // només compten les sèries de treball que tenen algun valor (no escalfaments ni sèries buides)
  const sets=(w.exercises||[]).reduce((a,x)=>a+(x.sets||[]).filter(s=>s.type!=='w'&&s.done!==false&&(+s.w||+s.r||+s.t||+s.d)).length,0);
  const mins=Math.round(st.dur/60);if(sets<3&&mins<10&&!w.gps)return 0;
  let x=50;x+=Math.min(40,sets)*3+Math.min(120,mins);
  if(w.gps)x+=Math.min(300,Math.round((w.gps.dist||0)/100));
  try{x+=workoutPRs(w).length*25}catch(e){}
  return x}
function totalXP(){const n=S.workouts.length;if(_xpC.n===n)return _xpC.v;
  const perDay={};let v=0;
  for(const w of [...S.workouts].sort((a,b)=>a.start-b.start)){const d=new Date(w.start).toDateString();const g=wkXP(w);if(!g)continue;
    if((perDay[d]=(perDay[d]||0)+1)>2)continue;v+=g}
  v=Math.round(v+questXP());_xpC={n,v};return v}
/* Missió setmanal (opcional): canvia cada setmana i dona +40 XP si la completes */
const QUESTS=[
  {k:'new',t:'Prova un exercici que no hagis fet mai',ok:(W,old)=>W.some(w=>w.exercises.some(x=>!old.has(x.exId)))},
  {k:'mob',t:'Fes una sessió de mobilitat o estiraments',ok:W=>W.some(w=>w.exercises.some(x=>exOf(x.exId).cat==='mob'))},
  {k:'legs',t:'Fes 10 sèries de cames',ok:W=>W.reduce((a,w)=>a+w.exercises.filter(x=>['quads','hams','glutes','calves','adduct','abduct'].includes(exOf(x.exId).muscle)).reduce((b,x)=>b+x.sets.filter(isWork).length,0),0)>=10},
  {k:'cardio',t:'Fes una activitat de cardio o esport',ok:W=>W.some(w=>w.gps||w.exercises.some(x=>exOf(x.exId).muscle==='cardio'))},
  {k:'long',t:'Fes un entrenament de 45 minuts o més',ok:W=>W.some(w=>(w.end||w.start)-w.start>=45*60000)}];
const questOf=ws=>QUESTS[Math.floor((ws+4*DAY)/(7*DAY))%QUESTS.length];
function questDone(ws){const q=questOf(ws);const W=S.workouts.filter(w=>w.start>=ws&&w.start<weekAgo(ws,-1));if(!W.length)return false;
  const old=new Set();if(q.k==='new')S.workouts.forEach(w=>{if(w.start<ws)w.exercises.forEach(x=>old.add(x.exId))});
  if(q.k==='new'&&!old.size)return false;try{return !!q.ok(W,old)}catch(e){return false}}
function questXP(){const wk=new Set(S.workouts.map(w=>weekStart(w.start)));let v=0;wk.forEach(ws=>{if(questDone(ws))v+=40});return v}
function questLine(){const ws=weekStart(Date.now());const q=questOf(ws);const d=questDone(ws);
  return `<div class="row small" style="gap:8px;margin-top:8px"><span>🎯</span><span class="grow">${t('Missió')}: ${t(q.t)}</span><b style="color:${d?'var(--ok)':'var(--tx3)'}">${d?'✓ +40 XP':'+40 XP'}</b></div>`}
const xpForLvl=L=>50*L*(L-1);                                  // XP total per arribar al nivell L (1 → 0, 2 → 100, 3 → 300, 10 → 4500)
function lvlInfo(xp){let L=1;while(xpForLvl(L+1)<=xp&&L<200)L++;const a=xpForLvl(L),b=xpForLvl(L+1);
  return {lvl:L,xp,into:xp-a,need:b-a,pct:Math.round((xp-a)/(b-a)*100),title:XP_TITLES[Math.min(XP_TITLES.length-1,Math.floor((L-1)/5))]}}
const myLvl=()=>lvlInfo(totalXP());
function lvlBadge(L,small){return `<span class="lvlb${small?' sm':''}" title="${t('Nivell')} ${+L||1}">${+L||1}</span>`}
function xpCard(){const I=myLvl();
  return `<div class="card row" style="gap:12px">${lvlBadge(I.lvl)}<div class="grow"><div class="row between"><b>${t('Nivell')} ${I.lvl} · ${t(I.title)}</b><span class="small muted">${fmtN(I.xp,0)} XP</span></div>
    <div class="wbar" style="margin:6px 0 4px"><i style="width:${I.pct}%"></i></div><div class="tiny dim">${fmtN(I.need-I.into,0)} XP ${t('per al nivell')} ${I.lvl+1} · ${t('cada entrenament en suma')}</div></div></div>`}
/* XP que ha donat un entrenament concret (0 si ja n'havies fet 2 aquell dia) */
function xpOf(w){const g=wkXP(w);if(!g)return 0;const d=new Date(w.start).toDateString();
  const before=S.workouts.filter(x=>x.id!==w.id&&x.start<w.start&&new Date(x.start).toDateString()===d&&wkXP(x)>0).length;return before>=2?0:Math.round(g)}
/* bloc per a la pantalla de final d'entrenament: XP guanyats, barra de nivell i pujada de nivell */
function xpSummary(w){const g=xpOf(w);const I=myLvl();const seen=S.settings.lvlSeen;const up=seen!=null&&I.lvl>seen;
  if(up||seen==null){S.settings.lvlSeen=I.lvl;saveSettings()}
  return {up,html:`<div class="card row" style="gap:12px;${up?'background:rgba(255,200,61,.12)':''}">${lvlBadge(I.lvl)}<div class="grow"><div class="row between"><b>${up?'🎉 '+t('Has pujat al nivell')+' '+I.lvl+'!':t('Nivell')+' '+I.lvl+' · '+t(I.title)}</b><b style="color:var(--ac)">+${g} XP</b></div>
    <div class="wbar" style="margin:6px 0 4px"><i style="width:${I.pct}%"></i></div><div class="tiny dim">${g?`${fmtN(I.need-I.into,0)} XP ${t('per al nivell')} ${I.lvl+1}`:t('Avui ja has sumat XP de 2 entrenaments. Demà més!')}</div></div></div>`}}
/* en tornar a l'inici després d'un entrenament: avís si has pujat de nivell */
function xpCheckLevelUp(){const I=myLvl();const seen=S.settings.lvlSeen;
  if(seen==null){S.settings.lvlSeen=I.lvl;saveSettings();return}
  if(I.lvl>seen){S.settings.lvlSeen=I.lvl;saveSettings();setTimeout(()=>{toast(`🎉 ${t('Has pujat al nivell')} ${I.lvl}!`);confetti()},500)}}
