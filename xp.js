'use strict';
/* ===== Experiència (XP) i nivells =====
   Cada entrenament suma: 50 XP per fer-lo + 3 per sèrie (fins a 40 sèries) + 1 per minut (fins a 120) + 25 per rècord.
   Les activitats amb GPS sumen 10 XP per km (fins a 300). Tot es calcula al mòbil a partir de l'historial. */
const XP_TITLES=['Novell','Aprenent','Constant','Fort','Atleta','Veterà','Elit','Mestre','Llegenda'];
let _xpC={n:-1,v:0};
function wkXP(w){
  let x=50;const st=wkStats(w);
  x+=Math.min(40,st.sets)*3+Math.min(120,Math.round(st.dur/60));
  if(w.gps)x+=Math.min(300,Math.round((w.gps.dist||0)/100));
  try{x+=workoutPRs(w).length*25}catch(e){}
  return x}
function totalXP(){const n=S.workouts.length;if(_xpC.n===n)return _xpC.v;const v=S.workouts.reduce((a,w)=>a+wkXP(w),0);_xpC={n,v};return v}
const xpForLvl=L=>50*L*(L-1);                                  // XP total per arribar al nivell L (1 → 0, 2 → 100, 3 → 300, 10 → 4500)
function lvlInfo(xp){let L=1;while(xpForLvl(L+1)<=xp&&L<200)L++;const a=xpForLvl(L),b=xpForLvl(L+1);
  return {lvl:L,xp,into:xp-a,need:b-a,pct:Math.round((xp-a)/(b-a)*100),title:XP_TITLES[Math.min(XP_TITLES.length-1,Math.floor((L-1)/5))]}}
const myLvl=()=>lvlInfo(totalXP());
function lvlBadge(L,small){return `<span class="lvlb${small?' sm':''}" title="${t('Nivell')} ${+L||1}">${+L||1}</span>`}
function xpCard(){const I=myLvl();
  return `<div class="card row" style="gap:12px">${lvlBadge(I.lvl)}<div class="grow"><div class="row between"><b>${t('Nivell')} ${I.lvl} · ${t(I.title)}</b><span class="small muted">${fmtN(I.xp,0)} XP</span></div>
    <div class="wbar" style="margin:6px 0 4px"><i style="width:${I.pct}%"></i></div><div class="tiny dim">${fmtN(I.need-I.into,0)} XP ${t('per al nivell')} ${I.lvl+1} · ${t('cada entrenament en suma')}</div></div></div>`}
/* en tornar a l'inici després d'un entrenament: avís si has pujat de nivell */
function xpCheckLevelUp(){const I=myLvl();const seen=S.settings.lvlSeen;
  if(seen==null){S.settings.lvlSeen=I.lvl;saveSettings();return}
  if(I.lvl>seen){S.settings.lvlSeen=I.lvl;saveSettings();setTimeout(()=>{toast(`🎉 ${t('Has pujat al nivell')} ${I.lvl}!`);confetti()},500)}}
