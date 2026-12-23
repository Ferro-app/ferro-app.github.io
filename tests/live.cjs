// Proves de l'entrenament en directe: descans després de recarregar i confirmació en esborrar
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--disable-3d-apis']});const ctx=await b.newContext({viewport:{width:390,height:840}});let p=await ctx.newPage();const errs=[];const hook=p=>p.on('pageerror',e=>errs.push(e.message));hook(p);
await p.addInitScript(()=>{localStorage.setItem('ferro-lang','en')});await p.goto(process.env.BASE||'http://localhost:8765/');await p.waitForTimeout(2500);
const r1=await p.evaluate(async()=>{S.settings.onboarded=true;S.settings.ready=false;await saveSettings();document.querySelectorAll('.layer').forEach(()=>closeSheet());const id=[...S.ex.keys()].find(k=>exOf(k).type==='wr');
 startWorkout({kind:'routine',r:{id:null,name:'T',exercises:[{exId:id,rest:120,sets:[{type:'n',w:50,r:5},{type:'n',w:50,r:5}]}]}});await new Promise(r=>setTimeout(r,700));
 const el=document.querySelector('[data-elapsed]');const txt=el&&el.textContent;checkSet(0,0);await new Promise(r=>setTimeout(r,600));return {txt,rest:restEnd>Date.now(),saved:!!S.active.rest_}});
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(2500);
const r2=await p.evaluate(()=>({active:!!S.active,rest:restEnd>Date.now(),left:Math.round((restEnd-Date.now())/1000),mini:(document.querySelector('#mini')||{}).textContent}));
// esborrar un exercici fet: es fa a l'acte i es pot desfer
const r3=await p.evaluate(async()=>{openWorkout();await new Promise(r=>setTimeout(r,400));const ctx=liveCtx();const pr=(()=>{const e=document.createElement('b');e.dataset.xi='0';return editorAction('exMenu',e,ctx)})();await new Promise(r=>setTimeout(r,300));
 const del=[...document.querySelectorAll('.menu [data-i]')].pop();del.click();await new Promise(r=>setTimeout(r,400));const bar=!document.querySelector('#rest').classList.contains('hide');const n0=S.active.exercises.length;const u=document.querySelector('#toast .tundo');if(u)u.click();await new Promise(r=>setTimeout(r,300));return {bar,undo:!!u,n0,n:S.active.exercises.length}});
const ok=r1.rest&&r1.saved&&r1.txt!=='Not started'&&r2.active&&r2.rest&&r2.left>100&&r3.bar&&r3.undo&&r3.n0===0&&r3.n===1&&!errs.length;
console.log((ok?'✓ ':'✗ ')+'entrenament: el descans sobreviu a una recàrrega i esborrar un exercici fet es pot desfer',JSON.stringify({r1,r2,r3}),errs);await b.close();if(!ok)process.exit(1)})();
