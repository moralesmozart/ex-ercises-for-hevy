// Talks to Hevy through our server, and keeps a small copy of the history in this browser.
const KEEP = 'ex-history';
const AT_ONCE = 3;          // pages read at the same time
const pause = (ms, signal) => new Promise((ok, no) => {
  if (signal?.aborted) return no(signal.reason);
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true });
});

export class HevyError extends Error {
  constructor(code) { super(code); this.code = code; } // signed_out, scope, busy, hevy
}

let me = null;
export async function whoami() {
  const r = await fetch('/api/me');
  if (!r.ok) throw new HevyError('hevy');
  me = await r.json();
  return me;
}
const expiresSoon = () => me.expiresAt * 1000 - Date.now() < 60e3;

// Each refresh token works once, so only one tab may refresh, and the others then reuse its result.
const oneTab = f => navigator.locks ? navigator.locks.request('ex-refresh', f) : f();
const refresh = () => oneTab(async () => {
  await whoami();
  if (!me.connected) throw new HevyError('signed_out');
  if (!expiresSoon()) return;
  const r = await fetch('/api/refresh', { method: 'POST' });
  if (r.status === 401) throw new HevyError('signed_out');
  if (!r.ok) throw new HevyError('hevy');
  me = await r.json();
});

async function get(path, query, signal) {
  let asked = false;
  for (let turn = 0; ; turn++) {
    if (!me || expiresSoon()) await refresh();
    const r = await fetch(`/api/hevy/${path}?${new URLSearchParams(query)}`, { signal }).catch(e => { if (signal?.aborted) throw e; return null; });
    if (r?.ok) return r.json();
    if (r?.status === 401) {
      if (asked) throw new HevyError('signed_out');
      asked = true;
      await refresh();
    } else if (r?.status === 403) throw new HevyError('scope');
    else if (r?.status === 404) throw new HevyError('not_found');
    else {
      // Busy or not answering: wait longer each time, then give up. Hevy sends no waiting time with a 429.
      const busy = r?.status === 429;
      if (turn >= (busy ? 5 : 2)) throw new HevyError(busy ? 'busy' : 'hevy');
      await pause(1500 * 2 ** turn + Math.random() * 800, signal);
    }
  }
}

// ---------- the copy in this browser
export function saved(id) {
  try {
    const h = JSON.parse(localStorage.getItem(KEEP));
    return h?.v === 2 && h.id === id ? h : null;
  } catch { return null; }
}
function store(h) { try { localStorage.setItem(KEEP, JSON.stringify(h)); } catch { /* full or blocked: read it again next time */ } }
export const forget = () => { try { localStorage.removeItem(KEEP); } catch { /* nothing kept */ } };

const num = v => typeof v === 'number' && Number.isFinite(v) ? v : null;
export function compact(w, names) {
  const start = Date.parse(w.start_time), end = Date.parse(w.end_time);
  return {
    id: w.id, title: w.title || '', start, mins: Math.max(0, Math.round((end - start) / 6e4)) || 0,
    ex: (w.exercises || []).map(e => {
      names[e.exercise_template_id] = e.title;
      return { t: e.exercise_template_id, s: (e.sets || []).map(s => [s.type, num(s.weight_kg), num(s.reps), ...(num(s.rpe) ? [s.rpe] : [])]) };
    })
  };
}

// Reads page 1 for the page count, then the rest a few at a time.
async function pages(path, size, list, signal, onPage = () => {}, query = {}) {
  const first = await get(path, { page: 1, pageSize: size, ...query }, signal), out = [first[list] || []], n = first.page_count || 1;
  onPage(out[0].length);
  let next = 2;
  const reader = async () => {
    while (next <= n) {
      const p = next++;
      const d = await get(path, { page: p, pageSize: size, ...query }, signal);
      out[p - 1] = d[list] || [];
      onPage(out[p - 1].length);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, reader));
  return out.flat();
}

// Returns { workouts, names, templates, unit }. Reads everything once, then only what changed.
export async function history({ signal, onProgress = () => {} } = {}) {
  if (!me) await whoami();
  if (!me.connected) throw new HevyError('signed_out');
  const id = me.id, old = saved(id), began = Date.now(), names = { ...old?.names };
  let workouts;
  if (old) {
    const events = await pages('workouts/events', 10, 'events', signal, undefined, { since: new Date(old.synced).toISOString() });
    const all = new Map(old.workouts.map(w => [w.id, w])), done = new Set();
    for (const e of events) { // newest first, so the first word about a workout is the last one
      const wid = e.type === 'deleted' ? e.id : e.workout?.id;
      if (!wid || done.has(wid)) continue;
      done.add(wid);
      if (e.type === 'deleted') all.delete(wid); else all.set(wid, compact(e.workout, names));
    }
    workouts = [...all.values()];
  } else {
    const { workout_count: total = 0 } = await get('workouts/count', {}, signal);
    let read = 0;
    onProgress(0, total);
    const raw = total ? await pages('workouts', 10, 'workouts', signal, n => onProgress(Math.min(read += n, total), total)) : [];
    workouts = [...new Map(raw.map(w => [w.id, compact(w, names)])).values()];
  }
  workouts = workouts.filter(w => Number.isFinite(w.start));
  // Names and units make the messages better, but the chats still work without them.
  const optional = p => p.catch(e => { if (signal?.aborted || e.code === 'signed_out') throw e; return null; });
  const known = old?.templates || {}, missing = Object.keys(names).some(t => !known[t]?.[3]);
  const [list, user] = await Promise.all([
    missing ? optional(pages('exercise_templates', 100, 'exercise_templates', signal)) : null,
    optional(get('user/info', {}, signal))
  ]);
  const templates = list ? Object.fromEntries(list.filter(t => names[t.id]).map(t => [t.id, [t.type, t.equipment, t.primary_muscle_group, t.secondary_muscle_groups || []]])) : known;
  const h = { v: 2, id, synced: began - 10 * 6e4, unit: user?.data?.weight_unit === 'lbs' ? 'lbs' : user ? 'kg' : old?.unit || 'kg', names, templates, workouts };
  store(h);
  return h;
}

export async function disconnect() {
  forget();
  me = null;
  const r = await fetch('/api/disconnect', { method: 'POST' });
  if (!r.ok) throw new HevyError('hevy');
}
