'use strict';
/* ====== editor de blocs d'exercicis (entrenament en directe, edició i rutines) ====== */
const SET_TYPES=[['w','Escalfament','E'],['n','Normal',''],['f','Fallada','F'],['d','Drop set','D']];
function colsFor(t,mode,uni){
  const c=[];
  const R=(mode==='routine'?'REPS (o rang)':'REPS')+(uni?' / '+window.t('COSTAT'):'');
  if(t==='wr')c.push(['w',U().toUpperCase()],['r',R]);
  else if(t==='bw')c.push(['r',R]);
  else if(t==='wbw')c.push(['w','+'+U().toUpperCase()],['r',R]);
  else if(t==='abw')c.push(['w','−'+U().toUpperCase()],['r',R]);
  else if(t==='dur')c.push(['t','TEMPS']);
  else if(t==='dist')c.push(['d','KM'],['t','TEMPS']);
  else if(t==='wd')c.push(['w',U().toUpperCase()],['d','METRES']);
  else if(t==='wt')c.push(['w',U().toUpperCase()],['t','TEMPS']);
  if(mode==='live'&&S.settings.rpe&&usesR(t))c.push(['rpe',S.settings.rir?'RIR':'RPE']);
  return c;
}
function inVal(f,s,t){
  const v=s[f];if(f==='w'&&v==null&&s.pct)return s.pct+'%';if(v==null)return'';
  if(f==='w')return fmtN(toDisp(v),2).replace(/\s/g,'');
  if(f==='t')return fDur(v);
  if(f==='d')return t==='dist'?String(round(v/1000,3)).replace('.',DEC):String(v);
  if(f==='r'&&s.r2)return `${v}-${s.r2}`;
  if(f==='rpe'&&S.settings.rir)return String(Math.max(0,round(10-v,1))).replace('.',DEC);
  return String(v).replace('.',DEC);
}
function phVal(f,p,t){ // placeholder a partir de la sèrie anterior
  if(!p||p[f]==null){return f==='r'&&p&&p.rr?p.rr:''}
  return inVal(f,{...p,r2:null},t);
}
function setLabel(sets,i){const s=sets[i];if(s.type&&s.type!=='n')return SET_TYPES.find(x=>x[0]===s.type)[2];let n=0;for(let j=0;j<=i;j++)if(!sets[j].type||sets[j].type==='n')n++;return n}
function prevText(p,t){if(!p)return'–';const x={...p,rpe:null};return fmtSet(x,t).replace(' '+U(),'').replace(' reps','')}

function editorHTML(obj,mode){
  const cols=ssColors(obj.exercises);
  return obj.exercises.map((x,xi)=>{
    const e=exOf(x.exId),t=xType(x);const C=colsFor(t,mode,x.uni);
    const prev=mode==='live'?(x._prev||[]):[];
    const rest=restFor(x);
    const X=obj.exercises,sp=cols[xi]&&xi>0&&X[xi-1].ss===x.ss,sn=cols[xi]&&X[xi+1]&&X[xi+1].ss===x.ss;
    return `<div class="exb ${cols[xi]?'ss':''}${sp?' ssp':''}${sn?' ssn':''}" style="${cols[xi]?`--sscol:${cols[xi]}`:''}" data-xi="${xi}">
      <div class="exh">${avatar(e)}<div class="nm" data-a="exInfo" data-xi="${xi}">${esc(e.name)}<small>${cols[xi]?'Supersèrie · ':''}${MUSCLES[e.muscle]}</small></div>${obj.exercises.length>1?`<button class="ibtn exdrag" data-drag="${xi}" aria-label="${window.t('Arrossega per canviar l\'ordre')}">⠿</button>`:''}<button class="ibtn" data-a="exMenu" data-xi="${xi}">${ic('dots')}</button></div>
      ${(()=>{const h=soreHit(e);return h.length?`<div class="sorew">⚠️ ${window.t('Treballa')} <b>${h.map(m=>typeof soreLbl==='function'?soreLbl(m):esc(t(MUSCLES[m]||m))).join(', ')}</b>: ${window.t('hi tens molèsties, vés amb compte')}</div>`:''})()}
      ${mode==='live'&&!x.sets.some(s=>s.done)&&!x._noCoach?(()=>{const c=coachFor(x.exId,x.sets);return c?`<div class="coach"><span class="grow">💡 ${c.txt}</span><button class="btn sm" data-a="applyCoach" data-xi="${xi}">Aplica</button><button class="ibtn" data-a="hideCoach" data-xi="${xi}" style="width:30px;height:30px">${ic('x')}</button></div>`:''})():''}
      <textarea class="exnote" rows="1" data-note="${xi}" placeholder="${mode==='routine'?'Nota per a aquest exercici (es veurà durant l\'entrenament)…':'Afegeix una nota…'}">${esc(x.notes||'')}</textarea>
      ${mode!=='edit'?`<div class="row" style="gap:4px;flex-wrap:wrap">${!rest&&isCardio(x.exId)?'':`<button class="exrest" data-a="restPick" data-xi="${xi}">${ic('timer')} Descans: ${rest?fDur(rest):'desactivat'}</button>`}${x.tempo?`<button class="exrest" data-a="tempoInfo" data-xi="${xi}">🐢 ${window.t('Tempo')} ${esc(x.tempo)}</button>`:''}${x.uni?`<span class="exrest" style="cursor:default">↔ ${window.t('cada costat')}</span>`:''}${x.timer?`<button class="exrest tchip" data-a="${mode==='live'?'runExTimer':'exTimer'}" data-xi="${xi}">${ic('play')} ${timerLabel(x.timer)}</button>`:''}${mode==='live'&&typeof vnOk==='function'&&vnOk()?`<button class="exrest" data-a="voiceNote" data-xi="${xi}" aria-label="Nota de veu">🎤</button>${vnChips(x,true)}`:''}</div>`:''}
      <table class="sets"><tr><th style="width:42px">SÈRIE</th>${mode==='live'?'<th>ANTERIOR</th>':''}${C.map(c=>`<th>${c[1]}</th>`).join('')}${mode==='live'?'<th style="width:44px">✓</th>':''}</tr>
      ${x.sets.map((s,si)=>`<tr class="${mode==='live'&&s.done?'done':''}" data-si="${si}">
        <td><button class="sn ${s.type||''}" data-a="setMenu" data-xi="${xi}" data-si="${si}">${setLabel(x.sets,si)}${s.pr&&s.pr.length?'<span class="prb">🏆</span>':''}</button></td>
        ${mode==='live'?`<td><span class="prev" data-a="usePrev" data-xi="${xi}" data-si="${si}">${prevText(prev[si],t)}</span></td>`:''}
        ${C.map(([f])=>`<td>${mode==='live'&&f==='t'?`<div class="tcell"><button class="tplay" data-a="setTimer" data-xi="${xi}" data-si="${si}">${ic('play')}</button>`:''}<input data-f="${f}" data-xi="${xi}" data-si="${si}" value="${esc(inVal(f,s,t))}" placeholder="${esc(mode==='live'?phVal(f,prev[si]||(s.rr?{rr:s.rr}:null),t)||(f==='rpe'?'':'–'):mode==='routine'&&f==='r'?'8-12':mode==='routine'&&f==='w'?U()+' / %':'')}" inputmode="${f==='t'?'decimal':f==='w'&&mode==='routine'?'text':f==='r'&&mode==='routine'?'tel':f==='r'?'numeric':'decimal'}" autocomplete="off" enterkeyhint="next">${mode==='live'&&f==='t'?'</div>':''}</td>`).join('')}
        ${mode==='live'?`<td><button class="chk" data-a="check" data-xi="${xi}" data-si="${si}">${ic('check')}</button></td>`:''}
      </tr>${s.note?`<tr class="snote"><td></td><td colspan="${C.length+(mode==='live'?2:0)}"><span class="small muted">📝 ${esc(s.note)}</span></td></tr>`:''}`).join('')}</table>
      <button class="addset" data-a="addSet" data-xi="${xi}">+ Afegeix sèrie</button></div>`}).join('');
}
function bindEditor(root,obj,mode,onChange){
  // arrossega la nansa ⠿ per reordenar exercicis
  // cal mantenir-la premuda un moment: si el dit es mou abans, és un desplaçament normal (el polze la toca sense voler)
  root.onpointerdown=e=>{const h=e.target.closest('[data-drag]');if(!h)return;e.preventDefault();const from=+h.dataset.drag;
    const blocks=[...root.querySelectorAll('.exb')];const el=blocks[from];if(!el)return;let to=from;const y0=e.clientY;let on=false,lastY=e.clientY;
    const scroller=root.closest('#wkbody')||root.closest('.sh-body')||document.scrollingElement;
    const hold=setTimeout(()=>{on=true;el.classList.add('dragging');h.classList.add('grab');navigator.vibrate&&navigator.vibrate(20)},300);
    const mv=ev=>{if(!on){if(Math.abs(ev.clientY-y0)>6)clearTimeout(hold);scroller.scrollTop-=ev.clientY-lastY;lastY=ev.clientY;return}
      const dy=ev.clientY-y0;el.style.transform=`translateY(${dy}px)`;const mid=el.getBoundingClientRect().top+el.offsetHeight/2;
      to=blocks.filter((b,i)=>i!==from&&b.getBoundingClientRect().top+b.offsetHeight/2<mid).length;
      blocks.forEach((b,i)=>b.classList.toggle('dropafter',i!==from&&i===(to>=from?to:to-1)&&to!==from));
      const r=scroller.getBoundingClientRect?scroller.getBoundingClientRect():{top:0,bottom:innerHeight};if(ev.clientY<r.top+60)scroller.scrollTop-=12;else if(ev.clientY>r.bottom-60)scroller.scrollTop+=12};
    const up=()=>{clearTimeout(hold);h.classList.remove('grab');removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
      blocks.forEach(b=>{b.classList.remove('dropafter','dragging');b.style.transform=''});
      if(on&&to!==from){obj.exercises.splice(to,0,obj.exercises.splice(from,1)[0]);fixSS(obj);root.innerHTML=editorHTML(obj,mode);onChange()}};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)};
  root.oninput=e=>{
    const n=e.target.closest('[data-note]');if(n){obj.exercises[+n.dataset.note].notes=n.value;autoGrow(n);onChange();return}
    const i=e.target.closest('input[data-f]');if(!i)return;
    const x=obj.exercises[+i.dataset.xi],s=x.sets[+i.dataset.si],t=xType(x),f=i.dataset.f,v=i.value;
    // si ja escrius a la sèrie d'un altre exercici, el descans s'ha acabat
    if(mode==='live'&&restEnd&&restXi&&x!==restXi&&!(x.ss!=null&&x.ss===restXi.ss)&&!s.done)ACT.restSkip(); // en una supersèrie, preparar l'altre exercici no atura el descans
    // el temps es formata sol mentre escrius (130 → 1:30), perquè el teclat numèric no té «:»
    if(f==='t'&&!/[.,]/.test(v)){const d=v.replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,6);const fm=d.length>4?`${d.slice(0,-4)}:${d.slice(-4,-2)}:${d.slice(-2)}`:d.length>2?`${d.slice(0,-2)}:${d.slice(-2)}`:d;if(fm!==v){i.value=fm;try{i.setSelectionRange(fm.length,fm.length)}catch(e){}}}
    const si=+i.dataset.si,old=s[f];
    if(f==='w'){if(mode==='routine'&&/%\s*$/.test(v)){const p=num(v.replace('%',''));s.pct=p&&p>0&&p<=110?p:null;s.w=null}else{s.w=fromDisp(num(v));s.pct=null}}
    else if(f==='r'){if(mode==='routine'&&/\d\s*-\s*\d/.test(v)){const [a,b]=v.split('-').map(z=>parseInt(z));s.r=a;s.r2=b>a?b:null}else{s.r=num(v)==null?null:Math.round(num(v));s.r2=null}}
    else if(f==='t'){s.t=parseDur(i.value)}
    else if(f==='d'){const d=num(v);s.d=d==null?null:t==='dist'?Math.round(d*1000):d}
    else if(f==='rpe'){const r=num(v);s.rpe=r==null?null:S.settings.rir?Math.min(10,Math.max(5,10-r)):Math.min(10,Math.max(1,r))}
    // les sèries següents del mateix tipus que tenien el mateix valor (o cap) s'actualitzen també
    if(['w','r','t','d'].includes(f)&&s[f]!==old&&!s.pct){const wu=s.type==='w';
      for(let j=si+1;j<x.sets.length;j++){const z=x.sets[j];if(z.done||(z.type==='w')!==wu||z.pct)continue;if(z[f]!==old&&z[f]!=null)break;
        z[f]=s[f];if(f==='r')z.r2=s.r2||null;const el=root.querySelector(`input[data-f="${f}"][data-xi="${i.dataset.xi}"][data-si="${j}"]`);if(el&&el!==i)el.value=inVal(f,z,t)}}
    if(mode==='live'&&s.done&&s.pr){/* recalcula si canvien valors */s.pr=null}
    onChange(true);
  };
  root.onkeydown=e=>{if(e.key!=='Enter')return;const i=e.target.closest('input[data-f]');if(!i)return;e.preventDefault();
    const all=$$('input[data-f]',root);const k=all.indexOf(i);if(all[k+1])all[k+1].focus();else i.blur()};
  root.onfocusin=e=>{const i=e.target.closest('input[data-f]');if(i)setTimeout(()=>i.select(),0)};
  $$('.exnote',root).forEach(autoGrow);
}
const FIELD_SIZING=typeof CSS!=='undefined'&&CSS.supports&&CSS.supports('field-sizing','content');
function autoGrow(t){if(FIELD_SIZING)return;t.style.height='auto';t.style.height=Math.max(24,t.scrollHeight)+'px'}
function newSetLike(x,mode){const last=x.sets[x.sets.length-1];const s={type:'n',w:last?last.w:null,r:last?last.r:null,t:last?last.t:null,d:last?last.d:null};if(last&&last.r2)s.r2=last.r2;if(mode==='live'){s.done=false;s.w=last?last.w:null}return s}
function defaultSets(exId,mode){
  const t=exOf(exId).type;const last=lastSets(exId);
  if(last&&last.length)return last.map(s=>({type:s.type||'n',w:mode==='routine'?s.w:null,r:mode==='routine'?s.r:null,t:mode==='routine'?s.t:null,d:mode==='routine'?s.d:null,...(mode==='live'?{done:false}:{})}));
  return [0,1,2].map(()=>({type:'n',w:null,r:null,t:null,d:null,...(mode==='live'?{done:false}:{})}));
}

/* accions comunes de l'editor; ctx={obj,mode,rerender,changed} */
async function editorAction(a,el,ctx){
  const {obj,mode}=ctx;const xi=+el.dataset.xi,si=+el.dataset.si;const x=obj.exercises[xi];
  if(a==='addSet'){x.sets.push(newSetLike(x,mode));ctx.rerender();ctx.changed();
    setTimeout(()=>{const r=$$(`input[data-xi="${xi}"]`,ctx.root);const s=x.sets.length-1;const i=r.find(z=>+z.dataset.si===s);if(i&&mode!=='live')i.focus()},50);return true}
  if(a==='setMenu'){const t=xType(x);
    const v=await menuSheet(`Sèrie ${setLabel(x.sets,si)}`,[...SET_TYPES.map(([k,l,b])=>({label:`<b style="display:inline-block;width:22px;color:${k==='w'?'var(--warm)':k==='f'?'var(--fail)':k==='d'?'var(--drop)':'var(--tx)'}">${b||'1'}</b> ${l}`,v:'t:'+k,right:(x.sets[si].type||'n')===k?ic('check'):''})),
      usesW(t)?{label:'Calculadora de discos',icon:'dumb',v:'plates'}:null,{label:x.sets[si].note?window.t('Edita la nota de la sèrie'):window.t('Nota de la sèrie'),icon:'note',v:'note'},{label:'Duplica la sèrie',icon:'copy',v:'dup'},{label:'Elimina la sèrie',icon:'trash',v:'del',bad:true}]);
    if(!v)return true;
    if(v.startsWith('t:'))x.sets[si].type=v.slice(2);
    else if(v==='del'){const z=x.sets.splice(si,1)[0];undoToast(window.t('Sèrie esborrada'),()=>{x.sets.splice(Math.min(si,x.sets.length),0,z);ctx.rerender();ctx.changed()})}
    else if(v==='dup'){const c=clone(x.sets[si]);if(mode==='live'){c.done=false;c.pr=null}x.sets.splice(si+1,0,c)}
    else if(v==='note'){const n=await promptSheet(window.t('Nota de la sèrie'),x.sets[si].note||'',window.t('Ex: molt fàcil, tècnica bona'));if(n==null)return true;x.sets[si].note=String(n).trim().slice(0,140)||undefined}
    else if(v==='plates'){plateCalc(x.sets[si].w||(x._prev&&x._prev[si]&&x._prev[si].w)||0);return true}
    ctx.rerender();ctx.changed();return true}
  if(a==='restPick'){const opts=[0,30,45,60,75,90,105,120,150,180,240,300];
    const v=await menuSheet('Temps de descans',opts.map(o=>({label:o?fDur(o):'Desactivat',v:'r'+o,right:restFor(x)===o?ic('check'):''})).concat([{label:t('Recorda-ho per a aquest exercici'),icon:'check',v:'mem',right:(S.settings.exRest||{})[x.exId]!=null?ic('check'):''}]));
    if(v==='mem'){const m=S.settings.exRest=S.settings.exRest||{};if(m[x.exId]!=null){delete m[x.exId];toast(t('Ja no es recorda'))}else{m[x.exId]=restFor(x);toast(t('Aquest exercici sempre tindrà')+' '+(m[x.exId]?fDur(m[x.exId]):t('descans desactivat')))}await saveSettings();ctx.rerender();return true}
    if(v){x.rest=+v.slice(1);ctx.rerender();ctx.changed()}return true}
  if(a==='tempoInfo'){const p=String(x.tempo||'').split('-');openSheet({title:'🐢 '+t('Tempo')+' '+esc(x.tempo),body:`<div class="list">${[[t('Baixada (excèntrica)'),p[0]],[t('Pausa a baix'),p[1]],[t('Pujada (concèntrica)'),p[2]],[t('Pausa a dalt'),p[3]]].map(([l,v])=>`<div class="li"><span class="grow">${l}</span><b>${v==='X'?t('explosiu'):v+' s'}</b></div>`).join('')}</div><p class="small muted">${t('Controlar el ritme fa que el múscul treballi més temps i ajuda a cuidar la tècnica. Toca ⋯ per canviar-lo.')}</p>`});return true}
  if(a==='exInfo'){exQuick(x.exId);return true}
  if(a==='voiceNote'){const v=await vnRecord(exOf(x.exId).name);if(v){(x.voice=x.voice||[]).push(v);ctx.rerender();ctx.changed()}return true}
  if(a==='exTimer'){const tm=await exTimerForm(x.timer);if(tm!==undefined){x.timer=tm;ctx.rerender();ctx.changed()}return true}
  if(a==='runExTimer'){runExTimer(x);return true}
  if(a==='exMenu'){const t=exOf(x.exId).type;const next=obj.exercises[xi+1];const inSS=x.ss!=null&&obj.exercises.filter(y=>y.ss===x.ss).length>1;
    const v=await menuSheet(esc(exOf(x.exId).name),[
      {label:'Substitueix l\'exercici',icon:'swap',v:'rep'},
      next?{label:inSS&&next.ss===x.ss?'Separa de la supersèrie':'Supersèrie amb el següent',icon:'link',v:'ss'}:inSS?{label:'Treu de la supersèrie',icon:'link',v:'ssout'}:null,
      mode!=='edit'?{label:x.timer?'Canvia el temporitzador de l\'exercici':'Afegeix un temporitzador a l\'exercici',icon:'timer',v:'timer'}:null,
      t==='wr'&&mode!=='edit'?{label:'Afegeix sèries d\'escalfament',icon:'fire',v:'warm'}:null,
      ['bw','dur'].includes(exOf(x.exId).type)?{label:xType(x)==='dur'?'Registra per repeticions':'Registra per temps',icon:'timer',v:'tmode'}:null,
      usesR(xType(x))?{label:x.tempo?window.t('Tempo')+': '+x.tempo:window.t('Afegeix un tempo (ex: 3-1-1-0)'),icon:'clock',v:'tempo'}:null,
      usesR(xType(x))?{label:window.t('Un sol costat (reps per costat)'),icon:'swap',v:'uni',right:x.uni?ic('check'):''}:null,
      xi>0?{label:'Mou amunt',icon:'up',v:'up'}:null,
      next?{label:'Mou avall',icon:'down',v:'down'}:null,
      {label:'Historial i rècords',icon:'chart',v:'info'},
      {label:'Elimina l\'exercici',icon:'trash',v:'del',bad:true}]);
    if(!v)return true;
    if(v==='rep'){const ids=await pickExercises(false);if(ids&&ids[0]){x.exId=ids[0];x.sets.forEach(s=>{s.pr=null});if(mode==='live'){x._prev=lastSets(ids[0],obj.id)}}}
    else if(v==='ss'){if(inSS&&next.ss===x.ss){next.ss=null;fixSS(obj)}else{const g=x.ss??(Date.now()%100000);x.ss=g;next.ss=g;fixSS(obj)}} // fixSS: si el següent era d'una altra supersèrie, la seva parella no es queda sola
    else if(v==='ssout'){x.ss=null;fixSS(obj)}
    else if(v==='warm'){addWarmups(x,mode)}
    else if(v==='tempo'){const r=await promptSheet(window.t('Tempo: baixada - pausa a baix - pujada - pausa a dalt (en segons, X = explosiu)'),x.tempo||'','3-1-1-0');if(r==null)return true;const z=String(r).trim().toUpperCase().replace(/[\s.\/]+/g,'-');
      if(z&&!/^[0-9X]{1,2}(-[0-9X]{1,2}){3}$/.test(z)){toast(window.t('Format: 4 números separats per guions, com 3-1-1-0'));return true}x.tempo=z||null}
    else if(v==='uni'){x.uni=!x.uni;toast(x.uni?window.t('Apunta les reps de cada costat. El volum compta els dos.'):window.t('Exercici normal'))}
    else if(v==='tmode'){const b=exOf(x.exId).type;x.tmode=x.tmode?null:(b==='dur'?'bw':'dur')}
    else if(v==='timer'){const tm=await exTimerForm(x.timer);if(tm===undefined)return true;x.timer=tm}
    else if(v==='up'){obj.exercises.splice(xi-1,0,obj.exercises.splice(xi,1)[0])}
    else if(v==='down'){obj.exercises.splice(xi+1,0,obj.exercises.splice(xi,1)[0])}
    else if(v==='info'){exQuick(x.exId);return true}
    else if(v==='del'){const nd=mode==='routine'?0:x.sets.filter(z=>mode==='live'?z.done:(z.w!=null||z.r!=null||z.t!=null||z.d!=null)).length;
      const before=obj.exercises.slice(),ssB=before.map(y=>y.ss);obj.exercises.splice(xi,1);fixSS(obj);
      undoToast(window.t('Exercici esborrat'),()=>{obj.exercises.splice(0,obj.exercises.length,...before);before.forEach((y,i)=>y.ss=ssB[i]);ctx.rerender();ctx.changed()})}
    ctx.rerender();ctx.changed();return true}
  return false;
}
function fixSS(obj){const c={};obj.exercises.forEach(x=>{if(x.ss!=null)c[x.ss]=(c[x.ss]||0)+1});obj.exercises.forEach(x=>{if(x.ss!=null&&c[x.ss]<2)x.ss=null})}
function addWarmups(x,mode){
  const work=x.sets.find(s=>s.type!=='w'&&s.w)||(x._prev||[]).find(s=>s.type!=='w'&&s.w);
  if(!work){toast('Primer posa el pes de treball');return}
  const W=work.w,bar=S.settings.bar,inc=S.settings.inc||2.5;const rd=v=>Math.max(bar,Math.round(v/inc)*inc);
  const ws=[[.4,8],[.6,5],[.8,3]].map(([p,r])=>({type:'w',w:rd(W*p),r,t:null,d:null,...(mode==='live'?{done:false}:{})}));
  x.sets=x.sets.filter(s=>s.type!=='w');x.sets.unshift(...ws);toast('Escalfament: 40% · 60% · 80%');
}
/* fitxa ràpida d'un exercici (dins l'entrenament) */
function exQuick(id){
  const e=exOf(id),H=exHistory(id).slice(0,4),R=records(id);
  openSheet({title:esc(e.name),body:`${exMediaCard(e)}<div class="rec" style="margin-bottom:12px">${recTiles(R,e.type)}</div>
    ${e.notes?`<div class="card small">📝 ${esc(e.notes)}</div>`:''}
    ${H.map(h=>`<div class="card"><div class="row between" style="margin-bottom:4px"><b class="small">${esc(h.w.name||'')}</b><span class="small muted">${fDateS(h.w.start)}</span></div>${setLines(h.x.sets,e.type)}</div>`).join('')||'<div class="empty small">Primera vegada amb aquest exercici. Som-hi!</div>'}`});
}

/* ====== selector d'exercicis ====== */
function pickExercises(multi=true){
  return new Promise(res=>{let done=false;const sel=[];let q='',m='',o='',eq='';
    const L=openSheet({full:true,head:`<div class="sh-head"><button class="ibtn" data-close>${ic('x')}</button><h2>${multi?'Afegeix exercicis':'Tria un exercici'}</h2><button class="ibtn" data-new style="color:var(--ac)" aria-label="${t('Nou exercici')}">${ic('plus')}</button></div>
      <div style="padding:0 16px"><div class="search">${ic('search')}<input class="inp" id="pq" placeholder="Cerca…" autocomplete="off"></div>
      <div class="chips" style="margin-top:8px" id="po">${EX_ORIG.slice(0,4).map(([k,l])=>`<button class="chip ${k===''?'on':''}" data-o="${k}">${l}</button>`).join('')}</div>
      <div class="chips" style="margin-top:4px" id="pm">${['',...Object.keys(MUSCLES)].map(k=>`<button class="chip ${k===''?'on':''}" data-m="${k}">${k?MUSCLES[k]:'Tots'}</button>`).join('')}</div>
      <div class="chips" style="margin-top:4px" id="pe">${['',...(typeof gymById==='function'&&gymById((S.active&&S.active.gym)||S.settings.gymId)?['@gym']:[]),...Object.keys(EQUIP).filter(k=>k!=='none')].map(k=>`<button class="chip ${k===''?'on':''}" data-e="${k}">${k==='@gym'?'🏋️ '+esc(gymById((S.active&&S.active.gym)||S.settings.gymId).name):k?EQUIP[k]:window.t('Tot el material')}</button>`).join('')}</div></div>`,
      body:`<div class="list" id="pl"></div><div style="height:70px"></div>`,onClose:()=>{if(!done)res(null)}});
    const foot=document.createElement('div');foot.style.cssText='position:absolute;left:16px;right:16px;bottom:calc(14px + var(--safe-b))';
    foot.innerHTML=`<button class="btn pri block hide" id="padd"></button>`;L.sheet.appendChild(foot);
    const badge=id=>sel.includes(id)?`<span class="chk" style="background:var(--ac);color:#fff;margin:0">${multi?sel.indexOf(id)+1:ic('check')}</span>`:'';
    const updSel=()=>{L.body.querySelectorAll('#pl .li[data-id]').forEach(r=>{const c=r.querySelector('.chk');if(c)c.remove();const b=badge(r.dataset.id);if(b)r.insertAdjacentHTML('beforeend',b)});
      const bt=foot.querySelector('#padd');bt.classList.toggle('hide',!sel.length);bt.textContent=`Afegeix ${sel.length} ${sel.length===1?'exercici':'exercicis'}`};
    const gymNow=()=>typeof gymById==='function'&&gymById((S.active&&S.active.gym)||S.settings.gymId);
    const eqOk=x=>!eq||(eq==='@gym'?(()=>{const g=gymNow();return !g||gymAllows(x,g.eq)})():x.equip===eq);
    const fill=()=>{const cnt=usageCount();let list=filterEx(q,m,eq==='@gym'?'':eq).filter(x=>exOrigin(x,o,cnt)&&(eq!=='@gym'||eqOk(x)));let hd={};
      if(!q&&!o){const fav=(S.settings.favEx||[]).filter(id=>S.ex.has(id)).map(exOf).filter(x=>(!m||x.muscle===m)&&eqOk(x));
        const rec=[];const seen=new Set(fav.map(x=>x.id));for(const w of S.workouts.slice(0,30))for(const x of w.exercises)if(!seen.has(x.exId)&&S.ex.has(x.exId)){const e=exOf(x.exId);if((!m||e.muscle===m)&&eqOk(e)){seen.add(x.exId);rec.push(e)}}
        const top=[...fav,...rec.slice(0,12)];const ids=new Set(top.map(r=>r.id));
        if(fav.length)hd[fav[0].id]=window.t('PREFERITS');if(rec.length)hd[rec[0].id]=window.t('RECENTS');if(top.length&&list.some(x=>!ids.has(x.id)))hd[(list.find(x=>!ids.has(x.id))||{}).id]=window.t('TOTS');
        list=[...top,...list.filter(x=>!ids.has(x.id))];}
      const pl=L.body.querySelector('#pl');
      if(list.length)renderChunked(pl,list,x=>`${hd[x.id]?`<div class="small dim" style="padding:8px 2px 0;font-weight:700">${hd[x.id]}</div>`:''}<div class="li" data-id="${esc(x.id)}" style="cursor:pointer">${exRow(x,badge(x.id))}</div>`);
      else pl.innerHTML=`<div class="empty">Cap resultat. Toca + per crear-lo.</div>`;
      const b=foot.querySelector('#padd');b.classList.toggle('hide',!sel.length);b.textContent=`Afegeix ${sel.length} ${sel.length===1?'exercici':'exercicis'}`};
    const qi=L.sheet.querySelector('#pq');let qt=null;qi.oninput=()=>{q=qi.value;clearTimeout(qt);qt=setTimeout(fill,140)};
    L.sheet.querySelector('#po').onclick=e=>{const c=e.target.closest('[data-o]');if(!c)return;o=c.dataset.o;L.sheet.querySelectorAll('#po .chip').forEach(z=>z.classList.toggle('on',z===c));fill()};
    L.sheet.querySelector('#pe').onclick=e=>{const c=e.target.closest('[data-e]');if(!c)return;eq=c.dataset.e;$$('#pe .chip',L.sheet).forEach(z=>z.classList.toggle('on',z===c));fill()};
    L.sheet.querySelector('#pm').onclick=e=>{const c=e.target.closest('[data-m]');if(!c)return;m=c.dataset.m;$$('#pm .chip',L.sheet).forEach(z=>z.classList.toggle('on',z===c));fill()};
    L.body.onclick=e=>{const r=e.target.closest('[data-id]');if(!r)return;const id=r.dataset.id;
      if(!multi){done=true;closeSheet(L);res([id]);return}
      const k=sel.indexOf(id);k<0?sel.push(id):sel.splice(k,1);updSel()};
    foot.querySelector('#padd').onclick=()=>{done=true;closeSheet(L);res(sel.slice())};
    L.sheet.querySelector('[data-new]').onclick=async()=>{const ne=await exerciseForm(null,q);if(ne){if(!multi){done=true;closeSheet(L);res([ne.id]);return}sel.push(ne.id);q='';qi.value='';fill()}};
    fill();
  });
}
/* crear / editar exercici */
function exerciseForm(ex,preName=''){
  return new Promise(res=>{let done=false;const e=ex?{...ex}:{id:'c_'+uid(),name:preName,en:'',muscle:'chest',equip:'bar',type:'wr',sec:[],custom:true};
    const opt=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}" ${k===v?'selected':''}>${l}</option>`).join('');
    const L=openSheet({title:ex?'Edita l\'exercici':'Nou exercici',body:`
      <div class="field"><label>Nom</label><input class="inp" id="fn" value="${esc(e.name)}" placeholder="Ex: Press de banca amb pausa"></div>
      <div class="field"><label>Nom en anglès (per importar de Hevy)</label><input class="inp" id="fe" value="${esc(e.en||'')}" placeholder="Opcional"></div>
      <div class="field"><label>Múscul principal</label><select class="inp" id="fm">${opt(MUSCLES,e.muscle)}</select></div>
      <div class="field"><label>Material</label><select class="inp" id="fq">${opt(EQUIP,e.equip)}</select></div>
      <div class="field"><label>Què registres?</label><select class="inp" id="ft" ${ex&&exHistory(ex.id).length?'disabled':''}>${opt(TYPES,e.type)}</select></div>
      <div class="field"><label>Músculs secundaris</label><div class="chips wrap" id="fs" style="flex-wrap:wrap">${Object.entries(MUSCLES).map(([k,l])=>`<button class="chip ${(e.sec||[]).includes(k)?'on':''}" data-k="${k}">${l}</button>`).join('')}</div></div>
      <button class="btn pri block" id="fok">Desa</button>`,onClose:()=>{if(!done)res(null)}});
    const B=L.body;B.querySelector('#fs').onclick=ev=>{const c=ev.target.closest('[data-k]');if(c)c.classList.toggle('on')};
    if(!ex)setTimeout(()=>B.querySelector('#fn').focus(),300);
    B.querySelector('#fok').onclick=async()=>{const n=B.querySelector('#fn').value.trim();if(!n){toast('Posa-li un nom');return}
      if(ex&&!ex.custom&&n!==ex.name)e.renamed=true;Object.assign(e,{name:n,en:B.querySelector('#fe').value.trim(),muscle:B.querySelector('#fm').value,equip:B.querySelector('#fq').value,type:B.querySelector('#ft').value,sec:$$('#fs .chip.on',B).map(c=>c.dataset.k)});
      S.ex.set(e.id,e);await DB.put('ex',e);done=true;closeSheet(L);toast(ex?'Exercici desat':'Exercici creat');res(e)};
  });
}

/* ====== ENTRENAMENT EN DIRECTE ====== */
let tickT=null,wakeLock=null,audioCtx=null,restT=null;const prCache=new Map();
function startWorkout(src){
  setTimeout(()=>{if(typeof hrAutoStart==='function')hrAutoStart()},600);
  const go=()=>{
    const w={id:'w_'+uid(),name:'',start:Date.now(),started:true,routineId:null,notes:'',exercises:[],rest:null};
    if(src&&src.kind==='routine'){const r=src.r;w.name=r.name;w.routineId=r.id;w.routineNotes=r.notes||'';
      w.exercises=r.exercises.map(x=>({exId:x.exId,notes:x.notes||'',rest:x.rest,ss:x.ss??null,timer:x.timer||null,tmode:x.tmode||null,tempo:x.tempo||null,uni:!!x.uni,sets:x.sets.map(s=>({type:s.type||'n',w:s.w??(s.pct?pctW(x.exId,s.pct):null),r:s.r2?null:(s.r??null),rr:s.r2?`${s.r}-${s.r2}`:null,t:s.t??null,d:s.d??null,done:false}))}));}
    else if(src&&src.kind==='workout'){const o=src.w;w.name=o.name;w.routineId=o.routineId||null;
      w.exercises=o.exercises.map(x=>({exId:x.exId,notes:x.notes||'',rest:x.rest,ss:x.ss??null,timer:x.timer||null,tmode:x.tmode||null,tempo:x.tempo||null,uni:!!x.uni,sets:x.sets.map(s=>({type:s.type||'n',w:null,r:null,t:null,d:null,done:false}))}));}
    else{const h=new Date().getHours();w.name=h<12?'Entrenament de matí':h<17?'Entrenament de migdia':h<21?'Entrenament de tarda':'Entrenament de nit'}
    w.exercises.forEach(x=>x._prev=lastSets(x.exId));
    if(src&&src.kind==='routine')applyDeload(w,src.r);
    if(src&&(src.kind==='routine'||src.kind==='workout')&&typeof returnAdjust==='function')returnAdjust(w);
    if(src&&src.ready){w.ready=src.ready;if(src.ready.easy)readyEasy(w)}
    if(src&&src.gym)w.gym=src.gym;else if(typeof gymList==='function'&&gymList().length===1)w.gym=gymList()[0].id;
    S.active=w;prCache.clear();saveActive();openWorkout();
    if(!w.exercises.length)setTimeout(addExercisesLive,350);
  };
  // amb més d'un gimnàs, es tria on s'entrena (el generador ja ho porta)
  // abans d'una rutina: com et trobes avui (pot proposar fer-la més suau)
  const go3=()=>{if(src&&(src.kind==='routine'||src.kind==='workout')&&!src.ready&&typeof readyAsk==='function'){readyAsk().then(r=>{if(r===false)return;if(r)src=Object.assign({},src,{ready:r});go2b()});return}go2b()};
  const go2b=()=>{if(!(src&&src.gym)&&typeof gymList==='function'&&gymList().length>1){gymPick().then(id=>{if(!id)return;src=Object.assign({},src||{},{gym:id});go()});return}go()};
  const go2=go3;
  if(S.active){menuSheet('Ja tens un entrenament en curs',[{label:'Continua l\'actual',icon:'play',v:'c'},{label:'Descarta\'l i comença el nou',icon:'trash',v:'n',bad:true}]).then(v=>{if(v==='c')openWorkout();else if(v==='n'){const nd=S.active.exercises.reduce((a,x)=>a+x.sets.filter(z=>z.done).length,0);(nd?confirmSheet(window.t('Descartar l\'entrenament?'),`${nd} ${window.t(nd===1?'sèrie feta es perdrà.':'sèries fetes es perdran.')}`,window.t('Descarta'),true):Promise.resolve(true)).then(ok=>{if(ok){S.active=null;DB.del('kv','active');restEnd=0;swRest();go2()}})}});return}
  go2();
}
function openWorkout(){
  const wk=$('#wk');renderWorkout();wk.classList.add('open');
  if(!layers.some(l=>l.kind==='wk'))pushLayer({kind:'wk'});
  startTick();requestWake();renderMini();
}
function minimizeWorkout(fromBack){
  $('#wk').classList.remove('open');
  if(!fromBack){const i=layers.findIndex(l=>l.kind==='wk');if(i>=0)layers.splice(i,1)}
  renderMini();
}
const wkOpen=()=>$('#wk').classList.contains('open');
// ordre real de les sèries: les supersèries s'alternen (A1, B1, A2, B2…)
function setOrder(w){const X=w.exercises,q=[];
  for(let i=0;i<X.length;){let j=i+1;if(X[i].ss!=null)while(j<X.length&&X[j].ss===X[i].ss)j++;
    const n=Math.max(...X.slice(i,j).map(x=>x.sets.length));for(let si=0;si<n;si++)for(let xi=i;xi<j;xi++)if(si<X[xi].sets.length)q.push([xi,si]);i=j}
  return q}
function renderMini(){
  if(typeof hrPill==='function'&&document.getElementById('hrPill')&&!S.active&&!(typeof G!=='undefined'&&G))hrPill();
  if(S.active&&!$('.tsheet')&&!$('.tpill.stk')&&stGet())stResumePill();
  const m=$('#mini');if(!m)return;
  const H=document.documentElement;if(!S.active||wkOpen()){m.classList.add('hide');H.classList.remove('hasmini');return}
  m.classList.remove('hide');H.classList.add('hasmini');H.classList.remove('resting');
  m.innerHTML=`${ic('bolt')}<b class="ell">${esc(S.active.name||'Entrenament')}</b><span data-elapsed></span>${restEnd?`<span class="pill" style="background:rgba(255,255,255,.2);color:#fff" data-restmini></span>`:''}${ic('up')}`;
  tick();
}
function liveCtx(){return {obj:S.active,mode:'live',root:$('#wkbody'),rerender:()=>renderWorkoutBody(),changed:()=>{saveActiveSoon();updateWkSum()}}}
function renderWorkout(){
  const w=S.active;if(!w)return;
  $('#wk').innerHTML=`<div class="wk-top"><button class="ibtn" data-a="wkMin">${ic('min')}</button>
    <div class="t" data-a="wkRename"><b class="ell">${esc(w.name||'Entrenament')}</b><span data-elapsed>0:00</span></div>
    <button class="ibtn hrb" data-a="hrConnect" title="Pulsòmetre" aria-label="${t('Pulsòmetre')}">${HR.on&&HR.bpm?`❤<small>${HR.bpm}</small>`:'❤'}</button>${typeof HF!=='undefined'&&HF.on?`<button class="ibtn" data-a="hfToggle" title="${t('Mans lliures')}" aria-label="${t('Mans lliures')}" style="color:var(--ac)">🎙️</button>`:''}<button class="ibtn" data-a="wkTimer" title="Temporitzador">${ic('timer')}</button>${w.started===false?`<button class="btn pri sm" data-a="wkBegin">${ic('play')} Comença</button>`:`<button class="btn ok sm" data-a="wkFinish">Acaba</button>`}</div>
    <div id="wkbody"></div><div id="rest" class="hide"></div>`;
  renderWorkoutBody();renderRest();tick();if(!$('.tsheet')&&stGet())stResumePill();
}
/* redibuixa només un exercici (marcar sèries ha de ser instantani); si canvia alguna cosa de fora, ho redibuixa tot */
function wkPatch(xi){const w=S.active,ed=$('#wked');const first=w&&w.exercises.reduce((a,x)=>a+x.sets.filter(z=>z.done).length,0)<=1;
  const all=w&&w.exercises.every(x=>x.sets.every(z=>z.done));
  if(!w||!ed||first||all||wkPatch.allDone){wkPatch.allDone=all;renderWorkoutBody();return}
  const tpl=document.createElement('template');tpl.innerHTML=editorHTML(w,'live');
  const nw=tpl.content.querySelector(`.exb[data-xi="${xi}"]`),old=ed.querySelector(`.exb[data-xi="${xi}"]`);
  if(!nw||!old){renderWorkoutBody();return}
  old.replaceWith(nw);nw.querySelectorAll('.exnote').forEach(autoGrow);updateWkSum()}
function renderWorkoutBody(){
  const w=S.active,b=$('#wkbody');if(!w||!b)return;const st=b.scrollTop;
  b.innerHTML=`${w.started===false?`<div class="card row" style="gap:10px;align-items:center;background:rgba(255,200,61,.1);margin-bottom:12px"><span style="font-size:22px">⏸</span><div class="grow"><b>${t('Encara no has començat')}</b><div class="small muted">${t('El temps comença quan toques Comença o marques la primera sèrie.')}</div></div></div>`:''}<div class="wsum" id="wsum"></div>
    ${w.exercises.some(x=>!isCardio(x.exId)&&x.sets.some(z=>!z.done))?`<button class="btn block" data-a="guided" style="margin:0 0 12px">▶ Mode guiat <span class="small muted">· encadena sèries i descansos</span></button>`:''}
    <div id="wkprog" class="wkprog"></div>
    <details class="card wkmus" id="wkmus" ${S.ui.wkMus?'open':''}><summary>${ic('user')} <b>${t('Músculs treballats')}</b></summary><div id="wkmusb"></div></details>
    ${typeof wuCard==='function'?wuCard(w):''}
    ${w.routineNotes?`<div class="card small muted" style="margin:0 0 12px">📝 ${esc(w.routineNotes)}</div>`:''}
    <div id="wked">${editorHTML(w,'live')}</div>
    ${!w.exercises.length?`<div class="empty"><div class="big">🏋️</div>Afegeix el primer exercici per començar</div>`:''}
    <div class="wk-actions"><button class="btn pri block" data-a="wkAddEx">${ic('plus')} Afegeix exercici</button>${typeof tvBtn==='function'?tvBtn():''}
    <button class="btn bad block" data-a="wkDiscard">Descarta l'entrenament</button></div>`;
  b.scrollTop=st;
  const ctx=liveCtx();bindEditor($('#wked'),w,'live',(soft)=>{saveActiveSoon();updateWkSum()});updateWkSum();
}
/* calories fins ara (amb pulsòmetre si n'hi ha) i ninot amb els músculs de les sèries ja fetes */
function wkLiveKcal(){const w=S.active;if(!w||w.started===false)return '–';const c=wkCalories({...w,end:Date.now(),hr:Array.isArray(w.hr)?hrSummary(w.hr):w.hr});return c&&c.kcal?c.kcal:0}
function wkMusDraw(){const d=$('#wkmus'),b=$('#wkmusb'),w=S.active;if(!d||!b||!w)return;
  if(!d._b){d._b=1;d.addEventListener('toggle',()=>{S.ui.wkMus=d.open;wkMusDraw()})}
  if(!d.open)return;const m={};let n=0;
  w.exercises.forEach(x=>{const e=exOf(x.exId);const k=x.sets.filter(s=>s.done&&isWork(s)).length;if(!k||e.cat==='mob')return;n+=k;m[e.muscle]=(m[e.muscle]||0)+k;(e.sec||[]).forEach(z=>m[z]=(m[z]||0)+k*.5)});
  b.innerHTML=n?heatBody(m):`<p class="small muted" style="margin:8px 0 0">${t('Quan marquis sèries, aquí veuràs els músculs que has treballat.')}</p>`}
function updateWkSum(){const w=S.active,el=$('#wsum');if(!w||!el)return;let vol=0,n=0,dist=0;
  w.exercises.forEach(x=>{const t=exOf(x.exId).type;x.sets.forEach(s=>{if(s.done){n++;if(s.type!=='w')vol+=setVol(s,t);if(s.d)dist+=+s.d||0}})});
  const tot=w.exercises.reduce((a,x)=>a+x.sets.length,0);
  // només cardio: durada, distància i pulsacions en comptes de kg i sèries
  const cardio=w.exercises.length&&w.exercises.every(x=>isCardio(x.exId));
  el.innerHTML=cardio?`<div><b data-elapsed></b>Durada</div><div><b>${dist?fDist(dist):'–'}</b>${t('Distància')}</div><div><b data-hrlive>${HR.on&&HR.bpm?HR.bpm:'–'}</b>${t('Pulsacions')}</div>`
    :`<div><b data-elapsed></b>Durada</div><div><b>${fVol(vol)}</b>Volum</div><div><b>${n}/${tot}</b>Sèries</div>`;
  if(bodyOn()&&w.started!==false)el.insertAdjacentHTML('beforeend',`<div><b data-kcal>${wkLiveKcal()}</b>kcal</div>`);
  wkMusDraw();
  // barra de progrés: un tram per exercici, de mida segons les sèries, que s'omple a mesura que les fas
  const pg=$('#wkprog');if(pg){const xs=w.exercises.filter(x=>x.sets.length);const nx=setOrder(w).find(([a,b])=>!w.exercises[a].sets[b].done);const cur=nx?w.exercises[nx[0]]:null;
    pg.innerHTML=xs.length>1?xs.map(x=>{const d=x.sets.filter(z=>z.done).length;return `<i style="flex:${x.sets.length}" class="${x===cur?'cur':''}" title="${esc(exOf(x.exId).name)}"><b style="width:${d/x.sets.length*100}%"></b></i>`}).join(''):''}
  tick()}
async function addExercisesLive(){const ids=await pickExercises(true);if(!ids||!ids.length)return;
  ids.forEach(id=>{S.active.exercises.push({exId:id,notes:'',rest:null,ss:null,sets:defaultSets(id,'live'),_prev:lastSets(id)})});
  renderWorkoutBody();saveActive();setTimeout(()=>{const b=$('#wkbody');b.scrollTo({top:b.scrollHeight,behavior:'smooth'})},80)}

function wkBegin(){const w=S.active;if(!w||w.started!==false)return;const old=w.start;w.start=Date.now();
  // les pulsacions d'abans de començar passen a comptar des del nou inici (abans quedaven desordenades)
  if(w.hr&&w.hr.length){const d=Math.round((w.start-old)/1000);w.hr=w.hr.map(([t,b])=>[t-d,b]).filter(x=>x[0]>=0)}w.started=true;saveActive();renderWorkout();toast('▶ Comença el temps')}
function checkSet(xi,si){
  if(S.active&&S.active.started===false)wkBegin();
  const w=S.active,x=w.exercises[xi],s=x.sets[si],t=xType(x);
  if(s.done){s.done=false;s.pr=null;wkPatch(xi);saveActive();return}
  // omple buits amb la sèrie anterior
  // omple buits: primer amb l'últim entrenament; si no n'hi ha, amb la sèrie anterior d'avui (com fa Hevy)
  const p=(x._prev||[])[si];const q=si>0?x.sets[si-1]:null;
  ['w','r','t','d'].forEach(f=>{if(s[f]!=null||!colsFor(t,'live').some(c=>c[0]===f))return;if(p&&p[f]!=null)s[f]=p[f];else if(q&&q.done&&q[f]!=null&&!(f==='r'&&s.rr))s[f]=q[f]});
  // amb un rang (8-12) i sense dades, comença per la part baixa del rang
  if(s.r==null&&s.rr&&usesR(t))s.r=parseInt(s.rr);
  const need=colsFor(t,'live').filter(c=>c[0]!=='rpe'&&!(c[0]==='w'&&['wbw','abw'].includes(t))&&!(t==='dist'&&c[0]!==( s.d!=null?'d':'t')));
  if(need.some(c=>s[c[0]]==null)){toast('Introdueix '+need.filter(c=>s[c[0]]==null).map(c=>c[1].toLowerCase()).join(' i '));return}
  if(t==='wr'&&s.w==null)s.w=0;
  s.done=true;unlockAudio();
  // rècords
  if(!prCache.has(x.exId))prCache.set(x.exId,{R:records(x.exId,w.start,w.id),first:!exHistory(x.exId).some(h=>h.w.start<w.start)});
  const {R,first}=prCache.get(x.exId);
  // compara també amb les sèries ja fetes avui
  const today={...R};const prs=first?[]:setPRs(s,t,R);
  const beatenToday=x.sets.some((o,j)=>j!==si&&o.done&&o.pr&&o.pr.length&&betterOrEq(o,s,t));
  s.pr=prs.length&&!beatenToday?prs:null;
  if(s.pr){x.sets.forEach((o,j)=>{if(j!==si&&o.pr&&betterOrEq(s,o,t))o.pr=null});
    navigator.vibrate&&S.settings.vibrate&&navigator.vibrate([40,40,80]);toast(`🏆 Nou rècord · ${esc(exOf(x.exId).name)}<br><small>${fmtSet(s,t)} · ${s.pr.join(', ')}</small>`,'pr');confetti()}
  else if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate(25);
  // descans (en supersèries, només després de l'últim exercici del grup)
  const nx=w.exercises[xi+1];const inSSnotLast=x.ss!=null&&nx&&nx.ss===x.ss;
  restNotifClear();if(restEnd)ACT.restSkip(); // marcar una sèrie vol dir que el descans anterior ja s'ha acabat
  const rest=restFor(x);if(rest>0&&!inSSnotLast){const nx2=setOrder(w).find(([a,b])=>!w.exercises[a].sets[b].done);startRest(rest,exOf((nx2?w.exercises[nx2[0]]:x).exId).name);restXi=x} // el nom és el de la sèrie següent (en una supersèrie, el primer exercici)
  wkPatch(xi);saveActive();
  const b=$(`#wked .exb[data-xi="${xi}"] tr[data-si="${si}"] .chk`);if(b)b.classList.add('pop');
  wkScrollNext();
}
// després de marcar una sèrie, baixa la pantalla fins a la següent si queda tapada o massa avall
function wkScrollNext(){const w=S.active,sc=$('#wkbody');if(!w||!sc)return;const nx=setOrder(w).find(([a,c])=>!w.exercises[a].sets[c].done);if(!nx)return;
  const row=$(`#wked .exb[data-xi="${nx[0]}"] tr[data-si="${nx[1]}"]`);if(!row)return;
  requestAnimationFrame(()=>{const r=row.getBoundingClientRect(),B=sc.getBoundingClientRect();const rest=$('#rest');const cover=rest&&!rest.classList.contains('hide')?rest.getBoundingClientRect().height+20:0;
    const limit=B.bottom-cover-20;const mid=B.top+(B.height-cover)*0.45;if(r.bottom>limit||r.top<B.top||r.top>mid)sc.scrollBy({top:r.top-(B.top+(B.height-cover)*0.4),behavior:'smooth'})})}
function betterOrEq(a,b,t){if(['wr','wbw'].includes(t))return e1rm(a.w,a.r)>=e1rm(b.w,b.r)&&(a.w||0)>=(b.w||0)?true:e1rm(a.w,a.r)>=e1rm(b.w,b.r);if(usesR(t))return (a.r||0)>=(b.r||0);if(t==='dur')return (a.t||0)>=(b.t||0);return (a.d||0)>=(b.d||0)}

/* temporitzadors */
function startTick(){clearInterval(tickT);tickT=setInterval(tick,1000);tick()}
function tick(){
  if(!S.active){clearInterval(tickT);return}
  const e=S.active.started===false?'Sense començar':fDur((Date.now()-S.active.start)/1000);$$('[data-elapsed]').forEach(el=>el.textContent=e);
  if(Date.now()-(tick._k||0)>15000){tick._k=Date.now();const k=$('[data-kcal]');if(k)k.textContent=wkLiveKcal()}
  if(restEnd){const left=Math.ceil((restEnd-Date.now())/1000);
    if(left<=0){restDone();return}
    $$('[data-restmini]').forEach(el=>el.textContent='⏱ '+fDur(left));
    const tm=$('#rest .tm b');if(tm){tm.textContent=fDur(left);$('#rest .prog').style.width=(100-left/restTotal*100)+'%'}
    if(left<=3&&left>0&&S.settings.sound&&!document.hidden)beep(660,.08);
  }
}
let restEnd=0,restTotal=0,restName='',restXi=null;
let restQ='';
function startRest(sec,name){restNotifClear();restQ=typeof restQuote==='function'?restQuote():'';restTotal=sec;restEnd=Date.now()+sec*1000;restName=name||'';renderRest();scheduleRestNotif();tick()}
function renderRest(){const r=$('#rest');const H=document.documentElement;if(!r){H.classList.remove('resting');return}if(!restEnd){r.classList.add('hide');H.classList.remove('resting');H.style.removeProperty('--resth');return}
  r.classList.remove('hide');r.innerHTML=`<div class="prog" style="width:0"></div><div class="tm"><b>${fDur(Math.max(0,Math.ceil((restEnd-Date.now())/1000)))}</b><small>${t('Descans')}${restName?' · '+t('Següent')+': '+esc(restName):''}</small></div>
  <button class="btn sm" data-a="restAdj" data-d="-15">−15</button><button class="btn sm" data-a="restAdj" data-d="15">+15</button><button class="btn sm pri" data-a="restSkip">Salta</button>${!S.settings.notify&&'Notification' in window&&Notification.permission!=='denied'?`<button class="ibtn" data-a="enableNotif" title="Avisa'm amb el mòbil bloquejat">🔔</button>`:''}${restQ?`<div class="restq" data-notr>${esc(restQ)}</div>`:''}`;H.classList.add('resting');requestAnimationFrame(()=>H.style.setProperty('--resth',r.offsetHeight+'px'))}
function restDone(){const wasHidden=document.hidden;restEnd=0;clearTimeout(restClrT);restClrT=setTimeout(restNotifClear,15000);restKeep();clearTimeout(restT);renderRest();renderMini();if(!wasHidden)swRest();
  if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate([300,120,300]);
  if(S.settings.sound){beep(880,.18);setTimeout(()=>beep(1175,.25),220)}
  if(document.hidden&&S.settings.notify&&!IS_APK&&!(navigator.serviceWorker&&navigator.serviceWorker.controller))notify('Descans acabat ⏱',t('Torna-hi! Següent sèrie de')+' '+(restName||t('l\'exercici')));
  toast('⏱ Descans acabat · som-hi!')}
function restKeep(){if(!S.active)return;if(restEnd)S.active.rest_={e:restEnd,t:restTotal,n:restName};else delete S.active.rest_;saveActiveSoon()}
/* treu l'avís de «Descans acabat» quan ja no cal (comences la sèrie, saltes el descans o passa una estona) */
let restClrT=0;
function restNotifClear(){clearTimeout(restClrT);
  if(IS_APK){const L=window.Capacitor&&window.Capacitor.Plugins.LocalNotifications;if(L&&L.removeDeliveredNotifications)L.removeDeliveredNotifications({notifications:[{id:1090},{id:1091}]}).catch(()=>{});return}
  try{navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.getNotifications({tag:'rest'})).then(a=>(a||[]).forEach(n=>n.close())).catch(()=>{});
    navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.getNotifications({tag:'ferro-timer'})).then(a=>(a||[]).forEach(n=>n.close())).catch(()=>{})}catch(e){}}
function scheduleRestNotif(){restKeep();clearTimeout(restT);restT=setTimeout(()=>{if(restEnd&&Date.now()>=restEnd-300)tick()},restEnd-Date.now()+50);swRest()}
// Amb la pantalla apagada Chrome congela la pàgina: el service worker s'encarrega de l'avís (descansos de fins a 5 min)
function swRest(){if(IS_APK){if(typeof ntApkRest==='function')ntApkRest(restEnd&&S.settings.notify?restEnd:0,t('Descans acabat ⏱'),t('Torna-hi! Següent sèrie de')+' '+(restName||t('l\'exercici')));return}try{const sw=navigator.serviceWorker&&navigator.serviceWorker.controller;if(!sw)return;
  if(restEnd&&S.settings.notify&&'Notification' in window&&Notification.permission==='granted')sw.postMessage({t:'rest',at:restEnd,title:t('Descans acabat ⏱'),body:t('Torna-hi! Següent sèrie de')+' '+(restName||t('l\'exercici')),vib:!!S.settings.vibrate});
  else sw.postMessage({t:'restCancel'})}catch(e){}}
function showNotif(){if(!S.settings.notify||!('Notification' in window)||Notification.permission!=='granted')return;
  navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification(t('Descans acabat ⏱'),{body:t('Torna-hi! Següent sèrie de')+' '+(restName||t('l\'exercici')),tag:'rest',renotify:true,vibrate:[300,120,300],icon:'icon2-192.png',badge:'badge.png'})).catch(()=>{})}
function unlockAudio(){try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume()}catch(e){}}
function beep(f,d){try{if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.95,audioCtx.currentTime+.01);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+d);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d+.02)}catch(e){}}
async function requestWake(){if(!S.settings.wake||!('wakeLock' in navigator)||!S.active)return;try{if(!wakeLock||wakeLock.released)wakeLock=await navigator.wakeLock.request('screen')}catch(e){}}
function releaseWake(){try{wakeLock&&wakeLock.release()}catch(e){}wakeLock=null}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.active){requestWake();tick()}});

/* ===== temporitzadors amb avisos ===== */
// phases: [{label,secs,kind:'lead'|'work'|'rest'}]; up=true → cronòmetre
function runTimer({title='Temporitzador',phases=[],up=false,sub='',st=null,onState=null}){
  return new Promise(res=>{unlockAudio();
    let pi=0,phStart=Date.now(),paused=false,pauseAt=0,iv=null,to=null,finished=false,lastBeep=-1,explicit=false;
    if(st){pi=st.pi||0;phStart=st.phStart;paused=!!st.paused;pauseAt=st.pauseAt||0;if(st.phases)phases=st.phases}
    const save=()=>{if(onState&&!finished)onState({pi,phStart,paused,pauseAt,phases,up,title,sub})};
    const total=()=>phases[pi]?phases[pi].secs:0;
    const elapsed=()=>((paused?pauseAt:Date.now())-phStart)/1000;
    const C=2*Math.PI*96;
    const L=openSheet({cls:'tsheet',head:`<div class="sh-head"><h2>${esc(title)}</h2><button class="ibtn" id="tmin" aria-label="${t('Amaga')}">${ic('min')}</button><button class="ibtn" data-close>${ic('x')}</button></div>`,
      body:`<div class="center"><div class="small muted" id="tsub">${esc(sub)}</div>
      <div class="tring"><svg width="220" height="220" viewBox="0 0 220 220"><circle cx="110" cy="110" r="96" stroke="var(--card2)" stroke-width="12" fill="none"/><circle id="tarc" cx="110" cy="110" r="96" stroke="var(--ac)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0" transform="rotate(-90 110 110)"/></svg>
      <div class="tin"><b id="tnum">0:00</b><span id="tph"></span></div></div>
      <div class="row" style="justify-content:center;gap:8px;margin:6px 0 16px">${up?'':'<button class="btn sm" data-d="-10">−10 s</button><button class="btn sm" data-d="10">+10 s</button>'}</div>
      <div class="row"><button class="btn grow" id="tpause">Pausa</button><button class="btn ${up?'pri':'ok'} grow" id="tstop">${up?'Atura i desa':'Fet'}</button></div></div>`,
      onClose:()=>{pill&&pill.remove();clearInterval(iv);clearTimeout(to);if(!finished){finished=true;
        // amb el botó enrere d'Android (o si l'app es tanca) el temps continua: es pot recuperar
        if(onState&&!explicit){res({kept:true});return}res(up?Math.round(elapsed()):null)}}});
    L.sheet.querySelector('[data-close]').addEventListener('click',()=>{explicit=true},true);
    const B=L.body,num=B.querySelector('#tnum'),ph=B.querySelector('#tph'),arc=B.querySelector('#tarc');
    // amaga el full en una píndola que continua comptant (per mirar l'entrenament mentre corre el temps)
    let pill=null;
    const restore=()=>{if(!pill)return;pill.remove();pill=null;L.el.classList.remove('tmini');pushLayer(L)};
    L.sheet.querySelector('#tmin').onclick=()=>{const i=layers.indexOf(L);if(i>=0)layers.splice(i,1);L.el.classList.add('tmini');
      pill=document.createElement('button');pill.className='tpill';pill.setAttribute('aria-label',t('Mostra el temporitzador'));pill.onclick=restore;document.body.appendChild(pill);draw()};
    const schedule=()=>{clearTimeout(to);if(up||paused||!phases[pi])return;to=setTimeout(draw,Math.max(0,(total()-elapsed())*1000)+30)};
    const alertEnd=(last)=>{if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate(last?[400,150,400,150,400]:[250]);
      if(S.settings.sound){beep(last?880:740,.2);setTimeout(()=>beep(last?1175:988,.3),230)}
      if(document.hidden&&S.settings.notify)notify(last?'⏱ Temps!':`⏱ ${phases[pi+1]?phases[pi+1].label:''}`,last?`${title}: ${t('acabat')}`:`${title}`)};
    function draw(){
      if(pill)setTimeout(()=>{if(pill)pill.innerHTML=`${ic('timer')}<b>${esc(num.textContent)}</b><span>${esc(title)}</span>`},0);
      if(up){const e=elapsed();num.textContent=fDur(Math.floor(e));arc.style.strokeDashoffset=C*(1-(e%60)/60);ph.textContent=paused?'En pausa':'Cronòmetre';return}
      let e=elapsed();
      while(phases[pi]&&e>=total()){const last=pi===phases.length-1;if(phases[pi].kind!=='lead'||last)alertEnd(last);else{beep(1046,.25);navigator.vibrate&&S.settings.vibrate&&navigator.vibrate(150)}
        if(last){finished=true;clearInterval(iv);num.textContent='0:00';arc.style.strokeDashoffset=C;ph.textContent='Fet!';
          setTimeout(()=>{if(pill)restore();closeSheet(L)},900);res(phases.filter(p=>p.kind!=='lead').reduce((a,p)=>a+p.secs,0));return}
        phStart+=total()*1000;pi++;e=elapsed();lastBeep=-1;schedule();save()}
      const P=phases[pi];const left=Math.max(0,Math.ceil(total()-e));
      num.textContent=P.kind==='lead'?left:fDur(left);
      ph.textContent=(paused?'En pausa · ':'')+P.label;
      arc.style.stroke=P.kind==='rest'?'var(--ok)':P.kind==='lead'?'var(--warm)':'var(--ac)';
      arc.style.strokeDashoffset=C*(1-(e/total()));
      if(!paused&&left<=3&&left>0&&left!==lastBeep&&!document.hidden){lastBeep=left;if(S.settings.sound)beep(660,.08)}
    }
    B.querySelector('#tpause').onclick=e=>{if(paused){phStart+=Date.now()-pauseAt;paused=false;e.target.textContent='Pausa'}else{pauseAt=Date.now();paused=true;e.target.textContent='Continua'}schedule();draw();save()};
    B.querySelector('#tstop').onclick=()=>{finished=true;const v=up?Math.round(elapsed()):phases.filter((p,i)=>i<pi&&p.kind!=='lead').reduce((a,p)=>a+p.secs,0)+(phases[pi]&&phases[pi].kind!=='lead'?Math.round(Math.min(elapsed(),total())):0);closeSheet(L);res(v)};
    B.onclick=e=>{const d=e.target.closest('[data-d]');if(!d||up)return;const k=+d.dataset.d;phases[pi].secs=Math.max(1,total()+k);schedule();draw();save()};
    iv=setInterval(draw,200);draw();schedule();save();
  });
}
function notify(title,body){
  // a l'APK no hi ha Notification: avís local d'Android
  if(IS_APK){const L=window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;if(!L)return;
    (async()=>{try{try{await L.createChannel({id:'ferro-rest',name:t('Descans'),importance:5,vibration:true})}catch(e){}
      await L.schedule({notifications:[{id:1091,channelId:'ferro-rest',title:t(title),body:t(body),schedule:{at:new Date(Date.now()+300),allowWhileIdle:true}}]})}catch(e){}})();return}
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification(t(title),{body:t(body),tag:'ferro-timer',renotify:true,vibrate:[300,120,300],icon:'icon2-192.png',badge:'badge.png'})).catch(()=>{})}
/* temporitzador de sèrie (planxes, cadireta…): compte enrere amb 3-2-1 o cronòmetre */
const STIMER='ferro-stimer';
function stGet(){try{const o=JSON.parse(localStorage.getItem(STIMER)||'null');return o&&S.active&&o.wid===S.active.id&&Date.now()-o.phStart<3*3600e3?o:null}catch(e){return null}}
function stClear(){localStorage.removeItem(STIMER);$$('.tpill.stk').forEach(e=>e.remove());if(IS_APK){const L=window.Capacitor.Plugins.LocalNotifications;L&&L.cancel({notifications:[{id:1093}]}).catch(()=>{})}}
// avís a l'APK quan acaba el compte enrere encara que l'app estigui en segon pla
function stAlarm(o){if(!IS_APK||o.up||o.paused)return;const L=window.Capacitor.Plugins.LocalNotifications;if(!L)return;
  let end=o.phStart;o.phases.forEach((p,i)=>{if(i>=o.pi)end+=p.secs*1000;else{}});
  (async()=>{try{try{await L.createChannel({id:'ferro-rest',name:t('Descans'),importance:5,vibration:true})}catch(e){}
    await L.cancel({notifications:[{id:1093}]}).catch(()=>{});if(end>Date.now()+1500)await L.schedule({notifications:[{id:1093,channelId:'ferro-rest',title:'⏱ '+t('Temps!'),body:o.title,schedule:{at:new Date(end),allowWhileIdle:true}}]})}catch(e){}})()}
// si el temporitzador d'una sèrie s'ha quedat en marxa (enrere, app tancada), una píndola el torna a obrir
function stResumePill(){const o=stGet();$$('.tpill.stk').forEach(e=>e.remove());if(!o)return;
  const p=document.createElement('button');p.className='tpill stk';p.innerHTML=`${ic('timer')}<b>${esc(t('Continua'))}</b><span>${esc(o.title)}</span>`;
  p.onclick=()=>{p.remove();setTimer(o.xi,o.si,o)};document.body.appendChild(p)}
async function setTimer(xi,si,resume){
  const x=S.active.exercises[xi],s=x.sets[si],e=exOf(x.exId);const p=(x._prev||[])[si];
  // amb distància (bici, cinta, rem…) sempre cronòmetre; amb només temps, compte enrere si hi ha objectiu
  const target=['dist','wd','wt'].includes(e.type)?null:(s.t||(p&&p.t)||null);
  const wid=S.active.id;const onState=o=>{const v={...o,xi,si,wid};localStorage.setItem(STIMER,JSON.stringify(v));stAlarm(v)};
  const st=resume&&resume.phStart?resume:null;
  const v=(st?!st.up:target)?await runTimer({title:e.name,sub:`Sèrie ${setLabel(x.sets,si)} · ${fDur(target||0)}`,phases:[{label:'Prepara\'t',secs:3,kind:'lead'},{label:'Aguanta!',secs:target||30,kind:'work'}],st,onState})
                :await runTimer({title:e.name,sub:`Sèrie ${setLabel(x.sets,si)}`,up:true,st,onState});
  if(v&&v.kept){stResumePill();return}
  stClear();
  if(!S.active||S.active.id!==wid)return;
  if(v){s.t=v;
    // caminar, cinta, bici…: el cronòmetre només sap el temps, així que es pregunta la distància (es pot ometre)
    if(xType(x)==='dist'&&s.d==null){const pd=p&&p.d?String(p.d/1000).replace('.',DEC):'';
      const km=await promptSheet(window.t('Quina distància has fet? (km)'),'',pd||'2,5',window.t('Desa'));const n=km!=null&&km!==''?num(String(km).replace(',','.')):null;if(n>0&&n<1000)s.d=Math.round(n*1000)}
    if(!s.done)checkSet(xi,si);else{renderWorkoutBody();saveActive()}}
}
/* eina de temporitzador: compte enrere, cronòmetre i intervals (Tabata/EMOM) */
function timerTool(){
  const st=S.settings.timer||(S.settings.timer={mode:'down',secs:60,work:20,rest:10,rounds:8});
  const L=openSheet({title:'Temporitzadors',body:`<div class="seg" id="tmode">${[['down','Compte enrere'],['up','Cronòmetre'],['int','Intervals']].map(([k,l])=>`<button data-m="${k}" class="${st.mode===k?'on':''}">${l}</button>`).join('')}</div><div id="tcfg" style="margin-top:16px"></div>`});
  const B=L.body,cfg=B.querySelector('#tcfg');
  const stepper=(k,l,step,min,fmt)=>`<div class="li"><span class="grow"><b>${l}</b></span><button class="ibtn" data-st="${k}" data-v="${-step}">${ic('minus')}</button><b style="min-width:62px;text-align:center;font-size:18px" id="v_${k}">${fmt(st[k])}</b><button class="ibtn" data-st="${k}" data-v="${step}">${ic('plus')}</button></div>`;
  const draw=()=>{
    if(st.mode==='down')cfg.innerHTML=`<div class="chips" style="flex-wrap:wrap;justify-content:center">${[15,30,45,60,90,120,180,300].map(s=>`<button class="chip ${st.secs===s?'on':''}" data-s="${s}">${fDur(s)}</button>`).join('')}</div><div class="list">${stepper('secs','Durada',5,5,fDur)}</div><button class="btn pri block" id="tgo" style="margin-top:12px">${ic('play')} Comença</button>`;
    else if(st.mode==='up')cfg.innerHTML=`<p class="muted center">Cronòmetre lliure, per mesurar qualsevol cosa.</p><button class="btn pri block" id="tgo">${ic('play')} Comença</button>`;
    else cfg.innerHTML=`<div class="chips" style="justify-content:center"><button class="chip" data-pre="tabata">Tabata 20/10 ×8</button><button class="chip" data-pre="emom">EMOM 1 min ×10</button><button class="chip" data-pre="3010">30/30 ×10</button></div>
      <div class="list">${stepper('work','Treball',5,5,fDur)}${stepper('rest','Descans',5,0,fDur)}${stepper('rounds','Rondes',1,1,v=>v)}</div>
      <p class="small muted center">Total: ${fDur(st.rounds*st.work+(st.rounds-1)*st.rest)} · avís a cada canvi</p><button class="btn pri block" id="tgo">${ic('play')} Comença</button>`;
    const g=cfg.querySelector('#tgo');g.onclick=async()=>{saveSettings();
      if(st.mode==='up')await runTimer({title:'Cronòmetre',up:true});
      else if(st.mode==='down')await runTimer({title:'Compte enrere',phases:[{label:'Prepara\'t',secs:3,kind:'lead'},{label:'Compte enrere',secs:st.secs,kind:'work'}]});
      else{const ph=[{label:'Prepara\'t',secs:5,kind:'lead'}];for(let i=1;i<=st.rounds;i++){ph.push({label:`Treball · ronda ${i}/${st.rounds}`,secs:st.work,kind:'work'});if(i<st.rounds&&st.rest)ph.push({label:`Descans · ronda ${i}/${st.rounds}`,secs:st.rest,kind:'rest'})}
        await runTimer({title:'Intervals',phases:ph})}}};
  B.onclick=e=>{const m=e.target.closest('[data-m]');if(m){st.mode=m.dataset.m;$$('#tmode button',B).forEach(z=>z.classList.toggle('on',z===m));draw();return}
    const s=e.target.closest('[data-s]');if(s){st.secs=+s.dataset.s;draw();return}
    const t=e.target.closest('[data-st]');if(t){const k=t.dataset.st;st[k]=Math.max(k==='rest'?0:k==='rounds'?1:5,st[k]+ +t.dataset.v);draw();return}
    const p=e.target.closest('[data-pre]');if(p){Object.assign(st,{tabata:{work:20,rest:10,rounds:8},emom:{work:60,rest:0,rounds:10},'3010':{work:30,rest:30,rounds:10}}[p.dataset.pre]);draw()}};
  draw();
  if(!S.settings.notify&&'Notification' in window&&Notification.permission==='default')B.insertAdjacentHTML('beforeend',`<button class="btn ghost block" id="tnot" style="margin-top:8px">Activa els avisos amb el mòbil bloquejat</button>`),B.querySelector('#tnot').onclick=async e=>{const p=await Notification.requestPermission();if(p==='granted'){S.settings.notify=true;saveSettings();e.target.remove();toast('Avisos activats ✓')}};
}

/* acabar */
async function finishWorkout(){
  const w=S.active;const und=[];let doneN=0;
  w.exercises.forEach(x=>x.sets.forEach(s=>s.done?doneN++:und.push(s)));
  if(!doneN){const v=await menuSheet('No has completat cap sèrie',[{label:'Marca-les totes com a fetes',icon:'check',v:'all'},{label:'Descarta l\'entrenament',icon:'trash',v:'disc',bad:true}]);
    if(v==='disc'){discardWorkout(true);return}if(v!=='all')return}
  else if(und.length){const v=await menuSheet(`Tens ${und.length} ${und.length===1?'sèrie':'sèries'} sense marcar`,[{label:'Descarta les sèries no fetes',icon:'trash',v:'drop'},{label:'Marca-les com a fetes',icon:'check',v:'all'}]);if(!v)return;if(v==='drop')und.forEach(s=>s._drop=true)}
  w.exercises.forEach(x=>{x.sets.forEach((s,si)=>{if(!s.done&&!s._drop){const p=(x._prev||[])[si];['w','r','t','d'].forEach(f=>{if(s[f]==null&&p&&p[f]!=null)s[f]=p[f]});if(s.r==null&&s.rr)s.r=parseInt(s.rr);s.done=true}})});
  const out={id:w.id,name:w.name||window.t('Entrenament'),start:w.start,end:Date.now(),routineId:w.routineId,notes:w.notes||'',
    exercises:w.exercises.map(x=>({exId:x.exId,notes:x.notes||'',...(x.voice&&x.voice.length?{voice:x.voice}:{}),rest:x.rest??null,ss:x.ss??null,timer:x.timer||null,tmode:x.tmode||null,tempo:x.tempo||null,uni:!!x.uni,...(x.wu?{wu:1}:{}),sets:x.sets.filter(s=>s.done&&!s._drop).map(s=>{const o={type:s.type||'n'};['w','r','t','d','rpe','note'].forEach(f=>{if(s[f]!=null)o[f]=s[f]});return o})})).filter(x=>x.sets.length)};
  if(w.hr&&w.hr.length)out.hr=hrSummary(w.hr);
  if(w.gym)out.gym=w.gym; // el gimnàs triat en començar (abans es perdia en desar)
  S.workouts.unshift(out);S.workouts.sort((a,b)=>b.start-a.start);invalidate();_prCache.delete(out.id);await DB.put('workouts',out);
  if(typeof stravaAfterSave==='function')stravaAfterSave(out);
  S.active=null;await DB.del('kv','active');restEnd=0;renderRest();swRest();clearInterval(tickT);releaseWake();
  minimizeWorkout();render();summarySheet(out);socialAfterSave(out);if(typeof badgesAfterSave==='function')badgesAfterSave();if(typeof remindSync==='function')remindSync();
}
/* comparar-te amb tu mateix: el progrés més gran respecte de fa un mes (abans que amb ningú altre) */
function selfCompare(w){let best=null;
  for(const x of w.exercises){const e=exOf(x.exId),t=xType(x);if(!['wr','wbw'].includes(t))continue;
    const top=s=>s.filter(isWork).filter(s=>s.w&&s.r&&s.r<=15).reduce((a,s)=>{const v=e1x(s.w,s.r,t);return !a||v>a.v?{v,s}:a},null);const now=top(x.sets);if(!now)continue;
    const old=S.workouts.filter(o=>o.id!==w.id&&o.start<w.start-24*DAY&&o.start>w.start-50*DAY).flatMap(o=>o.exercises.filter(y=>y.exId===x.exId).map(y=>top(y.sets))).filter(Boolean).sort((a,b)=>b.v-a.v)[0];
    if(old&&now.v>old.v*1.01&&(!best||now.v/old.v>best.r))best={r:now.v/old.v,e,o:old.s,n:now.s,t}}
  return best?`<div class="card" style="background:rgba(74,222,128,.08)"><b>📈 ${t('Tu contra tu')}</b><div class="small" style="margin-top:4px">${esc(best.e.name)}: ${t('fa un mes')} ${fmtSet({...best.o,rpe:null},best.t)} → ${t('avui')} <b>${fmtSet({...best.n,rpe:null},best.t)}</b> (+${Math.round((best.r-1)*100)} %)</div></div>`:''}
/* comparació amb l'última vegada que vas fer la mateixa rutina (o un entrenament amb el mateix nom) */
function lastSameCompare(w){const prev=S.workouts.find(o=>o.id!==w.id&&!o.gps&&o.exercises.length&&o.start<w.start&&(w.routineId?o.routineId===w.routineId:o.name===w.name));if(!prev)return'';
  const a=wkStats(w),b=wkStats(prev);const d=(x,y,f)=>{if(!y)return'';const p=Math.round((x-y)/y*100);return `<span style="color:${p>0?'var(--ok)':p<0?'var(--tx3)':'var(--tx2)'}">${p>0?'▲':p<0?'▼':'='}${p?Math.abs(p)+'%':''}</span>`};
  return `<div class="card small"><b>${t('Respecte de l\'última vegada')}</b> <span class="muted">(${relDay(prev.start)})</span>
    <div class="row" style="gap:14px;margin-top:6px;flex-wrap:wrap"><span>${t('Durada')} ${fDurLong(a.dur)} ${d(a.dur,b.dur)}</span>${a.vol||b.vol?`<span>${t('Volum')} ${fVol(a.vol)} ${d(a.vol,b.vol)}</span>`:''}<span>${t('Sèries')} ${a.sets} ${d(a.sets,b.sets)}</span></div>${exCompare(w,prev)}</div>`}
/* exercici per exercici: la millor sèrie d'avui contra la de l'última vegada (pes o repeticions) */
function exCompare(w,prev){const best=x=>{let b=null;(x.sets||[]).forEach(s=>{if(!isWork(s)||s.done===false)return;const w0=+s.w||0,r=+s.r||0;if(!r&&!w0)return;const e=w0?e1rm(w0,r||1):r;if(!b||e>b.e)b={e,w:w0,r}});return b};
  const up=[],down=[];
  // el mateix exercici en dos blocs (p. ex. sèries soles i després en supersèrie) surt una sola vegada, amb la millor sèrie
  const all=(o,id)=>({sets:o.exercises.filter(z=>z.exId===id&&!z.wu).flatMap(z=>z.sets||[])});const seen=new Set();
  w.exercises.forEach(x=>{if(isCardio(x.exId)||x.wu||seen.has(x.exId))return;seen.add(x.exId);if(!prev.exercises.some(z=>z.exId===x.exId))return;const A=best(all(w,x.exId)),B=best(all(prev,x.exId));if(!A||!B)return;
    const nm=esc(exOf(x.exId).name);let txt='';
    if(A.w&&B.w&&A.w!==B.w)txt=`${fW(B.w)} → <b>${fW(A.w)}</b>`;else if(A.r!==B.r)txt=`${B.r} → <b>${A.r}</b> ${t('reps')}${A.w?' · '+fW(A.w):''}`;
    if(!txt)return;(A.e>B.e*1.001?up:A.e<B.e*.999?down:[]).push(`<div class="row" style="gap:6px;margin-top:4px"><span style="color:${A.e>B.e?'var(--ok)':'var(--tx3)'}">${A.e>B.e?'▲':'▼'}</span><span class="grow ell">${nm}</span><span>${txt}</span></div>`)});
  if(!up.length&&!down.length)return '';
  return `<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:6px">${up.length?`<div class="small"><b style="color:var(--ok)">${up.length} ${up.length===1?t('exercici millorat'):t('exercicis millorats')}</b></div>${up.slice(0,6).join('')}`:`<div class="small muted">${t('Avui no has superat cap exercici. Passa: el progrés no és cada dia.')}</div>`}${down.slice(0,3).join('')}</div>`}
function summarySheet(w){
  const st=wkStats(w);const prs=workoutPRs(w);const n=S.workouts.length;
  const r=w.routineId&&S.routines.find(x=>x.id===w.routineId);
  const XS=typeof xpSummary==='function'?xpSummary(w):{up:false,html:''};
  const L=openSheet({body:`<div class="center" style="padding:10px 0 6px"><div style="font-size:52px">${prs.length?'🏆':'💪'}</div><h1>Entrenament completat!</h1><p class="muted" style="margin:6px 0 16px">És el teu entrenament número <b>${n}</b></p></div>
    <div class="field"><input class="inp" id="sname" value="${esc(w.name)}"></div>
    <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fDurLong(st.dur)}</b><span>Durada</span></div><div class="stat"><b>${fVol(st.vol)}</b><span>Volum</span></div><div class="stat"><b>${st.sets}</b><span>Sèries</span></div></div>
    ${prs.length?`<div class="card" style="background:rgba(255,200,61,.1)"><b style="color:var(--gold)">${prs.length} ${prs.length===1?'rècord nou':'rècords nous'}</b>${prs.map(p=>`<div class="small" style="margin-top:4px">${esc(exOf(p.exId).name)}: ${p.txt}</div>`).join('')}</div>`:''}
    ${lastSameCompare(w)}
    ${(()=>{const more=XS.html+(S.settings.why&&typeof WHY!=='undefined'&&WHY.find(x=>x[0]===S.settings.why)?`<p class="small muted center" style="margin:0 0 10px">${t('Un pas més')}: ${t(WHY.find(x=>x[0]===S.settings.why)[1]).toLowerCase()} ✓</p>`:'')+selfCompare(w)+kcalLine(w);
      // pantalla final curta (Arnau, 23/12): l'XP, la missió i la resta, plegats
      return more.trim()?`<details class="card" style="margin-bottom:12px"${XS.up?' open':''}><summary class="small" style="cursor:pointer"><b>${t('Veure\'n més')}</b> <span class="muted">(${t('XP, missió, calories')})</span></summary><div style="margin-top:10px">${more}</div></details>`:''})()}
    <div class="field"><label>${t('Com ha anat?')}</label><div class="seg" id="smood">${['😫','😕','😐','🙂','🤩'].map((e,i)=>`<button data-m="${i+1}" class="${w.mood===i+1?'on':''}" aria-label="${i+1}/5">${e}</button>`).join('')}</div></div>
    <details class="card" style="margin-bottom:12px"><summary class="small" style="cursor:pointer"><b>${t('Notes i molèsties')}</b> <span class="muted">(${t('opcional')})</span></summary>
    <div class="field" style="margin-top:10px"><textarea class="inp" id="snotes" placeholder="Com t'has sentit? (opcional)">${esc(w.notes)}</textarea></div>
    ${painField(w)}</details>
    ${typeof FB!=='undefined'&&FB.profile&&FB.profile.share?`<label class="row" style="gap:10px;margin:0 0 12px"><input type="checkbox" id="spriv" ${w.priv?'checked':''}><span class="small">${t('No el comparteixis amb els amics')}</span></label>`:''}
    <div class="col">${r?`<button class="btn block" id="supd">${ic('replay')} Actualitza la rutina amb aquests valors</button>`:`<button class="btn block" id="ssave">${ic('list')} Desa com a rutina</button>`}
    <button class="btn block" id="sshare">${ic('share')} Comparteix (imatges per a xarxes)</button>
    <button class="btn block" data-a="strava" data-id="${w.id}">${w.strava?'Veure a Strava':'Penja a Strava'}</button>
    <button class="btn pri block" data-close>Fet</button></div>`,
    onClose:async()=>{const nm=L.body.querySelector('#sname').value.trim()||w.name;const no=L.body.querySelector('#snotes').value;const pc=readPain(L.body,w);
      const mo=+((L.body.querySelector('#smood .on')||{}).dataset||{}).m||null;const pvE=L.body.querySelector('#spriv');const pv=pvE?pvE.checked:!!w.priv;const soc=pv!==!!w.priv||nm!==w.name;
      if(pc||nm!==w.name||no!==w.notes||mo!==(w.mood||null)||pv!==!!w.priv){w.name=nm;w.notes=no;w.mood=mo;w.priv=pv;await DB.put('workouts',w);render();if(soc&&typeof socialAfterSave==='function')socialAfterSave(w)}if(pc&&w.pain&&w.pain.lvl>=6)setTimeout(()=>painAdvice(w.pain),350)}});
  bindPain(L.body,w);
  L.body.querySelectorAll('#smood button').forEach(b=>b.onclick=()=>{const on=b.classList.contains('on');L.body.querySelectorAll('#smood button').forEach(x=>x.classList.remove('on'));if(!on)b.classList.add('on')});
  if(prs.length||XS.up)setTimeout(confetti,350);
  const u=L.body.querySelector('#supd');if(u)u.onclick=async()=>{
    // actualitza els valors però conserva els rangs de repeticions i els exercicis que avui t'has saltat
    const upd=x=>{const old=r.exercises.find(y=>y.exId===x.exId)||{};return {exId:x.exId,notes:old.notes||x.notes||'',rest:x.rest,ss:x.ss,timer:x.timer||null,tmode:x.tmode||null,tempo:x.tempo||null,uni:!!x.uni,
      sets:x.sets.map((s,i)=>{const os=(old.sets||[])[i]||{};return os.r2?{type:s.type,w:s.w??null,r:os.r,r2:os.r2,t:s.t??null,d:s.d??null}:{type:s.type,w:s.w??null,r:s.r??null,t:s.t??null,d:s.d??null}})}};
    const done=new Set(w.exercises.map(x=>x.exId));
    r.exercises=[...r.exercises.map(y=>done.has(y.exId)?upd(w.exercises.find(x=>x.exId===y.exId)):y),...w.exercises.filter(x=>!r.exercises.some(y=>y.exId===x.exId)).map(upd)];
    await DB.put('routines',r);u.disabled=true;u.textContent='Rutina actualitzada ✓'};
  const sv=L.body.querySelector('#ssave');if(sv)sv.onclick=async()=>{const nr=routineFromWorkout(w);S.routines.push(nr);await DB.put('routines',nr);sv.disabled=true;sv.textContent='Rutina desada ✓'};
  L.body.querySelector('#sshare').onclick=()=>shareCards(w);
}
function routineFromWorkout(w){return {id:'r_'+uid(),name:w.name,folderId:null,order:S.routines.length,notes:'',exercises:w.exercises.map(x=>({exId:x.exId,notes:x.notes||'',rest:x.rest??null,ss:x.ss??null,timer:x.timer||null,tmode:x.tmode||null,tempo:x.tempo||null,uni:!!x.uni,sets:x.sets.map(s=>({type:s.type||'n',w:s.w??null,r:s.r??null,t:s.t??null,d:s.d??null}))}))}}
function shareWorkout(w){
  const st=wkStats(w);let t=`🏋️ ${w.name}\n${fDate(w.start)} · ${fDurLong(st.dur)} · ${fVol(st.vol)}\n`;
  w.exercises.forEach(x=>{const e=exOf(x.exId);t+=`\n${e.name}\n`;x.sets.forEach((s,i)=>{t+=`  ${setLabel(x.sets,i)}. ${fmtSet(s,e.type)}\n`})});
  t+='\n— Ferro';
  shareText(t);
}
async function discardWorkout(skipAsk){
  if(!skipAsk&&!await confirmSheet('Descartar l\'entrenament?','Es perdrà tot el que has apuntat en aquest entrenament.','Descarta',true))return;
  S.active=null;await DB.del('kv','active');restEnd=0;renderRest();swRest();clearInterval(tickT);releaseWake();minimizeWorkout();render();toast('Entrenament descartat')}

/* ====== editors en full (rutina i entrenament passat) ====== */
function openRoutineEditor(r){
  const isNew=!r;const R=r?clone(r):{id:'r_'+uid(),name:'',folderId:S.ui.lastFolder||null,order:S.routines.length,notes:'',exercises:[]};
  let dirty=false;
  const guard=()=>{if(!dirty)return true;confirmSheet('Vols sortir sense desar?','Perdràs els canvis fets a la rutina.','Surt sense desar',true).then(ok=>{if(ok){dirty=false;closeSheet(L)}});return false};
  const L=openSheet({full:true,guard,head:`<div class="sh-head"><button class="btn sm" data-x>Cancel·la</button><h2 class="center">${isNew?'Nova rutina':'Edita la rutina'}</h2><button class="btn pri sm" data-save>Desa</button></div>`,
    body:`<input class="inp" id="rn" placeholder="Nom de la rutina (ex: Tors A)" value="${esc(R.name)}" style="font-weight:700;font-size:17px">
    <div class="row" style="margin:10px 0"><select class="inp grow" id="rf"><option value="">Sense carpeta</option>${S.folders.map(f=>`<option value="${f.id}" ${f.id===R.folderId?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div>
    <textarea class="inp" id="rno" rows="2" placeholder="Notes de la rutina (opcional)">${esc(R.notes||'')}</textarea>
    <p class="drag-note">Consell: a les repeticions pots posar un rang, com <b>8-12</b>, i al pes un percentatge del teu 1RM, com <b>75%</b>.</p>
    <div id="red"></div><button class="btn pri block" data-add style="margin-top:6px">${ic('plus')} Afegeix exercicis</button><div style="height:30px"></div>`});
  const B=L.body,ed=B.querySelector('#red');
  const ctx={obj:R,mode:'routine',root:ed,rerender:()=>{ed.innerHTML=editorHTML(R,'routine');bindEditor(ed,R,'routine',()=>dirty=true)},changed:()=>dirty=true};
  ctx.rerender();
  ed.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();await editorAction(b.dataset.a,b,ctx)});
  B.querySelector('#rn').oninput=()=>dirty=true;B.querySelector('#rno').oninput=()=>dirty=true;B.querySelector('#rf').onchange=()=>dirty=true;
  if(isNew)setTimeout(()=>B.querySelector('#rn').focus(),300);
  B.querySelector('[data-add]').onclick=async()=>{const ids=await pickExercises(true);if(!ids||!ids.length)return;ids.forEach(id=>R.exercises.push({exId:id,notes:'',rest:null,ss:null,sets:defaultSets(id,'routine')}));dirty=true;ctx.rerender()};
  L.sheet.querySelector('[data-x]').onclick=()=>{if(guard())closeSheet(L)};
  L.sheet.querySelector('[data-save]').onclick=async()=>{
    R.name=B.querySelector('#rn').value.trim();if(!R.name){toast('Posa un nom a la rutina');B.querySelector('#rn').focus();return}
    R.folderId=B.querySelector('#rf').value||null;R.notes=B.querySelector('#rno').value.trim();
    const i=S.routines.findIndex(x=>x.id===R.id);if(i>=0)S.routines[i]=R;else S.routines.push(R);
    await DB.put('routines',R);dirty=false;closeSheet(L);render(true);toast('Rutina desada')};
}
function openWorkoutEditor(w0){
  const W=clone(w0);let dirty=false;
  const dt=t=>{const d=new Date(t);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
  const guard=()=>{if(!dirty)return true;confirmSheet('Vols sortir sense desar?','Perdràs els canvis.','Surt sense desar',true).then(ok=>{if(ok){dirty=false;closeSheet(L)}});return false};
  const L=openSheet({full:true,guard,head:`<div class="sh-head"><button class="btn sm" data-x>Cancel·la</button><h2 class="center">Edita l'entrenament</h2><button class="btn pri sm" data-save>Desa</button></div>`,
    body:`<input class="inp" id="wn" value="${esc(W.name)}" style="font-weight:700;font-size:17px">
    <div class="row" style="margin:10px 0"><div class="grow"><label class="small muted">Inici</label><input class="inp" type="datetime-local" id="wd" value="${dt(W.start)}"></div><div style="width:110px"><label class="small muted">Minuts</label><input class="inp" id="wm" inputmode="numeric" value="${Math.round((W.end-W.start)/60000)}"></div></div>
    <textarea class="inp" id="wno" rows="2" placeholder="Notes">${esc(W.notes||'')}</textarea><div style="height:10px"></div>
    <div id="wed"></div><button class="btn pri block" data-add>${ic('plus')} Afegeix exercicis</button><div style="height:30px"></div>`});
  const B=L.body,ed=B.querySelector('#wed');
  const ctx={obj:W,mode:'edit',root:ed,rerender:()=>{ed.innerHTML=editorHTML(W,'edit');bindEditor(ed,W,'edit',()=>dirty=true)},changed:()=>dirty=true};
  ctx.rerender();
  ed.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();await editorAction(b.dataset.a,b,ctx)});
  ['#wn','#wd','#wm','#wno'].forEach(s=>B.querySelector(s).oninput=()=>dirty=true);
  B.querySelector('[data-add]').onclick=async()=>{const ids=await pickExercises(true);if(!ids)return;ids.forEach(id=>W.exercises.push({exId:id,notes:'',sets:defaultSets(id,'routine')}));dirty=true;ctx.rerender()};
  L.sheet.querySelector('[data-x]').onclick=()=>{if(guard())closeSheet(L)};
  L.sheet.querySelector('[data-save]').onclick=async()=>{
    W.name=B.querySelector('#wn').value.trim()||window.t('Entrenament');const st=new Date(B.querySelector('#wd').value).getTime();if(st)W.start=st;
    W.end=W.start+Math.max(1,num(B.querySelector('#wm').value)||Math.round((w0.end-w0.start)/60000)||1)*60000;W.notes=B.querySelector('#wno').value.trim();
    W.exercises.forEach(x=>{x.sets=x.sets.filter(s=>['w','r','t','d'].some(f=>s[f]!=null));x.sets.forEach(s=>{delete s.done;delete s.r2})});W.exercises=W.exercises.filter(x=>x.sets.length);
    const i=S.workouts.findIndex(x=>x.id===W.id);if(i>=0)S.workouts[i]=W;else S.workouts.push(W);S.workouts.sort((a,b)=>b.start-a.start);invalidate();_prCache.clear();
    await DB.put('workouts',W);dirty=false;closeSheet(L);render(true);toast('Entrenament desat');socialAfterSave(W)};
}

/* calculadores */
function plateCalc(kg){
  // en lliures, discos i barra en lliures (45, 35, 25…) i tot el càlcul en la unitat que es mostra
  const lb=S.settings.unit==='lb';const pl=lb?[45,35,25,10,5,2.5]:S.settings.plates;const cols={25:'#e53935',20:'#1e88e5',15:'#fdd835',10:'#43a047',5:'#f5f5f5',2.5:'#424242',1.25:'#9e9e9e',45:'#1e88e5',35:'#fdd835'};
  const L=openSheet({title:'Calculadora de discos',body:`<div class="row"><div class="grow"><label class="small muted">Pes total (${U()})</label><input class="inp" id="pk" inputmode="decimal" value="${kg?fmtN(toDisp(kg),2):''}"></div><div style="width:120px"><label class="small muted">Barra (${U()})</label><input class="inp" id="pb" inputmode="decimal" value="${lb?45:fmtN(S.settings.bar,1)}"></div></div><div id="pout"></div>`});
  const B=L.body;const calc=()=>{const tot=num(B.querySelector('#pk').value)||0,bar=num(B.querySelector('#pb').value)||0;let side=(tot-bar)/2;
    if(side<0){B.querySelector('#pout').innerHTML='<p class="muted center">El pes és menor que la barra</p>';return}
    const used=[];pl.forEach(p=>{while(side>=p-1e-6){used.push(p);side-=p}});
    const h=p=>40+p*2.4;
    B.querySelector('#pout').innerHTML=`<div class="plates">${used.slice().reverse().map(p=>`<div class="pl" style="height:${h(p)}px;width:${p>=10?20:14}px;background:${cols[p]||'#888'};color:${[5,15].includes(p)?'#222':'#fff'}">${fmtN(p,2)}</div>`).join('')}<div class="bar"></div>${used.map(p=>`<div class="pl" style="height:${h(p)}px;width:${p>=10?20:14}px;background:${cols[p]||'#888'};color:${[5,15].includes(p)?'#222':'#fff'}">${fmtN(p,2)}</div>`).join('')}</div>
    <p class="center"><b>A cada costat:</b> ${used.length?used.map(p=>fmtN(p,2)).join(' + '):'res'} ${U()}${side>0.01?`<br><span class="muted small">Falten ${fmtN(side*2,2)} ${U()} que no es poden fer amb els discos</span>`:''}</p>`};
  B.oninput=calc;calc();
}
function calc1rm(){
  const L=openSheet({title:'Calculadora de 1RM',body:`<div class="row"><div class="grow"><label class="small muted">Pes (${U()})</label><input class="inp" id="cw" inputmode="decimal" placeholder="80"></div><div class="grow"><label class="small muted">Repeticions</label><input class="inp" id="cr" inputmode="numeric" placeholder="5"></div></div><div id="cout" style="margin-top:14px"></div>`});
  const B=L.body;B.oninput=()=>{const w=num(B.querySelector('#cw').value),r=num(B.querySelector('#cr').value);if(!w||!r){B.querySelector('#cout').innerHTML='';return}
    const ep=w*(1+r/30),br=w*36/(37-r);const m=(ep+br)/2;
    B.querySelector('#cout').innerHTML=`<div class="center"><span class="muted small">1RM estimat</span><h1 style="font-size:40px">${fmtN(m,1)} ${U()}</h1><span class="small dim">Epley ${fmtN(ep,1)} · Brzycki ${fmtN(br,1)}</span></div>
    <table class="tbl" style="margin-top:12px"><tr><th>%</th><th>Pes</th><th>Reps</th></tr>${[[95,2],[90,4],[85,6],[80,8],[75,10],[70,12],[65,15],[60,18]].map(([p,rr])=>`<tr><td>${p}%</td><td><b>${fmtN(m*p/100,1)} ${U()}</b></td><td class="muted">${rr}</td></tr>`).join('')}</table>`};
  setTimeout(()=>B.querySelector('#cw').focus(),300);
}

/* temporitzador propi de cada exercici (es desa a la rutina) */
function timerLabel(t){return t.mode==='int'?`${t.rounds}× ${fDur(t.work)} / ${fDur(t.rest)}`:`Compte enrere ${fDur(t.secs)}`}
function exTimerForm(cur){
  return new Promise(res=>{let done=false;const t=cur?{...cur}:{mode:'down',secs:60,work:30,rest:15,rounds:3};
    const L=openSheet({title:'Temporitzador de l\'exercici',onClose:()=>{if(!done)res(undefined)},body:`<p class="small muted" style="margin-top:0">Es desa amb l'exercici a la rutina. Durant l'entrenament l'engegues amb un toc i t'avisa amb so, vibració i notificació.</p>
      <div class="seg" id="xm"><button data-m="down">Compte enrere</button><button data-m="int">Intervals</button></div><div id="xc" class="list" style="margin-top:10px"></div>
      <div class="col" style="margin-top:12px"><button class="btn pri block" id="xok">Desa</button>${cur?'<button class="btn bad block" id="xdel">Treu el temporitzador</button>':''}</div>`});
    const B=L.body;const st=(k,l,step,min,f)=>`<div class="li"><span class="grow"><b>${l}</b></span><button class="ibtn" data-k="${k}" data-v="${-step}" data-min="${min}">${ic('minus')}</button><b style="min-width:62px;text-align:center;font-size:18px">${f(t[k])}</b><button class="ibtn" data-k="${k}" data-v="${step}" data-min="${min}">${ic('plus')}</button></div>`;
    const draw=()=>{B.querySelectorAll('#xm button').forEach(b=>b.classList.toggle('on',b.dataset.m===t.mode));
      B.querySelector('#xc').innerHTML=t.mode==='down'?st('secs','Durada',5,5,fDur):st('work','Treball',5,5,fDur)+st('rest','Descans',5,0,fDur)+st('rounds','Rondes',1,1,v=>v)};
    B.onclick=e=>{const m=e.target.closest('[data-m]');if(m){t.mode=m.dataset.m;draw();return}const k=e.target.closest('[data-k]');if(k){t[k.dataset.k]=Math.max(+k.dataset.min,t[k.dataset.k]+ +k.dataset.v);draw()}};
    B.querySelector('#xok').onclick=()=>{done=true;closeSheet(L);res(t)};
    const d=B.querySelector('#xdel');if(d)d.onclick=()=>{done=true;closeSheet(L);res(null)};
    draw();});
}
async function runExTimer(x){const t=x.timer,e=exOf(x.exId);
  if(t.mode==='int'){const ph=[{label:'Prepara\'t',secs:5,kind:'lead'}];for(let i=1;i<=t.rounds;i++){ph.push({label:`Treball · ${i}/${t.rounds}`,secs:t.work,kind:'work'});if(i<t.rounds&&t.rest)ph.push({label:`Descans · ${i}/${t.rounds}`,secs:t.rest,kind:'rest'})}
    const v=await runTimer({title:e.name,sub:timerLabel(t),phases:ph});timerFill(x,v?Math.min(t.rounds,Math.round(v/t.work)):0,t.work)}
  else{const v=await runTimer({title:e.name,sub:timerLabel(t),phases:[{label:'Prepara\'t',secs:3,kind:'lead'},{label:'Compte enrere',secs:t.secs,kind:'work'}]});if(v)timerFill(x,1,v)}
}
/* en acabar el temporitzador de l'exercici, omple i marca les sèries soles (amb el temps si l'exercici és de reps sense pes) */
function timerFill(x,n,secs){
  if(!S.active||!n||!secs)return;const base=exOf(x.exId).type;
  if(['bw','dur'].includes(base)&&xType(x)!=='dur')x.tmode=base==='dur'?null:'dur';
  if(xType(x)!=='dur'&&!['wt','dist'].includes(xType(x)))return;
  if(S.active.started===false)wkBegin();
  let left=n;for(const s of x.sets){if(!left)break;if(s.done||s.type==='w')continue;s.t=secs;s.r=null;s.done=true;left--}
  while(left-->0)x.sets.push({type:'n',w:null,r:null,t:secs,d:null,done:true});
  renderWorkoutBody();saveActive();toast(`✓ ${n} ${n===1?t('sèrie desada'):t('sèries desades')}`)}
// en tornar a l'app amb el descans ja acabat, l'avís sobra
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!restEnd)setTimeout(()=>{if(!restEnd)restNotifClear()},1500)});
