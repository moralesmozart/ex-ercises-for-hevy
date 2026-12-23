import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../public/js/rules.js';
import { compact } from '../public/js/hevy.js';
import { exChat, stillChat } from '../public/js/copy.js';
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
test('blanks older than 90 days are left alone', () => assert.equal(run([[[50, 10]], [[50, null]], ...times(50, [[50, 10]])]).still.length, 0));
test('an ex needs 10 trainings and three times its usual gap', () => {
  assert.equal(run([...times(3, [[50, 8]]), ...times(9, null)]).exes.length, 0);
  assert.equal(run([...times(3, [[50, 8]]), ...times(10, null)]).exes.length, 1);
  assert.equal(run([...times(2, [[50, 8]]), ...times(20, null)]).exes.length, 0);
  const everyFifth = Array.from({ length: 16 }, (_, i) => i % 5 ? null : [[50, 8]]);
  assert.equal(run([...everyFifth, ...times(11, null)]).exes.length, 0);
  assert.equal(run([...everyFifth, ...times(15, null)]).exes.length, 1);
});
test('a holiday never makes an ex', () => assert.equal(run(times(8, [[50, 8]]), 'weight_reps', 40).exes.length, 0));
test('no history at all', () => assert.deepEqual(analyse({ workouts: [], names: {}, templates: {} }, NOW), { still: [], exes: [], couples: [], total: 0, first: null }));
test('every message from a full history reads properly in both units', () => {
  const names = {}, workouts = lifter({ now: NOW }).map(w => compact(w, names));
  for (const templates of [{}, { BENCH: ['weight_reps', 'barbell', 'chest'], RUN: ['distance_duration', 'none', 'cardio'] }]) {
    const r = analyse({ workouts, names, templates }, NOW);
    assert.deepEqual(r.still.map(f => f.t).sort(), ['CURL', 'PRESS']);
    assert.deepEqual(r.exes.map(f => f.t).sort(), ['MINE', 'RUN', 'SPLIT', 'WHEEL']);
    for (const unit of ['kg', 'lbs']) for (const x of [...r.still.map(f => stillChat(f, unit)), ...r.exes.map(f => exChat(f, unit))])
      assert.doesNotMatch(JSON.stringify([x.open, x.ask, x.q0, x.facts, x.gap, x.back, x.stay].filter(v => v !== undefined)), /undefined|null|NaN|Infinity|\[object/, x.n);
  }
});
test('pounds are converted, and an ex comes back lighter', () => {
  assert.equal(inUnit(100, 'lbs'), 220.5);
  assert.equal(inUnit(60 * .45359237, 'lbs'), 60);
  assert.equal(lighter(50, 'kg'), 40);
  assert.equal(lighter(null, 'kg'), '');
});
