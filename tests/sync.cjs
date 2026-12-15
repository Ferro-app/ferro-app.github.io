// Proves de sincronització amb dos dispositius i un Firestore fals (en memòria, aquí al Node)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++ };
(async () => {
  const store = new Map(); // path -> data
  const b = await chromium.launch({ args: ['--disable-3d-apis'] });
  const dev = async (name, skew = 0) => {
    const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p._errs = errs;
    await p.exposeFunction('fsQuery', (path, cons) => [...store.entries()].filter(([k]) => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/'))
      .filter(([, d]) => cons.every(c => c.t !== 'where' || (c.op === '>' ? d[c.f] > c.v : c.op === 'in' ? c.v.includes(d[c.f]) : d[c.f] === c.v)))
      .slice(0, (cons.find(c => c.t === 'limit') || {}).n || 1e9).map(([k, d]) => ({ path: k, d })));
    await p.exposeFunction('fsCommit', ops => { for (const o of ops) { if (o.del) store.delete(o.path); else store.set(o.path, JSON.parse(JSON.stringify(o.d))) } return true });
    await p.addInitScript(skew => { localStorage.setItem('ferro-fb', '1'); if (skew) { const N = Date.now; Date.now = () => N() + skew } }, skew);
    await p.goto(BASE); await p.waitForTimeout(2000);
    await p.evaluate(() => {
      S.settings.onboarded = true;
      const P = (...a) => a.filter(x => typeof x === 'string').join('/');
      FB.m = { collection: (db, ...a) => ({ path: P(...a) }), doc: (db, ...a) => ({ path: P(...a) }), where: (f, op, v) => ({ t: 'where', f, op, v }), limit: n => ({ t: 'limit', n }),
        query: (c, ...cons) => ({ path: c.path, cons }),
        getDocs: async q => { const r = await fsQuery(q.path, q.cons || []); return { docs: r.map(x => ({ id: x.path.split('/').pop(), data: () => x.d, ref: { path: x.path } })) } },
        writeBatch: () => { const ops = []; return { set: (ref, d) => ops.push({ path: ref.path, d }), delete: ref => ops.push({ path: ref.path, del: 1 }), commit: () => fsCommit(ops) } } };
      FB.db = {}; FB.user = { uid: 'u1' }; FB.ready = true; window.fbQuotaWait = () => false;
    });
    p.sync = () => p.evaluate(async () => { SYNC.pulledAt = 0; await syncStart() });
    return p;
  };
  const A = await dev('A'), B = await dev('B');
  const folders = p => p.evaluate(() => S.folders.map(f => f.name).sort().join(','));
  const routine = (p, id) => p.evaluate(id => { const r = S.routines.find(x => x.id === id); return r ? r.name : null }, id);

  // 1. A crea dades abans d'entrar; primera sincronització
  await A.evaluate(async () => { for (const n of ['F1', 'F2', 'F3']) { const f = { id: 'f_' + n, name: n, order: 0 }; S.folders.push(f); await DB.put('folders', f) }
    const r = { id: 'r_1', name: 'Rutina A', folderId: 'f_F1', exercises: [] }; S.routines.push(r); await DB.put('routines', r);
    const w = { id: 'w_1', name: 'Entreno', start: Date.now() - 3600e3, end: Date.now(), exercises: [] }; S.workouts.unshift(w); await DB.put('workouts', w) });
  await A.sync(); await B.sync();
  ok(await folders(B) === 'F1,F2,F3', 'B rep les carpetes de A');
  ok(await routine(B, 'r_1') === 'Rutina A', 'B rep la rutina');
  ok(await B.evaluate(() => S.workouts.some(w => w.id === 'w_1')), 'B rep l\'entrenament');

  // 2. A reordena (canvi antic pendent, sense connexió); B esborra F2 després; A torna: l'esborrat guanya
  await A.evaluate(async () => { localStorage.removeItem('ferro-fb') });
  await A.evaluate(async () => { S.folders.forEach((x, k) => x.order = k); await DB.putMany('folders', S.folders) });
  await A.waitForTimeout(300);
  await B.evaluate(async () => { const f = S.folders.find(x => x.name === 'F2'); S.folders = S.folders.filter(x => x !== f); await DB.del('folders', f.id) });
  await B.sync();
  await A.evaluate(() => localStorage.setItem('ferro-fb', '1')); await A.sync(); await B.sync();
  ok(await folders(A) === 'F1,F3', 'esborrat a B: també desapareix a A (tot i tenir-la pendent)');
  ok(await folders(B) === 'F1,F3', 'i no reapareix a B');

  // 3. Còpia antiga que arriba tard no trepitja una de nova
  await B.evaluate(async () => { const r = S.routines.find(x => x.id === 'r_1'); r.name = 'Nova B'; await DB.put('routines', r) }); await B.sync();
  await A.evaluate(async () => { const k = JSON.stringify(['routines', 'r_1']); SYNC.q.add(k); SYNC.qt[k] = Date.now() - 3600e3; syncSaveQ() }); // canvi vell pendent
  await A.sync(); await B.sync();
  ok(await routine(A, 'r_1') === 'Nova B' && await routine(B, 'r_1') === 'Nova B', 'el canvi més nou guanya a tots dos');

  // 4. Edició a A amb B sense connexió i després B edita una altra cosa: tot es combina
  await A.evaluate(async () => { const w = S.workouts.find(x => x.id === 'w_1'); w.name = 'Editat A'; await DB.put('workouts', w) }); await A.sync();
  await B.evaluate(async () => { const m = { id: 'm_1', date: Date.now(), weight: 70 }; S.measures.unshift(m); await DB.put('measures', m) }); await B.sync(); await A.sync();
  ok(await B.evaluate(() => S.workouts.find(x => x.id === 'w_1').name) === 'Editat A', 'B rep l\'edició de A');
  ok(await A.evaluate(() => S.measures.some(m => m.id === 'm_1')), 'A rep la mesura de B');

  // 5. Sincronització desactivada a B: els canvis no es perden en tornar-la a activar
  await B.evaluate(async () => { S.settings.sync = false; await saveSettings(); const r = S.routines.find(x => x.id === 'r_1'); r.name = 'Offline B'; await DB.put('routines', r) });
  await B.evaluate(async () => { S.settings.sync = true; await saveSettings(); localStorage.removeItem('ferro-sync-init') }); await B.sync(); await A.sync();
  ok(await routine(A, 'r_1') === 'Offline B', 'canvi fet amb la sincronització apagada arriba en reactivar-la');

  // 6. Esborrar un entrenament i la configuració
  await A.evaluate(async () => { S.workouts = S.workouts.filter(w => w.id !== 'w_1'); await DB.del('workouts', 'w_1'); S.settings.weekGoal = 5; await saveSettings() }); await A.sync(); await B.sync();
  ok(!await B.evaluate(() => S.workouts.some(w => w.id === 'w_1')), 'entrenament esborrat a A també a B');
  ok(await B.evaluate(() => S.settings.weekGoal) === 5, 'configuració (objectiu setmanal) sincronitzada');
  // 7. Dos ajustos diferents canviats alhora en dos dispositius: es conserven tots dos
  await A.evaluate(async () => { S.settings.weekGoal = 4; await saveSettings() });
  await B.evaluate(async () => { S.settings.rest = 150; await saveSettings() });
  await A.sync(); await B.sync(); await A.sync();
  ok(await A.evaluate(() => S.settings.weekGoal === 4 && S.settings.rest === 150), 'ajustos diferents canviats alhora: A els té tots dos');
  ok(await B.evaluate(() => S.settings.weekGoal === 4 && S.settings.rest === 150), 'ajustos diferents canviats alhora: B els té tots dos');

  // 8. Edició feta mentre s'envia (o es rep) un lot: no es perd
  await A.evaluate(async () => { const r = S.routines.find(x => x.id === 'r_1'); r.name = 'Envia 1'; await DB.put('routines', r);
    const C0 = window.fsCommit; window.fsCommit = async ops => { const res = await C0(ops); const r2 = S.routines.find(x => x.id === 'r_1'); r2.name = 'Envia 2'; await DB.put('routines', r2); window.fsCommit = C0; return res };
    SYNC.pulledAt = Date.now(); await syncPush(); window.fsCommit = C0; await syncPush() });
  await B.sync();
  ok(await routine(B, 'r_1') === 'Envia 2', 'canvi fet durant la pujada també arriba');
  await B.evaluate(async () => { const r = S.routines.find(x => x.id === 'r_1'); r.name = 'De B'; await DB.put('routines', r) }); await B.sync();
  await A.evaluate(async () => { const G = DB.get; let once = 0; DB.get = async (st, id) => { if (!once++) { const m = { id: 'm_2', date: Date.now(), weight: 71 }; S.measures.unshift(m); await DB.put('measures', m) } return G.call(DB, st, id) };
    SYNC.pulledAt = 0; await syncPull(false); DB.get = G; await syncPush() });
  await B.sync();
  ok(await B.evaluate(() => S.measures.some(m => m.id === 'm_2')), 'canvi fet mentre es rebien dades també es puja');

  // 7. Dispositiu nou entra quan ja hi ha dades
  const C = await dev('C', -60 * 1000); await C.sync();
  ok(await folders(C) === 'F1,F3' && await routine(C, 'r_1') === 'De B', 'un tercer dispositiu ho rep tot igual');
  for (const p of [A, B, C]) ok(!p._errs.length, 'sense errors JS: ' + (p._errs[0] || ''));
  await b.close(); if (fails) { console.log(fails + ' errors'); process.exit(1) }
})();
