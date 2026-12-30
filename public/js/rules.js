// The rules behind the messages. Pure functions: a history goes in, findings come out.
//
// A workout here is { id, title, start, mins, ex: [{ t, s }] }
//   t = exercise id, s = sets as [type, kg, reps, effort], with null where Hevy has nothing, such as the weight of a pull-up
// names = { exercise id: title }, templates = { exercise id: [type, equipment, muscle] }

import { forgotten, works, MUSCLES } from './muscles.js';
import { changed } from './changes.js';
import { outcome } from './after.js';

export const RULES = {
  stillDays: 90,      // only mention odd numbers from the last three months
  oddLookback: 10,    // compare with this many earlier sessions of the exercise
  oddNeeds: 5,        // and stay quiet until there are this many
  oddRatio: 1.3,      // 30% stronger than the best of those sessions
  oddKg: 5,           // and at least 5 kg heavier than the heaviest
  exTrainings: 10,    // trainings without the exercise
  exGapTimes: 3,      // and this many times its usual gap
  exNeeds: 3,         // earlier sessions before it can be an ex
  enoughWorkouts: 13, // exNeeds + exTrainings
  rutSessions: 8,     // this many sessions in a row without getting further
  rutDays: 42,        // over at least six weeks
  rutPace: 2,         // and twice as long as it usually takes to move up
  rutBreak: 28,       // a longer gap than this starts the count again
  rutRecent: 21,      // and the person still does it
  rutMost: 3,         // never more than three of these at once
  sameSessions: 6,    // a whole training: this many times
  sameDays: 42,       // over at least six weeks
  sameLook: 120       // looking no further back than this
};
const DAY = 864e5;

export const strength = (kg, reps) => kg * (1 + Math.min(reps, 12) / 30);
export function median(a) {
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const working = sets => sets.filter(s => s[0] !== 'warmup');

// One entry per exercise, with its sessions oldest first.
function byExercise(workouts) {
  const out = new Map();
  workouts.forEach((w, i) => {
    const today = new Map();
    for (const e of w.ex) today.set(e.t, [...(today.get(e.t) || []), ...e.s]);
    for (const [t, sets] of today) {
      const rows = working(sets).map(([, kg, reps, rpe]) => rpe ? [kg, reps, rpe] : [kg, reps]);
      if (!rows.length) continue;
      if (!out.has(t)) out.set(t, []);
      out.get(t).push({ i, id: w.id, start: w.start, rows });
    }
  });
  return out;
}

// Only exercises with a weight can have an odd one, or be stuck at one.
const hasWeight = (type, sessions) => type ? type === 'weight_reps' : sessions.some(s => s.rows.some(r => r[0] > 0));

export function oddSets(rows, earlier) {
  const past = earlier.map(s => s.rows.filter((r, i) => r[0] > 0 && r[1] > 0 && !s.odd?.includes(i))).filter(r => r.length).slice(-RULES.oddLookback);
  if (past.length < RULES.oddNeeds) return [];
  const all = past.flat(), best = Math.max(...all.map(r => strength(...r))), top = Math.max(...all.map(r => r[0]));
  return rows.flatMap(([kg, reps], i) => kg > 0 && reps > 0 && strength(kg, reps) > RULES.oddRatio * best && kg - top >= RULES.oddKg ? [i] : []);
}

// ---------- in a rut: still doing it, not getting further
// "Further" means a heavier weight, more reps at that weight, more sets, or the same with less effort.
const effort = s => s.map(r => r[2]).filter(Boolean);
function noFurther(run) {
  const kg = Math.max(...run.map(s => s.top)), at = run.filter(s => s.top === kg), start = run.slice(0, 3);
  // A lighter day now and then is fine, but the weight has to be the usual one, from the start and still today.
  if (at.length < run.length * .75 || !start.some(s => s.top === kg) || run.at(-1).top !== kg) return null;
  const reps = s => s.rows.filter(r => r[0] === kg).map(r => r[1]), most = s => Math.max(...reps(s)), total = s => s.rows.reduce((a, r) => a + (r[1] || 0), 0);
  const first = start.filter(s => s.top === kg), later = run.slice(3).filter(s => s.top === kg);
  if (later.some(s => most(s) > Math.max(...first.map(most)) || total(s) > Math.max(...first.map(total)))) return null;
  const felt = [start, run.slice(-3)].map(a => a.flatMap(s => effort(s.rows)));
  if (felt.every(a => a.length) && median(felt[1]) <= median(felt[0]) - .5) return null;
  return kg;
}
// Only complete sessions with a weight can be compared.
const comparable = sessions => sessions.flatMap(s => {
  const rows = s.rows.filter((r, i) => r[0] > 0 && r[1] > 0 && !s.odd?.includes(i));
  return rows.length ? [{ start: s.start, rows, top: Math.max(...rows.map(r => r[0])) }] : [];
});
export function rut(sessions, now, need = RULES.rutSessions, days = RULES.rutDays) {
  let all = comparable(sessions);
  for (let i = all.length - 1; i > 0; i--) if (all[i].start - all[i - 1].start > RULES.rutBreak * DAY) { all = all.slice(i); break; }
  const last = all.at(-1);
  if (all.length < need || now - last.start > RULES.rutRecent * DAY) return null;
  let n = need;
  while (n < all.length && last.start - all.at(-n).start < days * DAY) n++;
  if (last.start - all.at(-n).start < days * DAY) return null;
  let kg = noFurther(all.slice(-n));
  if (kg == null) return null;
  while (n < all.length && noFurther(all.slice(-n - 1)) != null) n++; // how long has it really been?
  // Someone who always moves up slowly isn't stuck until it takes much longer than it usually does.
  const steps = [];
  let best = 0, from = 0;
  all.forEach((s, i) => { if (s.top > best) { if (best) steps.push(i - from); best = s.top; from = i; } });
  if (steps.length >= 2 && n < RULES.rutPace * median(steps)) return null;
  const run = all.slice(-n);
  return { kg, n, since: run[0].start, start: last.start, rows: last.rows.map(r => [r[0], r[1]]), recent: run.slice(-5).map(s => ({ start: s.start, rows: s.rows })) };
}

// A whole training that repeats: the same exercises, and most of the weights standing still.
// The same exercises with rising weights is a good plan, so that stays quiet.
function sameTrainings(list, exercises, now) {
  const recent = list.filter(w => now - w.start <= RULES.sameLook * DAY).map(w => ({ ...w, has: new Set(w.ex.map(e => e.t)) }));
  const alike = (a, b) => { const both = [...a].filter(t => b.has(t)).length; return both / (a.size + b.size - both) >= .75; };
  const union = a => [...new Set(a.flatMap(w => [...w.has]))].sort().join(), same = a => union(a.slice(0, 3)) === union(a.slice(-3));
  const out = [], used = new Set();
  for (const w of [...recent].reverse()) {
    if (now - w.start > RULES.rutRecent * DAY) break;
    if (used.has(w.id) || w.has.size < 3) continue;
    let run = recent.filter(o => alike(o.has, w.has));
    run.forEach(o => used.add(o.id));
    for (let i = run.length - 1; i > 0; i--) if (run[i].start - run[i - 1].start > RULES.rutBreak * DAY) { run = run.slice(i); break; }
    let n = RULES.sameSessions;
    while (n < run.length && run.at(-1).start - run.at(-n).start < RULES.sameDays * DAY) n++;
    if (n > run.length || run.at(-1).start - run.at(-n).start < RULES.sameDays * DAY || !same(run.slice(-n))) continue;
    while (n < run.length && same(run.slice(-n - 1))) n++;
    run = run.slice(-n);
    const items = union(run).split(',').map(t => {
      const s = comparable(exercises.get(t) || []).filter(s => s.start >= run[0].start);
      return { t, kg: s.at(-1)?.top ?? null, stuck: s.length >= 5 ? noFurther(s) != null : null }; // null: nothing to compare
    });
    const weighted = items.filter(i => i.stuck != null), stuck = weighted.filter(i => i.stuck);
    if (stuck.length >= 2 && stuck.length * 2 >= weighted.length) out.push({ kind: 'training', title: w.title, n, since: run[0].start, start: run.at(-1).start, items, stuck: stuck.length, weighted: weighted.length });
  }
  return out.slice(0, 2);
}

const slip = (typed, usual) => { const r = typed / usual; return r > 9.5 && r < 10.5 ? 'zero' : r > 2.1 && r < 2.31 ? 'pounds' : 'typo'; };

function check(session, earlier) {
  const { rows, odd } = session;
  if (!odd.length) return null;
  const fine = rows.filter((r, i) => r[0] > 0 && !odd.includes(i)).map(r => r[0]);
  const past = earlier.slice(-RULES.oddLookback).flatMap(s => s.rows.filter((r, i) => r[0] > 0 && r[1] > 0 && !s.odd.includes(i)));
  const usual = median(fine.length ? fine : past.map(r => r[0])), best = past.reduce((a, b) => strength(...b) > strength(...a) ? b : a);
  return { workout: session.id, start: session.start, rows, kind: slip(rows[odd[0]][0], usual), bad: odd, was: usual, best };
}

const topSet = rows => { const l = rows.filter(r => r[1] > 0); return l.length ? l.reduce((a, b) => strength(b[0] || 1, b[1]) > strength(a[0] || 1, a[1]) ? b : a) : null; };

// plans = what someone chose to try earlier, as { key, at, kind, ts, t, m, did, days, until }
export function analyse({ workouts, names, templates }, now = Date.now(), plans = []) {
  const list = [...workouts].sort((a, b) => a.start - b.start), still = [], exes = [], together = [], ruts = [], exercises = byExercise(list);
  for (const [t, sessions] of exercises) {
    const [type, equipment, muscle] = templates[t] || [], who = { t, name: names[t], equipment, muscle };
    // how many trainings since the last one, and the usual gap between two
    const without = list.length - 1 - sessions.at(-1).i;
    const gaps = sessions.slice(1).map((s, k) => s.i - sessions[k].i);
    if (sessions.length >= RULES.exNeeds && without >= RULES.exTrainings && without >= RULES.exGapTimes * median(gaps)) {
      const last = sessions.at(-1), best = topSet(last.rows);
      exes.push({ ...who, sessions: sessions.length, first: sessions[0].start, last: last.start, without, best: best && [best[0] || null, best[1]] });
      continue;
    }
    together.push({ ...who, sessions: sessions.length, first: sessions[0].start, last: sessions.at(-1).start });
    const compare = hasWeight(type, sessions);
    let found = null;
    sessions.forEach((s, k) => {
      const earlier = sessions.slice(0, k);
      s.odd = compare ? oddSets(s.rows, earlier) : [];
      if (now - s.start <= RULES.stillDays * DAY) found = check(s, earlier) || found;
    });
    if (found) still.push({ ...who, ...found });
    else {
      const r = compare && rut(sessions, now);
      if (r) ruts.push({ ...who, ...r, kind: 'rut' });
    }
  }
  // Does anything they still do work the muscles this one was for?
  for (const e of exes) {
    const mine = works(e.name, templates[e.t]), m = mine && Object.keys(mine).find(k => mine[k] === 1);
    if (!m) continue;
    const by = together.filter(o => works(o.name, templates[o.t])?.[m] === 1).sort((a, b) => b.last - a.last).find(o => now - o.last <= RULES.rutRecent * DAY);
    e.cover = { muscle: MUSCLES[m].n, by: by?.name || null };
  }
  still.sort((a, b) => b.start - a.start);
  // Numbers to fix come first. A stuck training speaks for its exercises, so nobody hears the same thing five times.
  const trainings = sameTrainings(list, exercises, now), spoken = new Set(trainings.flatMap(g => g.items.map(i => i.t)));
  for (const g of trainings) for (const i of g.items) { const [, equipment, muscle] = templates[i.t] || []; Object.assign(i, { name: names[i.t], equipment, muscle }); }
  still.push(...trainings, ...ruts.filter(r => !spoken.has(r.t)).sort((a, b) => a.since - b.since).slice(0, RULES.rutMost));
  const scores = t => comparable(exercises.get(t)).map(s => { const set = s.rows.reduce((a, b) => strength(b[0], b[1]) > strength(a[0], a[1]) ? b : a).slice(0, 2); return { start: s.start, top: s.top, set, value: strength(...set) }; });
  const change = changed(list, together.map(e => ({ t: e.t, at: e.first, sessions: e.sessions })), exes.map(e => ({ t: e.t, at: e.last, sessions: e.sessions })),
    together.filter(e => hasWeight(templates[e.t]?.[0], exercises.get(e.t))).map(e => e.t), scores, now);
  if (change) {
    for (const k of ['came', 'left', 'kept']) for (const i of change[k]) { const [, equipment, muscle] = templates[i.t] || []; Object.assign(i, { name: names[i.t], equipment, muscle }); }
    still.unshift(change); // the biggest news in a log, and the easiest to miss
  }
  const worked = p => p.m ? list.filter(w => w.ex.some(e => works(names[e.t], templates[e.t])?.[p.m] === 1)).map(w => w.start) : (exercises.get(p.t) || []).map(s => s.start);
  const known = t => { const [, equipment, muscle] = templates[t] || []; return { name: names[t], equipment, muscle }; };
  const after = plans.flatMap(p => {
    const r = outcome(p, list, t => comparable(exercises.get(t) || []), worked, now);
    if (!r) return [];
    for (const i of r.items || []) Object.assign(i, known(i.t));
    return [{ ...r, kind: 'after', plan: p, start: list.at(-1).start, who: p.m ? { m: p.m, name: MUSCLES[p.m].n } : known(p.t || r.items[0].t) }];
  }).sort((a, b) => b.plan.at - a.plan.at);
  exes.sort((a, b) => b.sessions - a.sessions || b.last - a.last);
  together.sort((a, b) => b.sessions - a.sessions);
  const muscles = forgotten(list, names, templates, exercises, now);
  for (const m of muscles) m.back = m.back.map(({ t, helps, sessions }) => {
    const [, equipment, muscle] = templates[t] || [], last = sessions.at(-1), best = topSet(last.rows);
    return { t, name: names[t], equipment, muscle, helps, sessions: sessions.length, last: last.start, best: best && [best[0] || null, best[1]] };
  });
  return { after, still, exes, muscles, couples: together.slice(0, 3), total: list.length, first: list[0]?.start ?? null };
}
