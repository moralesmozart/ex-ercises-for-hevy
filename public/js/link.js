// A set-up as a link: one workout, packed after the # so it never reaches a server.
// Whoever opens it could have changed it, so everything is checked and cut to size on the way in.
const MOST = { link: 24000, who: 24, title: 60, name: 80, exercises: 30, sets: 30 };
const DAY = 864e5;

const pack64 = t => btoa(Array.from(new TextEncoder().encode(t), b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const open64 = t => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
// Plain text only: no control characters, and nothing that flips the reading direction.
const text = (v, most) => typeof v === 'string' ? [...v.replace(/[\p{Cc}\p{Zl}\p{Zp}\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim() : '';
const number = (v, low, high) => typeof v === 'number' && v >= low && v <= high ? v : null;
const word = v => typeof v === 'string' && /^[a-z_]{1,30}$/.test(v) ? v : null;

// One workout from the history, ready to share: { who, title, start, mins, unit, ex: [{ n, t, eq, mg, sets }] }
// Warm-ups stay out, and so does everything else in the log.
export function setup(w, names, templates, unit, who = '') {
  return {
    who: text(who, MOST.who), title: text(w.title, MOST.title), start: w.start, mins: w.mins, unit,
    ex: w.ex.slice(0, MOST.exercises).map(e => ({ n: text(names[e.t], MOST.name) || 'Exercise', t: e.t, eq: templates[e.t]?.[1] || null, mg: templates[e.t]?.[2] || null,
      sets: e.s.filter(s => s[0] !== 'warmup' && s[2] > 0).slice(0, MOST.sets).map(s => [s[1] || null, s[2]]) }))
  };
}

export function pack(s) {
  // Equal sets in a row are written once, to keep the link short.
  const runs = sets => sets.reduce((a, [kg, reps]) => { const z = a.at(-1); if (z && z[0] === kg && z[1] === reps) z[2]++; else a.push([kg, reps, 1]); return a; }, []);
  return pack64(JSON.stringify([1, s.who, s.title, Math.round(s.start / 6e4), s.mins, s.unit === 'lbs' ? 1 : 0, s.ex.map(e => [e.n, e.t, e.eq, e.mg, runs(e.sets)])]));
}

// Returns a clean set-up, or null when the link is broken.
export function unpack(link, now = Date.now()) {
  if (typeof link !== 'string' || !link || link.length > MOST.link) return null;
  let d;
  try { d = JSON.parse(open64(link)); } catch { return null; }
  if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[6])) return null;
  const start = number(d[3] * 6e4, Date.UTC(2010, 0), now + 2 * DAY);
  const ex = d[6].slice(0, MOST.exercises).flatMap(e => {
    if (!Array.isArray(e)) return [];
    const n = text(e[0], MOST.name), sets = [];
    for (const r of Array.isArray(e[4]) ? e[4] : []) {
      if (!Array.isArray(r)) continue;
      const kg = number(r[0], 0, 2000) || null, reps = number(r[1], 1, 999), times = number(r[2], 1, MOST.sets);
      if (reps && times) for (let i = 0; i < Math.floor(times) && sets.length < MOST.sets; i++) sets.push([kg, Math.round(reps)]);
    }
    return n ? [{ n, t: typeof e[1] === 'string' && /^[\w-]{1,64}$/.test(e[1]) ? e[1] : null, eq: word(e[2]), mg: word(e[3]), sets }] : [];
  });
  if (!start || !ex.length) return null;
  return { who: text(d[1], MOST.who), title: text(d[2], MOST.title), start, mins: Math.round(number(d[4], 0, 1440) || 0), unit: d[5] === 1 ? 'lbs' : 'kg', ex };
}

// The same workout from the same friend is one set-up, however often it's opened.
export const nameOf = link => { let h = 0xcbf29ce484222325n; for (const c of link) h = BigInt.asUintN(64, (h ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n); return h.toString(16).padStart(16, '0'); };
