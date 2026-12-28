import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../public/js/rules.js';
import { compact } from '../public/js/hevy.js';
import { works, ideas, MUSCLES } from '../public/js/muscles.js';
import { muscleChat } from '../public/js/copy.js';
import { lifter } from './fake-hevy.js';

new Function('module', readFileSync(new URL('../public/js/avatars.js', import.meta.url), 'utf8'))({});
const NOW = Date.parse('2026-12-28T12:00:00Z'), DAY = 864e5;
const T = {
  BENCH: ['Bench Press (Barbell)', 'barbell', 'chest', ['triceps', 'shoulders']], ROW: ['Seated Cable Row', 'machine', 'upper_back', ['lats', 'biceps']], CURL: ['Bicep Curl (Dumbbell)', 'dumbbell', 'biceps', []],
  SQUAT: ['Squat (Barbell)', 'barbell', 'quadriceps', ['glutes', 'hamstrings', 'calves']], LEGCURL: ['Lying Leg Curl (Machine)', 'machine', 'hamstrings', []], RDL: ['Romanian Deadlift (Barbell)', 'barbell', 'hamstrings', ['glutes', 'lower_back']],
  CALF: ['Calf Press (Machine)', 'machine', 'calves', []], RUN: ['Running', 'none', 'cardio', []], ODD: ['My thing', 'other', 'other', []], PLANK: ['Plank', 'none', 'abdominals', []]
};
const names = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[0]])), templates = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, ['weight_reps', ...v.slice(1)]]));
// plan: one string of exercise ids per training, oldest first
const log = (plan, every = 3) => ({ names, templates, workouts: plan.map((p, i) => ({ id: 'w' + i, title: '', mins: 60, start: NOW - (plan.length - i) * every * DAY, ex: p.split(' ').map(t => ({ t, s: [['normal', 50, 8], ['normal', 50, 8], ['normal', 50, 8]] })) })) });
const times = (n, s) => Array(n).fill(s), found = (plan, every) => analyse(log(plan, every), NOW).muscles;
const exes = (...a) => found(...a).filter(f => f.kind === 'muscle').flatMap(f => [f, ...f.others].map(o => o.m));

test('names go to the right muscles, including the ones that look alike', () => {
  const main = n => Object.entries(works(n) || {}).filter(e => e[1] === 1).map(e => e[0]).sort().join();
  for (const [n, m] of [['Lying Leg Curl (Machine)', 'hamstrings'], ['Bicep Curl (Dumbbell)', 'biceps'], ['Leg Extension (Machine)', 'quadriceps'], ['Triceps Extension (Cable)', 'triceps'], ['Back Extension', 'lower_back'],
    ['Calf Press (Machine)', 'calves'], ['Leg Press (Machine)', 'quadriceps'], ['Overhead Press (Barbell)', 'shoulders'], ['Incline Bench Press (Dumbbell)', 'chest'], ['Bench Press - Close Grip (Barbell)', 'triceps'],
    ['Lateral Raise (Dumbbell)', 'shoulders'], ['Hanging Leg Raise', 'abdominals'], ['Lateral Leg Raises', ''], ['Chest Fly (Machine)', 'chest'], ['Rear Delt Reverse Fly (Machine)', 'shoulders,upper_back'], ['Chin Up', 'lats'], ['Push Up', 'chest'],
    ['Upright Row (Barbell)', 'shoulders'], ['Straight Arm Lat Pulldown (Cable)', 'lats'], ['Seated Wrist Extension (Barbell)', ''], ['Bulgarian Split Squat', 'glutes,quadriceps'], ['Glute Kickback (Machine)', 'glutes'], ['Triceps Kickback (Cable)', 'triceps']]) assert.equal(main(n), m, n);
});
test('helping counts as half, and squats do not count for hamstrings', () => {
  assert.deepEqual([works('Seated Cable Row').biceps, works('Pull Up').biceps, works('Bench Press (Barbell)').triceps], [.5, .5, .5]);
  const s = works(names.SQUAT, templates.SQUAT);
  assert.deepEqual([s.quadriceps, s.glutes, s.hamstrings, s.calves], [1, 1, undefined, undefined]);
  assert.equal(works('Hip Thrust (Barbell)', ['', '', 'glutes', ['hamstrings']]).hamstrings, undefined);
  assert.equal(works('Shrug (Barbell)', ['', '', 'traps', []]).upper_back, 1);
});
test('an exercise we cannot place is unknown, not empty', () => {
  assert.equal(works('My thing', ['', 'other', 'other', []]), null);
  assert.equal(works('Peso muerto'), null);
  assert.deepEqual(works('Peso muerto', ['', '', 'glutes', ['lower_back']]), { glutes: 1, lower_back: .5 });
});
test('every suggestion really is a main exercise for its muscle', () => {
  for (const m in MUSCLES) for (const used of [new Set(), new Set(['barbell', 'dumbbell', 'machine', 'other'])]) {
    assert.ok(ideas(m, used).length, m);
    for (const i of ideas(m, used)) assert.equal(works(i.name)?.[m], 1, `${i.name} for ${m}`);
  }
});
test('a missed leg day is one chat with everyone in it, and brings back what was done before', () => {
  const [f, ...rest] = found([...times(12, 'BENCH ROW'), ...times(12, 'SQUAT LEGCURL CALF'), ...times(14, 'BENCH ROW')]).filter(f => f.kind === 'muscle');
  assert.equal(rest.length, 0);
  assert.deepEqual([f.m, ...f.others.map(o => o.m)].sort(), ['calves', 'glutes', 'hamstrings', 'quadriceps']);
  assert.deepEqual(f.back.map(b => b.t).sort(), ['CALF', 'LEGCURL', 'SQUAT']);
  assert.equal(f.back[0].t, 'SQUAT', 'the one that brings back most');
});
test('squats alone leave hamstrings behind', () => assert.deepEqual(exes([...times(12, 'SQUAT LEGCURL BENCH'), ...times(14, 'SQUAT BENCH')]), ['hamstrings']));
test('dropping curls is not dropping biceps while there are rows', () => assert.deepEqual(exes([...times(12, 'BENCH ROW CURL'), ...times(14, 'BENCH ROW')]), []));
test('it takes ten trainings and four weeks', () => {
  assert.equal(exes([...times(12, 'BENCH CALF'), ...times(9, 'BENCH')], 7).length, 0);
  assert.equal(exes([...times(12, 'BENCH CALF'), ...times(14, 'BENCH')], 1.5).length, 0);
  assert.deepEqual(exes([...times(12, 'BENCH CALF'), ...times(11, 'BENCH')]), ['calves']);
});
test('a holiday, a rare habit or five trainings never make an ex', () => {
  assert.equal(exes(times(12, 'BENCH CALF'), 40).length, 0);
  assert.equal(exes([...times(5, 'BENCH CALF'), ...times(20, 'BENCH')]).length, 0);
  assert.equal(exes([...Array.from({ length: 36 }, (_, i) => i % 6 ? 'BENCH' : 'BENCH CALF'), ...times(11, 'BENCH')]).length, 0);
});
test('an exercise we cannot place keeps the muscles quiet', () => {
  assert.equal(exes([...times(12, 'BENCH CALF'), ...times(10, 'BENCH'), 'BENCH ODD', ...times(5, 'BENCH')]).length, 0);
  assert.equal(found([...times(30, 'BENCH ROW'), 'ODD']).length, 0);
});
test('cardio does not replace a muscle, but it is mentioned', () => {
  const [f] = found([...times(12, 'BENCH CALF'), ...times(14, 'BENCH RUN')]);
  assert.equal(f.cardio, 14);
  assert.match(JSON.stringify(muscleChat(f, 'kg').ask), /But I do cardio.*14 times/);
});
test('a muscle never trained is a stranger, one at a time, and only after a while', () => {
  const s = found(times(30, 'BENCH ROW'));
  assert.deepEqual(s.map(f => [f.kind, f.m]), [['stranger', 'hamstrings']]);
  assert.equal(found(times(20, 'BENCH ROW')).length, 0);
});
test('no history and no exercise details are fine', () => {
  assert.deepEqual(found([]), []);
  const names = {}, workouts = lifter({ now: NOW }).map(w => compact(w, names));
  assert.ok(Array.isArray(analyse({ workouts, names, templates: {} }, NOW).muscles));
});
test('every muscle message reads properly', () => {
  const ok = x => assert.doesNotMatch(JSON.stringify([x.id, x.n, x.open, x.ask, x.facts, x.back, x.stay, x.fine, x.picks.map(p => [p.n, p.d])]), /undefined|null|NaN|Infinity|\[object/);
  const cases = [found([...times(12, 'BENCH ROW'), ...times(12, 'SQUAT RDL CALF PLANK'), ...times(14, 'BENCH ROW')]), found(times(30, 'BENCH ROW'))].flat();
  assert.ok(cases.length >= 3);
  for (const f of cases) for (const m in MUSCLES) for (const a of [undefined, { snoozed: NOW - 31 * DAY }]) ok(muscleChat({ ...f, m, name: MUSCLES[m].n }, 'kg', a));
});
