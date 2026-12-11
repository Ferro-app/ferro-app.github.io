// Ferro · intercanvi de tokens de Strava (Cloudflare Worker, pla gratuït).
// Guarda el Client Secret com a secret del Worker (STRAVA_CLIENT_SECRET) i el Client ID com a variable (STRAVA_CLIENT_ID).
// Només accepta peticions de la web de Ferro i només fa dues coses: canviar el codi d'autorització per tokens i renovar-los.
const ORIGINS = ['https://ferro-app.github.io'];
// Límit senzill per IP (per instància del Worker): 20 peticions cada 10 minuts. Per a més control, Cloudflare té regles de límit gratuïtes al tauler.
const HITS = new Map();
function tooMany(ip) { const now = Date.now(), w = 600000; const a = (HITS.get(ip) || []).filter(t => now - t < w); a.push(now); HITS.set(ip, a);
  if (HITS.size > 5000) for (const [k, v] of HITS) if (now - v[v.length - 1] > w) HITS.delete(k); return a.length > 20; }
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const ok = ORIGINS.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('Forbidden', { status: 403, headers: cors });
    if (tooMany(req.headers.get('CF-Connecting-IP') || '?')) return new Response('Too many requests', { status: 429, headers: { ...cors, 'Retry-After': '600' } });
    let b; try { b = await req.json(); } catch { return new Response('Bad request', { status: 400, headers: cors }); }
    const p = new URLSearchParams({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET });
    const okStr = v => typeof v === 'string' && /^[A-Za-z0-9]{10,100}$/.test(v);
    if (b.grant_type === 'authorization_code' && okStr(b.code)) { p.set('grant_type', 'authorization_code'); p.set('code', b.code); }
    else if (b.grant_type === 'refresh_token' && okStr(b.refresh_token)) { p.set('grant_type', 'refresh_token'); p.set('refresh_token', b.refresh_token); }
    else return new Response('Bad request', { status: 400, headers: cors });
    const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', body: p });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
};
