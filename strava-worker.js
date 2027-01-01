// Ferro · Worker de Cloudflare (pla gratuït). Fa quatre coses:
//  1) POST /         intercanvi de tokens de Strava. Variable STRAVA_CLIENT_ID i secret STRAVA_CLIENT_SECRET.
//  2) POST /notify   avisos als amics amb Firebase Cloud Messaging. Comprova a Firestore que l'acció és real abans d'enviar res.
//                    Secret FIREBASE_SA = el JSON sencer d'un compte de servei del projecte ferro-app-1.
//  3) /unsub         baixa dels correus amb un toc (enllaç signat).
//  4) Cada hora (Cron Trigger "0 * * * *"): «m'agrada» agrupats, avisos retinguts per les hores de silenci i correus
//                    (resum setmanal, mensual i sol·licituds pendents). Secret BREVO_KEY (clau d'API de Brevo).
// Les preferències de cada persona són a notif/{uid}; només les llegeix el propietari i aquest Worker.
const ORIGINS = ['https://ferro-app.github.io'];
const PROJECT = 'ferro-app-1';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const SITE = 'https://ferro-app.github.io/';
const MAIL_FROM = { name: 'Ferro', email: 'ferro.app.contact@gmail.com' };
const okId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(s);

// Límit senzill per clau (IP o usuari), per instància del Worker
const HITS = new Map();
function tooMany(key, max = 20, w = 600000) { const now = Date.now(); const a = (HITS.get(key) || []).filter(t => now - t < w); a.push(now); HITS.set(key, a);
  if (HITS.size > 5000) for (const [k, v] of HITS) if (now - v[v.length - 1] > w) HITS.delete(k); return a.length > max; }

/* ---------- utilitats ---------- */
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(enc.encode(s));
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Google: token del compte de servei ---------- */
let SA_TOK = { t: '', exp: 0 };
async function saToken(env) {
  if (SA_TOK.t && Date.now() < SA_TOK.exp - 60000) return SA_TOK.t;
  const sa = JSON.parse(env.FIREBASE_SA); const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64uStr(JSON.stringify({ iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging' }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + body + '.' + b64u(sig) }) });
  const j = await r.json(); if (!j.access_token) throw new Error('sa token');
  SA_TOK = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }; return SA_TOK.t;
}

/* ---------- Firebase Auth: comprova el token de qui fa la petició ---------- */
let JWKS = { k: null, exp: 0 };
async function verifyIdToken(tok) { try { return await verifyIdToken2(tok); } catch { return null; } }
async function verifyIdToken2(tok) {
  const [h, p, s] = String(tok || '').split('.'); if (!h || !p || !s) return null;
  const head = JSON.parse(new TextDecoder().decode(unb64u(h))); const pay = JSON.parse(new TextDecoder().decode(unb64u(p)));
  if (head.alg !== 'RS256') return null;
  if (!JWKS.k || Date.now() > JWKS.exp) { const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); JWKS = { k: (await r.json()).keys || [], exp: Date.now() + 3600e3 }; }
  const jwk = JWKS.k.find(k => k.kid === head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(s), enc.encode(h + '.' + p))) return null;
  const now = Date.now() / 1000;
  if (pay.aud !== PROJECT || pay.iss !== 'https://securetoken.google.com/' + PROJECT || !(pay.exp > now) || pay.iat > now + 300 || !okId(pay.sub)) return null;
  return pay.sub;
}

/* ---------- Firestore (REST) ---------- */
function fromFs(v) {
  if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return +v.integerValue; if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) return fields(v.mapValue.fields || {}); if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFs); return null;
}
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromFs(v)]));
function toFs(v) {
  if (v === null || v === undefined) return { nullValue: null }; if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v }; if (Array.isArray(v)) return { arrayValue: { values: v.map(toFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFs(x)])) } };
}
async function fsGet(env, path) {
  const r = await fetch(`${FS}/${path}`, { headers: { Authorization: 'Bearer ' + await saToken(env) } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('fs get ' + r.status); return fields((await r.json()).fields);
}
async function fsList(env, path) {
  const out = []; let pt = '';
  for (let i = 0; i < 20; i++) { const r = await fetch(`${FS}/${path}?pageSize=300${pt ? '&pageToken=' + pt : ''}`, { headers: { Authorization: 'Bearer ' + await saToken(env) } });
    if (!r.ok) break; const j = await r.json(); for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...fields(d.fields) }); if (!(pt = j.nextPageToken)) break; }
  return out;
}
async function fsPatch(env, path, obj) {
  const mask = Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent('`' + k + '`')).join('&');
  const r = await fetch(`${FS}/${path}?${mask}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + await saToken(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toFs(v)])) }) });
  if (!r.ok) throw new Error('fs patch ' + r.status);
}
async function fsWhere(env, coll, field, value) {
  const r = await fetch(`${FS}:runQuery`, { method: 'POST', headers: { Authorization: 'Bearer ' + await saToken(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: toFs(value) } }, limit: 50 } }) });
  if (!r.ok) return []; return (await r.json()).filter(x => x.document).map(x => fields(x.document.fields));
}

/* ---------- textos ---------- */
const TX = {
  ca: { freq: n => [`${n} et vol afegir com a amic`, 'Obre Ferro per acceptar-ho'], facc: n => [`${n} ha acceptat la teva sol·licitud`, 'Ara sou amics a Ferro 🤝'],
    comment: (n, x) => [`${n} ha comentat el teu entrenament`, x], likes: k => [`👊 ${k === 1 ? '1 amic t\'ha xocat el puny' : k + ' amics t\'han xocat el puny'}`, 'Els teus amics t\'animen a Ferro'],
    chal: n => [`${n} ha completat el repte de la setmana 🏆`, 'I tu, com vas?'] },
  es: { freq: n => [`${n} quiere añadirte como amigo`, 'Abre Ferro para aceptarlo'], facc: n => [`${n} ha aceptado tu solicitud`, 'Ya sois amigos en Ferro 🤝'],
    comment: (n, x) => [`${n} ha comentado tu entrenamiento`, x], likes: k => [`👊 ${k === 1 ? '1 amigo te ha chocado el puño' : k + ' amigos te han chocado el puño'}`, 'Tus amigos te animan en Ferro'],
    chal: n => [`${n} ha completado el reto de la semana 🏆`, '¿Y tú, cómo vas?'] },
  en: { freq: n => [`${n} wants to add you as a friend`, 'Open Ferro to accept'], facc: n => [`${n} accepted your friend request`, 'You are now friends on Ferro 🤝'],
    comment: (n, x) => [`${n} commented on your workout`, x], likes: k => [`👊 ${k === 1 ? '1 friend gave you a fist bump' : k + ' friends gave you a fist bump'}`, 'Your friends are cheering you on in Ferro'],
    chal: n => [`${n} completed this week's challenge 🏆`, 'How about you?'] },
};
const tx = l => TX[l] || TX.ca;
const localNow = tz => new Date(Date.now() + (tz || 0) * 60000); // es llegeix amb getUTC*
const quiet = (p, tz) => { const h = localNow(tz).getUTCHours(), a = p.qs ?? 22, b = p.qe ?? 8; return a === b ? false : a < b ? h >= a && h < b : h >= a || h < b; };

/* ---------- enviament push ---------- */
async function push(env, uid, nd, m) {
  const toks = (nd.tokens || []).filter(x => typeof x === 'string'); if (!toks.length) return;
  const bad = [];
  for (const token of toks) {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { method: 'POST',
      headers: { Authorization: 'Bearer ' + await saToken(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token, data: { title: m.title, body: m.body || '', url: SITE + '#social', tag: m.tag || 'ferro', v: 'social' },
        android: { priority: 'high', notification: { title: m.title, body: m.body || '', channel_id: 'ferro', tag: m.tag || 'ferro' } },
        webpush: { headers: { Urgency: 'normal', TTL: '86400' } } } }) });
    if (r.status === 404 || r.status === 400) { const e = await r.text(); if (/UNREGISTERED|registration token|INVALID_ARGUMENT/.test(e)) bad.push(token); }
  }
  if (bad.length) await fsPatch(env, 'notif/' + uid, { tokens: toks.filter(x => !bad.includes(x)) });
}
async function deliver(env, uid, pref, m) {
  const nd = await fsGet(env, 'notif/' + uid); if (!nd || !nd.p || !nd.p[pref]) return;
  if (quiet(nd.p, nd.tz)) { const q = (nd.q || []).slice(-19); q.push(m); await fsPatch(env, 'notif/' + uid, { q }); return; }
  await push(env, uid, nd, m);
}
const nameOf = async (env, uid) => { const u = await fsGet(env, 'users/' + uid).catch(() => null); return String((u && u.name) || 'Algú').slice(0, 40); };

/* ---------- POST /notify ---------- */
async function notify(req, env) {
  const me = await verifyIdToken((req.headers.get('Authorization') || '').replace(/^Bearer /, '')); if (!me) return 401;
  if (tooMany('u:' + me, 30)) return 429;
  let b; try { b = await req.json(); } catch { return 400; }
  const type = b.type, to = b.to;
  if (type === 'chal') {
    const u = await fsGet(env, 'users/' + me); const st = (u && u.stats) || {}; if (!(st.wk >= st.goal && st.goal > 0)) return 204;
    const mine = await fsGet(env, 'notif/' + me) || {}; if (mine.chalSent === st.wks) return 204;
    await fsPatch(env, 'notif/' + me, { chalSent: st.wks || 0, kind: 'notif' });
    const nm = String(u.name || 'Algú').slice(0, 40);
    for (const f of (await fsList(env, `users/${me}/friends`)).slice(0, 100)) {
      if (!okId(f.id)) continue; const nd = await fsGet(env, 'notif/' + f.id); if (!nd) continue; const [title, body] = tx(nd.lang).chal(nm); await deliver(env, f.id, 'chal', { title, body, tag: 'chal' });
    }
    return 204;
  }
  if (type === 'test') { // «Prova-ho»: un avís i (si hi ha correu activat) un correu a un mateix, com a molt 3 per hora
    if (tooMany('t:' + me, 3, 3600000)) return 429; const nd = await fsGet(env, 'notif/' + me); if (!nd) return 404;
    const L = MT[nd.lang] || MT.ca; const T = { ca: ['Ferro funciona ✓', 'Així et sortiran els avisos.'], es: ['Ferro funciona ✓', 'Así te saldrán los avisos.'], en: ['Ferro works ✓', 'This is how alerts will look.'] }[nd.lang] || ['Ferro funciona ✓', 'Així et sortiran els avisos.'];
    await push(env, me, nd, { title: T[0], body: T[1], tag: 'test' });
    if (b.mail && nd.email && env.BREVO_KEY) { const off = await unsubUrl(env, new URL(req.url).origin, me, 'all');
      await sendMail(env, nd.email, T[0], mailHtml(L, T[0], `<p>${esc(T[1])}</p>`, off, off), off); }
    return 204;
  }
  if (!okId(to) || to === me) return 400;
  if (await fsGet(env, `users/${to}/blocked/${me}`)) return 204;
  const wid = b.wid, cid = b.cid;
  if (type === 'freq') { if (!await fsGet(env, `requests/${me}_${to}`)) return 204; }
  else if (type === 'facc') { if (!await fsGet(env, `users/${to}/friends/${me}`)) return 204; }
  else if (type === 'comment') { if (!okId(wid) || !okId(cid)) return 400; const c = await fsGet(env, `users/${to}/workouts/${wid}/comments/${cid}`); if (!c || c.by !== me) return 204; b.text = String(c.text || '').slice(0, 120); }
  else if (type === 'like') { if (!okId(wid)) return 400; if (!await fsGet(env, `users/${to}/workouts/${wid}/likes/${me}`)) return 204;
    const nd = await fsGet(env, 'notif/' + to); if (!nd || !nd.p || !nd.p.likes) return 204; const lq = nd.likeQ || {};
    await fsPatch(env, 'notif/' + to, { likeQ: { n: (lq.n || 0) + 1 } }); return 204; }
  else return 400;
  const nd = await fsGet(env, 'notif/' + to); if (!nd) return 204;
  const nm = await nameOf(env, me); const T = tx(nd.lang);
  const [title, body] = type === 'comment' ? T.comment(nm, b.text) : T[type](nm);
  await deliver(env, to, type, { title, body, tag: type + (wid ? ':' + wid : '') });
  return 204;
}

/* ---------- correus ---------- */
async function unsubKey(env) { const raw = await crypto.subtle.digest('SHA-256', enc.encode('ferro-unsub:' + JSON.parse(env.FIREBASE_SA).private_key));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function unsubUrl(env, base, uid, k) { const s = b64u(await crypto.subtle.sign('HMAC', await unsubKey(env), enc.encode(uid + ':' + k))); return `${base}/unsub?u=${uid}&k=${k}&s=${s}`; }
const MT = {
  ca: { wk: 'La teva setmana a Ferro', mo: 'El teu mes a Ferro', req: 'Tens sol·licituds d\'amistat a Ferro', hi: n => n ? `Hola, ${n}!` : 'Hola!',
    tr: 'entrenaments', time: 'temps', vol: 'volum', km: 'km', prs: 'rècords', streak: n => `Ratxa: ${n} setmanes seguides`, goal: g => `Objectiu: ${g} per setmana`,
    none: 'Aquesta setmana no has registrat cap entrenament. Una sessió curta ja compta!', noneMo: 'Aquest mes no has registrat cap entrenament. Una sessió curta ja compta!', open: 'Obre Ferro', reqs: 'Volen ser amics teus:', off: 'Donar-me de baixa d\'aquests correus', offAll: 'de tots els correus' },
  es: { wk: 'Tu semana en Ferro', mo: 'Tu mes en Ferro', req: 'Tienes solicitudes de amistad en Ferro', hi: n => n ? `¡Hola, ${n}!` : '¡Hola!',
    tr: 'entrenamientos', time: 'tiempo', vol: 'volumen', km: 'km', prs: 'récords', streak: n => `Racha: ${n} semanas seguidas`, goal: g => `Objetivo: ${g} por semana`,
    none: 'Esta semana no has registrado ningún entrenamiento. ¡Una sesión corta ya cuenta!', noneMo: 'Este mes no has registrado ningún entrenamiento. ¡Una sesión corta ya cuenta!', open: 'Abrir Ferro', reqs: 'Quieren ser tus amigos:', off: 'Darme de baja de estos correos', offAll: 'de todos los correos' },
  en: { wk: 'Your week on Ferro', mo: 'Your month on Ferro', req: 'You have friend requests on Ferro', hi: n => n ? `Hi ${n}!` : 'Hi!',
    tr: 'workouts', time: 'time', vol: 'volume', km: 'km', prs: 'records', streak: n => `Streak: ${n} weeks in a row`, goal: g => `Goal: ${g} per week`,
    none: 'You didn\'t log any workouts this week. A short session still counts!', noneMo: 'You didn\'t log any workouts this month. A short session still counts!', open: 'Open Ferro', reqs: 'They want to be your friends:', off: 'Unsubscribe from these emails', offAll: 'from all emails' },
};
function mailHtml(L, title, inner, offUrl, offAllUrl) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f3f3f5;font-family:Arial,Helvetica,sans-serif;color:#15161a"><div style="max-width:520px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:14px;padding:24px"><div style="font-size:13px;color:#ff6b2c;font-weight:bold;letter-spacing:1px">FERRO</div><h1 style="font-size:22px;margin:6px 0 16px">${esc(title)}</h1>${inner}
<p style="margin:22px 0 0"><a href="${SITE}" style="background:#ff6b2c;color:#1d0d00;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px;display:inline-block">${esc(L.open)}</a></p></div>
<p style="font-size:12px;color:#888;text-align:center;margin-top:14px"><a href="${offUrl}" style="color:#888">${esc(L.off)}</a> · <a href="${offAllUrl}" style="color:#888">${esc(L.offAll)}</a></p></div></body></html>`;
}
const box = (v, l) => `<td style="padding:10px;background:#f6f6f8;border-radius:10px;text-align:center"><div style="font-size:22px;font-weight:bold">${esc(v)}</div><div style="font-size:12px;color:#666">${esc(l)}</div></td>`;
function statsHtml(L, s, unit) { const vol = unit === 'lb' ? Math.round((s.vol || 0) * 2.20462) : s.vol || 0;
  const t = `${Math.floor((s.min || 0) / 60)} h ${(s.min || 0) % 60} min`; const cells = [box(s.n || 0, L.tr), box(t, L.time)];
  if (vol) cells.push(box(vol >= 10000 ? (vol / 1000).toFixed(1) + ' t' : vol + ' ' + (unit || 'kg'), L.vol)); if (s.km) cells.push(box(s.km, L.km)); if (s.prs) cells.push(box(s.prs, L.prs));
  return `<table style="width:100%;border-spacing:6px"><tr>${cells.join('')}</tr></table>`; }
async function sendMail(env, to, subject, html, offUrl) {
  if (!env.BREVO_KEY) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env.BREVO_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ sender: MAIL_FROM, to: [{ email: to }], subject, htmlContent: html, headers: { 'List-Unsubscribe': `<${offUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }) });
  return r.ok;
}
const ymd = d => d.toISOString().slice(0, 10);

/* ---------- cada hora ---------- */
async function hourly(env, base) {
  const all = await fsList(env, 'notif');
  for (const nd of all) {
    try {
      const uid = nd.id; if (!okId(uid)) continue; const p = nd.p || {}; const ln = localNow(nd.tz); const h = ln.getUTCHours(); const qt = quiet(p, nd.tz);
      const T = tx(nd.lang); const L = MT[nd.lang] || MT.ca; const upd = {};
      // avisos retinguts per les hores de silenci
      if (!qt && (nd.q || []).length) { const q = nd.q.slice(-3); for (const m of q) await push(env, uid, nd, m); upd.q = []; }
      // «m'agrada» agrupats, a partir de les 19 h
      if (!qt && h >= 19 && nd.likeQ && nd.likeQ.n > 0) { const [title, body] = T.likes(nd.likeQ.n); if (p.likes) await push(env, uid, nd, { title, body, tag: 'likes' }); upd.likeQ = { n: 0 }; }
      const mail = nd.mail || {}; const sent = nd.mailed || {}; const em = typeof nd.email === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nd.email) ? nd.email : '';
      if (em && env.BREVO_KEY) {
        // es marca com a enviat ABANS d'enviar: si el Worker s'atura a mig camí (límits del pla gratuït), millor perdre un correu que enviar-lo cada hora
        const claim = async () => { await fsPatch(env, 'notif/' + uid, { mailed: sent }); nd.mailed = JSON.parse(JSON.stringify(sent)); };
        const hi = `<p style="margin:0 0 14px">${esc(L.hi(String(nd.name || '').split(' ')[0]))}</p>`; const dg = nd.dg || {};
        // resum setmanal: dilluns a partir de les 8 h
        const mon = new Date(ln); mon.setUTCDate(ln.getUTCDate() - ((ln.getUTCDay() + 6) % 7)); const thisWk = ymd(mon);
        const prevMon = new Date(mon); prevMon.setUTCDate(mon.getUTCDate() - 7);
        // dades del període que s'acaba: el resum «anterior» o el «en curs» que l'app va enviar abans que s'acabés.
        // Si no n'hi ha cap i l'app s'ha obert durant el període, s'espera (millor no enviar-lo que dir que no has entrenat)
        const toEpoch = d => d.getTime() - (nd.tz || 0) * 60000;
        const pick = (k, a, b, c, d2, from) => dg[a] === k ? dg[b] || { n: 0 } : dg[c] === k ? dg[d2] || { n: 0 } : (nd.seen || 0) < from ? { n: 0 } : null;
        const sW = mail.week && ln.getUTCDay() === 1 && h >= 8 && sent.wk !== thisWk ? pick(ymd(prevMon), 'wk', 'w', 'cw', 'c', toEpoch(prevMon)) : null;
        if (sW) {
          const s = sW;
          const inner = hi + (s.n ? statsHtml(L, s, dg.unit) : `<p>${esc(L.none)}</p>`) + `<p style="font-size:14px;color:#444;margin:14px 0 0">${esc(L.streak(dg.streak || 0))} · ${esc(L.goal(dg.goal || 2))}</p>`;
          sent.wk = thisWk; await claim(); const off = await unsubUrl(env, base, uid, 'week'); await sendMail(env, em, L.wk, mailHtml(L, L.wk, inner, off, await unsubUrl(env, base, uid, 'all')), off);
        }
        // resum del mes: el dia 1 a partir de les 9 h
        const pm = new Date(Date.UTC(ln.getUTCFullYear(), ln.getUTCMonth() - 1, 1)); const pmKey = pm.toISOString().slice(0, 7);
        const sM = mail.month && ln.getUTCDate() === 1 && h >= 9 && sent.mo !== pmKey ? pick(pmKey, 'mo', 'm', 'cm', 'cmm', toEpoch(pm)) : null;
        if (sM) {
          const s = sM;
          const inner = hi + (s.n ? statsHtml(L, s, dg.unit) : `<p>${esc(L.noneMo)}</p>`);
          sent.mo = pmKey; await claim(); const off = await unsubUrl(env, base, uid, 'month'); await sendMail(env, em, L.mo, mailHtml(L, L.mo, inner, off, await unsubUrl(env, base, uid, 'all')), off);
        }
        // sol·licituds pendents si fa 3 dies que no obre l'app (com a molt un cop per setmana)
        if (mail.req && h >= 10 && h < 21 && Date.now() - (nd.seen || 0) > 3 * 864e5 && Date.now() - (sent.req || 0) > 7 * 864e5) {
          const rq = (await fsWhere(env, 'requests', 'to', uid)).filter(r => okId(r.from));
          if (rq.length) { const inner = hi + `<p>${esc(L.reqs)}</p><ul>${rq.slice(0, 10).map(r => `<li>${esc(String(r.fromName || '?').slice(0, 40))}</li>`).join('')}</ul>`;
            sent.req = Date.now(); await claim(); const off = await unsubUrl(env, base, uid, 'req'); await sendMail(env, em, L.req, mailHtml(L, L.req, inner, off, await unsubUrl(env, base, uid, 'all')), off); }
        }
        if (JSON.stringify(sent) !== JSON.stringify(nd.mailed || {})) upd.mailed = sent;
      }
      if (Object.keys(upd).length) await fsPatch(env, 'notif/' + uid, upd);
    } catch (e) { console.log('notif', nd.id, e.message); }
  }
}

/* ---------- baixa ---------- */
const PAGE = (msg) => new Response(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ferro</title></head><body style="font-family:Arial,sans-serif;background:#0e0f12;color:#eee;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:20px"><div><h2>Ferro</h2><p>${msg}</p><p><a style="color:#ff6b2c" href="${SITE}">ferro-app.github.io</a></p></div></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
async function unsub(url, env) {
  const u = url.searchParams.get('u'), k = url.searchParams.get('k'), s = url.searchParams.get('s') || '';
  if (!okId(u) || !['week', 'month', 'req', 'all'].includes(k)) return PAGE('Enllaç no vàlid · Enlace no válido · Invalid link');
  let ok = false; try { ok = await crypto.subtle.verify('HMAC', await unsubKey(env), unb64u(s), enc.encode(u + ':' + k)); } catch {}
  if (!ok) return PAGE('Enllaç no vàlid · Enlace no válido · Invalid link');
  const nd = await fsGet(env, 'notif/' + u); if (nd) { const mail = { week: false, month: false, req: false, ...(nd.mail || {}) }; if (k === 'all') { mail.week = mail.month = mail.req = false; } else mail[k] = false; await fsPatch(env, 'notif/' + u, { mail }); }
  return PAGE('Fet: ja no rebràs aquests correus. Pots tornar-los a activar a Ferro → Configuració → Notificacions.<br><br>Hecho: ya no recibirás estos correos.<br>Done: you won\'t get these emails anymore.');
}

/* ---------- Strava ---------- */
async function strava(req, env, cors) {
  let b; try { b = await req.json(); } catch { return new Response('Bad request', { status: 400, headers: cors }); }
  const p = new URLSearchParams({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET });
  const okStr = v => typeof v === 'string' && /^[A-Za-z0-9]{10,100}$/.test(v);
  if (b.grant_type === 'authorization_code' && okStr(b.code)) { p.set('grant_type', 'authorization_code'); p.set('code', b.code); }
  else if (b.grant_type === 'refresh_token' && okStr(b.refresh_token)) { p.set('grant_type', 'refresh_token'); p.set('refresh_token', b.refresh_token); }
  else return new Response('Bad request', { status: 400, headers: cors });
  const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', body: p });
  return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/unsub' && (req.method === 'GET' || req.method === 'POST')) return unsub(url, env);
    const origin = req.headers.get('Origin') || '';
    const ok = ORIGINS.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('Forbidden', { status: 403, headers: cors });
    if (tooMany('ip:' + (req.headers.get('CF-Connecting-IP') || '?'), url.pathname === '/notify' ? 60 : 20)) return new Response('Too many requests', { status: 429, headers: { ...cors, 'Retry-After': '600' } });
    if (url.pathname === '/notify') {
      if (!env.FIREBASE_SA) return new Response(null, { status: 204, headers: cors });
      let st = 500; try { st = await notify(req, env); } catch (e) { console.log('notify', e.message); }
      return new Response(null, { status: st, headers: cors });
    }
    return strava(req, env, cors);
  },
  async scheduled(ev, env, ctx) {
    if (!env.FIREBASE_SA) return;
    ctx.waitUntil(hourly(env, 'https://ferro-strava.ferro-app.workers.dev'));
  },
};
