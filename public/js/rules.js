// The rules behind the messages. Pure functions: a history goes in, findings come out.
//
// A workout here is { id, title, start, mins, ex: [{ t, s }] }
//   t = exercise id, s = sets as [type, kg, reps], with null for a blank box
// names = { exercise id: title }, templates = { exercise id: [type, equipment, muscle] }

export const RULES = {
  stillDays: 90,      // only mention blanks and odd numbers from the last three months
  oddLookback: 10,    // compare with this many earlier sessions of the exercise
  oddNeeds: 5,        // and stay quiet until there are this many
  oddRatio: 1.3,      // 30% stronger than the best of those sessions
  oddKg: 5,           // and at least 5 kg heavier than the heaviest
  exTrainings: 10,    // trainings without the exercise
  exGapTimes: 3,      // and this many times its usual gap
  exNeeds: 3,         // earlier sessions before it can be an ex
  enoughWorkouts: 13  // exNeeds + exTrainings
};
const DAY = 864e5;

export const strength = (kg, reps) => kg * (1 + Math.min(reps, 12) / 30);
export function median(a) {
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const REPS = new Set(['weight_reps', 'reps_only', 'bodyweight_reps', 'bodyweight_assisted_reps']);
const working = sets => sets.filter(s => s[0] !== 'warmup');
const blank = v => v == null || v === 0; // Hevy may store an empty box as either

// One entry per exercise, with its sessions oldest first.
function byExercise(workouts) {
  const out = new Map();
  workouts.forEach((w, i) => {
    const today = new Map();
    for (const e of w.ex) today.set(e.t, [...(today.get(e.t) || []), ...e.s]);
    for (const [t, sets] of today) {
      const rows = working(sets).map(([, kg, reps]) => [kg, reps]);
      if (!rows.length) continue;
      if (!out.has(t)) out.set(t, []);
      out.get(t).push({ i, id: w.id, start: w.start, rows });
    }
  });
  return out;
}

// Which boxes should be filled in for this exercise?
function boxes(type, sessions) {
  const rows = sessions.flatMap(s => s.rows), weighted = rows.filter(r => r[0] > 0).length;
  if (!type) type = weighted ? 'weight_reps' : rows.some(r => r[1] > 0) ? 'reps_only' : 'other';
  // Someone who never adds a weight to an exercise does it with body weight, so that isn't a blank.
  return { reps: REPS.has(type), kg: type === 'weight_reps' && weighted * 2 >= rows.length, compare: type === 'weight_reps' };
}

export function oddSets(rows, earlier) {
  const past = earlier.map(s => s.rows.filter((r, i) => r[0] > 0 && r[1] > 0 && !s.odd?.includes(i))).filter(r => r.length).slice(-RULES.oddLookback);
  if (past.length < RULES.oddNeeds) return [];
  const all = past.flat(), best = Math.max(...all.map(r => strength(...r))), top = Math.max(...all.map(r => r[0]));
  return rows.flatMap(([kg, reps], i) => kg > 0 && reps > 0 && strength(kg, reps) > RULES.oddRatio * best && kg - top >= RULES.oddKg ? [i] : []);
}

const slip = (typed, usual) => { const r = typed / usual; return r > 9.5 && r < 10.5 ? 'zero' : r > 2.1 && r < 2.31 ? 'pounds' : 'typo'; };

function check(session, earlier, need) {
  const { rows } = session, at = c => rows.flatMap((r, i) => blank(r[c]) ? [i] : []);
  const last = earlier.at(-1);
  const before = c => { const v = last?.rows.map(r => r[c]).filter(n => n > 0); return v?.length ? v : null; };
  const base = { workout: session.id, start: session.start, rows, last: last && { start: last.start, rows: last.rows } };
  if (session.odd.length) {
    const fine = rows.filter((r, i) => r[0] > 0 && !session.odd.includes(i)).map(r => r[0]);
    const usual = fine.length ? median(fine) : median(before(0) || [rows[0][0]]);
    const past = earlier.slice(-RULES.oddLookback).flatMap(s => s.rows.filter((r, i) => r[0] > 0 && r[1] > 0 && !s.odd.includes(i)));
    const best = past.reduce((a, b) => strength(...b) > strength(...a) ? b : a);
    return { ...base, field: 'kg', kind: slip(rows[session.odd[0]][0], usual), bad: session.odd, was: usual, best };
  }
  const field = need.reps && at(1).length ? 'reps' : need.kg && at(0).length ? 'kg' : null;
  if (!field) return null;
  const c = field === 'kg' ? 0 : 1, v = before(c);
  return { ...base, field, kind: 'blank', bad: at(c), was: v ? median(v) : null };
}

export function analyse({ workouts, names, templates }, now = Date.now()) {
  const list = [...workouts].sort((a, b) => a.start - b.start), still = [], exes = [], together = [];
  for (const [t, sessions] of byExercise(list)) {
    const [type, equipment, muscle] = templates[t] || [], who = { t, name: names[t], equipment, muscle };
    // how many trainings since the last one, and the usual gap between two
    const without = list.length - 1 - sessions.at(-1).i;
    const gaps = sessions.slice(1).map((s, k) => s.i - sessions[k].i);
    if (sessions.length >= RULES.exNeeds && without >= RULES.exTrainings && without >= RULES.exGapTimes * median(gaps)) {
      const last = sessions.at(-1), lifted = last.rows.filter(r => r[1] > 0);
      const best = lifted.length ? lifted.reduce((a, b) => strength(b[0] || 1, b[1]) > strength(a[0] || 1, a[1]) ? b : a) : null;
      exes.push({ ...who, sessions: sessions.length, first: sessions[0].start, last: last.start, without, best: best && [best[0] || null, best[1]] });
      continue;
    }
    together.push({ ...who, sessions: sessions.length });
    const need = boxes(type, sessions);
    let found = null;
    sessions.forEach((s, k) => {
      const earlier = sessions.slice(0, k);
      s.odd = need.compare ? oddSets(s.rows, earlier) : [];
      if (now - s.start <= RULES.stillDays * DAY) found = check(s, earlier, need) || found;
    });
    if (found) still.push({ ...who, ...found });
  }
  still.sort((a, b) => b.start - a.start);
  exes.sort((a, b) => b.sessions - a.sessions || b.last - a.last);
  together.sort((a, b) => b.sessions - a.sessions);
  return { still, exes, couples: together.slice(0, 3), total: list.length, first: list[0]?.start ?? null };
}
