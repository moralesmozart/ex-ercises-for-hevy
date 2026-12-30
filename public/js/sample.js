// Made-up training data, for looking around without a Hevy account.
import { muscleChat, changeChat, afterChat } from './copy.js';
import { ideas } from './muscles.js';

export const TODAY = Date.parse('2026-12-23T12:00');
const D = s => Date.parse(s + 'T12:00');
const EQ = { 'Bicep Curl': 'dumbbell', 'Hammer Curl': 'dumbbell', 'Overhead Press': 'barbell', 'Barbell Row': 'barbell', 'Romanian Deadlift': 'barbell', 'Hip Thrust': 'barbell' };

const still = [
  { id: 'bicep-curl', n: 'Bicep Curl', day: '2026-12-16', kind: 'zero', was: 18, bad: [2], rows: [[18, 10], [180, 10], [18, 9]],
    open: ['Hey. Quick one about Wednesday.', 'Set 1, 18 kg. Set 3, 18 kg. Lovely.', 'Set 2, ONE HUNDRED AND EIGHTY. Do I need to call someone?'],
    q0: '18 kg, I added a zero', yes: 'Oh thank god. I was planning your statue.', keep: 'It really was 180 kg', no: 'Then I’m sorry I doubted you. Also, I’m scared of you.', why: 'A slip like this can bend your charts and sit there as a record you never set.', tip: 'Tell us what it was, and we’ll show you what to change in Hevy.', facts: [['Usual weight', '18 kg'], ['Best in 10 sessions', '18 kg × 12'], ['What’s wrong', 'Set 2 is 10 times heavier']] }
];
const ruts = [
  { id: 'bench-press', n: 'Bench Press', day: '2026-12-21', kg: 60, count: 9, eq: 'barbell', hint: 'Same weight, 9 sessions',
    recent: [['2026-11-23', 8, 8, 8], ['2026-11-30', 8, 8, 7], ['2026-12-07', 8, 8, 8], ['2026-12-14', 8, 8, 8], ['2026-12-21', 8, 8, 8]],
    open: ['We need to talk about us. It’s always 60 kg.', '9 Mondays. Same weight, same reps. We’ve become that couple at the restaurant who don’t speak.', 'Are we happy, or are we just used to each other?'],
    why: 'Your body gets used to what it already knows, so the same sets may stop moving you forward. Holding steady on purpose is fine too.',
    facts: [['Same weight since', '26 October 2026'], ['Sessions', 9], ['Weight', '60 kg'], ['Most reps last time', 8]],
    ways: [
      { t: 'One more rep in each set', d: '60 kg × 9', r: 'One rep. That’s all I ever wanted. Well. It’s a start.', plan: 'Bench Press: 3 sets, 60 kg × 9' },
      { t: 'A little more weight, fewer reps', d: '62.5 kg × 6', r: '62.5 kg? I need to sit down. I need YOU to not sit down.', plan: 'Bench Press: 3 sets, 62.5 kg × 6' },
      { t: 'One extra set', d: '4 sets, 60 kg × 8', r: 'Extra time together? And I didn’t even have to ask. I asked a lot.', plan: 'Bench Press: 4 sets, 60 kg × 8' }],
    fine: 'Comfortable. OK. I can live with comfortable. I’ll stop asking.', stay: 'Take your time. I’ll be here. At the same weight.' },
  { id: 'leg-day', n: 'Leg day', look: { n: 'Leg Extension (Machine)', eq: 'machine' }, day: '2026-12-17', kg: 45, count: 8, hint: 'Same training, 8 times',
    items: [{ name: 'Leg Extension', kg: 45, stuck: true }, { name: 'Hip Thrust', kg: 90, stuck: true }, { name: 'Seated Leg Curl', kg: 35, stuck: true }, { name: 'Calf Raise', kg: 60, stuck: false }],
    open: ['Hi. It’s all of us. We had a meeting.', '8 times in 7 weeks, and it’s the same 4 exercises. Leg Extension knows what you’re going to do before you do.', '3 of the 4 weights aren’t moving either. Are we OK?'],
    why: 'Repeating a training works well while the weights go up. When most of them stop, a small change may help.',
    facts: [['Same training since', '29 October 2026'], ['Times', 8], ['Exercises', 4], ['Weights standing still', '3 of 4']],
    ways: [
      { t: 'Invite Bulgarian Split Squat back', d: 'Your ex. 9 sessions together', r: 'Bulgarian Split Squat. Your EX. In OUR training. No, it’s fine. We’ll be civil.', invite: 'split-squat', plan: 'Leg day: bring back Bulgarian Split Squat' },
      { t: 'One more rep in every set', d: 'Same weights, a little further', r: 'One rep each. We voted. It was close.', plan: 'Leg day: same weights, one more rep in every set' },
      { t: 'Start with Seated Leg Curl', d: 'Do it first, while you’re fresh', r: 'Seated Leg Curl is going FIRST? They’ve never been first. They’re crying.', plan: 'Leg day: start with Seated Leg Curl' }],
    fine: 'So it’s a plan, not a rut. Respect. We’ll stop holding meetings.', stay: 'Meeting adjourned. Same time next month.' }
];
const exes = [
  { id: 'ab-wheel', n: 'Ab Wheel', first: '2026-09-02', last: '2026-09-23', s: 4, t: 41, w: [null, 12], gap: '3 weeks',
    open: ['We rolled out together four times. And then nothing.', 'You snoozed me on 24 November. I’ve been lying flat on the floor since.'],
    ask: [['It hurt to laugh for days', 'That’s called chemistry.'], ['We moved too fast', 'We moved 60 centimetres.']], why: 'Cable Crunch went too, so nothing in your last three weeks mainly works your Abs.', tip: 'Put Ab Wheel in one training: 12 reps, like last time.', back: 'Rolling over right now.', stay: 'Fine. I’ll just go round in circles.' },
  { id: 'face-pull', n: 'Face Pull', first: '2026-02-05', last: '2026-08-20', s: 22, t: 54, w: [25, 15], gap: '6 months',
    open: ['no pressure, just checking in', '22 sessions, and I was always the last thing on your list.'],
    ask: [['You were always so kind to me', 'Kind AND good for your shoulders. But go off.'], ['I forgot you existed', 'That is the most honest thing you’ve said since 20 August.']], why: 'We don’t see another exercise in the last three weeks that mainly works the back of your Shoulders.', tip: 'Put Face Pull in one training, a little lighter: 20 kg × 15.', back: 'Two or three sets at the end. That’s all I ever asked.', stay: 'ok! no worries! (I have some worries)' },
  { id: 'overhead-press', n: 'Overhead Press', first: '2025-12-05', last: '2026-07-31', s: 27, t: 63, w: [50, 5], gap: '8 months',
    open: ['We got stuck at 50 kg. Every couple gets stuck.', '27 times I held you up. Well. You held me up. Then August came.'],
    ask: [['We wanted different things', 'You wanted 52.5. I also wanted 52.5!!'], ['I needed space', 'There is nothing BUT space above your head.']], why: 'Bench Press helps your Shoulders, but we don’t see another exercise that mainly works them.', tip: 'Put Overhead Press in one training, a little lighter: 40 kg × 5.', back: '40 kg first. Baby steps.', stay: 'I’ll be on the top shelf, if you can still reach it.' },
  { id: 'barbell-row', n: 'Barbell Row', first: '2025-11-03', last: '2026-06-08', s: 31, t: 88, w: [80, 6], gap: '7 months',
    open: ['I saw you with Chest-Supported Row.', '31 sessions. 80 kg for 6. I had your back, literally. And you left me for someone with a pillow.'],
    ask: [['They support me', 'SUPPORT you? I made you strong enough to not need it.'], ['We grew apart', 'You grew. Because of me. You’re welcome.']], why: 'Lat Pulldown still works your back, so this may be fine. It’s only worth a look if you didn’t mean to stop.', tip: 'Put Barbell Row in one training, a little lighter: 65 kg × 6.', back: 'We can start lighter. I won’t tell anyone.', stay: 'Then stand up straight when you walk past me.' },
  { id: 'split-squat', n: 'Bulgarian Split Squat', first: '2026-01-19', last: '2026-03-16', s: 9, t: 126, w: [20, 8], gap: '2 months',
    open: ['hey stranger', 'Nine Mondays in a row. Then 16 March happened. I waited by the bench.'],
    ask: [['It’s not you, it’s my legs', 'I KNOW it’s your legs. That was the whole point of us.'], ['I met someone. Leg Press.', 'The one who lets you SIT DOWN?']], why: 'Leg Extension still works your Quads, so this may be fine. It’s only worth a look if you didn’t mean to stop.', tip: 'Put Bulgarian Split Squat in one training, a little lighter: 15 kg × 8.', back: 'Same bench. Bring water, and possibly a chair.', stay: 'Fine. But the stairs will always remind you of me.' }
];
// The same words as with a real account: Abs left with the ab wheel, and Lower back was never invited.
const muscles = () => [
  { kind: 'muscle', m: 'abdominals', name: 'Abs', sessions: 13, first: D('2026-07-06'), last: D('2026-09-23'), without: 41, cardio: 0, others: [], ideas: [],
    back: [{ name: 'Cable Crunch', equipment: 'machine', muscle: 'abdominals', helps: ['abdominals'], sessions: 9, last: D('2026-09-09'), best: [35, 12] }, { name: 'Ab Wheel', equipment: 'other', muscle: 'abdominals', helps: ['abdominals'], sessions: 4, last: D('2026-09-23'), best: [null, 12] }] },
  { kind: 'stranger', m: 'lower_back', name: 'Lower back', since: D('2025-11-03'), total: 152, back: [], ideas: ideas('lower_back', new Set(['machine'])) }
];
// Late summer: two shoulder exercises left, two machines moved in.
const moved = { kind: 'change', from: D('2026-07-31'), to: D('2026-08-20'), start: D('2026-12-21'), pause: false, pace: [2.9, 3.1],
  left: [{ name: 'Overhead Press', equipment: 'barbell' }, { name: 'Face Pull', equipment: 'machine' }], came: [{ name: 'Leg Extension', equipment: 'machine' }, { name: 'Seated Leg Curl', equipment: 'machine' }],
  kept: [{ name: 'Hip Thrust', equipment: 'barbell', was: 80, kg: 90, way: 'up' }, { name: 'Bicep Curl', equipment: 'dumbbell', was: 16, kg: 18, way: 'up' }, { name: 'Bench Press', equipment: 'barbell', was: 57.5, kg: 60, way: 'same' }, { name: 'Lat Pulldown', equipment: 'machine', was: 45, kg: 45, way: 'same' }] };
const setups = [
  { id: 'john-legs', n: 'John’s leg day', who: 'John', via: 'John tagged you', a: 'john', day: '2026-12-19', len: 64, note: 'Leg day with @you. Never again.',
    ex: [{ n: 'Leg Press', s: 3, t: [140, 10], me: [120, 10] }, { n: 'Romanian Deadlift', s: 3, t: [70, 8], me: [55, 8] }, { n: 'Hip Thrust', s: 3, t: [90, 10], me: null }],
    open: ['Hi! I’m John’s leg day. John tagged you on Saturday.', '64 minutes, three exercises, zero burpees. Were you there, or shall we meet properly?'], no: 'Ouch. I’ll tell John you had a headache.' },
  { id: 'nora-pull', n: 'Nora’s pull day', who: 'Nora', via: 'Nora sent you a link', a: 'nora', day: '2026-12-21', len: 52, note: 'Good one for your back day.',
    ex: [{ n: 'Lat Pulldown', s: 3, t: [65, 10], me: [45, 10] }, { n: 'Barbell Row', s: 4, t: [70, 8], me: [75, 6] }, { n: 'Hammer Curl', s: 3, t: [14, 12], me: [12, 12] }],
    open: ['Nora sent me. I’m a pull day. I pull.', 'Fair warning: Barbell Row is coming too. I heard you two have history.'], no: 'Cool. Cool cool cool. I’ll just pull myself together.' }
];

// Your own workout, to try sharing one.
export const mine = {
  unit: 'kg', names: { a: 'Leg Extension', b: 'Hip Thrust', c: 'Seated Leg Curl', d: 'Calf Raise' }, templates: { a: ['', 'machine'], b: ['', 'barbell'], c: ['', 'machine'], d: ['', 'machine'] },
  workouts: [{ title: 'Leg day', start: D('2026-12-17'), mins: 58, ex: [['a', 45, 12], ['b', 90, 10], ['c', 35, 12], ['d', 60, 15]].map(([t, kg, reps]) => ({ t, s: Array.from({ length: 3 }, () => ['normal', kg, reps]) })) }]
};
// They tried one more rep on 7 December, and three sessions later it's time to talk.
const tried = { kind: 'after', verdict: 'moved', since: 8, n: 3, up: 1, start: D('2026-12-21'), who: { name: 'Lat Pulldown', equipment: 'machine' }, plan: { key: 'lat-pulldown', at: D('2026-12-07'), kind: 'lift', did: 'One more rep in each set' },
  items: [{ name: 'Lat Pulldown', was: { kg: 45, reps: 10, sets: 3 }, n: 3, over: 2, up: true, ready: true, seen: [['2026-12-10', 10, 10, 9], ['2026-12-14', 11, 10, 10], ['2026-12-21', 11, 11, 10]].map(([d, ...reps]) => ({ start: D(d), kg: 45, reps })) }] };
export const chats = () => [
  afterChat(tried, 'kg'),
  changeChat(moved, 'kg', undefined, { id: 'overhead-press', n: 'Overhead Press', s: 27 }),
  ...still.map(x => ({ ...x, g: 'still', day: D(x.day), eq: EQ[x.n] })),
  ...ruts.map(x => ({ ...x, g: 'still', rut: 1, day: D(x.day), recent: x.recent?.map(([d, ...reps]) => ({ start: D(d), rows: reps.map(r => [x.kg, r]) })) })),
  ...muscles().map(f => muscleChat(f, 'kg')),
  ...exes.map(x => ({ ...x, g: 'ex', first: D(x.first), last: D(x.last), eq: EQ[x.n] })),
  ...setups.map(x => ({ ...x, g: 'set', day: D(x.day), ex: x.ex.map(e => ({ ...e, eq: EQ[e.n] })) }))
];
// John and Nora
const S = b => `<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
export const friends = {
  john: S('<rect width="100" height="100" fill="#cfe3fb"/><path d="M14 104c0-24 16-32 36-32s36 8 36 32z" fill="#23416b"/><path d="M41 60h18v16a9 9 0 0 1-18 0z" fill="#d99a72"/><ellipse cx="50" cy="45" rx="20" ry="23" fill="#eeb48d"/><path d="M29 42c-2-20 10-28 22-28s23 8 20 28c-4-8-8-11-14-12-9 0-20 0-28 12z" fill="#3b2a22"/><path d="M31 48c2 18 10 23 19 23s17-5 19-23c-4 8-10 9-19 9s-15-1-19-9z" fill="#5b3f32"/><path d="M43 60q7 5 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="42" cy="44" r="2.6"/><circle cx="58" cy="44" r="2.6"/>'),
  nora: S('<rect width="100" height="100" fill="#ffe3c2"/><path d="M26 44c0-22 12-32 24-32s26 10 26 32c0 16 2 22 6 30H18c5-8 8-14 8-30z" fill="#8c3b23"/><path d="M14 104c0-22 16-30 36-30s36 8 36 30z" fill="#2c8577"/><path d="M42 60h16v16a8 8 0 0 1-16 0z" fill="#b9774f"/><ellipse cx="50" cy="46" rx="18" ry="21" fill="#d59468"/><path d="M31 42c4-14 12-18 19-18s16 4 19 18c-10-2-16-6-20-11-4 6-10 10-18 11z" fill="#8c3b23"/><circle cx="43" cy="46" r="2.6"/><circle cx="57" cy="46" r="2.6"/><path d="M43 56q7 6 14 0" stroke="#7a3a22" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
};
