// What the equipment says. Every line is written in advance, and every number in it comes from the log.
import { day, inUnit, plural, span, list } from './format.js';

const pick = (a, seed) => a[[...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % a.length];

// ---------- exes, by character: opening line, one excuse with its answer, coming back, staying apart
const VOICE = {
  kettlebell: [e => `We had swing. ${plural(e.s, 'time')}, we had swing.`, ['You kept hitting my wrist', 'You kept holding me like a suitcase.'], 'Hips first. You remember.', 'I’ll just sit here. It’s what I’m shaped for.'],
  dumbbell: [() => 'I come in pairs, and I still feel alone.', ['I found something heavier', 'I come in heavier. You never asked.'], 'Pick me up at the rack. Both of me.', 'Fine. At least put me back where you found me.'],
  barbell: [() => 'I raised the bar for you. I AM the bar.', ['You were too heavy', 'You chose the plates.'], 'Start light. I’ll hold the plates.', 'I’ll be on the rack. Under somebody’s towel.'],
  plate: [() => 'I thought we were going round together.', ['I had a lot on my plate', 'I WAS the plate.'], 'I’ll roll straight over.', 'Lean me against a wall, like everyone does.'],
  legpress: [e => `You pushed me away in ${plural(e.s, 'session')}. I came back every time. That was the deal.`, ['You were always so pushy', 'YOU pushed. I slid.'], 'Feet flat. Seat’s still warm.', 'Then I’ll let myself down. Slowly.'],
  cable: [() => 'I felt a real connection. It was a carabiner, but still.', ['You had too many attachments', 'You chose every single one.'], 'Clip me in. I’ve kept the pin where you left it.', 'No strings attached, then. Which for me is serious.'],
  machine: [() => 'I still have your seat setting. I haven’t let anyone change it.', ['You felt mechanical', 'I’m a machine. I was very upfront about that.'], 'Seat’s ready. Same number.', 'OK. I’ll let someone else adjust me.'],
  abwheel: [e => `We rolled out together ${plural(e.s, 'time')}. And then nothing.`, ['It hurt to laugh for days', 'That’s called chemistry.'], 'Rolling over right now.', 'Fine. I’ll just go round in circles.'],
  band: [() => 'I would have stretched for you. I DID stretch for you.', ['It got too tense', 'Tension is literally what I offer.'], 'I’ll spring right back.', 'I’m not going to snap. I’m NOT going to snap.'],
  straps: [() => 'You left me hanging. I know, that’s the job. Still.', ['I felt unstable', 'That was the exercise.'], 'I’m free. I’m just hanging here.', 'I’ll hang around. It’s all I know.'],
  pullup: [() => 'I was always there when you needed something to hang on to.', ['You were out of reach', 'You had one job. It was reaching.'], 'Come over. I’m up for it. I’m always up.', 'I’ll be above all this.'],
  bench: [() => 'I kept your spot. It’s still warm. That was somebody else.', ['I couldn’t just lie there', 'You could. You were wonderful at it.'], 'I’ve saved you a seat. I am the seat.', 'I’ll be here. I’m a bench.'],
  mat: [() => 'I was there for you at your lowest. The floor.', ['I had to get up', 'That was one rep. There were more.'], 'Unrolling as we speak.', 'I’ll roll myself up, then.'],
  treadmill: [() => 'We went so far together. Technically, we went nowhere.', ['It was going too fast', 'There are buttons.'], 'Warm up first. I can wait.', 'I’ll keep running. From my feelings.'],
  bike: [() => 'We never got anywhere, but I loved the journey.', ['We were going in circles', 'My pedals were. We were great.'], 'Saddle’s at your height.', 'I’ll coast.'],
  rower: [() => 'I thought we were pulling in the same direction.', ['We drifted apart', 'I’m bolted to the floor.'], 'Legs, back, arms. It’ll come back to you.', 'I’ll paddle my own canoe.'],
  box: [e => `I know you don’t remember my name. It’s ${e.n}.`, ['You’re hard to describe', 'You could have tried.'], 'You found me. I was in lost property.', 'Close the lid on your way out.']
};
// Some exercises have earned lines of their own.
const FAMOUS = [
  [/split squat/i, () => 'hey stranger. I waited by the bench.', ['It’s not you, it’s my legs', 'I KNOW it’s your legs. That was the whole point of us.'], 'Same bench. Bring water, and possibly a chair.', 'Fine. But the stairs will always remind you of me.'],
  [/barbell row|bent over row/i, () => 'I had your back. Literally.', ['We grew apart', 'You grew. Because of me. You’re welcome.'], 'We can start lighter. I won’t tell anyone.', 'Then stand up straight when you walk past me.'],
  [/overhead press|shoulder press/i, e => `${plural(e.s, 'time')} I held you up. Well. You held me up.`, ['I needed space', 'There is nothing BUT space above your head.'], 'Baby steps. Upwards.', 'I’ll be on the top shelf, if you can still reach it.'],
  [/face pull/i, () => 'no pressure, just checking in', ['You were always so kind to me', 'Kind AND good for your shoulders. But go off.'], 'Two or three sets at the end. That’s all I ever asked.', 'ok! no worries! (I have some worries)'],
  [/deadlift/i, () => 'You picked me up. You put me down. I thought that meant something.', ['You were bad for my playlist', 'You played the same song every time. I liked it.'], 'Flat back. Big breath. Hi.', 'I’ll stay down here. It’s where you left me.'],
  [/bench press/i, () => 'Every Monday there was a queue for me. You used to wait in it.', ['There was always someone else', 'It’s a gym. There’s a sign-up sheet.'], 'Come back on a Tuesday. We’ll have the place to ourselves.', 'There are people who wait twenty minutes for me.'],
  [/(bicep|biceps|hammer|preacher|concentration|ez bar) curl/i, () => 'I made your sleeves fit. You’re welcome.', ['I wanted something more serious', 'I was serious. You did me in the mirror.'], 'Elbows still. Eyes up here.', 'Then roll your sleeves down.']
];
const EXCUSES = [
  () => ['It’s not you, it’s me', 'I know it’s you. I have the dates.'],
  e => ['I’ve been busy', `Busy? You’ve trained ${plural(e.t, 'time')} since.`],
  e => ['I forgot you existed', `That is the most honest thing you’ve said since ${day(e.last)}.`],
  () => ['I got hurt', 'Oh. Then rest, and snooze me. I’ll be here when you’re better.']
];
const FACTS = [
  e => `${plural(e.s, 'session')} together. Then ${day(e.last)} happened.`,
  e => `You’ve trained ${plural(e.t, 'time')} since ${day(e.last)}. Without me. I’m not counting. It’s ${e.t}.`,
  (e, u) => e.w[0] ? `The last time was ${day(e.last)}. ${inUnit(e.w[0], u)} ${u} for ${e.w[1]}. I thought it went well.` : `The last time was ${day(e.last)}. I thought it went well.`,
  e => `We had ${span(e.first, e.last)}. You left without saying goodbye.`
];

export function exChat(f, unit, answer) {
  const e = { n: f.name, s: f.sessions, t: f.without, first: f.first, last: f.last, w: f.best || [null, null] };
  const id = ExAvatars.cast({ title: f.name, equipment: f.equipment, primary_muscle_group: f.muscle }).id;
  const [line, own, back, stay] = FAMOUS.find(x => x[0].test(f.name))?.slice(1) || VOICE[id] || VOICE.box;
  const second = answer?.snoozed ? `You snoozed me on ${day(answer.snoozed)}. I set an alarm.` : pick(FACTS, f.t)(e, unit);
  return {
    id: `ex-${f.t}-${new Date(f.last).toISOString().slice(0, 10)}`, g: 'ex', ...e, eq: f.equipment, mg: f.muscle, timed: !f.best,
    gap: span(f.first, f.last), open: [line(e), second], ask: [own, pick(EXCUSES, f.t + f.name)(e)], back, stay
  };
}

// ---------- still together: blanks and odd numbers
export function stillChat(f, unit) {
  const u = f.field === 'kg' ? unit : 'reps', all = f.bad.length === f.rows.length, n = f.rows.length;
  const show = v => f.field === 'kg' ? inUnit(v, unit) : v, was = f.was == null ? null : show(f.was);
  const which = list(f.bad.map(i => i + 1)), sets = `Set${f.bad.length > 1 ? 's' : ''} ${which}`, has = f.bad.length > 1 ? 'have' : 'has';
  const kg = f.rows.map(r => r[0]).filter(v => v > 0), rep = f.rows.map(r => r[1]).filter(v => v > 0);
  const x = {
    id: `st-${f.workout}-${f.t}`, g: 'still', n: f.name, eq: f.equipment, mg: f.muscle, day: f.start, f: f.field, u, kind: f.kind, was, bad: f.bad.map(i => i + 1), rows: f.rows,
    keep: 'I don’t remember', no: 'Then leave it blank. I’d rather have a gap than a lie.', yes: 'See? That took you two seconds.', q0: was == null ? null : `${was} ${u}, like last time`,
    facts: [...(f.last ? [['Time before', lastTime(f.last, unit)]] : [])]
  };
  if (f.kind !== 'blank') {
    const typed = inUnit(f.rows[f.bad[0]][0], unit);
    x.open = [`Hey. Quick one about ${day(f.start)}.`, `${was} ${unit} is our normal. Lovely, sensible ${was} ${unit}.`, `Then ${sets.toLowerCase()}: ${typed.toLocaleString('en-GB')} ${unit}. Do I need to call someone?`];
    x.q0 = f.kind === 'zero' ? `${was} ${unit}, I added a zero` : f.kind === 'pounds' && unit === 'kg' ? `${was} ${unit}, I typed pounds` : `${was} ${unit}, that was a typo`;
    x.yes = 'Oh thank god. I was planning your statue.';
    x.keep = `It really was ${typed.toLocaleString('en-GB')} ${unit}`;
    x.no = 'Then I’m sorry I doubted you. Also, I’m scared of you.';
    x.facts = [['Usual weight', `${was} ${unit}`], ['Best in recent sessions', `${inUnit(f.best[0], unit)} ${unit} × ${f.best[1]}`], ['What looks odd', `${sets}: ${typed.toLocaleString('en-GB')} ${unit}`]];
  } else if (f.field === 'reps') {
    x.open = [`Not to start drama, but it’s about ${day(f.start)}.`, `${plural(n, 'set')}.${kg.length ? ` ${inUnit(Math.max(...kg), unit)} ${unit}.` : ''} Very impressive.`,
      all ? 'And the reps box is EMPTY. Did we do ten? One? Did I imagine it?' : `But ${sets.toLowerCase()} ${has} no reps. Did we do ten? One? Did I imagine it?`];
    x.yes = 'I knew it. I just wanted to hear you say it.';
    x.facts.push(['What’s missing', `${sets} ${has} no reps`]);
  } else {
    x.open = [`So. ${day(f.start)}.`, `You did ${rep.length ? `${rep[0]} reps` : 'a set'} of… what, exactly?`,
      all ? `You wrote down every single rep. And no weight.${n > 1 ? ` ${n} times.` : ''}` : `${sets} ${has} no weight. The others do. I noticed.`];
    x.facts.push(['What’s missing', `${sets} ${has} no weight`]);
  }
  return x;
}
const lastTime = (l, unit) => { const r = l.rows.find(r => r[1] > 0) || l.rows[0]; return [r[0] ? `${inUnit(r[0], unit)} ${unit}` : '', r[1] ? `${r[1]} reps` : ''].filter(Boolean).join(' × ') || day(l.start); };
