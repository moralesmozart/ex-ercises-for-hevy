import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, pack, unpack, nameOf } from '../public/js/link.js';
import { setupChat } from '../public/js/copy.js';

const NOW = Date.parse('2026-12-30T12:00:00Z');
const names = { A: 'Leg Press (Machine)', B: 'Pull Up', C: 'Running' }, templates = { A: ['weight_reps', 'machine', 'quadriceps'], B: ['reps_only', 'none', 'lats'] };
const w = { id: 'secret-id', title: 'Leg day 🔥 “heavy”', start: Date.parse('2026-12-26T18:30:00Z'), mins: 64, ex: [{ t: 'A', s: [['warmup', 60, 10], ['normal', 140, 10, 9], ['normal', 140, 10], ['failure', 142.5, 8]] }, { t: 'B', s: [['normal', null, 9]] }, { t: 'C', s: [['normal', null, null]] }] };
const raw = d => Buffer.from(JSON.stringify(d)).toString('base64url');
const good = () => [1, 'Jo', 'Legs', NOW / 6e4, 60, 0, [['Squat', 'S', 'barbell', 'quadriceps', [[100, 5, 3]]]]];

test('a workout survives the trip, and nothing else goes along', () => {
  const link = pack(setup(w, names, templates, 'lbs', '  José ')), s = unpack(link, NOW);
  assert.match(link, /^[\w-]+$/);
  assert.deepEqual([s.who, s.title, s.start, s.mins, s.unit], ['José', 'Leg day 🔥 “heavy”', w.start, 64, 'lbs']);
  assert.deepEqual(s.ex.map(e => [e.n, e.sets]), [['Leg Press (Machine)', [[140, 10], [140, 10], [142.5, 8]]], ['Pull Up', [[null, 9]]], ['Running', []]]);
  assert.doesNotMatch(Buffer.from(link, 'base64url').toString(), /secret-id|warmup/);
});
test('a normal workout makes a link that fits in a message', () => {
  const big = { ...w, ex: Array.from({ length: 8 }, () => ({ t: 'A', s: [[100, 8], [100, 8], [95, 10], [90, 12]].map(r => ['normal', ...r]) })) };
  assert.ok(pack(setup(big, names, templates, 'kg', 'John')).length < 1200);
});
test('broken links are refused', () => {
  const link = pack(setup(w, names, templates, 'kg'));
  for (const bad of [undefined, '', 'x', '%%%', link.slice(0, -9), raw([]), raw({}), raw(null), raw([2, ...good().slice(1)]), raw([...good().slice(0, 6), []]), raw([1, 'Jo', 'Legs', 'soon', 60, 0, good()[6]]), 'A'.repeat(25000)]) assert.equal(unpack(bad, NOW), null, String(bad).slice(0, 20));
  const future = good(); future[3] += 60 * 24 * 30;
  assert.equal(unpack(raw(future), NOW), null);
});
test('silly or hostile values are dropped', () => {
  const d = good();
  d[1] = 'x'.repeat(500) + '\n'; d[2] = 'a\u202eb\u0000c';
  d[6] = [['Squat', '<b>', '"><img src=x>', 5, [[1e9, 5, 1], [100, -1, 1], [100, 5, 1e9], ['100', 5, 1], null, {}]], 7, ['', 'S', null, null, []], ...Array.from({ length: 99 }, () => ['Row', 'R', 'barbell', 'lats', []])];
  const s = unpack(raw(d), NOW);
  assert.equal(s.who.length, 24);
  assert.equal(s.title, 'a b c');
  assert.deepEqual([s.ex[0].t, s.ex[0].eq, s.ex[0].mg], [null, null, null]);
  assert.deepEqual(s.ex[0].sets, [[null, 5], [null, 5]]);
  assert.ok(s.ex.length <= 30);
});
test('the chat reads properly, with or without names, numbers and an account', () => {
  const s = unpack(pack(setup(w, names, templates, 'kg')), NOW), bare = { ...s, title: '', mins: 0 };
  for (const [v, mine] of [[s, () => null], [bare, () => null], [{ ...s, who: 'Jo' }, () => [120, 10]]]) for (const unit of ['kg', 'lbs']) {
    const x = setupChat(v, 'su-1', unit, mine);
    assert.doesNotMatch([x.n, x.via, ...x.open, x.no].join(' '), /undefined|null|NaN|’s ’|  /);
    assert.deepEqual(x.ex.map(e => [e.timed, e.bw]), [[false, false], [false, true], [true, false]]);
  }
});
test('the same link is the same set-up', () => { assert.equal(nameOf('abc'), nameOf('abc')); assert.notEqual(nameOf('abc'), nameOf('abd')); });
