// The small server behind Ex-ercises.
// It signs people in with Hevy and passes read-only requests along. It never stores or logs workouts.
import { seal, open } from './seal.js';

const HEVY_SITE = 'https://hevy.com';
const HEVY_API = 'https://api.hevyapp.com';
const SESSION = '__Host-ex_session';
const STATE = '__Host-ex_state';
const SESSION_DAYS = 60;
const FRESH_FOR = 5 * 60; // an access token with this many seconds left doesn't need a refresh

// Everything the browser may ask Hevy for. Nothing here can change a log.
const READS = {
  'workouts': ['page', 'pageSize'],
  'workouts/count': [],
  'workouts/events': ['page', 'pageSize', 'since'],
  'exercise_templates': ['page', 'pageSize'],
  'user/info': []
};

// What the app can't work without. A stray space or line break from pasting is ignored.
const NEEDS = ['HEVY_CLIENT_ID', 'HEVY_CLIENT_SECRET'];
const settings = env => Object.fromEntries(NEEDS.map(k => [k, String(env[k] ?? '').trim()]));
const missing = env => NEEDS.filter(k => !env[k]);

export default {
  async fetch(request, bindings) {
    const env = settings(bindings);
    const url = new URL(request.url);
    try {
      return await route(request, env, url);
    } catch (e) {
      console.error('Request failed', url.pathname, e?.name); // names only, never tokens or workouts
      return url.pathname.startsWith('/oauth/') ? go('/#error') : json({ error: 'server' }, 500);
    }
  }
};

async function route(request, env, url) {
  const { pathname } = url, method = request.method;
  if (method === 'GET') {
    if (pathname === '/oauth/start') return start(env, url);
    if (pathname === '/oauth/callback') return callback(request, env, url);
    if (pathname === '/api/health') return json({ ready: !missing(env).length, missing: missing(env) });
    if (pathname === '/api/me') return me(await session(request, env));
    if (pathname.startsWith('/api/hevy/')) return read(request, env, url);
  }
  if (method === 'POST') {
    // Only our own pages may change the connection.
    if (request.headers.get('Origin') !== url.origin) return json({ error: 'origin' }, 403);
    if (pathname === '/api/refresh') return refresh(request, env);
    if (pathname === '/api/disconnect') return json({ connected: false }, 200, [drop(SESSION)]);
  }
  return json({ error: 'not_found' }, 404);
}

// ---------- signing in
function start(env, url) {
  if (missing(env).length) {
    console.error('Not set up yet, missing', missing(env).join(', '));
    return go('/#setup');
  }
  const state = crypto.randomUUID() + crypto.randomUUID();
  const to = new URL('/oauth/authorize', HEVY_SITE);
  to.search = new URLSearchParams({ client_id: env.HEVY_CLIENT_ID, redirect_uri: url.origin + '/oauth/callback', state });
  return go(to.href, [cookie(STATE, state, 600)]);
}

async function callback(request, env, url) {
  const q = url.searchParams, done = [drop(STATE)], expected = cookies(request)[STATE];
  if (!expected || q.get('state') !== expected) return go('/#error', done);
  if (q.get('error') === 'access_denied') return go('/#no', done);
  if (!q.get('code')) return go('/#error', done);
  const r = await token(env, { grant_type: 'authorization_code', code: q.get('code') });
  if (!r.ok) return go('/#error', done);
  const t = r.token;
  return go('/#load', [...done, await keep(env, { a: t.access_token, r: t.refresh_token, x: expiry(t), id: t.user_id, u: t.username })]);
}

// A refresh token works once. The browser takes a lock first, so two tabs never get here together.
async function refresh(request, env) {
  const s = await session(request, env);
  if (!s) return json({ error: 'signed_out' }, 401, [drop(SESSION)]);
  if (s.x - now() > FRESH_FOR) return me(s);
  const r = await token(env, { grant_type: 'refresh_token', refresh_token: s.r });
  if (r.ok) {
    const next = { ...s, a: r.token.access_token, r: r.token.refresh_token, x: expiry(r.token) };
    return me(next, [await keep(env, next)]);
  }
  // Hevy refused the token, so the connection is over. Anything else may pass, so keep it.
  if (r.status === 400 || r.status === 401) return json({ error: 'signed_out' }, 401, [drop(SESSION)]);
  return json({ error: 'hevy' }, r.status === 429 ? 429 : 502);
}

async function token(env, fields) {
  let r;
  try {
    r = await fetch(HEVY_SITE + '/api/token', {
      method: 'POST',
      body: new URLSearchParams({ ...fields, client_id: env.HEVY_CLIENT_ID, client_secret: env.HEVY_CLIENT_SECRET }),
      signal: AbortSignal.timeout(15000)
    });
  } catch { return { ok: false, status: 504 }; }
  if (!r.ok) {
    console.error('Hevy token request refused', fields.grant_type, r.status);
    return { ok: false, status: r.status };
  }
  const t = await r.json().catch(() => null);
  return t?.access_token && t?.refresh_token ? { ok: true, token: t } : { ok: false, status: 502 };
}

// ---------- reading
async function read(request, env, url) {
  const path = url.pathname.slice('/api/hevy/'.length), allowed = Object.hasOwn(READS, path) && READS[path];
  if (!allowed) return json({ error: 'not_found' }, 404);
  const s = await session(request, env);
  if (!s) return json({ error: 'signed_out' }, 401);
  if (s.x - now() < 10) return json({ error: 'expired' }, 401);
  const to = new URL('/v1/' + path, HEVY_API);
  for (const k of allowed) if (url.searchParams.has(k)) to.searchParams.set(k, url.searchParams.get(k));
  let r;
  try {
    r = await fetch(to, { headers: { Authorization: 'Bearer ' + s.a, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  } catch { return json({ error: 'hevy' }, 504); }
  if (r.ok) return new Response(r.body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  await r.body?.cancel();
  if (r.status === 401) return json({ error: 'refused' }, 401);
  if (r.status === 403) return json({ error: 'scope' }, 403);
  if (r.status === 404) return json({ error: 'not_found' }, 404);
  if (r.status === 429) return json({ error: 'busy' }, 429);
  return json({ error: 'hevy' }, 502);
}

// ---------- the session: tokens in an encrypted cookie that page scripts can't read
const now = () => Math.floor(Date.now() / 1000);
const expiry = t => now() + (Number(t.expires_in) || 3600);
const me = (s, set) => json(s ? { connected: true, id: s.id, username: s.u, expiresAt: s.x } : { connected: false }, 200, set);

async function session(request, env) {
  const v = cookies(request)[SESSION];
  return v && env.HEVY_CLIENT_SECRET ? open(v, env.HEVY_CLIENT_SECRET) : null;
}
async function keep(env, s) {
  const v = await seal(s, env.HEVY_CLIENT_SECRET);
  if (v.length > 3900) throw new RangeError('Session is too large for a cookie');
  return cookie(SESSION, v, SESSION_DAYS * 86400);
}

const cookie = (name, value, age) => `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const drop = name => cookie(name, '', 0);
const cookies = request => Object.fromEntries((request.headers.get('Cookie') || '').split(/;\s*/).filter(Boolean).map(c => {
  const i = c.indexOf('=');
  return [c.slice(0, i), c.slice(i + 1)];
}));

function reply(body, status, type, set = []) {
  const h = new Headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...type });
  for (const c of set) h.append('Set-Cookie', c);
  return new Response(body, { status, headers: h });
}
const json = (data, status = 200, set) => reply(JSON.stringify(data), status, { 'Content-Type': 'application/json' }, set);
const go = (to, set) => reply(null, 302, { Location: to }, set);
