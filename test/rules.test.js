import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse, RULES } from '../public/js/rules.js';
import { compact } from '../public/js/hevy.js';
import { exChat, stillChat, rutChat, trainingChat } from '../public/js/copy.js';
import { inUnit, lighter } from '../public/js/format.js';
import { lifter } from './fake-hevy.js';

new Function('module', readFileSync(new URL('../public/js/avatars.js', import.meta.url), 'utf8'))({}); // sets globalThis.ExAvatars
const NOW = Date.parse('2026-12-23T12:00:00Z'), DAY = 864e5;
// sessions: one list of [kg, reps] per workout, or null when the exercise wasn't done
const log = (sessions, type = 'weight_reps', every = 2) => ({
  names: { A: 'Row', B: 'Other' }, templates: { A: [type, 'barbell', 'lats'], B: ['weight_reps', 'barbell', 'chest'] },
  workouts: sessions.map((s, i) => ({ id: 'w' + i, title: '', start: NOW - (sessions.length - i) * every * DAY, mins: 60, ex: [{ t: 'B', s: [['normal', 60, 8]] }, ...(s ? [{ t: 'A', s: s.map(r => r.length === 3 ? r : ['normal', ...r]) }] : [])] }))
});
const run = (...a) => analyse(log(...a), NOW), times = (n, s) => Array.from({ length: n }, () => s);

test('an extra zero is flagged with the right guess', () => {
  const [f] = run([...times(6, [[18, 10]]), [[18, 10], [180, 10], [18, 9]]]).still;
  assert.deepEqual([f.kind, f.bad, f.was, f.best], ['zero', [1], 18, [18, 10]]);
  assert.match(stillChat(f, 'kg').q0, /18 kg, I added a zero/);
});
test('pounds typed as kilograms are recognised', () => assert.equal(run([...times(6, [[60, 8]]), [[132, 8]]]).still[0].kind, 'pounds'));
test('a heavy double and a small dumbbell jump are not typos', () => {
  assert.equal(run([...times(6, [[100, 8]]), [[125, 2]]]).still.length, 0);
  assert.equal(run([...times(6, [[8, 10]]), [[12, 10]]]).still.length, 0);
});
test('odd numbers need five earlier sessions, and an old one does not hide the next', () => {
  assert.equal(run([...times(4, [[18, 10]]), [[180, 10]]]).still.length, 0);
  const f = run([...times(6, [[18, 10]]), [[180, 10]], [[18, 10]], [[180, 10]]]).still[0];
  assert.equal(f.workout, 'w8');
});
test('blank reps and weights are found, stored as empty or zero', () => {
  for (const v of [null, 0]) {
    assert.deepEqual([run([[[120, 10]], [[120, v], [120, 9]]]).still[0]].map(f => [f.field, f.bad, f.was]), [['reps', [0], 10]]);
    assert.deepEqual([run([[[45, 10]], [[v, 10]]]).still[0]].map(f => [f.field, f.bad, f.was]), [['kg', [0], 45]]);
  }
});
test('bodyweight, warm-ups and timed exercises stay quiet', () => {
  assert.equal(run(times(5, [[null, 10]]), 'reps_only').still.length, 0);
  assert.equal(run(times(5, [[null, 10]])).still.length, 0);
  assert.equal(run(times(5, [['warmup', null, null], [50, 10]])).still.length, 0);
  assert.equal(run(times(5, [[null, null]]), 'distance_duration').still.length, 0);
});
test('blanks older than 90 days are left alone', () => assert.equal(run([[[50, 10]], [[50, null]], ...times(50, [[50, 10]])]).still.filter(f => f.kind === 'blank').length, 0));
test('an ex needs 10 trainings and three times its usual gap', () => {
  assert.equal(run([...times(3, [[50, 8]]), ...times(9, null)]).exes.length, 0);
  assert.equal(run([...times(3, [[50, 8]]), ...times(10, null)]).exes.length, 1);
  assert.equal(run([...times(2, [[50, 8]]), ...times(20, null)]).exes.length, 0);
  const everyFifth = Array.from({ length: 16 }, (_, i) => i % 5 ? null : [[50, 8]]);
  assert.equal(run([...everyFifth, ...times(11, null)]).exes.length, 0);
  assert.equal(run([...everyFifth, ...times(15, null)]).exes.length, 1);
});
test('a holiday never makes an ex', () => assert.equal(run(times(8, [[50, 8]]), 'weight_reps', 40).exes.length, 0));
test('no history at all', () => assert.deepEqual(analyse({ workouts: [], names: {}, templates: {} }, NOW), { still: [], exes: [], muscles: [], couples: [], total: 0, first: null }));
test('every message from a full history reads properly in both units', () => {
  const names = {}, workouts = lifter({ now: NOW }).map(w => compact(w, names));
  for (const templates of [{}, { BENCH: ['weight_reps', 'barbell', 'chest'], RUN: ['distance_duration', 'none', 'cardio'] }]) {
    const r = analyse({ workouts, names, templates }, NOW);
    assert.deepEqual(r.still.map(f => f.t || f.kind), ['PRESS', 'CURL', 'training', 'training']);
    assert.deepEqual(r.exes.map(f => f.t).sort(), ['CALF', 'MINE', 'RDL', 'RUN', 'SPLIT', 'WHEEL']);
    for (const unit of ['kg', 'lbs']) for (const x of [...r.still.filter(f => f.t).map(f => stillChat(f, unit)), ...r.still.filter(f => !f.t).map(f => trainingChat(f, unit)), ...r.exes.map(f => exChat(f, unit))])
      assert.doesNotMatch(JSON.stringify([x.open, x.ask, x.q0, x.facts, x.gap, x.back, x.stay].filter(v => v !== undefined)), /undefined|null|NaN|Infinity|\[object/, x.n);
  }
});
test('pounds are converted, and an ex comes back lighter', () => {
  assert.equal(inUnit(100, 'lbs'), 220.5);
  assert.equal(inUnit(60 * .45359237, 'lbs'), 60);
  assert.equal(lighter(50, 'kg'), 40);
  assert.equal(lighter(null, 'kg'), '');
});

// ---------- in a rut
const EVERY = 6, many = (n, ...sets) => times(n, sets), ruts = (...a) => run(...a).still.filter(f => f.kind === 'rut' && f.t === 'A');
// `Other` in every workout would be stuck as well, so these look at A alone.
test('the same weight for 8 sessions and six weeks is a rut', () => {
  const [f] = ruts(many(10, [60, 8], [60, 8]), 'weight_reps', EVERY);
  assert.deepEqual([f.kg, f.n], [60, 10]);
  assert.equal(ruts(many(7, [60, 8]), 'weight_reps', EVERY).length, 0);
  assert.equal(ruts(many(10, [60, 8]), 'weight_reps', 3).length, 0);
});
test('getting further in any way is not a rut', () => {
  assert.equal(ruts([...many(6, [60, 8]), ...many(4, [62.5, 8])], 'weight_reps', EVERY).length, 0, 'weight');
  assert.equal(ruts([...many(6, [60, 8]), ...many(4, [60, 9])], 'weight_reps', EVERY).length, 0, 'reps');
  assert.equal(ruts([...many(6, [60, 8]), ...many(4, [60, 8], [60, 8])], 'weight_reps', EVERY).length, 0, 'sets');
  const felt = rpe => ({ t: 'A', s: [['normal', 60, 8, rpe]] }), h = log(many(10, [60, 8]), 'weight_reps', EVERY);
  h.workouts.forEach((w, i) => { w.ex[1] = felt(i < 5 ? 9 : 7.5); });
  assert.equal(analyse(h, NOW).still.filter(f => f.t === 'A').length, 0, 'effort');
});
test('one light day changes nothing, but a long break starts again', () => {
  assert.equal(ruts([...many(5, [60, 8]), [[45, 8]], ...many(5, [60, 8])], 'weight_reps', EVERY).length, 1);
  assert.equal(ruts([...many(6, [60, 8]), ...times(6, null), ...many(6, [60, 8])], 'weight_reps', EVERY).length, 0);
});
test('someone who always moves up slowly gets more time', () => {
  const slow = [...many(7, [50, 8]), ...many(7, [52.5, 8]), ...many(9, [55, 8])];
  assert.equal(ruts(slow, 'weight_reps', EVERY).length, 0);
  assert.equal(ruts([...slow, ...many(6, [55, 8])], 'weight_reps', EVERY).length, 1);
});
test('bodyweight and stopped exercises are never in a rut', () => {
  assert.equal(ruts(many(10, [null, 8]), 'reps_only', EVERY).length, 0);
  assert.equal(ruts([...many(10, [60, 8]), ...times(4, null)], 'weight_reps', EVERY).length, 0);
});
const training = (n, exercises, every = 6) => ({
  names: { A: 'Squat', B: 'Leg Press', C: 'Leg Curl', D: 'Calf Raise', E: 'Lunge' }, templates: Object.fromEntries('ABCDE'.split('').map(t => [t, ['weight_reps', 'machine', 'quadriceps']])),
  workouts: Array.from({ length: n }, (_, i) => ({ id: 'w' + i, title: 'Leg day', start: NOW - (n - i) * every * DAY, mins: 60, ex: exercises(i).map(([t, kg]) => ({ t, s: [['normal', kg, 8], ['normal', kg, 8]] })) }))
});
const STILL = [['A', 100], ['B', 180], ['C', 40]];
test('a training that repeats speaks once for all its exercises', () => {
  const { still } = analyse(training(10, () => STILL), NOW);
  assert.deepEqual(still.map(f => [f.kind, f.n, f.stuck, f.weighted]), [['training', 10, 3, 3]]);
});
test('the same exercises with rising weights, or new exercises, stay quiet', () => {
  assert.equal(analyse(training(10, i => STILL.map(([t, kg]) => [t, kg + i * 2.5])), NOW).still.length, 0);
  assert.equal(analyse(training(10, i => [...STILL.slice(0, 2), [i < 5 ? 'C' : 'D', 40]]), NOW).still.filter(f => f.kind === 'training').length, 0);
  assert.equal(analyse(training(10, () => STILL, 3), NOW).still.length, 0);
});
test('no more than three stuck exercises speak at once', () => {
  const five = training(10, () => [['A', 100]]);
  five.workouts = five.workouts.flatMap(w => 'ABCDE'.split('').map((t, k) => ({ ...w, id: w.id + t, start: w.start + k * 36e5, ex: [{ t, s: w.ex[0].s }] })));
  assert.equal(analyse(five, NOW).still.length, RULES.rutMost);
});
test('rut messages read properly in both units', () => {
  const ex = { id: 'x', n: 'Lunge', s: 9 }, ok = x => assert.doesNotMatch(JSON.stringify([x.open, x.hint, x.facts, x.ways, x.fine, x.stay]), /undefined|null|NaN|Infinity|\[object/);
  for (const unit of ['kg', 'lbs']) {
    ok(rutChat(ruts(many(10, [60, 8]), 'weight_reps', EVERY)[0], unit));
    const [f] = analyse(training(10, () => STILL), NOW).still;
    for (const invite of [ex, undefined]) ok(trainingChat(f, unit, { snoozed: NOW - 31 * DAY }, invite));
  }
});
