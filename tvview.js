'use strict';
/* Pàgina de la tele: mostra un codi; el mòbil hi escriu l'entrenament (tv/{codi}) i aquí es pinta en gran. Sense compte. */
(function(){
  const CFG={apiKey:"AIzaSyBH3LFuMOTsYqRx2w3L2F06Tfm8uQrmawo",projectId:"ferro-app-1",appId:"1:970073776884:web:7b57881f4f7696ec0134a1"};
  const AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const lang=(navigator.language||'ca').slice(0,2);
  const TX={ca:{pt:'Al mòbil, durant l\'entrenament, toca «📺 Mostra a la tele» i escaneja el codi QR o escriu aquest codi',ph:'El mòbil fa de comandament: marca les sèries com sempre i aquí es veurà tot en gran.',newc:'Canvia el codi',wt:'Connectat',wp:'Esperant que comenci l\'entrenament…',net:'Sense connexió…',fs:'Toca per posar-ho a pantalla completa'},
    es:{pt:'En el móvil, durante el entrenamiento, toca «📺 Mostrar en la tele» y escanea el código QR o escribe este código',ph:'El móvil hace de mando: marca las series como siempre y aquí se verá todo en grande.',newc:'Cambiar el código',wt:'Conectado',wp:'Esperando a que empiece el entrenamiento…',net:'Sin conexión…',fs:'Toca para pantalla completa'},
    en:{pt:'On your phone, during a workout, tap «📺 Show on TV» and scan the QR code or type this code',ph:'Your phone is the remote: tick your sets as usual and everything shows up here, big.',newc:'Change code',wt:'Connected',wp:'Waiting for the workout to start…',net:'Offline…',fs:'Tap for full screen'}};
  const T=TX[lang]||TX.ca;if(lang!=='ca')document.documentElement.lang=lang;
  const $=id=>document.getElementById(id);
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const okImg=s=>typeof s==='string'&&/^img\/[\w\-]+_\d\.jpg$/.test(s);
  const fd=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
  const newCode=()=>{const a=new Uint32Array(6);crypto.getRandomValues(a);return Array.from(a,v=>AB[v%AB.length]).join('')};
  let code=localStorage.getItem('ferro-tv-code');if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code||'')){code=newCode();localStorage.setItem('ferro-tv-code',code)}
  let D=null,off=0,unsub=null,lastPr=null,lastEnd=0,goT=null,lastSnap=0,poll=null;
  // textos de la pantalla d'emparellament
  $('pt').textContent=T.pt;$('ph').textContent=T.ph;$('newc').textContent=T.newc;$('wt').textContent=T.wt;$('wp').textContent=T.wp;
  function showPair(){$('code').textContent=code;
    try{const url=location.origin+location.pathname.replace(/tv(\.html)?$/,'')+'#tv='+code;const q=qrcode(0,'M');q.addData(url);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){$('qr').style.display='none'}}
  $('newc').onclick=e=>{e.stopPropagation();code=newCode();localStorage.setItem('ferro-tv-code',code);D=null;show('pair');showPair();listen()};
  function show(id){['pair','wait','wk','end'].forEach(s=>$(s).classList.toggle('on',s===id))}
  // pantalla completa i pantalla sempre encesa
  document.body.addEventListener('click',()=>{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(()=>{})});
  let wl=null;async function wake(){try{if('wakeLock' in navigator&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}}catch(e){}}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake()});wake();
  // so curt quan s'acaba el descans (si la tele ho permet)
  let ac=null;function beep(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.25;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.35)}catch(e){}}
  function confetti(){const c=document.createElement('canvas');c.className='cf';document.body.appendChild(c);const W=c.width=innerWidth,H=c.height=innerHeight,x=c.getContext('2d');
    const cols=['#ff6b2c','#ffc83d','#2fc46b','#3b82f6','#ec4899','#fff'];const P=Array.from({length:220},()=>({x:W/2+(Math.random()-.5)*W*.5,y:H*.4,vx:(Math.random()-.5)*30,vy:-Math.random()*30-10,r:Math.random()*9+6,c:cols[Math.random()*cols.length|0],a:Math.random()*6,s:(Math.random()-.5)*.4}));
    let f=0;(function tk(){x.clearRect(0,0,W,H);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.9;p.vx*=.985;p.a+=p.s;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});if(++f<150)requestAnimationFrame(tk);else c.remove()})()}
  const L=k=>(D&&D.L&&D.L[k])||'';
  function render(){if(!D){show('pair');showPair();$('ov').className='';return}
    if(D.end){show('end');$('ov').className='';$('end').innerHTML=`<div class="logo">FERRO</div><h1>💪 ${esc(L('end'))}</h1><p style="font-size:2.4vw;margin:0">${esc(D.name)}</p>
      <div class="stats"><div><b>${esc(D.dur)}</b>${esc(L('dur'))}</div><div><b>${esc(D.sets)}</b>${esc(L('sets'))}</div>${D.vol?`<div><b>${esc(D.vol)}</b>${esc(L('vol'))}</div>`:''}</div>`;
      if(!lastEnd){lastEnd=1;confetti()}return}
    lastEnd=0;
    if(D.idle||!D.cur&&!D.prog){show('wait');$('ov').className='';return}
    show('wk');const c=D.cur;const pct=D.prog&&D.prog[1]?Math.round(D.prog[0]/D.prog[1]*100):0;
    const pic=c&&okImg(c.img)?`<div class="pic"><img src="${esc(c.img)}" alt=""></div>`:'<div class="pic no">🏋️</div>';
    $('wk').innerHTML=`<div class="top"><span class="logo">FERRO</span><span class="nm">${esc(D.name)}</span>${D.hr?`<span class="hr">❤ ${esc(D.hr)}</span>`:''}<span class="el" id="el"></span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${c?`<div class="main">${pic}<div class="info"><div class="setn">${c.warm?esc(L('warm')):`${esc(L('set'))} ${esc(c.k)} ${esc(L('of'))} ${esc(c.of)}`}${!c.warm&&c.k===c.of&&c.of>1?' · '+esc(L('last1')):''}</div>
        <h1 class="exn">${esc(c.n)}</h1><div class="tgt">${esc(c.txt||c.prev||'—')}</div>${c.prev?`<div class="prev">${esc(L('last'))}: ${esc(c.prev)}</div>`:''}
        <div class="chips">${(c.sets||[]).map((s,i)=>`<span class="${i===c.si?'c':s.d?'d':''}${s.w?' w':''}">${s.d?'✓ ':''}${s.p?'🏆 ':''}${esc(s.txt||(s.w?'W':i+1))}</span>`).join('')}</div>
        ${D.next?`<div class="nxt">${esc(L('next'))}: <b>${esc(D.next.n)}</b>${D.next.txt?' · '+esc(D.next.txt):''}</div>`:''}</div></div>`
      :`<div class="main" style="align-items:center;justify-content:center"><h1 class="exn">✓ ${esc(L('done'))}</h1></div>`}`;
    tick()}
  function tick(){if(!D||D.end||D.idle)return;const now=Date.now()-off;
    const el=$('el');if(el)el.textContent=D.start?'⏱ '+fd((now-D.start)/1000):'';
    const ov=$('ov');let on=false;
    if(D.tm){const t=D.tm;const base=t.paused?t.pauseAt:now;const left=t.up?(base-t.start)/1000:(t.end-base)/1000;
      if(t.up||left>-1){on=true;const hot=!t.up&&left<=3.5&&!t.paused;ov.className='on'+(hot?' hot':'');
        ov.innerHTML=`<div class="lbl">${esc(t.lbl||L('time'))}${t.paused?' · '+esc(L('paused')):''}</div><div class="big">${fd(t.up?left:Math.ceil(Math.max(0,left)))}</div>${t.up?'':`<div class="pb"><i style="width:${Math.max(0,Math.min(100,(1-left/t.secs)*100))}%"></i></div>`}<div class="sub"><b>${esc(t.title)}</b></div>`}}
    if(!on&&D.rest){const left=(D.rest.end-now)/1000;
      if(left>0){on=true;ov.className='on'+(left<=3.5?' hot':'');const n=D.cur;
        ov.innerHTML=`<div class="lbl">${esc(L('rest'))}</div><div class="big">${fd(Math.ceil(left))}</div><div class="pb"><i style="width:${Math.max(0,Math.min(100,(1-left/D.rest.tot)*100))}%"></i></div>
          ${n?`<div class="sub">${esc(L('next'))}: <b>${esc(n.n)}</b>${n.txt?' · '+esc(n.txt):''}</div>`:''}`;
        ov.dataset.r=String(D.rest.end)}
      else if(ov.dataset.r===String(D.rest.end)){ov.dataset.r='';goFlash()}}
    if(!on)ov.className=''}
  function goFlash(){beep();const g=$('go');g.textContent=L('go')||'GO!';g.classList.add('on');clearTimeout(goT);goT=setTimeout(()=>g.classList.remove('on'),1600)}
  function prShow(){const p=D&&D.pr,n=p&&p.n||0;if(lastPr===null){lastPr=n;return}if(!n||n===lastPr)return;lastPr=n;
    const b=$('pr');b.textContent='🏆 '+L('pr')+' · '+p.txt;b.classList.add('on');confetti();setTimeout(()=>b.classList.remove('on'),6000)}
  function got(data){lastSnap=Date.now();$('net').textContent='';
    if(!data||typeof data.d!=='string'){D=null;lastPr=null;render();return}
    let d;try{d=JSON.parse(data.d)}catch(e){return}
    off=Date.now()-(+data.at||Date.now());if(Math.abs(off)<1500)off=0; // rellotges gairebé iguals: no cal corregir
    const wasRest=D&&D.rest&&D.rest.end;D=d;
    if(wasRest&&(!d.rest||d.rest.end!==wasRest)&&$('ov').dataset.r===String(wasRest)){$('ov').dataset.r='';if(Math.abs(Date.now()-off-wasRest)<2500&&!d.rest)goFlash()}
    render();prShow()}
  // escolta en directe; si falla, pregunta cada 2 s
  let db=null;
  function listen(){if(unsub){try{unsub()}catch(e){}unsub=null}clearInterval(poll);poll=null;
    try{if(!db){const app=TVFB.initializeApp(CFG);db=TVFB.getFirestore(app)}
      unsub=TVFB.onSnapshot(TVFB.doc(db,'tv',code),s=>got(s.exists()?s.data():null),e=>{console.warn(e);startPoll()})}
    catch(e){console.warn(e);startPoll()}}
  const val=v=>{if(!v)return null;if('stringValue' in v)return v.stringValue;if('integerValue' in v)return +v.integerValue;if('doubleValue' in v)return +v.doubleValue;return null};
  function startPoll(){if(poll)return;const go=async()=>{try{const r=await fetch(`https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/tv/${code}?key=${CFG.apiKey}`);
      if(r.status===404)return got(null);if(!r.ok)throw 0;const j=await r.json();got({d:val(j.fields&&j.fields.d),at:val(j.fields&&j.fields.at)})}catch(e){$('net').textContent=T.net}};poll=setInterval(go,2000);go()}
  showPair();listen();setInterval(tick,250);
})();
