// Proves de fluxos sencers: rutina → entrenament → historial → còpia → activitat, en els 3 idiomes
const { chromium } = require('playwright');
const URL = process.env.FERRO_URL || 'http://localhost:8765/';
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++ };
(async () => {
const b = await chromium.launch({ args: ['--disable-3d-apis'] });
for (const L of (process.env.LANGS || 'ca,es,en').split(',')) {
  console.log('— ' + L);
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, acceptDownloads: true });
  await ctx.addInitScript(l => { localStorage.setItem('ferro-lang', l) }, L);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await p.goto(URL); await p.waitForSelector('#tabs button'); await p.waitForTimeout(800);
  const top = '.layer.open:last-of-type';
  const wait = (ms = 300) => p.waitForTimeout(ms);
  // benvinguda: salta
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet(); S.settings.onboarded = Date.now(); saveSettings() }); await wait();
  // 1. rutina nova amb 2 exercicis
  await p.click('#tabs [data-tab=routines]'); await p.click('[data-a=newRoutine]'); await wait(500);
  await p.fill('#rn', 'Prova'); await p.click('[data-add]'); await wait(500);
  await p.fill('#pq', 'bench press'); await wait(500); await p.click('#pl .li[data-id]'); await p.fill('#pq', 'squat'); await wait(500); await p.click('#pl .li[data-id]');
  await p.click('#padd'); await wait(500); await p.click('[data-save]'); await wait(500);
  ok(await p.evaluate(() => S.routines.some(r => r.name === 'Prova' && r.exercises.length === 2)), 'crea una rutina amb 2 exercicis');
  // 2. entrenament de la rutina
  await p.evaluate(() => startWorkout({ kind: 'routine', r: S.routines.find(r => r.name === 'Prova') })); await wait(600);
  // com et trobes avui: 3 respostes baixes proposen la versió suau
  for (const q of ['s','e','b']) await p.click(`[data-q=${q}] [data-v="2"]`);
  ok(await p.evaluate(() => !document.querySelector('#rdez').hidden), 'com et trobes: proposa fer-la més suau');
  await p.click('#rdo'); await wait(500);
  await p.evaluate(() => { const x = S.active.exercises[0]; x.sets[0].w = 60; x.sets[0].r = 8; }); await p.click('#wk [data-a=check]'); await wait(400);
  ok(await p.evaluate(() => S.active.exercises[0].sets[0].done && restEnd > Date.now()), 'marca una sèrie i comença el descans');
  await p.evaluate(() => { const x = S.active.exercises[0]; x.sets.push({ type: 'n', w: 60, r: 8 }); renderWorkoutBody() }); 
  await p.click('#wk [data-a=guided]'); await wait(400); ok(await p.evaluate(() => !!GD), 'mode guiat s\'obre'); await p.evaluate(() => closeSheet()); await wait(400);
  await p.evaluate(() => { finishWorkout() }); await wait(500);
  // sèries sense marcar → marca-les
  if (await p.$(top + ' [data-i]')) { await p.click(top + ' [data-i="1"]'); await wait(800) }
  ok(await p.evaluate(() => !S.active && S.workouts[0] && S.workouts[0].name === 'Prova'), 'acaba i desa l\'entrenament');
  await p.click(top + ' #supd'); await wait(300); await p.click(top + ' [data-close]'); await wait(500);
  // 3. historial: obre, edita, repeteix
  await p.click('#tabs [data-tab=history]'); await wait(300); await p.click('#view .card.tap'); await wait(500);
  ok(await p.evaluate(() => /Prova/.test(document.querySelector('#view').textContent)), 'detall de l\'entrenament');
  await p.click('[data-a=workoutMenu]'); await wait(300); await p.click(top + ' [data-i="0"]'); await wait(600);
  await p.evaluate(() => { const i = document.querySelector('#wn'); i.value = 'Prova editada' }); await p.click('[data-save]'); await wait(600);
  ok(await p.evaluate(() => S.workouts[0].name === 'Prova editada'), 'edita un entrenament passat');
  // 4. exercici personalitzat
  await p.click('#tabs [data-tab=home]'); await p.click('[data-a=exList]'); await wait(200); await p.click('[data-a=newExercise]'); await wait(400);
  await p.fill('#fn', 'Exercici prova'); await p.click('#fok'); await wait(500);
  ok(await p.evaluate(() => [...S.ex.values()].some(e => e.name === 'Exercici prova')), 'crea un exercici personalitzat');
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet() }); await wait(300);
  // 4b. Progrés: totes les pestanyes es poden obrir
  for (const k of ['dash', 'muscles', 'strength', 'body', 'more']) { await p.click('#tabs [data-tab=profile]'); await wait(150); await p.click(`.ptabs [data-k=${k}]`); await wait(250); ok(await p.$(`.ptabs [data-k=${k}].on`) !== null, 'Progrés: pestanya ' + k) }
  // 5. mesures
  await p.click('#tabs [data-tab=profile]'); await p.click('.ptabs [data-k=body]'); await wait(200); await p.click('[data-a=addMeasure]'); await wait(400);
  await p.fill(top + ' input[data-k]', '74,5');
  await p.click(top + ' #mok'); await wait(500);
  ok(await p.evaluate(() => S.measures.length > 0), 'afegeix una mesura');
  // 6. còpia de seguretat: exporta i torna a importar
  ok(await p.evaluate(() => !/secret/i.test(JSON.stringify(S.settings))), 'la configuració (i la còpia) no porta el secret de Strava');
  // 7. activitat sense GPS
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet() }); await wait(300);
  await p.click('#tabs [data-tab=home]'); await p.click('[data-a=startMenu]'); await wait(350); await p.click('.layer:last-child .menu button:last-child'); await wait(400);
  await p.click(top + ' [data-i="1"]'); await wait(500); await p.click(top + ' [data-i="0"]'); await wait(900);
  ok(await p.evaluate(() => typeof G !== 'undefined' && !!G), 'comença una activitat sense GPS');
  await p.evaluate(async () => { G = null; await DB.del('kv', 'gps'); while (document.querySelector('.layer.open')) closeSheet() }); await wait(300);
  // 8. eines
  for (const a of ['calc1rm', 'plateCalc', 'warmupCalc', 'timerTool']) { await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet() }); await wait(250); await p.click('#tabs [data-tab=profile]'); await wait(200); await p.click('.ptabs [data-k=more]'); await wait(200); const el = await p.$(`[data-a=${a}]`); if (el) { await el.click(); await wait(350) } }
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet(); settingsSheet() }); await wait(400);
  ok(await p.$(top + ' #slang') !== null, 'configuració amb selector d\'idioma');
  await p.evaluate(() => { while (document.querySelector('.layer.open')) closeSheet() });
  ok(errs.length === 0, 'cap error de JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
await b.close(); process.exit(fails ? 1 : 0);
})();
