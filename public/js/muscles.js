// Which exercise works which muscle. Hevy's own muscle groups come first; this file only adds what they leave out,
// and removes the few that studies don't support.
//
// Where it comes from (see README, "Muscles"):
//  [1] Pelland et al. 2024, SportRxiv 460, preprint: a helping muscle counts as half a set, and its table of which lifts help which muscle.
//  [2] Kubo et al. 2019, Eur J Appl Physiol 119: squats grew quads, glutes and adductors, but not hamstrings.
//  [3] Plotkin et al. 2023, Front Physiol 14: squats and hip thrusts both grew glutes, and barely grew hamstrings.
//  [4] Martín-Fuentes et al. 2020, PLoS ONE 15(2): deadlifts work back, quads, glutes and hamstrings; Romanian ones favour hamstrings.
//  [5] Oliva-Lozano & Muyor 2020, IJERPH 17(12): planks and roll-outs for the abs; back extensions, swings, squats and deadlifts for the lower back.
// Lines marked "common" are ordinary gym knowledge that these papers don't cover.

export const MUSCLES = {
  chest: { n: 'Chest', side: 'push' }, shoulders: { n: 'Shoulders', side: 'push' }, triceps: { n: 'Triceps', side: 'push' },
  lats: { n: 'Lats', side: 'pull' }, upper_back: { n: 'Upper back', side: 'pull' }, biceps: { n: 'Biceps', side: 'pull' },
  quadriceps: { n: 'Quads', side: 'legs' }, hamstrings: { n: 'Hamstrings', side: 'legs' }, glutes: { n: 'Glutes', side: 'legs' }, calves: { n: 'Calves', side: 'legs' },
  abdominals: { n: 'Abs', side: 'core' }, lower_back: { n: 'Lower back', side: 'legs' }
};
const ALL = Object.keys(MUSCLES), HELP = .5; // [1]
const same = { traps: 'upper_back' };
const S = { q: 'quadriceps', h: 'hamstrings', g: 'glutes', c: 'calves', p: 'chest', s: 'shoulders', t: 'triceps', l: 'lats', u: 'upper_back', b: 'biceps', a: 'abdominals', e: 'lower_back' };
const open = k => [...k].map(c => S[c]);

// The first line that fits a name wins, so special cases come before general ones.
// [name, main muscles, helping muscles, muscles Hevy may list that get too little]
const LIFTS = [
  // names that would fool a general line
  [/stretch|yoga|mobility|foam roll|warm.?up/i, '', ''],                                   // doesn't count as training a muscle
  [/(lateral|side).*leg.*raise|(ab|ad)duct/i, '', ''],                                     // hips, which have no chat of their own
  [/\b(leg|hamstring|nordic).*curl|glute.?ham raise/i, 'h', ''],                          // [1]
  [/(leg|knee) extension|sissy squat/i, 'q', '', 'h'],                                     // [1]
  [/calf|calves/i, 'c', ''],                                                               // common
  [/(leg|knee|toe).*(raise|to bar|tuck)|toes.to.bar/i, 'a', ''],                           // common
  [/(wrist|finger).*(curl|roll|extension)/i, '', ''],
  [/upright.*row/i, 's', 'ub'],                                                             // common
  [/straight.?arm/i, 'l', ''],                                                             // common
  [/face pull|(rear|reverse).*(fly|flye|delt)|rear delt|pull.?apart/i, 'su', ''],              // common
  [/lateral raise|front raise/i, 's', ''],                                     // [1] for front raises
  [/pullover/i, 'l', 'pt'],                                                                // common
  [/clean|snatch|thruster|wall ball/i, 'q', 'ghseu'],                                       // common
  [/burpee|bear crawl/i, '', 'qpsa'],                                                      // common
  [/turkish/i, 's', 'ag'],                                                                 // common
  [/(farmer|suitcase).*(walk|carry)/i, 'u', 'a'],                                          // common
  [/(box|broad) jump|sled push|wall sit/i, 'q', 'gc'],                                     // common
  [/battle rope|jumping jack|jump rope|kettlebell halo/i, '', 's'],                        // common
  // legs and hips
  [/(romanian|stiff|straight).*(deadlift|leg)|\brdl\b|good.?morning/i, 'h', 'ge'],         // [4]
  [/deadlift|rack pull/i, 'ge', 'qhu'],                                                    // [4]
  [/hip thrust|glute bridge|hip extension|glute kickback|pull.?through|frog pump/i, 'g', '', 'h'], // [3]
  [/swing/i, 'g', 'he'],                                                                   // [5] for the lower back
  [/back extension|hyperextension|superman|bird.?dog/i, 'e', 'gh'],                        // [5]
  [/split squat|lunge|step.?up/i, 'qg', ''],                                               // [1]
  [/squat/i, 'qg', 'e', 'hc'],                                                             // [1][2][3][5]
  [/leg press/i, 'q', 'g', 'hc'],                                                          // [1]
  // pressing
  [/(close|narrow).?grip.*(bench|press|push)|(bench|press).*(close|narrow).?grip|diamond push/i, 't', 'ps'], // [1]
  [/tricep|skull ?crusher|push.?down|jm press/i, 't', ''],                                 // [1]
  [/handstand|pike push|(overhead|shoulder|military|arnold|push|z|landmine) press/i, 's', 't'], // [1]
  [/\bdips?\b/i, 'pt', 's'],                                                               // common
  [/bench press|chest press|floor press|(incline|decline).*press|(push|press).?ups?/i, 'p', 'ts'], // [1]
  [/\bfly|\bflye|pec deck|butterfly|crossover/i, 'p', ''],                                 // [1]
  // pulling
  [/muscle.?up/i, 'l', 'bupt'],                                                            // common
  [/pull.?down|pull.?ups?|chin.?ups?/i, 'l', 'bu'],                                        // [1]
  [/shrug/i, 'u', ''],                                                                     // common
  [/(erg|rowing)/i, '', ''],                                                               // cardio
  [/\brows?\b/i, 'ul', 'b'],                                                               // [1]
  [/curl/i, 'b', ''],                                                                      // [1]
  // middle
  [/plank|roll.?out|ab wheel|crunch|sit.?up|hollow|dead.?bug|russian twist|wood.?chop|v.?up|mountain climber|flutter/i, 'a', ''] // [5]
];
const curlUp = /curl.?up/i;

const known = new Map();
// { muscle: 1 for the ones doing the work, .5 for the ones helping }, or null when we can't tell.
export function works(name = '', [, , main, helpers] = []) {
  const key = [name, main, helpers].join('|');
  if (known.has(key)) return known.get(key);
  const out = {}, add = (m, v) => { m = same[m] || m; if (MUSCLES[m]) out[m] = Math.max(out[m] || 0, v); };
  add(main, 1);
  (helpers || []).forEach(m => add(m, HELP));
  const lift = main === 'cardio' ? null : curlUp.test(name) ? [0, 'a', ''] : LIFTS.find(l => l[0].test(name));
  if (lift) {
    open(lift[3] || '').forEach(m => { if (out[m] === HELP) delete out[m]; });
    open(lift[1]).forEach(m => add(m, 1));
    open(lift[2]).forEach(m => add(m, HELP));
  }
  // "Full body", "Other" or a custom exercise we don't recognise could be anything.
  const clear = lift || (main && !['full_body', 'other'].includes(main));
  const r = clear ? out : null;
  known.set(key, r);
  return r;
}
export const isCardio = (name, [, , main] = []) => main === 'cardio';

// Something to try for a muscle this person has no history with, by the equipment they already use.
// Every one is an exercise that the table above counts as a main lift for that muscle.
const TRY = {
  chest: [['Push Up', 'none'], ['Bench Press (Dumbbell)', 'dumbbell'], ['Chest Press (Machine)', 'machine']],
  shoulders: [['Lateral Raise (Dumbbell)', 'dumbbell'], ['Overhead Press (Barbell)', 'barbell'], ['Shoulder Press (Machine)', 'machine']],
  triceps: [['Bench Dip', 'none'], ['Triceps Extension (Dumbbell)', 'dumbbell'], ['Triceps Pushdown', 'machine']],
  lats: [['Lat Pulldown (Machine)', 'machine'], ['Pull Up', 'none'], ['Dumbbell Row', 'dumbbell']],
  upper_back: [['Dumbbell Row', 'dumbbell'], ['Seated Cable Row', 'machine'], ['Inverted Row', 'none']],
  biceps: [['Bicep Curl (Dumbbell)', 'dumbbell'], ['Bicep Curl (Barbell)', 'barbell'], ['Bicep Curl (Machine)', 'machine']],
  quadriceps: [['Goblet Squat', 'dumbbell'], ['Leg Press (Machine)', 'machine'], ['Bodyweight Squat', 'none']],
  hamstrings: [['Romanian Deadlift (Dumbbell)', 'dumbbell'], ['Seated Leg Curl (Machine)', 'machine'], ['Romanian Deadlift (Barbell)', 'barbell'], ['Nordic Curl', 'none']],
  glutes: [['Glute Bridge', 'none'], ['Hip Thrust (Barbell)', 'barbell'], ['Lunge (Dumbbell)', 'dumbbell']],
  calves: [['Standing Calf Raise', 'none'], ['Standing Calf Raise (Dumbbell)', 'dumbbell'], ['Seated Calf Raise (Machine)', 'machine']],
  abdominals: [['Plank', 'none'], ['Crunch', 'none'], ['Ab Wheel', 'other']],
  lower_back: [['Bird Dog', 'none'], ['Back Extension', 'machine']]
};
export function ideas(muscle, used) {
  const all = TRY[muscle], have = all.filter(([, eq]) => eq !== 'none' && used.has(eq)), body = all.filter(([, eq]) => eq === 'none');
  return (have.length + body.length ? [...have, ...body] : all).slice(0, 2).map(([name, equipment]) => ({ name, equipment, muscle, fresh: true, timed: name === 'Plank' }));
}

export const MUSCLE_RULES = {
  hit: 1,          // this many full sets in a training count as seeing each other (or two sets of helping)
  needs: 6,        // trainings together before it can be an ex
  direct: 3,       // with this many where it did the main work, not only helped
  trainings: 10,   // trainings without it
  days: 28,        // and at least four weeks, since a shorter break makes little difference
  gapTimes: 3,     // and three times the usual gap
  strangerTrainings: 24, strangerDays: 56, // how long we watch before saying "we've never met"
  most: 3          // chats about muscles at once
};
const DAY = 864e5, mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];

// list = workouts, oldest first. sessionsOf = { exercise id: its sessions }, to suggest one that was done before.
export function forgotten(list, names, templates, sessionsOf, now = Date.now()) {
  const R = MUSCLE_RULES, seen = Object.fromEntries(ALL.map(m => [m, []])), direct = {}, touched = new Set(), used = new Set();
  let unclear = -1;
  const mystery = [];
  list.forEach((w, i) => {
    const sum = {}, lead = new Set();
    let unknown = 0;
    for (const e of w.ex) {
      const n = e.s.filter(s => s[0] !== 'warmup').length, t = templates[e.t] || [], c = works(names[e.t], t);
      if (!n) continue;
      if (t[1]) used.add(t[1]);
      if (c) for (const m in c) { sum[m] = (sum[m] || 0) + n * c[m]; touched.add(m); if (c[m] === 1) lead.add(m); } else unknown += n;
    }
    // Half a dozen unknown sets could have been anyone's, so they start the count again.
    if (unknown * HELP >= R.hit) { unclear = i; mystery.push(i); }
    for (const m of lead) direct[m] = (direct[m] || 0) + 1;
    for (const m in sum) if (sum[m] >= R.hit) seen[m].push(i);
  });
  const last = list.length - 1, found = [], strangers = [];
  if (last < 0) return [];
  for (const m of ALL) {
    const at = seen[m], z = at.at(-1);
    if (!touched.has(m)) {
      if (!mystery.length && list.length >= R.strangerTrainings && now - list[0].start >= R.strangerDays * DAY) strangers.push(m);
      continue;
    }
    if (at.length < R.needs || (direct[m] || 0) < R.direct || last - Math.max(z, unclear) < R.trainings || now - list[z].start < R.days * DAY) continue;
    if (last - z < R.gapTimes * mid(at.slice(1).map((v, k) => v - at[k]))) continue;
    const since = list.slice(z + 1);
    const cardio = since.filter(w => w.ex.some(e => isCardio(names[e.t], templates[e.t]))).length;
    found.push({ m, name: MUSCLES[m].n, sessions: at.length, first: list[at[0]].start, last: list[z].start, without: last - z, cardio });
  }
  // One speaks for all the muscles on the same side, so a missed leg day is one message and not four.
  const out = [];
  for (const side of ['legs', 'pull', 'push', 'core']) {
    const group = found.filter(f => MUSCLES[f.m].side === side).sort((a, b) => (a.m === 'lower_back') - (b.m === 'lower_back') || b.sessions - a.sessions || a.last - b.last);
    if (!group.length) continue;
    const ms = group.map(f => f.m), back = [];
    for (const [t, sessions] of sessionsOf) {
      const c = works(names[t], templates[t]) || {}, helps = ms.filter(m => c[m] === 1);
      if (helps.length) back.push({ t, helps, sessions });
    }
    back.sort((a, b) => b.helps.length - a.helps.length || b.sessions.length - a.sessions.length);
    // Each suggestion should bring something the others don't, before a second one for the same muscle.
    const picks = [], covered = new Set();
    for (const b of back) if (picks.length < 3 && b.helps.some(m => !covered.has(m))) { picks.push(b); b.helps.forEach(m => covered.add(m)); }
    for (const b of back) if (picks.length < 3 && !picks.includes(b)) picks.push(b);
    out.push({ kind: 'muscle', side, ...group[0], others: group.slice(1), back: picks, ideas: picks.length ? [] : ideas(group[0].m, used) });
  }
  out.sort((a, b) => b.sessions - a.sessions);
  const first = ['hamstrings', 'glutes', 'quadriceps', 'upper_back', 'lats', 'calves', 'abdominals', 'shoulders', 'chest', 'lower_back', 'biceps', 'triceps'].find(m => strangers.includes(m));
  // One stranger at most. Nobody needs a list of everyone they never met.
  if (first && out.length < R.most) out.push({ kind: 'stranger', m: first, name: MUSCLES[first].n, since: list[0].start, total: list.length, back: [], ideas: ideas(first, used) });
  return out.slice(0, R.most);
}
