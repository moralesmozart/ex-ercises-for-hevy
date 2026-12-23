import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { seal, open } from '../src/seal.js';
import { FakeHevy } from './fake-hevy.js';

const HOME = 'https://app.example.workers.dev', env = { HEVY_CLIENT_ID: 'test-client', HEVY_CLIENT_SECRET: 'test-secret' };
const jar = r => r.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => !c.endsWith('=')).join('; ');
const ask = (path, { cookie = '', method = 'GET', origin = HOME } = {}, e = env) => worker.fetch(new Request(HOME + path, { method, headers: { Cookie: cookie, ...(method === 'POST' && { Origin: origin }) } }), e);

async function signIn(hevy) {
  globalThis.fetch = hevy.fetch;
  const a = await ask('/oauth/start'), state = new URL(a.headers.get('Location')).searchParams.get('state');
  return ask(`/oauth/callback?code=good&state=${state}`, { cookie: jar(a) });
}

test('sign-in sends people to Hevy with our address and a state', async () => {
  const r = await ask('/oauth/start'), to = new URL(r.headers.get('Location'));
  assert.equal(r.status, 302);
  assert.equal(to.origin + to.pathname, 'https://hevy.com/oauth/authorize');
  assert.equal(to.searchParams.get('redirect_uri'), HOME + '/oauth/callback');
  assert.ok(to.searchParams.get('state').length > 60);
  assert.ok(!to.href.includes('test-secret'));
});
test('a good return keeps an encrypted, script-proof cookie', async () => {
  const r = await signIn(new FakeHevy()), set = r.headers.getSetCookie().find(c => c.startsWith('__Host-ex_session'));
  assert.equal(r.headers.get('Location'), '/#load');
  assert.match(set, /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!set.includes('access-1') && !atob(set.split(/[=;]/)[1].replace(/-/g, '+').replace(/_/g, '/')).includes('access-1'));
  const me = await (await ask('/api/me', { cookie: jar(r) })).json();
  assert.deepEqual([me.connected, me.username, 'a' in me, 'r' in me], [true, 'jane_lifts', false, false]);
});
test('a wrong state, a cancel and a bad code each get their own ending', async () => {
  const hevy = new FakeHevy(); globalThis.fetch = hevy.fetch;
  const a = await ask('/oauth/start'), cookie = jar(a), state = cookie.split('=')[1];
  assert.equal((await ask('/oauth/callback?code=good&state=forged', { cookie })).headers.get('Location'), '/#error');
  assert.equal((await ask('/oauth/callback?code=good&state=')).headers.get('Location'), '/#error');
  assert.equal(hevy.calls.length, 0);
  assert.equal((await ask(`/oauth/callback?error=access_denied&state=${state}`, { cookie })).headers.get('Location'), '/#no');
  assert.equal((await ask(`/oauth/callback?code=bad&state=${state}`, { cookie })).headers.get('Location'), '/#error');
});
test('only the listed reads go through, and nothing can write', async () => {
  const hevy = new FakeHevy(), cookie = jar(await signIn(hevy)); hevy.calls.length = 0;
  assert.equal((await ask('/api/hevy/workouts?page=2&pageSize=10&other=1', { cookie })).status, 200);
  assert.deepEqual(hevy.calls, ['GET api.hevyapp.com/v1/workouts?page=2&pageSize=10']);
  for (const p of ['routines', 'workouts/w1', '../v1/routines', 'constructor', 'body_measurements']) assert.equal((await ask('/api/hevy/' + p, { cookie })).status, 404, p);
  for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await ask('/api/hevy/workouts', { cookie, method })).status, 404);
  assert.equal(hevy.calls.length, 1);
  assert.equal((await ask('/api/hevy/workouts')).status, 401);
});
test('refresh swaps the tokens once, and only when they are old', async () => {
  const hevy = new FakeHevy({ set: { expiresIn: 5 } }), cookie = jar(await signIn(hevy));
  assert.equal((await ask('/api/hevy/workouts', { cookie })).status, 401);
  hevy.expiresIn = 3600;
  const r = await ask('/api/refresh', { cookie, method: 'POST' }), fresh = jar(r);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).username, 'jane_lifts');
  assert.equal((await ask('/api/hevy/workouts', { cookie: fresh })).status, 200);
  assert.equal((await ask('/api/refresh', { cookie: fresh, method: 'POST' })).status, 200);
  assert.equal(hevy.turn, 2);
  const again = await ask('/api/refresh', { cookie, method: 'POST' }); // the old refresh token
  assert.equal(again.status, 401);
  assert.match(again.headers.getSetCookie()[0], /Max-Age=0/);
});
test('a Hevy outage during refresh keeps the connection', async () => {
  const cookie = jar(await signIn(new FakeHevy({ set: { expiresIn: 5 } })));
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  const r = await ask('/api/refresh', { cookie, method: 'POST' });
  assert.equal(r.status, 502);
  assert.deepEqual(r.headers.getSetCookie(), []);
});
test('other sites cannot disconnect or refresh', async () => {
  for (const p of ['/api/disconnect', '/api/refresh']) assert.equal((await ask(p, { method: 'POST', origin: 'https://evil.example' })).status, 403);
  assert.match((await ask('/api/disconnect', { method: 'POST' })).headers.getSetCookie()[0], /Max-Age=0/);
});
test('a missing secret is reported without failing loudly', async () => {
  assert.deepEqual(await (await ask('/api/health', {}, { HEVY_CLIENT_ID: 'x' })).json(), { ready: false, missing: ['HEVY_CLIENT_SECRET'] });
  assert.equal((await ask('/oauth/start', {}, {})).headers.get('Location'), '/#setup');
  assert.deepEqual(await (await ask('/api/health')).json(), { ready: true, missing: [] });
});
test('a space or line break pasted with the secret does no harm', async () => {
  const hevy = new FakeHevy(); globalThis.fetch = hevy.fetch;
  const pasted = { ...env, HEVY_CLIENT_SECRET: ' test-secret\n' }, a = await ask('/oauth/start', {}, pasted), state = jar(a).split('=')[1];
  assert.equal((await ask(`/oauth/callback?code=good&state=${state}`, { cookie: jar(a) }, pasted)).headers.get('Location'), '/#load');
});
test('a changed cookie or another secret opens nothing', async () => {
  const s = await seal({ a: 1 }, 'one');
  assert.deepEqual(await open(s, 'one'), { a: 1 });
  assert.equal(await open(s, 'two'), null);
  assert.equal(await open(s.slice(0, -3) + 'abc', 'one'), null);
  assert.equal(await open('%%%', 'one'), null);
});
