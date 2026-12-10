'use strict';
/* ===== Nivell de força: el teu 1RM estimat dividit pel teu pes, comparat amb estàndards públics =====
   Llindars aproximats (múltiples del pes corporal) de principiant, novell, intermedi, avançat i elit, com els que publiquen
   Strength Level i ExRx. Els percentils (5, 20, 50, 80, 95) indiquen "més fort que el X % de la gent que entrena". És una estimació. */
const STR_LIFTS=[
  {k:'squat',en:['Squat (Barbell)'],m:[.75,1.25,1.5,2.25,2.75],f:[.5,.75,1.25,1.5,2]},
  {k:'bench',en:['Bench Press (Barbell)'],m:[.5,.75,1.25,1.75,2],f:[.25,.5,.75,1,1.5]},
  {k:'dead',en:['Deadlift (Barbell)'],m:[1,1.5,2,2.5,3],f:[.5,1,1.25,1.75,2.5]},
  {k:'ohp',en:['Overhead Press (Barbell)'],m:[.35,.55,.8,1.05,1.35],f:[.2,.35,.5,.75,1]},
  {k:'row',en:['Bent Over Row (Barbell)','Pendlay Row (Barbell)'],m:[.5,.75,1,1.5,1.75],f:[.25,.4,.65,.9,1.2]},
];
const STR_LEVELS=['Principiant','Novell','Intermedi','Avançat','Elit'];
const STR_PCT=[5,20,50,80,95];
function strAgeF(age){age=+age||0;if(!age)return 1;if(age<18)return Math.max(.7,1-(18-age)*.04);if(age>40)return Math.max(.6,1-(age-40)*.01);return 1}
function strLevel(lift,ratio){const s=S.settings.sex;const base=s==='m'?lift.m:s==='f'?lift.f:lift.m.map((v,i)=>(v+lift.f[i])/2);const th=base.map(v=>v*strAgeF(S.settings.age));
  let pct;if(ratio<th[0])pct=STR_PCT[0]*ratio/th[0];else if(ratio>=th[4])pct=Math.min(99,95+4*(ratio-th[4])/(th[4]*.25));
  else{let i=0;while(ratio>=th[i+1])i++;pct=STR_PCT[i]+(STR_PCT[i+1]-STR_PCT[i])*(ratio-th[i])/(th[i+1]-th[i])}
  let lv=0;for(let i=0;i<5;i++)if(ratio>=th[i])lv=i;return {pct:Math.max(1,Math.round(pct)),lv,th,below:ratio<th[0]}}
function strengthRows(){const bw=bodyKg();const since=Date.now()-365*DAY;const out=[];
  for(const L of STR_LIFTS){let best=null;
    for(const en of L.en){const id=tplExId(en);if(!id)continue;const R=records(id);if(R.e1&&R.e1.at>=since&&(!best||R.e1.v>best.v))best={...R.e1,id}}
    if(best){const ratio=best.v/bw;out.push({L,best,ratio,...strLevel(L,ratio)})}}
  return out}
function strengthCard(){const rows=strengthRows();const bw=bodyKg();const hasW=S.measures.some(m=>m.weight);
  return `<div class="sec"><h2>Nivell de força</h2></div><div class="card">
    ${rows.length?rows.map(r=>`<div style="margin:4px 0 14px"><div class="row"><b class="grow">${esc(exOf(r.best.id).name)}</b><span class="chip on" style="pointer-events:none">${STR_LEVELS[r.lv]&&!r.below?t(STR_LEVELS[r.lv]):t('Principiant')}</span></div>
      <div class="small muted" style="margin:2px 0 6px">${t('1RM estimat')} ${fW(r.best.v)} · ${fmtN(r.ratio,2)}× ${t('el teu pes')}</div>
      <div class="strbar"><i style="width:${r.pct}%"></i></div>
      <div class="tiny muted" style="margin-top:4px">${t('Més fort que el')} ${r.pct} % ${t('de la gent que entrena')}</div></div>`).join('')
    :`<p class="small muted" style="margin:0">${t('Fes esquat, press de banca, pes mort, press militar o rem amb barra i aquí veuràs el teu nivell comparat amb la gent que entrena.')}</p>`}
    <p class="tiny dim" style="margin:6px 0 0">${t('Estimació amb el teu pes')} (${fW(bw)}${hasW?'':' · '+t('posa el teu pes a Mesures')})${S.settings.sex?'':' · '+t('sense sexe indicat, es fa la mitjana')}${S.settings.age?'':' · '+t('sense edat')}. ${t('Basat en estàndards públics de força per pes corporal (Strength Level, ExRx). És una orientació, no una mesura exacta.')}</p></div>`}
