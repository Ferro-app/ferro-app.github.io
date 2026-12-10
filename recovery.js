'use strict';
/* ===== Recuperació muscular =====
   Estimació senzilla: cada múscul necessita unes 24 h + 8 h per sèrie efectiva (fins a 8 sèries, màx. ~88 h).
   Les sèries d'un múscul secundari compten la meitat. El percentatge és el temps passat sobre el temps necessari.
   És una orientació: el son, l'alimentació i l'edat també hi influeixen. */
const REC_SKIP=new Set(['cardio','full','other','neck']);
function recoveryMap(now=Date.now()){
  const out={};
  for(const w of S.workouts){if(w.start<now-5*DAY)break;if(w.start>now||!w.exercises||!w.exercises.length)continue;
    const per={};const end=w.end||w.start;
    w.exercises.forEach(x=>{const e=exOf(x.exId);if(!e||e.cat==='mob')return;const n=x.sets.filter(isWork).length;if(!n)return;
      if(!REC_SKIP.has(e.muscle))per[e.muscle]=(per[e.muscle]||0)+n;(e.sec||[]).forEach(s=>{if(!REC_SKIP.has(s))per[s]=(per[s]||0)+n*.5})});
    for(const m in per){const need=(24+8*Math.min(8,per[m]))*3600e3;const pct=Math.min(1,(now-end)/need);
      if(!out[m]||pct<out[m].pct)out[m]={pct,left:Math.max(0,end+need-now),sets:per[m]}}}
  return out;
}
const recCol=p=>p>=.9?'var(--ok)':p>=.5?'#f5b82e':'#ff5a3c';
function recoveryCard(){
  const R=recoveryMap();const ks=Object.keys(R);if(!ks.length)return '';
  const tired=ks.filter(k=>R[k].pct<.9).sort((a,b)=>R[a].pct-R[b].pct);
  const info={};Object.keys(MUSCLES).forEach(m=>{info[m]=R[m]?`${Math.round(R[m].pct*100)} % ${t('recuperat')}`:t('Recuperat')});
  const fresh=Object.keys(MUSCLES).filter(m=>!REC_SKIP.has(m)&&!(R[m]&&R[m].pct<.9));
  const hrs=ms=>ms<3600e3?'<1 h':Math.round(ms/3600e3)+' h';
  return `<div class="sec"><h2>Recuperació muscular</h2><span class="small muted">${t('estimació')}</span></div><div class="card">
    <div class="recbody">${bodySVG(m=>R[m]?recCol(R[m].pct):'var(--body2)',info)}</div>
    ${tired.length?`<div class="list" style="margin-top:6px">${tired.slice(0,6).map(k=>`<div class="li" style="padding:7px 0"><span class="recdot" style="background:${recCol(R[k].pct)}"></span><span class="grow">${esc(t(MUSCLES[k]))}</span><span class="small muted">${Math.round(R[k].pct*100)} % · ${t('a punt en')} ~${hrs(R[k].left)}</span></div>`).join('')}</div>`
      :`<p class="small muted" style="margin:6px 0 0">${t('Tots els músculs estan recuperats. Avui pots entrenar el que vulguis! 💪')}</p>`}
    ${tired.length&&fresh.length?`<p class="small" style="margin:10px 0 0">✅ ${t('A punt')}: ${fresh.slice(0,8).map(k=>esc(t(MUSCLES[k]))).join(', ')}</p>`:''}
    <p class="tiny dim" style="margin:8px 0 0">${t('Calculat amb les sèries dels últims dies. El son, el menjar i com et trobes també compten.')}</p></div>`;
}
