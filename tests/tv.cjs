// Proves del mode tele: el mòbil escriu tv/{codi} en un Firestore fals i la pàgina tv.html el mostra
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
let fails = 0; const SHOT = process.env.SHOT; const shot = async (p, n) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + '.png' }) };
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++ };
const FAKE_FB = `window.TVFB={initializeApp:()=>({}),getFirestore:()=>({}),doc:(db,...a)=>({path:a.join('/')}),
  onSnapshot:(r,cb)=>{let last;const go=async()=>{const d=await window.fsGet(r.path);const k=JSON.stringify(d);if(k!==last){last=k;cb({exists:()=>d!=null,data:()=>d})}};const t=setInterval(go,200);go();return()=>clearInterval(t)}};`;
(async () => {
  const store = new Map();
  const b = await chromium.launch({ args: ['--disable-3d-apis'] });
  const expose = async p => {
    await p.exposeFunction('fsGet', path => store.has(path) ? store.get(path) : null);
    await p.exposeFunction('fsSet', (path, d) => { store.set(path, JSON.parse(JSON.stringify(d))); return '' });
    await p.exposeFunction('fsDel', path => { store.delete(path); return true }) };
  // tele (1280×720)
  const tctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'ca-ES' }); const tv = await tctx.newPage(); const terr = []; tv.on('pageerror', e => terr.push(e.message));
  await expose(tv); await tv.route('**/tv-fb.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE_FB }));
  await tv.goto(BASE + 'tv.html'); await tv.waitForTimeout(800);
  const code = await tv.evaluate(() => document.getElementById('code').textContent);
  ok(/^[A-HJ-NP-Z2-9]{6}$/.test(code), 'la tele mostra un codi de 6 caràcters');
  ok(await tv.evaluate(() => !!document.querySelector('#qr svg')), 'i un codi QR'); await shot(tv, 'tv-1-codi');
  // mòbil
  const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await expose(p); await p.addInitScript(() => { localStorage.setItem('ferro-fb', '1'); localStorage.setItem('ferro-lang', 'ca') });
  await p.goto(BASE); await p.waitForTimeout(1500);
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet(); S.settings.onboarded = Date.now(); S.settings.ready = false; S.settings.sync = false;
    FB.m = { doc: (db, ...a) => ({ path: a.join('/') }), setDoc: async (r, d) => { await fsSet(r.path, d) }, deleteDoc: async r => { await fsDel(r.path) }, getDoc: async r => ({ exists: () => false }) };
    FB.db = {}; FB.user = { uid: 'u_me' }; FB.profile = { name: 'Arnau' }; FB.ready = true; window.fbInit = async () => {};
    const ids = [...S.ex.values()].filter(e => e.type === 'wr' && e.img).slice(0, 2).map(e => e.id);
    const r = { id: 'r_tv', name: 'Força tele', folderId: null, order: 0, notes: '', exercises: ids.map(id => ({ exId: id, notes: '', rest: 60, ss: null, sets: [{ type: 'w', w: 20, r: 10 }, { type: 'n', w: 40, r: 8 }, { type: 'n', w: 40, r: 8 }] })) };
    const past = { id: 'w_past', name: 'Abans', start: Date.now() - 3 * 864e5, end: Date.now() - 3 * 864e5 + 3600e3, notes: '', exercises: [{ exId: ids[0], notes: '', sets: [{ type: 'n', w: 40, r: 8, done: true }] }] };
    S.workouts.unshift(past); if (typeof invalidate === 'function') invalidate();
    S.routines.push(r); startWorkout({ kind: 'routine', r }) });
  await p.waitForTimeout(700);
  ok(await p.evaluate(() => /Mostra a la tele/.test(document.querySelector('#wk').textContent)), 'botó «Mostra a la tele» a l\'entrenament');
  await p.click('#wk [data-a=tvMenu]'); await p.waitForTimeout(300); await p.fill('#pin', code.toLowerCase()); await p.click('.sheet [data-ok]'); await p.waitForTimeout(1600);
  const doc = store.get('tv/' + code);
  ok(doc && doc.uid === 'u_me' && typeof doc.d === 'string' && doc.d.length < 20000, 'el mòbil escriu tv/codi amb el format de la regla');
  ok(!/"notes"|routineNotes/.test(doc ? doc.d : ''), 'no s\'hi envien les notes');
  ok(await p.evaluate(c => /A la tele · /.test(document.querySelector('#wk').textContent) && TVC.code === c, code), 'el botó diu que està connectat');
  await tv.waitForTimeout(800);
  const t1 = await tv.evaluate(() => document.body.innerText);
  const ex0 = await p.evaluate(() => exOf(S.active.exercises[0].exId).name);
  ok(t1.includes(ex0) && /ESCALFAMENT/i.test(t1), 'la tele mostra l\'exercici i la sèrie d\'escalfament');
  ok(await tv.evaluate(() => { const i = document.querySelector('.pic img'); return !!i && i.complete && i.naturalWidth > 0 }), 'amb la imatge de l\'exercici'); await shot(tv, 'tv-2-exercici');
  // marca l'escalfament i la primera sèrie: descans a la tele
  await p.evaluate(() => { S.active.exercises[0].sets[0].done = true; saveActiveSoon(); renderWorkoutBody() }); await p.waitForTimeout(1500);
  ok(/SÈRIE 1 DE 2/i.test(await tv.evaluate(() => document.body.innerText)), 'avança a «Sèrie 1 de 2»');
  await p.click('#wk [data-a=check][data-xi="0"][data-si="1"]'); await p.waitForTimeout(1800);
  ok(await tv.evaluate(() => document.getElementById('ov').classList.contains('on') && /DESCANS/i.test(document.getElementById('ov').innerText)), 'descans en gran a la tele'); await shot(tv, 'tv-3-descans');
  const left = await tv.evaluate(() => +document.querySelector('#ov .big').textContent.split(':').reduce((a, b) => a * 60 + +b, 0));
  ok(left > 50 && left <= 60, 'compte enrere correcte (' + left + ' s)');
  // salta el descans: la tele el treu
  await p.evaluate(() => { restDone() }); await p.waitForTimeout(1600);
  ok(await tv.evaluate(() => !document.getElementById('ov').classList.contains('on')), 'quan s\'acaba el descans, desapareix');
  // rècord: confeti a la tele
  await p.evaluate(() => { const x = S.active.exercises[0]; x.sets[2].w = 400; x.sets[2].r = 8; renderWorkoutBody() }); await p.waitForTimeout(300);
  await p.click('#wk [data-a=check][data-xi="0"][data-si="2"]'); await p.waitForTimeout(1800);
  ok(await tv.evaluate(() => document.getElementById('pr').classList.contains('on') && !!document.querySelector('canvas.cf')), 'rècord amb confeti a la tele'); await shot(tv, 'tv-4-record');
  // pulsacions (com a molt cada 10 s)
  await p.evaluate(() => { HR.on = true; HR.bpm = 132; TVC.lastAt = 0 }); await p.waitForTimeout(1500);
  ok(/❤ 132/.test(await tv.evaluate(() => document.body.innerText)), 'pulsacions a la tele');
  const writes0 = await p.evaluate(() => TVC.lastAt); await p.evaluate(() => { HR.bpm = 133 }); await p.waitForTimeout(1500);
  ok(await p.evaluate(w => TVC.lastAt === w, writes0), 'les pulsacions no escriuen cada segon');
  // acaba: resum a la tele
  await p.evaluate(() => { S.active.exercises.forEach(x => x.sets.forEach(s => { s.done = true; if (s.w == null) { s.w = 40; s.r = 8 } })); finishWorkout() }); await p.waitForTimeout(800);
  for (let i = 0; i < 3 && await p.evaluate(() => !!S.active); i++) { const t = await p.$('.layer.open [data-i="1"]'); if (t) await t.click(); await p.waitForTimeout(600) }
  await p.waitForTimeout(1600);
  const te = await tv.evaluate(() => document.body.innerText);
  ok(/Entrenament acabat/i.test(te) && /Sèries/i.test(te), 'resum final a la tele'); await shot(tv, 'tv-5-final');
  // atura
  await p.evaluate(() => tvStop()); await p.waitForTimeout(1200);
  ok(!store.has('tv/' + code), 'en aturar, s\'esborra el document');
  ok(await tv.evaluate(() => document.getElementById('pair').classList.contains('on')), 'la tele torna a mostrar el codi');
  // enllaç del QR (#tv=CODI) connecta sol
  await p.evaluate(c => { location.hash = '#tv=' + c; tvBoot() }, code); await p.waitForTimeout(1500);
  ok(store.has('tv/' + code) && await p.evaluate(() => !location.hash), 'l\'enllaç del QR connecta directament');
  ok(await tv.evaluate(() => document.getElementById('wait').classList.contains('on')), 'sense entrenament: «Connectat, esperant…»'); await shot(tv, 'tv-6-espera');
  await p.evaluate(() => tvStop(true));
  // codi no vàlid
  await p.evaluate(() => tvStart('ABC')); await p.waitForTimeout(300); ok(await p.evaluate(() => !TVC.code), 'codi no vàlid rebutjat');
  ok(!errs.length && !terr.length, 'sense errors (' + [...errs, ...terr].join(' | ').slice(0, 300) + ')');
  await b.close(); console.log(fails ? fails + ' errors' : 'tot bé'); process.exit(fails ? 1 : 0);
})();
