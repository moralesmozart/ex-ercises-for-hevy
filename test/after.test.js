import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../public/js/rules.js';
import { afterChat } from '../public/js/copy.js';

new Function('module', readFileSync(new URL('../public/js/avatars.js', import.meta.url), 'utf8'))({});
const NOW = Date.parse('2026-12-30T12:00:00Z'), DAY = 864e5;
// Every third day. sets(i, k) gives the sets of A in workout i, k trainings after the plan (negative before), or null to skip it.
const log = (n, after, sets, gap = 0) => {
  const at = NOW - (after * 3 + 1) * DAY;
  return { at, names: { A: 'Lat Pulldown', B: 'Romanian Deadlift' }, templates: { A: ['weight_reps', 'machine', 'lats', []], B: ['weight_reps', 'barbell', 'hamstrings', []] },
    workouts: Array.from({ length: n }, (_, i) => { const k = i - (n - after), s = sets(k); return { id: 'w' + i, title: '', start: NOW - ((n - 1 - i) * 3 + (k < 0 ? 2 + gap : 0)) * DAY, mins: 60, ex: [{ t: 'Z', s: [['normal', null, 10]] }, ...(s ? [{ t: 'A', s: s.map(r => ['normal', ...r]) }] : [])] }; }) };
};
const same = [[45, 10], [45, 10]], more = [[45, 11], [45, 10]];
const run = (h, p = {}) => analyse(h, NOW, [{ key: 'x', at: h.at, kind: 'lift', ts: ['A'], did: 'One more rep in each set', ...p }]).after[0];

test('nothing to say until three sessions later', () => {
  assert.equal(run(log(20, 2, k => k < 0 ? same : more)), undefined);
  assert.equal(run(log(20, 3, k => k < 0 ? same : more)).verdict, 'moved');
});
test('one good day is not progress yet', () => {
  assert.equal(run(log(20, 3, k => k === 1 ? more : same)).verdict, 'notyet');
  assert.equal(run(log(20, 6, k => k === 1 || k === 2 ? more : same)).verdict, 'notyet');
});
test('heavier weight, more reps or an extra set all count, and less does not', () => {
  for (const s of [[[47.5, 8]], more, [...same, [45, 10]]]) assert.equal(run(log(20, 4, k => k < 0 ? same : s)).verdict, 'moved');
  assert.equal(run(log(20, 4, k => k < 0 ? same : [[40, 15]])).verdict, 'notyet');
});
test('a typo is not progress', () => assert.equal(run(log(20, 4, k => k === 1 || k === 2 ? [[450, 10], [45, 10]] : same)).verdict, 'notyet'));
test('a long break, or too few sessions, gives no verdict', () => {
  const h = log(20, 4, k => k < 0 ? same : more, 40); h.at = h.workouts[15].start + DAY;
  assert.equal(run(h).verdict, 'pause');
  assert.equal(run(log(30, 10, k => k < 0 ? same : k === 1 ? more : null)).verdict, 'few');
  assert.equal(run(log(30, 10, k => k < 0 ? same : null)).verdict, 'gone');
});
test('an ex or a muscle that came back is counted, and one that did not is asked about once', () => {
  const back = log(20, 5, k => k < 0 ? null : same);
  assert.deepEqual([run(back, { kind: 'back', t: 'A' }).verdict, run(back, { kind: 'back', m: 'lats' }).n], ['back', 5]);
  assert.equal(run(log(20, 10, () => null), { kind: 'back', t: 'A' }).verdict, 'gone');
  assert.equal(run(log(20, 9, () => null), { kind: 'back', t: 'A' }), undefined);
});
test('a changed training waits four weeks, and old plans are left alone', () => {
  assert.equal(run(log(20, 6, k => k < 0 ? same : more), { days: 28 }), undefined);
  assert.equal(run(log(30, 10, k => k < 0 ? same : more), { days: 28 }).verdict, 'moved');
  assert.equal(run(log(100, 70, k => k < 0 ? same : more)), undefined);
});
test('an answered chat stays about the same sessions', () => {
  const h = log(20, 6, k => k < 0 ? same : more), until = h.workouts[16].start + 1;
  assert.equal(run(h, { until }).n, 3);
});
test('every follow-up reads properly and never claims a cause', () => {
  const cases = [log(20, 3, k => k < 0 ? same : more), log(20, 3, () => same), log(20, 6, () => same), log(30, 10, k => k < 0 ? same : k === 1 ? more : null), log(30, 10, k => k < 0 ? same : null)].map(h => run(h));
  const b = log(20, 5, k => k < 0 ? null : same), g = log(30, 10, () => null);
  cases.push(run(b, { kind: 'back', t: 'A', did: 'Bring back Lat Pulldown' }), run(b, { kind: 'back', m: 'lats', did: 'Bring back Lat Pulldown' }), run(g, { kind: 'back', m: 'lats', did: 'x' }));
  const two = cases[0]; cases.push({ ...two, items: [two.items[0], { ...two.items[0], up: false }], plan: { ...two.plan, n: 'Pull day' } });
  for (const f of cases) for (const unit of ['kg', 'lbs']) {
    const x = afterChat(f, unit), text = JSON.stringify([x.id, x.n, x.open, x.hint, x.why, x.facts, x.ways, x.fine]);
    assert.doesNotMatch(text, /undefined|null|NaN|Infinity|\[object|because|thanks to|worked/, text);
    assert.ok(x.ways.length);
  }
});
