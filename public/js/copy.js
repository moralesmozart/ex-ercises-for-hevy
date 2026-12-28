// What the equipment says. Every line is written in advance, and every number in it comes from the log.
import { day, inUnit, plural, span, list } from './format.js';
import { MUSCLES } from './muscles.js';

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

// ---------- exes: a whole muscle. The joke is always about the relationship, never about the person's body.
// opening line, an excuse with its answer, coming back, staying apart
const FLESH = {
  chest: ['We used to be so close. Right at the heart of things.', ['I needed some distance', 'You pushed me away. That WAS the exercise.'], 'Bring it in. I’ve missed this.', 'OK. I’m glad I got that off me.'],
  shoulders: ['You used to lean on me.', ['You were carrying too much', 'I was carrying it FOR you.'], 'Up we go. I’ve missed the view.', 'I’ll just shrug it off. No, wait. That’s Upper back’s job.'],
  triceps: ['I was behind you the whole time. You never looked back.', ['I thought you were with Biceps', 'We share an arm. We are NOT together.'], 'I’ll drop everything. Straight away.', 'I’ll stay back here, then. As usual.'],
  lats: ['I thought we were pulling in the same direction.', ['You kept dragging me down', 'It’s called a pulldown. It’s in the name.'], 'Reach up. I’ll meet you halfway.', 'Fine. I’ll wing it.'],
  upper_back: ['I had your back. I AM your back. Hello?', ['I couldn’t see you', 'Nobody can see me. It’s about TRUST.'], 'Turn around. I’m right here.', 'Go on, talk about me behind your back.'],
  biceps: ['We had our ups and downs. I liked both.', ['It was getting repetitive', 'Those were REPS. They’re supposed to.'], 'Elbows in. We’ll pick up where we left off.', 'I’ll curl up by myself.'],
  quadriceps: ['There are four of us, and you forgot every single one.', ['You made the stairs awkward', 'The stairs were always awkward.'], 'We took a vote. Four in favour.', 'We took a vote. We’re hurt. Four to nil.'],
  hamstrings: ['You can’t see me from the front. Is that what this is?', ['I never knew you were unhappy', 'I was right behind you. You could have asked.'], 'Slowly at first. We’ve both been through a lot.', 'I’ll be back here. Behind you. Emotionally as well.'],
  glutes: ['I sat with this for a while. Then I got tired of sitting.', ['I took you for granted', 'Everyone does. They sit down and never call.'], 'I’m up. I’m UP.', 'Then I’ll sit this one out.'],
  calves: ['I’ve been down here the whole time.', ['I was going to do you at the end', 'It was always “at the end”. The end never came.'], 'I’m already on my toes.', 'I’ll keep a low profile.'],
  abdominals: ['We used to be at the centre of everything.', ['You were always so tense', 'You ASKED me to be tense.'], 'Brace yourself. That’s not a threat, it’s the exercise.', 'I’ll hold it together. It’s what I do.'],
  lower_back: ['I supported you through everything.', ['I leaned on you too much', 'I didn’t mind. A thank-you would have been nice.'], 'Easy does it. No dramatic gestures.', 'I’ll be here, quietly holding things up.']
};
const HURT = ['I got hurt', 'Then rest, really. Tell me it’s on purpose and I’ll stop asking.'];
const iso = d => new Date(d).toISOString().slice(0, 10);

export function muscleChat(f, unit, answer) {
  const never = f.kind === 'stranger', many = /s$/.test(f.name), [line, own, back, stay] = FLESH[f.m], also = (f.others || []).map(o => o.name);
  const all = never ? [f] : [f, ...f.others], share = b => list(b.helps.map(m => MUSCLES[m].n));
  const picks = f.back.length ? f.back.map(b => ({ n: b.name, eq: b.equipment, mg: b.muscle, timed: !b.best, w: b.best || [null, null],
    d: `You did it ${plural(b.sessions, 'time')}, last on ${day(b.last, 1)}. For ${share(b)}.` }))
    : f.ideas.map(i => ({ n: i.name, eq: i.equipment, mg: i.muscle, timed: i.timed, fresh: true, w: [null, 10], d: `New to you. For ${f.name}.` }));
  const base = { id: never ? `mu-new-${f.m}` : `mu-${f.m}-${iso(f.last)}`, keys: all.map(o => `${o.m}:${never ? 'new' : iso(o.last)}`), g: 'ex', mu: f.m, never, n: f.name, also, picks, w: [null, null], back, stay };
  const woke = answer?.snoozed && `You snoozed me on ${day(answer.snoozed)}. I set an alarm.`, idea = picks[0].n;
  if (never) return { ...base, t: f.total, s: 0,
    open: [woke || `Hi. I don’t think we’ve met. I’m ${many ? 'your ' : ''}${f.name}.`, `${f.total} trainings in your Hevy, and nobody introduced us. No hard feelings. You can’t ghost someone you never met.`, `How about ${idea}? Just to say hello.`],
    ask: [['I didn’t know you were there', 'I’m attached to you. Physically.'], ['I train you outside Hevy', 'Oh! Then we HAVE met. Tell me it’s on purpose and I’ll stop introducing myself.']],
    back: 'Nice to finally meet you.', stay: 'No rush. I’m not going anywhere.', fine: 'Fair enough. I’ll wave if I see you around.',
    facts: [['Trainings we looked at', f.total], ['First one', day(f.since, 1)], [`Exercises that work ${f.name}`, 'None in your Hevy']] };
  return { ...base, s: f.sessions, t: f.without, first: f.first, last: f.last, gap: span(f.first, f.last),
    open: [woke || line, `${plural(f.sessions, 'training')} together. You’ve trained ${plural(f.without, 'time')} since ${day(f.last)}, and we’ve hardly seen each other.${also.length ? ` ${list(also)} ${also.length > 1 || /s$/.test(also[0]) ? 'are' : 'is'} here too. We talked.` : ''}`,
      f.back.length ? `Remember ${idea}? That was our thing.` : `We could start with ${idea}. Small steps.`],
    ask: [own, f.cardio ? ['But I do cardio', `I know. ${plural(f.cardio, 'time')} since then. I’m happy for you both. It’s just not the same.`] : ['I’ve been busy', `Busy? You’ve trained ${plural(f.without, 'time')} since.`], HURT],
    fine: 'Understood. I won’t ask why, and I won’t ask again. Look after yourself.',
    facts: [['First training together', day(f.first, 1)], ['Last one', day(f.last, 1)], ['Trainings together', f.sessions], ['Trainings since', f.without], ...f.others.map(o => [o.name, `Last on ${day(o.last, 1)}`]), ...(f.cardio ? [['Cardio since', plural(f.cardio, 'time')]] : [])] };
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

// ---------- still together, but in a rut. The log shows what happened, not why, so they ask instead of judging.
export function rutChat(f, unit, answer) {
  const w = `${inUnit(f.kg, unit)} ${unit}`, top = f.rows.filter(r => r[0] === f.kg), reps = Math.max(...top.map(r => r[1])), sets = f.rows.length;
  const hand = ['dumbbell', 'kettlebell'].includes(ExAvatars.cast({ title: f.name, equipment: f.equipment, primary_muscle_group: f.muscle }).id);
  const more = `${+(inUnit(f.kg, unit) + (unit === 'lbs' ? 5 : hand ? 2 : 2.5)).toFixed(1)} ${unit}`, fewer = Math.max(1, reps - 2);
  const first = pick([
    [`We need to talk about us. It’s always ${w}.`, `${f.n} sessions. Same weight, same reps. We’ve become that couple at the restaurant who don’t speak.`],
    [`${w} again? You always order the same thing.`, `${f.n} sessions in a row. I’m not complaining. I’m describing.`],
    ['I love our routine. I do.', `But it’s been ${w} for ${span(f.since, f.start)}, and I’ve started finishing your sets for you.`]
  ], f.t);
  return {
    id: `ru-${f.t}-${f.kg}`, g: 'still', rut: 1, n: f.name, eq: f.equipment, mg: f.muscle, day: f.start, kg: f.kg, recent: f.recent, count: f.n,
    open: [answer?.snoozed ? `You asked for time on ${day(answer.snoozed)}. It’s still ${w}.` : first[0], first[1], pick(['Are we happy, or are we just used to each other?', 'Is this what you want, or is it just what’s on the bar?', 'Shall we try something? Anything. A Tuesday, even.'], f.name)],
    hint: `Same weight, ${f.n} sessions`,
    facts: [['Same weight since', day(f.since, 1)], ['Sessions', f.n], ['Weight', w], ['Most reps last time', reps]],
    ways: [
      { t: 'One more rep in each set', d: `${w} × ${reps + 1}`, r: 'One rep. That’s all I ever wanted. Well. It’s a start.', plan: `${f.name}: ${plural(sets, 'set')}, ${w} × ${reps + 1}` },
      { t: 'A little more weight, fewer reps', d: `${more} × ${fewer}`, r: `${more}? I need to sit down. I need YOU to not sit down.`, plan: `${f.name}: ${plural(sets, 'set')}, ${more} × ${fewer}` },
      { t: 'One extra set', d: `${plural(sets + 1, 'set')}, ${w} × ${reps}`, r: 'Extra time together? And I didn’t even have to ask. I asked a lot.', plan: `${f.name}: ${plural(sets + 1, 'set')}, ${w} × ${reps}` }
    ],
    fine: 'Comfortable. OK. I can live with comfortable. I’ll stop asking.', stay: 'Take your time. I’ll be here. At the same weight.'
  };
}
export function trainingChat(f, unit, answer, ex) {
  const stuck = f.items.filter(i => i.stuck), lead = stuck[0], last = stuck.at(-1), n = f.title || 'Your training', time = span(f.since, f.start);
  const key = [...f.items.map(i => i.t).join()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
  return {
    id: `tr-${key}`, g: 'still', rut: 1, n, look: { n: lead.name, eq: lead.equipment, mg: lead.muscle }, day: f.start, kg: lead.kg, items: f.items, count: f.n,
    open: [answer?.snoozed ? `You asked for time on ${day(answer.snoozed)}. We’re still doing the same thing.` : 'Hi. It’s all of us. We had a meeting.',
      `${f.n} times in ${time}, and it’s the same ${f.items.length} exercises. ${lead.name} knows what you’re going to do before you do.`,
      f.stuck === f.weighted ? 'None of the weights are moving either. Are we OK?' : `${f.stuck} of the ${f.weighted} weights aren’t moving either. Are we OK?`],
    hint: `Same training, ${f.n} times`,
    facts: [['Same training since', day(f.since, 1)], ['Times', f.n], ['Exercises', f.items.length], ['Weights standing still', `${f.stuck} of ${f.weighted}`]],
    ways: [
      ...(ex ? [{ t: `Invite ${ex.n} back`, d: `Your ex. ${plural(ex.s, 'session')} together`, r: `${ex.n}. Your EX. In OUR training. No, it’s fine. We’ll be civil.`, invite: ex.id, plan: `${n}: bring back ${ex.n}` }] : []),
      { t: 'One more rep in every set', d: 'Same weights, a little further', r: 'One rep each. We voted. It was close.', plan: `${n}: same weights, one more rep in every set` },
      ...(last !== lead ? [{ t: `Start with ${last.name}`, d: 'Do it first, while you’re fresh', r: `${last.name} is going FIRST? They’ve never been first. They’re crying.`, plan: `${n}: start with ${last.name}` }] : [])
    ],
    fine: 'So it’s a plan, not a rut. Respect. We’ll stop holding meetings.', stay: 'Meeting adjourned. Same time next month.'
  };
}
const lastTime = (l, unit) => { const r = l.rows.find(r => r[1] > 0) || l.rows[0]; return [r[0] ? `${inUnit(r[0], unit)} ${unit}` : '', r[1] ? `${r[1]} reps` : ''].filter(Boolean).join(' × ') || day(l.start); };
