// Proves bàsiques de Ferro: node tests/smoke.cjs (cal un servidor a http://localhost:8765)
const { chromium } = require('playwright');
(async () => {
const URL = process.env.FERRO_URL || 'http://localhost:8765/';
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 400, height: 860 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(URL); await p.waitForSelector('#tabs button'); await p.waitForTimeout(600);
ok(!!(await p.$('.obsheet')), 'benvinguda la primera vegada'); await p.click('#obskip'); await p.waitForTimeout(400);
ok(await p.evaluate(() => S.ex.size > 600), 'biblioteca amb més de 600 exercicis');
for (const t of ['home', 'routines', 'social', 'history', 'profile']) { await p.click(`#tabs [data-tab=${t}]`); await p.waitForTimeout(150); }
ok(errs.length === 0, 'les 5 pestanyes es pinten sense errors');
await p.click('#tabs [data-tab=home]'); await p.click('[data-a=exList]'); await p.waitForTimeout(200); await p.fill('#exq', 'press banca'); await p.waitForTimeout(400);
ok(await p.$$eval('#exlist .li', l => l.length) > 0, 'la cerca troba exercicis');
await p.click('[data-a=exOrigin][data-k=mob]'); await p.fill('#exq', ''); await p.waitForTimeout(400);
ok(parseInt(await p.textContent('#excount')) > 150, 'filtre de mobilitat');
// rutines fetes
await p.click('#tabs [data-tab=routines]'); await p.click('[data-a=routineTemplates]'); await p.waitForTimeout(300); await p.click('#tplall'); await p.waitForTimeout(800);
ok(await p.evaluate(() => S.routines.length >= 13), 'rutines fetes afegides');
// entrenament + mode guiat
await p.evaluate(() => startWorkout({ kind: 'routine', r: S.routines[0] })); await p.waitForTimeout(600);
// abans de la rutina pregunta com et trobes: s'omet
await p.click('#rds'); await p.waitForTimeout(500);
await p.click('[data-a=guided]'); await p.waitForTimeout(400);
ok(await p.evaluate(() => !!GD && GD.phase === 'prep'), 'mode guiat');
await p.evaluate(() => closeSheet());
// targetes
const n = await p.evaluate(async () => { await loadJS('share.js'); const w = { id: 'w_t', name: 'T', start: Date.now() - 3600e3, end: Date.now(), exercises: S.active.exercises.slice(0, 2).map(x => ({ ...x, sets: [{ type: 'n', w: 20, r: 10, t: 30, done: true }] })) };
  let k = 0; for (const f of [cardSummary, cardCompare, cardEnergy, cardWeek, cardMilestone]) { if (await f(w)) k++ } return k });
ok(n >= 4, 'targetes per compartir');
// seguretat: un enllaç amb un camp d'imatge maliciós no executa res
await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = avatar(cleanEx({ id: 'c_x', name: 'X', img: 'x" onerror="window.__p=1' })); document.body.appendChild(d) });
await p.waitForTimeout(300); ok(await p.evaluate(() => !window.__p), 'neteja de dades externes');
ok(errs.length === 0, 'cap error de JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
// idiomes
for (const [l, home, ex] of [['es', 'Inicio', 'Historial'], ['en', 'Home', 'History']]) {
  const c2 = await b.newContext({ viewport: { width: 400, height: 860 } }); await c2.addInitScript(x => localStorage.setItem('ferro-lang', x), l);
  const q = await c2.newPage(); const e2 = []; q.on('pageerror', e => e2.push(e.message)); await q.goto(URL); await q.waitForTimeout(1200);
  const txt = await q.textContent('#tabs'); ok(txt.includes(home) && txt.includes(ex) && e2.length === 0, `idioma ${l}` + (e2.length ? ': ' + e2.join(' | ') : ''));
  await c2.close(); }
await b.close(); process.exit(fails ? 1 : 0);
})();
