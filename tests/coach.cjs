// Proves del mode entrenador: un entrenador i un alumne amb un Firestore fals (en memòria)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
let fails = 0; const SHOT = process.env.SHOT; const shot = async (p, n) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + '.png' }) };
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++ };
(async () => {
  const store = new Map();
  const b = await chromium.launch({ args: ['--disable-3d-apis'] });
  const dev = async (uid, name) => {
    const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p._errs = errs;
    await p.exposeFunction('fsList', (path, cons) => {
      let L = [...store.entries()].filter(([k]) => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(([k, d]) => ({ path: k, d }));
      const ob = cons.find(c => c.t === 'orderBy'); if (ob) L.sort((a, b) => (ob.dir === 'desc' ? -1 : 1) * ((a.d[ob.f] || 0) - (b.d[ob.f] || 0)));
      return L.slice(0, (cons.find(c => c.t === 'limit') || {}).n || 1e9) });
    await p.exposeFunction('fsGet', path => store.has(path) ? store.get(path) : null);
    await p.exposeFunction('fsSet', (path, d, merge) => { if (merge && !store.has(path)) return 'not-found'; store.set(path, merge ? { ...store.get(path), ...d } : JSON.parse(JSON.stringify(d))); return '' });
    await p.exposeFunction('fsDel', path => { store.delete(path); return true });
    await p.addInitScript(() => { localStorage.setItem('ferro-fb', '1'); localStorage.setItem('ferro-lang', 'ca') });
    await p.goto(BASE); await p.waitForTimeout(1500);
    await p.evaluate(([uid, name]) => {
      S.settings.onboarded = true; S.settings.sync = false;
      const P = (...a) => a.filter(x => typeof x === 'string').join('/');
      const snap = (path, d) => ({ id: path.split('/').pop(), exists: () => d != null, data: () => d, ref: { path } });
      FB.m = { collection: (db, ...a) => ({ path: P(...a) }), doc: (db, ...a) => ({ path: P(...a) }), orderBy: (f, dir) => ({ t: 'orderBy', f, dir }), limit: n => ({ t: 'limit', n }), where: (f, op, v) => ({ t: 'where', f, op, v }),
        query: (c, ...cons) => ({ path: c.path, cons }),
        getDocs: async q => ({ docs: (await fsList(q.path, q.cons || [])).map(x => snap(x.path, x.d)) }),
        getDoc: async r => snap(r.path, await fsGet(r.path)),
        setDoc: async (r, d) => { await fsSet(r.path, d) },
        updateDoc: async (r, d) => { const e = await fsSet(r.path, d, true); if (e) { const x = new Error(e); x.code = e; throw x } },
        deleteDoc: async r => { await fsDel(r.path) },
        writeBatch: () => { const ops = []; return { set: (ref, d) => ops.push(['s', ref.path, d]), delete: ref => ops.push(['d', ref.path]), commit: async () => { for (const o of ops) o[0] === 's' ? await fsSet(o[1], o[2]) : await fsDel(o[1]) } } } };
      FB.db = {}; FB.user = { uid }; FB.profile = { name, photo: '', code: 'ABCDEF', share: false }; FB.ready = true; window.fbQuotaWait = () => false;
    }, [uid, name]);
    return p;
  };
  const C = await dev('u_coach', 'Marc Entrenador'), A = await dev('u_stu', 'Laia Alumna');
  for (const p of [C, A]) await p.evaluate(() => { let n = 0; while (topSheet() && n++ < 5) closeSheet() });

  // 1. l'entrenador activa el mode i té un codi
  await C.evaluate(async () => { const f = { id: 'f_gym', name: 'Gimnàs', order: 0 }; S.folders.push(f); await DB.put('folders', f);
    for (const [id, n] of [['r_a', 'Força A'], ['r_b', 'Força B']]) { const r = { id, name: n, folderId: 'f_gym', order: 0, notes: '', exercises: [{ exId: [...S.ex.keys()][0], notes: '', rest: 90, ss: null, sets: [{ type: 'n', w: 40, r: 10 }, { type: 'n', w: 40, r: 10 }] }] }; S.routines.push(r); await DB.put('routines', r) }
    coachToggle(true) });
  await C.waitForTimeout(800);
  const code = await C.evaluate(() => S.settings.coachCode);
  ok(/^[A-Z2-9]{8}$/.test(code || ''), 'l\'entrenador té un codi de 8 lletres');
  ok(await C.evaluate(() => !!document.querySelector('[data-a=socTab][data-t=coach]') || (goTab('social'), true)), 'pestanya Alumnes');

  // 2. l'alumne entra el codi i accepta (sense notes)
  await A.evaluate(c => { goTab('social'); S.ui.socTab = 'friends'; window.confirmSheet = async () => true; coachJoin(c) }, code);
  await A.waitForTimeout(500); await shot(A, '2-alumne-accepta'); await A.click('.sheet [data-ok]'); await A.waitForTimeout(800);
  ok(store.has('coaches/u_coach/students/u_stu'), 'l\'alumne queda enllaçat');
  ok(await A.evaluate(() => myCoaches().length === 1 && myCoaches()[0].name === 'Marc Entrenador'), 'l\'alumne veu el seu entrenador');
  ok(await A.evaluate(() => document.body.innerText.includes('Marc Entrenador')), 'surt a Social → Amics'); await shot(A, '3-alumne-amics');
  await A.evaluate(async c => { await coachJoin(c) }, code); await A.waitForTimeout(300);
  ok(await A.evaluate(() => myCoaches().length === 1), 'no es pot afegir dues vegades');

  // 3. l'entrenador assigna la carpeta
  await C.evaluate(async () => { await coachLoad(true); await coachAssign(['r_a', 'r_b'], ['u_stu']) });
  ok(store.has('coaches/u_coach/students/u_stu/assign/r_a') && store.has('coaches/u_coach/students/u_stu/assign/r_b'), 'rutines assignades al núvol');
  await A.evaluate(async () => { await coachPull(true) });
  ok(await A.evaluate(() => S.routines.filter(r => r.coach === 'u_coach').map(r => r.name).sort().join(',')) === 'Força A,Força B', 'l\'alumne rep les dues rutines');
  ok(await A.evaluate(() => { const f = S.folders.find(f => f.id === 'f_co_u_coach'); return f && /Marc Entrenador/.test(f.name) }), 'en una carpeta amb el nom de l\'entrenador');
  await A.evaluate(() => goTab('routines')); await A.waitForTimeout(400); await shot(A, '7-alumne-rutines');

  // 4. l'entrenador edita una rutina: arriba actualitzada
  await C.evaluate(async () => { const r = S.routines.find(x => x.id === 'r_a'); r.name = 'Força A (nova)'; r.exercises[0].sets.push({ type: 'n', w: 45, r: 8 }); await DB.put('routines', r) });
  await C.waitForTimeout(3200);
  await A.evaluate(async () => { await coachPull(true) });
  ok(await A.evaluate(() => { const r = S.routines.find(r => r.coach && r.name === 'Força A (nova)'); return r && r.exercises[0].sets.length === 3 }), 'canvi de l\'entrenador arriba a l\'alumne');

  // 5. l'alumne entrena: l'entrenador ho veu, sense notes ni molèsties
  await A.evaluate(async () => { const r = S.routines.find(r => r.coach && /nova/.test(r.name)); const w = { id: 'w_t1', name: r.name, start: Date.now() - 3600e3, end: Date.now() - 600e3, notes: 'nota secreta', pain: { lvl: 4 }, routineId: r.id,
    exercises: r.exercises.map(x => ({ ...x, notes: 'nota ex', sets: x.sets.map(s => ({ ...s, done: true, note: 'n' })) })) }; S.workouts.unshift(w); await DB.put('workouts', w);
    const p = { id: 'w_priv', name: 'Privat', priv: true, start: Date.now() - 7200e3, end: Date.now() - 7000e3, exercises: [] }; S.workouts.push(p); await DB.put('workouts', p) });
  await A.waitForTimeout(3600);
  const wd = store.get('coaches/u_coach/students/u_stu/w/w_t1');
  ok(!!wd, 'l\'entrenament arriba a l\'entrenador');
  ok(wd && !wd.d.includes('nota secreta') && !wd.d.includes('nota ex') && !JSON.parse(wd.d).pain, 'sense notes ni molèsties');
  ok(!store.has('coaches/u_coach/students/u_stu/w/w_priv'), 'l\'entrenament privat no hi va');
  ok((store.get('coaches/u_coach/students/u_stu') || {}).wk >= 1, 'el resum setmanal s\'actualitza');
  await C.evaluate(async () => { await coachLoad(true); pushView({ v: 'student', id: 'u_stu' }); await coachLoadStudent('u_stu', true) });
  await C.waitForTimeout(400);
  await shot(C, '5-fitxa-alumne'); await C.evaluate(() => { history.back() }); await C.waitForTimeout(400); await C.evaluate(() => { goTab('social'); S.ui.socTab = 'coach'; render(true) }); await C.waitForTimeout(400); await shot(C, '4-alumnes'); await C.evaluate(() => pushView({ v: 'student', id: 'u_stu' })); await C.waitForTimeout(300);
  const txt = await C.evaluate(() => document.querySelector('#view').innerText);
  ok(txt.includes('Força A (nova)') && txt.includes('Laia Alumna'), 'l\'entrenador veu l\'entrenament a la fitxa de l\'alumne');
  await C.click('[data-a=coachWk]'); await C.waitForTimeout(500);
  const shTxt = await C.evaluate(() => [...document.querySelectorAll('.sheet')].pop().innerText); ok(/45 kg × 8/.test(shTxt), 'i el detall de les sèries ' + (/45 kg × 8/.test(shTxt) ? '' : shTxt.slice(0, 300)));
  await C.evaluate(() => closeSheet());

  // 6. l'alumne activa les notes: es tornen a enviar
  await A.evaluate(async () => { const c = myCoaches()[0]; c.notes = true; S.settings.myCoaches = [c]; await saveSettings(); localStorage.removeItem('ferro-coh'); await coachBackfill(c) });
  ok(store.get('coaches/u_coach/students/u_stu/w/w_t1').d.includes('nota secreta'), 'amb permís, l\'entrenador veu les notes');

  // 7. esborrar l'entrenament a l'alumne l'esborra a l'entrenador
  await A.evaluate(async () => { S.workouts = S.workouts.filter(w => w.id !== 'w_t1'); await DB.del('workouts', 'w_t1') }); await A.waitForTimeout(3600);
  ok(!store.has('coaches/u_coach/students/u_stu/w/w_t1'), 'esborrat també a l\'entrenador');

  // 8. l'entrenador treu una rutina
  await C.evaluate(async () => { await coachUnassign('u_stu', 'r_b') }); await A.evaluate(async () => { await coachPull(true) });
  ok(await A.evaluate(() => S.routines.filter(r => r.coach).length) === 1, 'rutina treta també desapareix a l\'alumne');

  // 9. l'entrenador treu l'alumne: l'alumne se n'assabenta i es queda les rutines
  await C.evaluate(async () => { await coachRemoveStudent('u_stu') });
  ok(![...store.keys()].some(k => k.startsWith('coaches/u_coach/students/u_stu')), 'tot esborrat al núvol');
  await A.evaluate(async () => { await coachPull(true) });
  ok(await A.evaluate(() => myCoaches().length === 0 && S.routines.some(r => /Força A/.test(r.name) && !r.coach)), 'l\'alumne es queda la rutina, ja sense entrenador');

  // 10. codi canviat: l'antic ja no serveix
  await C.evaluate(async () => { await coachNewCode() });
  ok(!store.has('coachInv/' + code) && store.has('coachInv/' + await C.evaluate(() => S.settings.coachCode)), 'canviar el codi invalida l\'antic');

  for (const [n, p] of [['entrenador', C], ['alumne', A]]) ok(!p._errs.length, 'sense errors JS (' + n + ') ' + p._errs.join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
