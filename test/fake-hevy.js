// A stand-in for Hevy with an invented lifter, so everything can be tried without a real account.
// `npm run fake` opens the whole app on http://localhost:8788 against it.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../src/worker.js';

const DAY = 864e5, iso = t => new Date(t).toISOString();
const set = (weight_kg, reps, type = 'normal') => ({ index: 0, type, weight_kg, reps, distance_meters: null, duration_seconds: null, rpe: null, custom_metric: null });
const TEMPLATES = [
  ['BENCH', 'Bench Press (Barbell)', 'weight_reps', 'barbell', 'chest'], ['PRESS', 'Leg Press (Machine)', 'weight_reps', 'machine', 'quadriceps'], ['CURL', 'Bicep Curl (Dumbbell)', 'weight_reps', 'dumbbell', 'biceps'],
  ['PULLUP', 'Pull Up', 'reps_only', 'none', 'lats'], ['WHEEL', 'Ab Wheel', 'reps_only', 'other', 'abdominals'], ['SPLIT', 'Bulgarian Split Squat', 'weight_reps', 'dumbbell', 'quadriceps'], ['RUN', 'Running', 'distance_duration', 'none', 'cardio'],
  ['CALF', 'Standing Calf Raise (Machine)', 'weight_reps', 'machine', 'calves'], ['RDL', 'Romanian Deadlift (Barbell)', 'weight_reps', 'barbell', 'hamstrings', ['glutes', 'lower_back']],
  ['MINE', '<img src=x onerror=alert(1)> & "row"', 'weight_reps', 'machine', 'upper_back']
];
const title = id => TEMPLATES.find(t => t[0] === id)[1];

export function lifter({ workouts = 60, messy = true, now = Date.now() } = {}) {
  return Array.from({ length: workouts }, (_, i) => {
    const left = workouts - 1 - i, start = now - (left * 2 + 1) * DAY, ex = [];
    const add = (id, sets) => ex.push({ index: ex.length, title: title(id), exercise_template_id: id, superset_id: null, notes: null, sets });
    add('BENCH', [set(40, 10, 'warmup'), set(80, 8), set(80, 8)]);
    add('PULLUP', [set(null, 8), set(null, 7)]);
    if (i % 2) add('CURL', [set(18, 10), set(messy && left === 2 ? 180 : 18, 10), set(18, 9)]);
    else add('PRESS', [120, 120, 120].map(w => set(w, messy && left === 1 ? null : 10)));
    if (messy && i < 30 && i % 3 === 0) add('SPLIT', [set(20, 8), set(20, 8)]);
    if (messy && i < 30 && i % 2 === 0) add('CALF', [set(60, 12), set(60, 12)]);
    if (messy && i < 28 && i % 4 === 0) add('RDL', [set(70, 8), set(70, 8)]);
    if (messy && i < 20 && i % 4 === 0) add('WHEEL', [set(null, 12)]);
    if (messy && i < 25 && i % 5 === 0) add('RUN', [{ ...set(null, null), duration_seconds: 1200, distance_meters: 3000 }]);
    if (messy && i < 28 && i % 2 === 0) add('MINE', [set(50, 10)]);
    return { id: `w${i}`, title: 'Training', description: null, routine_id: null, start_time: iso(start), end_time: iso(start + 36e5), created_at: iso(start), updated_at: iso(start), exercises: ex };
  }).reverse();
}

export class FakeHevy {
  constructor(options = {}) {
    Object.assign(this, { workouts: lifter(options), unit: 'kg', expiresIn: 3600, events: [], calls: [], fail: null, access: null, refresh: null, turn: 0 }, options.set);
  }
  tokens() { this.turn++; this.access = `access-${this.turn}`; this.refresh = `refresh-${this.turn}`; return { access_token: this.access, refresh_token: this.refresh, token_type: 'Bearer', expires_in: this.expiresIn }; }
  fetch = async (input, init = {}) => {
    const url = new URL(input), send = (d, status = 200) => new Response(d === null ? null : JSON.stringify(d), { status });
    this.calls.push(`${init.method || 'GET'} ${url.host}${url.pathname}${url.search}`);
    if (url.host === 'hevy.com' && url.pathname === '/api/token') {
      const b = init.body;
      if (b.get('client_secret') !== 'test-secret') return send({}, 401);
      if (b.get('grant_type') === 'refresh_token') return b.get('refresh_token') === this.refresh ? send(this.tokens()) : send({}, 400);
      return b.get('code') === 'good' ? send({ ...this.tokens(), user_id: 'user-1', username: 'jane_lifts', profile_pic: null }) : send({}, 400);
    }
    if (url.host !== 'api.hevyapp.com') throw new Error('Unexpected address ' + url);
    const wrong = this.fail?.(url);
    if (wrong) return send(null, wrong);
    if (new Headers(init.headers).get('Authorization') !== 'Bearer ' + this.access) return send({}, 401);
    const page = +url.searchParams.get('page') || 1, size = +url.searchParams.get('pageSize') || 10;
    const paged = (k, a) => send({ page, page_count: Math.max(1, Math.ceil(a.length / size)), [k]: a.slice((page - 1) * size, page * size) });
    switch (url.pathname) {
      case '/v1/workouts': return paged('workouts', this.workouts);
      case '/v1/workouts/count': return send({ workout_count: this.workouts.length });
      case '/v1/workouts/events': return paged('events', this.events);
      case '/v1/exercise_templates': return paged('exercise_templates', TEMPLATES.map(([id, title, type, equipment, primary_muscle_group, secondary_muscle_groups = []]) => ({ id, title, type, equipment, primary_muscle_group, secondary_muscle_groups, is_custom: false })));
      case '/v1/user/info': return send({ data: { id: 'user-1', username: 'jane_lifts', weight_unit: this.unit } });
    }
    return send({}, 404);
  };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));
export async function serve(hevy, port = 0) {
  globalThis.fetch = hevy.fetch;
  const csp = (await readFile(join(PUBLIC, '_headers'), 'utf8')).match(/Content-Security-Policy: (.*)/)[1];
  const env = { HEVY_CLIENT_ID: 'test-client', HEVY_CLIENT_SECRET: 'test-secret' };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${server.address().port}`);
    if (/^\/(api|oauth)\//.test(url.pathname)) {
      const r = await worker.fetch(new Request(url, { method: req.method, headers: req.headers }), env);
      const to = r.headers.get('Location');
      // Hevy's approval page is skipped: it says yes straight away.
      if (to?.startsWith('https://hevy.com/')) r.headers.set('Location', `/oauth/callback?code=good&state=${new URL(to).searchParams.get('state')}`);
      res.writeHead(r.status, [...r.headers].flat());
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const file = join(PUBLIC, normalize(url.pathname === '/' ? '/index.html' : url.pathname));
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'text/plain', 'Content-Security-Policy': csp });
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(ok => server.listen(port, 'localhost', ok));
  return { server, url: `http://localhost:${server.address().port}` };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log('Ex-ercises with an invented lifter:', (await serve(new FakeHevy(), 8788)).url);
