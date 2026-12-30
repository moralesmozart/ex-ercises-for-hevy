// Ex-ercises: the screens and the chats.
import { analyse, RULES } from './rules.js';
import { exChat, muscleChat, oddChat, rutChat, trainingChat, changeChat, setupChat, afterChat, LIMITS } from './copy.js';
import { MUSCLE_RULES } from './muscles.js';
import { CHANGE_RULES } from './changes.js';
import { AFTER_RULES } from './after.js';
import { history, whoami, saved, disconnect, forget } from './hevy.js';
import { setup, pack, unpack, nameOf } from './link.js';
import * as sample from './sample.js';
import { esc, day, shortDay, month, list, plural, inUnit, lighter } from './format.js';

const $ = i => document.getElementById(i);
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const INFO = icon('<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7v.1"/>'), TICK = icon('<path d="M5 12l5 5 9-10"/>'), CROSS = icon('<path d="M6 6l12 12M18 6L6 18"/>'), BACK = icon('<path d="M15 5l-7 7 7 7"/>');
const SNOOZE_DAYS = 30, DAY = 864e5;

// ---------- where the chats come from: 'hevy', 'sample', or 'guest' for someone who only opened a friend's link
const remember = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } }, drop(k) { try { localStorage.removeItem(k); } catch { /* private window */ } } };
let mode = null, me = { connected: false }, chats = [], findings = null, unit = 'kg', answers = {};
const real = () => mode === 'hevy', guest = () => mode === 'guest', today = () => mode === 'sample' ? sample.TODAY : Date.now();
const answersKey = () => real() ? `ex-answers:${me.id}` : `ex-answers:${mode}`;
const get = i => answers[i] ??= {}, save = () => remember.set(answersKey(), JSON.stringify(answers));
function openAnswers() { try { answers = JSON.parse(remember.get(answersKey())) || {}; } catch { answers = {}; } }

// ---------- set-ups that came by link, kept in this browser
const SETUPS = 'ex-setups', KEPT = 12;
const arrived = () => { try { const a = JSON.parse(remember.get(SETUPS)); return Array.isArray(a) ? a.filter(l => typeof l === 'string') : []; } catch { return []; } };
function visitors(h) {
  // Your own last time: the heaviest set of the latest session.
  const mine = e => {
    const id = h?.names[e.t] ? e.t : h && Object.keys(h.names).find(t => h.names[t].toLowerCase() === e.n.toLowerCase());
    const last = id && h.workouts.filter(w => w.ex.some(x => x.t === id)).sort((a, b) => b.start - a.start)[0];
    const sets = last?.ex.find(x => x.t === id).s.filter(s => s[0] !== 'warmup' && s[2] > 0 && (s[1] > 0 || e.sets.every(r => r[0] == null))) || [];
    return sets.length ? sets.reduce((a, b) => (b[1] || 0) > (a[1] || 0) ? b : a).slice(1, 3) : null;
  };
  return arrived().flatMap(l => { const s = unpack(l); return s ? [setupChat(s, `su-${nameOf(l)}`, unit, mine)] : []; });
}
function useGuest() {
  mode = 'guest'; remember.set('ex-mode', mode); findings = null;
  unit = unpack(arrived()[0])?.unit || 'kg';
  openAnswers(); chats = visitors();
}
function arrive(link) {
  if (!unpack(link)) return history_('#badlink');
  remember.set(SETUPS, JSON.stringify([link, ...arrived().filter(l => l !== link)].slice(0, KEPT)));
  const h = me.connected && saved(me.id);
  if (h) useHistory(h); else useGuest();
  history_(`#su-${nameOf(link)}`); // the workout leaves the address bar
}

function useSample() {
  mode = 'sample'; remember.set('ex-mode', mode); unit = 'kg'; findings = null;
  openAnswers(); chats = sample.chats();
}
function useHistory(h) {
  mode = 'hevy'; remember.set('ex-mode', mode); unit = h.unit;
  openAnswers();
  // Everything they chose to try, so we can say what happened. An answered chat stays about the same sessions.
  const plans = Object.entries(answers).filter(([, a]) => a?.plan).map(([key, a]) => { const later = answers[`af-${key}-${new Date(a.plan.at).toISOString().slice(0, 10)}`]; return { ...a.plan, key, until: later?.end && later.at }; });
  findings = analyse(h, Date.now(), plans);
  // A snooze lasts a month, then they try again.
  const wake = make => {
    const { id } = make(), a = answers[id];
    if (a?.end === 'stay' && Date.now() - a.at > SNOOZE_DAYS * DAY) answers[id] = { snoozed: a.at };
    return make(answers[id]);
  };
  const exes = findings.exes.map(f => wake(a => exChat(f, unit, a)));
  // An answer about a muscle covers it, whoever speaks for the group next time.
  const told = {};
  for (const a of Object.values(answers)) if (a?.keys && (a.end === 'fine' || (a.end === 'stay' && Date.now() - a.at <= SNOOZE_DAYS * DAY))) a.keys.forEach(k => { told[k] = a; });
  const muscles = findings.muscles.map(f => wake(a => muscleChat(f, unit, a)));
  for (const x of muscles) if (!answers[x.id] && x.keys.every(k => told[k])) { const { end, at } = told[x.keys[0]]; answers[x.id] = { end, at, read: 1, keys: x.keys }; }
  // An ex that works the same muscles could freshen up a stuck training.
  const invite = f => { const m = new Set(f.items.map(i => i.muscle).filter(Boolean)); return exes.find(x => m.has(x.mg)); };
  const told2 = new Set(findings.after.map(f => f.plan.key)), news = findings.after.map(f => afterChat(f, unit)).filter(x => !told2.has(x.id)); // the newest chat speaks for the older ones
  chats = [...news, ...[...findings.still.map(f => f.kind === 'rut' ? wake(a => rutChat(f, unit, a)) : f.kind === 'training' ? wake(a => trainingChat(f, unit, a, invite(f)))  : f.kind === 'change' ? wake(a => changeChat(f, unit, a, exes.find(x => f.left.some(e => x.id.startsWith(`ex-${e.t}-`))))) : oddChat(f, unit)), ...muscles, ...exes].filter(x => !told2.has(x.id)), ...visitors(h)];
  // What they answered before connecting still counts.
  try { const before = JSON.parse(remember.get('ex-answers:guest')) || {}; for (const x of of('set')) if (before[x.id]) answers[x.id] ??= before[x.id]; } catch { /* nothing before */ }
  save();
}

// ---------- characters
const av = (x, mood, size, kg, weeks) => ExAvatars.svg(x.mu ? { muscle: x.mu, mood, size, weeks, stranger: x.never } : { title: x.n, equipment: x.eq, primary_muscle_group: x.mg, mood, size, kg, weeks });
const CAST = (id, mood, size, weeks) => ExAvatars.svg({ id, mood, weeks, size, ...(id === 'bag' && { crew: ['kettlebell', 'dumbbell'] }) });
const area = (k, size) => k === 'set' ? CAST('bag', 'hopeful', size) : k === 'still' ? CAST('legpress', 'annoyed', size) : CAST('bench', 'hurt', size, 14);
const topKg = x => Math.max(0, ...x.rows.filter((_, i) => !x.bad.includes(i + 1)).map(r => r[0] || 0)) || null;
const weeksAgo = d => Math.floor((today() - d) / (7 * DAY));
function moodOf(x) {
  const s = get(x.id);
  if (x.after) return s.end ? 'happy' : { moved: 'happy', back: 'happy', gone: 'hurt' }[x.after] || 'hopeful';
  if (x.rut) return { try: 'hopeful', fine: 'happy' }[s.end] || (x.change ? 'nostalgic' : 'over');
  if (x.g === 'still') return !s.end ? 'annoyed' : s.pick === 2 ? 'over' : 'happy';
  return s.end === 'back' ? 'happy' : s.end ? 'over' : x.never ? 'hopeful' : x.t % 2 ? 'hurt' : 'nostalgic';
}
const who = (x, size) => x.link ? CAST('bag', get(x.id).end ? get(x.id).pick === 2 ? 'nostalgic' : 'happy' : 'hopeful', size) : x.g === 'set' ? `<span class="face" style="width:${size}px;height:${size}px">${sample.friends[x.a]}</span>`
  : av(x.look || x, moodOf(x), size, x.rut ? x.kg : x.g === 'ex' ? x.w[0] : topKg(x), x.last && x.g === 'ex' && get(x.id).end !== 'back' ? weeksAgo(x.last) : 0);

// ---------- the three areas
const G = {
  still: { n: 'Still together', h: 'Still together, but it’s complicated', p: 'You’re stuck, a number looks weird, or your training changed.', land: 'The ones you still see. They noticed two months at the same weight, a 180 kg bicep curl, or all the new faces.',
    i: () => `<p>You get a message in four cases.</p><p>A number is <b>odd</b>${real() ? `, in the last ${RULES.stillDays} days` : ''}. That means more than 30% stronger than your best from the last ${RULES.oddLookback} sessions, and at least ${unit === 'lbs' ? '11 lbs' : '5 kg'} heavier. Reps count too, so a heavy set of two isn’t treated as a typo.</p><p>You’re in a <b>rut</b> when an exercise stays at the same weight for ${RULES.rutSessions} sessions and six weeks, or a whole training repeats for six weeks with most weights standing still. More reps, more sets or less effort count as getting further. So does your own pace: if you usually move up slowly, we wait longer.</p><p>Your training <b>changed</b> when two or more exercises came or went within three weeks. We compare your best sets in the last ${CHANGE_RULES.look} sessions before with the last ${CHANGE_RULES.look} now, and call anything within ${CHANGE_RULES.same * 100}% about the same.</p><p>You <b>tried something</b>. We look again after ${AFTER_RULES.sessions} sessions, and count how often you went past your best from before: heavier, or more reps or sets at the same weight. After ${AFTER_RULES.trainings} trainings without enough sessions, we say it’s too early to tell.</p><p class="small">Your log shows what happened, not why. Keeping things the same on purpose is fine: tell them, and they’ll stop asking. Bodyweight exercises have no weight to compare, so they stay quiet.</p>` },
  ex: { n: 'Exes', h: 'Exes', p: 'Exercises and muscles that slipped out of your training.', land: 'The exercises and muscles you stopped seeing. Bring them back into a new training, or snooze them.',
    i: () => `<p>An exercise becomes an ex after <b>${RULES.exTrainings} trainings without it</b>, if that is also three times longer than your usual gap.</p><p>We count trainings, not weeks, so a holiday never ends a relationship.</p><p>A <b>muscle</b> becomes an ex after ${MUSCLE_RULES.trainings} trainings and four weeks without real work. We start from the muscles Hevy lists for each exercise, and correct them with published studies. A muscle that only helps counts as half a set, so rows still count for Biceps. Squats do little for Hamstrings, so they don’t count there.</p><p class="small">Your log shows when you stopped, not why. If it was an injury, or you train it outside Hevy, tell them it’s on purpose and they’ll stop asking. This is a joke with real numbers, not training or medical advice.</p>` },
  set: { n: 'Set-ups', h: 'Set-ups', p: 'You trained together, but only your friend logged it.', land: 'You trained together, but only your friend logged it. Swap in your numbers and it’s yours too.',
    i: () => '<p>A set-up is one workout that a friend chose to share with you.</p><p>They send you a link, and you don’t need an account to open it.</p><p>You put in your own numbers and copy the result. This version can’t add it to your Hevy for you yet.</p><p class="small">The workout travels inside the link, so it never reaches our server. Anyone who has the link can open it.</p>' }
};
const by = i => chats.find(x => x.id === i), of = g => chats.filter(x => x.g === g);
const open1 = g => of(g).filter(x => { const s = get(x.id); return !s.end || (g === 'still' && !x.rut && s.pick !== 2 && !s.fixed); }).length;

// ---------- small pieces
let cur = null, tab = 'still', run = 0, seen = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
const hideToast = () => { try { $('toast').hidePopover(); } catch { /* not showing */ } };
function toast(t) { hideToast(); $('toast').textContent = t; $('toast').showPopover(); clearTimeout(toast.t); toast.t = setTimeout(hideToast, 2800); }
function sheet(html, on = {}, full) {
  const d = $('dlg');
  d.className = full ? 'full' : '';
  $('sheet').innerHTML = html;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  for (const k in on) if ($(k)) $(k).onclick = on[k];
}
const shut = () => $('dlg').close();
$('dlg').onclick = e => { if (e.target === $('dlg')) shut(); };
const btns = (a, b) => `<div class="btns"><button class="btn go" id="y">${a}</button>${b ? `<button class="btn" id="n">${b}</button>` : ''}</div>`;
const stats = (mins, v, n) => `${mins ? `<span>Time<b>${mins} min</b></span>` : ''}<span>Volume<b>${Math.round(v).toLocaleString('en-GB')} ${unit}</b></span><span>Sets<b>${n}</b></span>`;
const amount = w => w[0] == null ? (w[1] ? `${w[1]} reps` : '') : `${inUnit(w[0], unit)} ${unit} × ${w[1]}`;

// ---------- what each chat says. A line is [text, 0 theirs | 1 mine | 2 card]
const WAY = { up: 'Going up', same: 'About the same', down: 'Going down' };
function card(x) {
  if (x.g === 'set') return `<div class="row">${who(x, 40)}<span><b>${esc(x.who)}</b><br><span class="small">${day(x.day, 1)}</span></span></div>${x.note ? `<p>${esc(x.note)}</p>` : ''}<div class="st">${stats(x.len, x.ex.reduce((s, e) => s + (e.sets || Array(e.s).fill(e.t)).reduce((a, [w, r]) => a + inUnit(w || 0, unit) * r, 0), 0), x.ex.reduce((a, e) => a + e.s, 0))}</div><ul>${x.ex.map(e => `<li>${av(e, 'hopeful', 38, e.t[0])}<span>${e.timed ? '' : `${plural(e.s, 'set')} `}${esc(e.n)}</span></li>`).join('')}</ul>`;
  if (x.never) return `<div class="row">${who(x, 112)}<b class="nm">${esc(x.n)}</b></div><div class="st"><span>Together<b>Never</b></span><span>Your trainings<b>${x.t}</b></span></div>`;
  if (x.g === 'ex') return `<div class="row">${who(x, x.mu ? 112 : 44)}<b class="nm">${esc(x.n)}</b></div>${x.also?.length ? `<p class="also">With ${esc(list(x.also))}</p>` : ''}<div class="st"><span>Together<b>${plural(x.s, 'time')}</b></span><span>Last seen<b>${shortDay(x.last)}</b></span><span>Without you<b>${x.t} trainings</b></span></div>`;
  if (x.after) {
    const head = `<div class="row">${who(x, x.mu ? 112 : 44)}<b class="nm">${esc(x.n)}</b></div>`;
    if (x.team) return `${head}<div class="tb mini kept"><div class="hd"><span></span><span>Before</span><span>Went past it</span></div>${x.team.slice(0, 6).map(i => `<div class="it"><span>${esc(i.name)}</span><span>${inUnit(i.was.kg, unit)} ${unit} × ${i.was.reps}</span><span>${i.over} of ${i.n}</span></div>`).join('')}</div>`;
    if (x.seen?.length) return `${head}<p class="also">Before: ${x.was}</p><div class="tb mini"><div class="hd"><span>Since then</span><span>${unit}</span><span>Reps</span></div>${x.seen.map(s => `<div class="it"><span>${shortDay(s.start)}</span><span>${inUnit(s.kg, unit)}</span><span>${s.reps.join(', ')}</span></div>`).join('')}</div>`;
    return `${head}<div class="st">${x.met?.length ? `<span>Together again<b>${list(x.met.map(shortDay))}</b></span>` : ''}<span>Trainings since<b>${x.facts[2][1]}</b></span></div>`;
  }
  if (x.kept) return `<div class="row">${who(x, 44)}<b class="nm">${esc(x.n)}</b></div>${x.kept.length ? `<div class="tb mini kept"><div class="hd"><span></span><span>Before</span><span>Now</span></div>${x.kept.slice(0, 5).map(i => `<div class="it"><span>${esc(i.name)}</span><span>${inUnit(i.was, unit)} ${unit}</span><span>${inUnit(i.kg, unit)} ${unit}<small>${WAY[i.way]}</small></span></div>`).join('')}</div>` : ''}`;
  if (x.items) return `<div class="row">${who(x, 44)}<b class="nm">${esc(x.n)}</b></div><div class="tb mini"><div class="hd"><span></span><span>${unit}</span><span>Moving</span></div>${x.items.map(i => `<div class="it"><span>${esc(i.name)}</span><span>${inUnit(i.kg, unit) ?? '–'}</span>${i.stuck ? '<i>No</i>' : `<span>${i.stuck == null ? '–' : 'Yes'}</span>`}</div>`).join('')}</div>`;
  if (x.rut) return `<div class="row">${who(x, 44)}<b class="nm">${esc(x.n)}</b></div><div class="tb mini"><div class="hd"><span>Day</span><span>${unit}</span><span>Reps</span></div>${x.recent.map(s => { const kg = Math.max(...s.rows.map(r => r[0])); return `<div class="it"><span>${shortDay(s.start)}</span><span>${inUnit(kg, unit)}</span><span>${s.rows.filter(r => r[0] === kg).map(r => r[1]).join(', ')}</span></div>`; }).join('')}</div>`;
  const cell = (v, i, c) => x.bad.includes(i + 1) && !c ? `<i>${v}</i>` : `<span>${v ?? '–'}</span>`;
  return `<div class="row">${who(x, 44)}<b class="nm">${esc(x.n)}</b></div><div class="tb mini"><div class="hd"><span>Set</span><span>${unit}</span><span>Reps</span></div>${x.rows.map((r, i) => `<div><span class="n">${i + 1}</span>${cell(inUnit(r[0], unit), i, 0)}${cell(r[1], i, 1)}</div>`).join('')}</div>`;
}
const SAY = ['We did it together', 'Save it for later', 'Ignore'];
const same = a => a.every(v => v === a[0]) ? a[0] : a.join(', ');
// The plain part of every chat: what it may mean, and one thing to try. No jokes in here.
const tipOf = x => x.tip || (x.ways && `${x.ways[0].t}. ${x.ways[0].d}.`);
const advice = x => `<dl class="why"><dt>Why it may matter</dt><dd>${esc(x.why)}</dd><dt>What your log can’t tell</dt><dd>${esc(LIMITS[x.after === 'gone' ? 'never' : x.after ? 'after' : x.change ? 'change' : x.rut ? 'rut' : x.mu ? 'mu' : x.g === 'ex' ? 'ex' : 'odd'])}</dd><dt>One thing to try</dt><dd>${esc(tipOf(x))}</dd></dl>`;
const promise = p => [p.days ? 'We’ll look at your log again in four weeks, and tell you what we see.' : 'I’ll look at your log again after a few sessions, and tell you what I see.'];
function lines(x) {
  const s = get(x.id), L = x.open.map(t => [t]);
  L.splice(x.g === 'still' ? 2 : 1, 0, [card(x), 2]);
  if (x.why) L.push([advice(x), 2]);
  if (x.rut && s.end) L.push(...{ try: () => [[x.ways[s.how].t, 1], [x.ways[s.how].r]], fine: () => [[x.after ? 'Let’s leave it there.' : 'It’s on purpose. I like it this way.', 1], [x.fine]], stay: () => [['Ask me in a month.', 1], [x.stay]] }[s.end]());
  else if (x.g === 'still' && s.end) L.push(...(s.pick === 2 ? [[x.keep, 1], [x.no]] : [[s.pick ? `It was ${same(s.vals)} ${unit}` : x.q0, 1], [s.pick ? `${same(s.vals)} ${unit}. Thank you. Was that so hard?` : x.yes]]));
  if (x.g === 'ex') {
    x.ask.slice(0, s.ex || 0).forEach(([a, b]) => L.push([a, 1], [b]));
    if (s.end) L.push([s.end === 'back' ? (x.picks ? `Let’s do ${x.picks[s.how]?.n}. It’s in my new training.` : 'Come back. You’re in my new training.') : s.end === 'fine' ? 'It’s on purpose.' : 'Not now. Snooze.', 1], [x[s.end]]);
  }
  if (s.plan && s.end) L.push(promise(s.plan));
  if (x.g === 'set' && s.end) L.push([SAY[s.pick], 1], [x.link && s.pick < 2 ? ['Look at you, with your OWN numbers. Put me in your Hevy before we both forget.', 'Great. Keep me somewhere safe. No pressure. Some pressure.'][s.pick] : ['So it’s official. I’m in your log, with YOUR numbers.', 'Great. I’ll wait in your routines. No pressure. Some pressure.', x.no][s.pick]]);
  return L;
}
function label(x) {
  const s = get(x.id);
  if (!s.end) return '';
  if (x.rut) return { try: x.ways[s.how]?.stamp || 'Trying something new', fine: x.after ? 'Case closed' : 'On purpose', stay: 'Snoozed' }[s.end];
  if (x.g === 'still') return s.pick === 2 ? 'Left as it is' : s.fixed ? 'Fixed' : 'Ready to fix';
  return x.g === 'ex' ? { back: 'In your new training', fine: 'On purpose', stay: 'Snoozed' }[s.end] : (x.link ? ['Ready for your log', 'Ready for later', 'Ignored'] : ['Added to your log', 'Saved as a routine', 'Ignored'])[s.pick];
}
const hint = x => x.rut ? x.hint : x.g === 'still' ? 'Odd number' : x.never ? 'Never met' : x.g === 'ex' ? `${x.t} trainings ago` : x.via;

// ---------- the list
const FIRST = 12;
let showAll = false;
function paint() {
  const g = G[tab], L = of(tab).sort((a, b) => !!get(a.id).end - !!get(b.id).end), D = draft(), left = open1(tab), apart = guest() && tab !== 'set', none = tab === 'set' && !L.length;
  const intro = apart ? 'Connect your Hevy, and they’ll tell you what they see.' : none ? 'When a friend sends you a link, their workout shows up here. You can send yours too.' : left ? g.p : 'All sorted. Nobody here is mad at you.';
  const shown = showAll ? L : L.slice(0, FIRST);
  $('tabs').innerHTML = Object.entries(G).map(([k, v]) => {
    const n = of(k).filter(x => !get(x.id).read).length;
    return `<button data-g="${k}" aria-pressed="${k === tab}">${area(k, 44)}<span>${v.n}</span>${n ? `<span class="dot" aria-label="${n} new">${n}</span>` : ''}</button>`;
  }).join('');
  $('inbox').innerHTML = `<div class="intro"><h3>${g.h}</h3><p>${intro}</p><button class="ic" id="gi" aria-label="How ${g.n} works">${INFO}</button></div>`
    + (tab === 'ex' && D.length ? `<button class="newt ${answers._saved ? 'ok' : ''}" id="nt"><span><b>${answers._saved && !real() ? 'Saved to your routines' : 'Your new training'}</b><small>${esc(list(D.map(x => x.n)))}</small></span><b>${answers._saved ? 'See it' : 'Review'}</b></button>` : '')
    + shown.map(row).join('')
    + `<div class="foot">${L.length > shown.length ? `<button class="btn" id="more">Show all ${L.length}</button>` : ''}${tab === 'ex' && L.some(x => x.first) ? '<button class="btn" id="pat">See how long you lasted</button>' : ''}${tab === 'set' && !guest() ? '<button class="btn go" id="send">Share one of my workouts</button>' : ''}${none || guest() ? '<button class="btn" id="try">See sample data</button>' : ''}${real() ? '' : `${guest() ? '' : '<p class="small">Sample data.</p>'}<button class="btn go" id="conn">${me.connected && !guest() ? 'Back to my own chats' : 'Connect with Hevy'}</button>`}</div>`;
  const on = {
    gi: () => sheet(`<h3>${g.n}</h3>${g.i()}${btns('Got it')}`, { y: shut }), more() { showAll = true; paint(); }, pat: lasted,
    nt: () => answers._saved ? seeDraft() : fit(DR(), 1, answers._nums), try() { useSample(); route(); }, send: choose, conn: () => { location.hash = me.connected ? 'load' : 'connect'; }
  };
  for (const k in on) if ($(k)) $(k).onclick = on[k];
  $('none').innerHTML = `${area(tab, 240)}<h2>${g.h}</h2><p>${intro}</p>`;
}
function row(x) {
  const s = get(x.id), n = !s.read, V = lines(x).filter(l => l[1] !== 2);
  const say = x.open.length + (x.why ? 1 : 0);
  return `<button class="ex ${n ? 'new' : ''}" data-x="${esc(x.id)}" aria-current="${cur === x.id}">${who(x, 52)}<span><b>${esc(x.n)}</b><span class="pv">${esc(s.end ? V.at(-1)[0] : x.peek || x.open.at(-1))}</span><span class="tag">${esc(label(x) || hint(x))}</span></span><span class="when">${x.never ? '' : shortDay(x.day || x.last)}${n ? `<span class="dot" aria-label="New">${say}</span>` : ''}</span></button>`;
}
$('inbox').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) location.hash = b.dataset.x; });
$('tabs').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { showAll = false; history_('#' + b.dataset.g); } };
const history_ = h => { window.history.replaceState(null, '', h); route(); };

function lasted() {
  const E = of('ex').filter(x => x.first).sort((a, b) => a.first - b.first).slice(0, 20), a = Math.min(...E.map(x => x.first)), z = today(), p = v => (v - a) / (z - a) * 100;
  sheet(`<div class="eh"><button class="ic" id="n" aria-label="Close">${CROSS}</button><h3>How long you lasted</h3></div><div></div><div class="rep"><p>Each bar is the time you spent together, on a real calendar. Tap one to talk.</p><div class="gantt">${E.map(x => `<button data-p="${esc(x.id)}"><span class="row"><b class="grow">${esc(x.n)}</b><span class="small">${x.gap}</span></span><span class="track"><i style="left:${p(x.first)}%;width:${p(x.last) - p(x.first)}%"></i></span></button>`).join('')}<div class="axis"><span>${month(a)}</span><span>Today</span></div></div></div>`, { n: shut }, 1);
  $('sheet').querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { shut(); location.hash = b.dataset.p; }; });
}

// ---------- a chat
const down = () => { $('log').scrollTop = 1e6; };
function bubble(t, kind) {
  const e = document.createElement('div');
  if (kind === 2) { e.className = 'wc'; e.innerHTML = t; } else { e.className = 'm' + (kind ? ' me' : ''); e.textContent = t; }
  $('log').append(e); down();
  return e;
}
async function says(t) {
  const my = run;
  if (calm.matches) { bubble(t); return true; }
  const e = bubble('');
  e.classList.add('typing'); e.innerHTML = '<i></i><i></i><i></i>'; down();
  await wait(Math.min(1000, 380 + t.length * 8));
  if (my !== run) return false;
  e.remove(); bubble(t);
  await wait(140);
  return my === run;
}
function stamp(x) {
  $('cf').innerHTML = who(x, 42);
  if (x.mu && get(x.id).end === 'back') bubble(who(x, 112), 2).classList.add('bare'); // a happy set together
  const e = document.createElement('div');
  e.className = 'end'; e.textContent = label(x);
  $('log').append(e); down();
}
// Plays whatever is new since n lines were on screen.
async function play(x, n) {
  const my = ++run;
  $('reply').innerHTML = ''; save(); paint();
  for (const [t, k] of lines(x).slice(n)) {
    if (k === 2) bubble(t, 2);
    else if (k) { bubble(t, 1); await wait(320); if (my !== run) return; } else if (!await says(t)) return;
  }
  if (get(x.id).end) stamp(x);
  replies(x);
}
function change(x, f) { const n = lines(x).length; f(get(x.id)); play(x, n); }
function openChat(i) {
  const x = by(i), s = get(i), first = !s.read;
  cur = i; run++; s.read = 1; save();
  $('app').classList.add('open');
  $('cf').innerHTML = who(x, 42); $('cn').textContent = x.n;
  $('cs').textContent = x.after ? 'Reporting back' : x.never ? 'Never met' : x.change ? 'Getting used to it' : x.rut ? 'Stuck in a rut' : { still: 'Worried about a number', ex: `Last seen ${shortDay(x.last)}`, set: x.via }[x.g];
  $('reply').innerHTML = ''; $('log').innerHTML = `<div class="day">${x.never ? 'Today' : x.g === 'ex' ? `${day(x.first, 1)} to ${day(x.last, 1)}` : day(x.day, 1)}</div>`;
  if (first) { play(x, 0); return; }
  lines(x).forEach(([t, k]) => bubble(t, k));
  if (s.end) stamp(x);
  paint(); replies(x);
}
function redo(x) {
  const s = get(x.id);
  if (s.invited) { answers[s.invited] = { read: 1 }; answers._saved = 0; delete answers._nums; }
  if (s.end === 'back') { answers._saved = 0; delete answers._nums; }
  answers[x.id] = { read: 1, ex: s.ex, snoozed: s.snoozed }; save(); openChat(x.id);
}
function replies(x) {
  const s = get(x.id), R = $('reply');
  const two = (a, b, go) => `<div class="two"><button class="btn" id="${a[0]}">${a[1]}</button><button class="btn ${go ? 'go' : ''}" id="${b[0]}">${b[1]}</button></div>`;
  const show = (html, on) => { R.innerHTML = html; for (const k in on) $(k).onclick = on[k]; };
  const again = () => redo(x), tell = () => share(x);
  if (x.after && !s.end) {
    show(`<button class="btn go" id="a">${esc(x.ways[0].t)}</button>${x.ways.length > 1 ? two(['o', 'Other ideas'], ['b', 'Leave it there']) : '<button class="btn" id="b">Leave it there</button>'}`, { a: () => attempt(x, 0), ...(x.ways.length > 1 && { o: () => shake(x) }), b: () => change(x, s => { s.end = 'fine'; s.at = Date.now(); }) });
  } else if (x.rut) {
    if (!s.end) show(`<button class="btn go" id="a">Let’s try it</button>${x.ways.length > 1 ? '<button class="btn" id="o">Other ideas</button>' : ''}${two(['b', 'It’s on purpose'], ['c', 'Ask me in a month'])}`, { a: () => attempt(x, 0), ...(x.ways.length > 1 && { o: () => shake(x) }), b: () => change(x, s => { s.end = 'fine'; }), c: () => change(x, s => { s.end = 'stay'; s.at = Date.now(); }) });
    else if (s.end === 'try') show(two(['u', 'Change my mind'], s.invited ? ['f', 'See new training'] : ['cp', 'Copy the plan'], 1), { u: again, ...(s.invited ? { f: () => { location.hash = 'ex'; } } : { cp: () => copy(x.ways[s.how].plan, 'Copied. Go on, surprise them.') }) });
    else show(two(['u', 'Change my mind'], ['sh', 'Share this chat'], 1), { u: again, sh: tell });
  } else if (x.g === 'still') {
    const keep = () => change(x, s => { s.pick = 2; s.end = 1; });
    if (!s.end) show(`<button class="btn go" id="a">${esc(x.q0)}</button>${two(['b', 'Another number'], ['c', esc(x.keep)])}`, { a: () => change(x, s => { s.pick = 0; s.vals = x.bad.map(() => x.was); s.end = 1; }), b: () => other(x), c: keep });
    else if (s.pick === 2 || s.fixed) show(two(['u', 'Change my mind'], ['sh', 'Share this chat'], 1), { u: again, sh: tell });
    else show(two(['u', 'Change my mind'], ['f', 'Fix my log'], 1), { u: again, f: () => fix(x) });
  } else if (x.g === 'ex') {
    if (!s.end) {
      const more = (s.ex || 0) < x.ask.length;
      const excuse = s.ex ? 'Another excuse' : 'Make an excuse';
      show(x.mu ? `<button class="btn go" id="a">${x.never ? 'Say hello' : 'Get back together'}</button>${more ? `<button class="btn" id="e">${excuse}</button>` : ''}${two(['p', 'It’s on purpose'], ['c', 'Snooze'])}`
        : `<button class="btn go" id="a">+ Add to new training</button>${more ? two(['e', excuse], ['c', 'Snooze']) : '<button class="btn" id="c">Snooze</button>'}`, {
        a: () => x.mu ? comeback(x) : change(x, s => { s.end = 'back'; s.plan = plan(x); answers._saved = 0; delete answers._nums; }), c: () => change(x, s => { s.end = 'stay'; s.at = Date.now(); s.keys = x.keys; }),
        ...(x.mu && { p: () => change(x, s => { s.end = 'fine'; s.keys = x.keys; }) }),
        ...(more && { e: () => change(x, s => { s.ex = (s.ex || 0) + 1; }) })
      });
    } else if (s.end === 'back') show(two(['u', 'Change my mind'], ['f', 'See new training'], 1), { u: again, f: () => answers._saved ? seeDraft() : fit(DR(), 1, answers._nums) });
    else show(two(['u', 'Change my mind'], ['sh', 'Share this chat'], 1), { u: again, sh: tell });
  } else if (!s.end) show(`<button class="btn go" id="a">${SAY[0]}</button>${two(['b', SAY[1]], ['c', SAY[2]])}`, { a: () => fit(x, 0), b: () => fit(x, 1), c: () => change(x, s => { s.pick = 2; s.end = 1; }) });
  else if (s.pick === 2) show('<button class="btn" id="u">Change my mind</button>', { u: again });
  else if (x.link) show(two(['u', 'Change my mind'], ['f', 'See my numbers'], 1), { u: again, f: () => sure(x, s.pick, s.nums) });
  else show('<button class="btn go" id="see">See what was saved</button>', { see: () => sheet(`<h3>${s.pick ? 'In your routines' : 'In your log'}</h3>${rows(x, s.nums)}<p class="small">This is sample data, so nothing was really sent.</p>${btns('Got it', 'Undo in this sample')}`, { y: shut, n() { shut(); redo(x); } }) });
  down();
}

// ---------- exes: bring a muscle back with an exercise, one they've done before when there is one
function comeback(x) {
  sheet(`<h3>${x.never ? 'How shall we meet?' : 'How shall we start again?'}</h3><div class="ways">${x.picks.map((p, i) => `<button class="btn" data-w="${i}"><b>${esc(p.n)}</b><span>${esc(p.d)}</span></button>`).join('')}</div><p class="small">Chosen by the muscles each exercise mainly works. It’s an idea, not a training plan or medical advice. If something hurts, leave it out.</p><div class="btns"><button class="btn" id="n">Not today</button></div>`, { n: shut });
  $('sheet').querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { shut(); change(x, s => { s.end = 'back'; s.how = +b.dataset.w; s.plan = plan(x, s.how); answers._saved = 0; delete answers._nums; }); $('cf').innerHTML = who(x, 42); }; });
}

// ---------- still together: get out of a rut
// What they chose and when, so the character can come back and say what happened. Only with their own log.
function plan(x, how = 0) {
  if (!real()) return undefined;
  const at = Date.now(), did = x.ways?.[how]?.t;
  if (x.after) return x.ways[how].done ? undefined : { ...x.plan0, key: undefined, until: undefined, at, did: x.ways[how].did };
  if (x.g === 'ex') return { at, kind: 'back', did: `${x.never ? 'Say hello to' : 'Bring back'} ${x.picks ? x.picks[how].n : x.n}`, ...(x.mu ? { m: x.mu } : { t: x.tid }) };
  if (x.ways[how].invite) return undefined; // the one who was invited reports back
  const ts = x.change ? x.kept.map(i => i.t) : x.items ? x.items.filter(i => i.stuck).map(i => i.t) : [x.tid];
  return ts.length ? { at, kind: 'lift', ts, did, ...(x.items && { n: x.n }), ...(x.change && { days: AFTER_RULES.keep }) } : undefined;
}
function attempt(x, how) {
  const ex = x.ways[how].invite;
  change(x, s => {
    s.end = 'try'; s.how = how; s.at = Date.now(); s.plan = plan(x, how);
    // Someone already in the new training stays there if this is undone.
    if (ex && by(ex) && get(ex).end !== 'back') { s.invited = ex; Object.assign(get(ex), { end: 'back', read: 1, plan: plan(by(ex)) }); answers._saved = 0; delete answers._nums; }
  });
}
function shake(x) {
  sheet(`<h3>What shall we try?</h3><div class="ways">${x.ways.map((w, i) => `<button class="btn" data-w="${i}"><b>${esc(w.t)}</b><span>${esc(w.d)}</span></button>`).join('')}</div><p class="small">Pick whatever feels right, or nothing. If you’re tired, hurt or resting on purpose, staying put is a good answer.</p><div class="btns"><button class="btn" id="n">Not today</button></div>`, { n: shut });
  $('sheet').querySelectorAll('[data-w]').forEach(b => {
    b.onclick = () => { shut(); attempt(x, +b.dataset.w); };
  });
}
// ---------- still together: correct a number
function other(x) {
  sheet(`<form id="nf" class="sheet" style="padding:0"><h3>What was it really?</h3><div class="nums3">${x.bad.map(n => `<label><span>Set ${n}</span><input type="number" inputmode="decimal" min=".5" max="2000" step="any" value="${x.was}" required>${unit}</label>`).join('')}</div><div class="btns"><button class="btn go">Send</button><button class="btn" type="button" id="n">Cancel</button></div></form>`, { n: shut });
  const F = $('nf'), I = [...F.querySelectorAll('input')];
  I[0].select();
  F.onsubmit = e => { e.preventDefault(); const v = I.map(i => +i.value); shut(); change(x, s => { s.pick = 1; s.vals = v; s.end = 1; }); };
}
function fix(x) {
  const s = get(x.id), was = n => `${inUnit(x.rows[n - 1][0], unit)} ${unit}`;
  const what = `<div class="chg">${x.bad.map((n, i) => `<div><span>${esc(x.n)}, set ${n}</span><s>${was(n)}</s><b>${s.vals[i]} ${unit}</b></div>`).join('')}</div>`;
  const done = () => { s.fixed = 1; save(); shut(); openChat(x.id); toast('Fixed. They’ve stopped sulking.'); };
  if (real()) sheet(`<h3>Fix it in Hevy</h3>${what}<ol class="steps"><li>Open Hevy and find your ${day(x.day)} workout.</li><li>Choose to edit the workout.</li><li>Change the ${x.bad.length > 1 ? 'numbers' : 'number'} above and save.</li></ol><p class="small">This version only reads your log, so it can’t make the change for you yet.</p>${btns('I fixed it', 'Not yet')}`, { y: done, n: shut });
  else sheet(`<h3>Fix your ${day(x.day)} workout?</h3>${what}<p class="small">Nothing else in that workout changes. In this sample, nothing is sent to Hevy.</p>${btns('Fix my log', 'Not yet')}`, { y: done, n: shut });
}

// ---------- exes: collect them into one new training
// Two exes can ask for the same exercise, and it only goes in once.
const draft = () => [...new Map(of('ex').filter(x => get(x.id).end === 'back').map(x => x.picks ? x.picks[get(x.id).how] : x).filter(Boolean).map(x => [x.n, x])).values()];
const DR = () => ({ id: 'draft', who: 'Last time', ex: draft().map(x => ({ n: x.n, eq: x.eq, mg: x.mg, fresh: x.fresh, timed: x.timed, s: x.timed ? 0 : 3, bw: x.fresh ? x.eq === 'none' : x.w[0] == null, t: x.w, me: [lighter(x.w[0], unit), x.w[1]] })) });
function seeDraft() {
  const d = DR();
  if (real()) return sheet(`<h3>Your new training</h3>${rows(d, answers._nums)}<p class="small">This version only reads, so it can’t save a routine in Hevy yet. Copy it and build it there.</p>${btns('Copy it', 'Edit it')}`, { y: () => copy(d.ex.map((e, i) => `${e.n}: ${told(e, answers._nums[i])}`).join('\n'), 'Copied. Try not to ghost them again.'), n: () => fit(d, 1, answers._nums) });
  sheet(`<h3>In your routines</h3>${rows(d, answers._nums)}<p class="small">Start it in Hevy when you’re ready. This is sample data, so nothing was really sent.</p>${btns('Got it', 'Edit it')}`, { y: shut, n: () => fit(d, 1, answers._nums) });
}

// ---------- edit like a workout log. A set is [weight, reps, ticked, still copying the set above]
const NB = '\u00a0';
function sum(a, bw) {
  const equal = a.every(s => +s[0] === +a[0][0] && +s[1] === +a[0][1]), one = s => bw ? `${+s[1]}${NB}reps` : s[0] === '' ? `${+s[1]}${NB}reps, no weight yet` : `${+s[0]}${NB}${unit}${NB}×${NB}${+s[1]}`;
  return equal ? `${a.length}${NB}set${a.length > 1 ? 's' : ''}, ${one(a[0])}` : a.map(s => bw ? +s[1] : `${s[0] === '' ? '?' : +s[0]}${NB}×${NB}${+s[1]}`).join(', ');
}
const told = (e, n) => e.timed ? e.fresh ? 'as long as feels fine' : 'your usual time or distance' : sum(n, e.bw);
const rows = (x, N) => `<dl>${x.ex.map((e, i) => e.timed || N[i]?.length ? `<dt>${esc(e.n)}</dt><dd>${told(e, N[i])}</dd>` : '').join('')}</dl>`;
// Numbers from your last time are only a guess at what you did with a friend, so those start without a tick.
function fit(x, k, nums) {
  nums = nums ? nums.map(a => a.map(s => [...s])) : x.ex.map(e => Array.from({ length: e.s }, (_, j) => e.me ? [...e.me, x.link ? 0 : 1, 0] : ['', (e.sets?.[j] || e.t)[1], 0, 1]));
  const dr = x.id === 'draft';
  const prev = ([w, r], bw) => bw || w == null ? `${r} reps` : `${inUnit(w, unit)}${unit} × ${r}`;
  const line = (e, i, s, j) => `<div class="rw ${k ? 'rt' : s[2] ? 'on' : ''}" data-i="${i}" data-j="${j}"><span class="n">${j + 1}</span><span class="pr">${j < e.s && !e.fresh ? prev(e.sets?.[j] || e.t, e.bw) : '–'}</span>${e.bw ? '<span class="bw">Body</span>' : `<input type="number" inputmode="decimal" min="0" max="2000" step="any" placeholder="–" value="${s[0]}" data-c="0" aria-label="${esc(e.n)}, set ${j + 1}, ${unit}">`}<input type="number" inputmode="numeric" min="1" max="999" step="1" placeholder="–" value="${s[1]}" data-c="1" aria-label="${esc(e.n)}, set ${j + 1}, reps"><button class="tk" ${k ? `aria-label="Remove set ${j + 1}"` : `aria-pressed="${!!s[2]}" aria-label="I did set ${j + 1}"`}><span>${k ? CROSS : TICK}</span></button></div>`;
  const about = e => e.fresh ? (e.timed ? 'New to you. Hold it for as long as feels fine.' : e.bw ? 'New to you. Do as many as feel fine.' : 'New to you. Start light and add your weight.') : e.timed ? x.link ? 'No reps here, so go by time or distance' : 'No reps in your log, so go by time or distance' : x.link && !e.me ? e.bw ? 'Put in your own reps.' : k ? 'You can choose the weight later.' : 'Put in your own weight.' : dr ? (e.bw ? 'Same reps as last time' : 'A little lighter, to say sorry') : e.me ? `Your last time: ${e.bw ? '' : `${e.me[0]} ${unit} × `}${e.me[1]}${e.bw ? ' reps' : ''}` : k ? 'New to you. You can choose the weight later.' : 'New to you. Add your weight.';
  const table = (e, i) => e.timed ? '' : `<div class="tb"><div class="hd"><span>Set</span><span>${esc(x.who)}</span><span>${unit}</span><span>Reps</span>${k ? '<span></span>' : TICK}</div>${nums[i].map((s, j) => line(e, i, s, j)).join('')}</div><button class="add" data-add="${i}">+ Add Set</button>`;
  sheet(`<div class="eh"><button class="ic" id="n" aria-label="Close">${CROSS}</button><h3>${dr ? 'Your new training' : k ? 'Make it yours' : 'What did you lift?'}</h3><button class="btn go" id="y">${k ? 'Save' : 'Finish'}</button></div><div class="st ${dr ? '' : 'live'}" id="est"></div><div class="eb" id="eb"></div>`, {
    y() {
      const b = wrong();
      if (b) { b.focus(); return toast('This number doesn’t look right'); }
      if (!nums.flat().some(s => k || s[2]) && !x.ex.some(e => e.timed)) return toast(k ? 'Add at least one set' : 'Tick the sets you did');
      sure(x, k, nums);
    },
    n() { if (dr) { answers._nums = answers._saved ? answers._nums : nums; save(); } shut(); }
  }, 1);
  const B = $('eb'), good = e => e.value !== '' && e.checkValidity(), at = (i, j) => B.querySelector(`[data-i="${i}"][data-j="${j}"]`);
  const wrong = () => [...B.querySelectorAll('input')].find(e => !e.checkValidity() || (k && e.dataset.c === '1' && !e.value));
  const count = () => { const S = nums.flat().filter(s => k || s[2]); $('est').innerHTML = stats(x.len, S.reduce((a, [w, r]) => a + w * r, 0), S.length); };
  const draw = () => { B.innerHTML = x.ex.map((e, i) => `<section><div class="hdx">${av(e, dr ? 'happy' : 'hopeful', 46, e.t[0])}<span><span class="nm">${esc(e.n)}</span><span class="small">${about(e)}</span></span></div>${table(e, i)}</section>`).join(''); count(); };
  const tick = (i, j, v) => { nums[i][j][2] = v; const e = at(i, j); e.classList.toggle('on', !k && !!v); if (!k) e.querySelector('.tk').setAttribute('aria-pressed', !!v); };
  B.oninput = ev => {
    const w = ev.target.closest('.rw'), i = +w.dataset.i, j = +w.dataset.j, c = +ev.target.dataset.c, v = ev.target.value, L = [j];
    nums[i][j][c] = v;
    if (c === 0) { nums[i][j][3] = 0; for (let q = j + 1; q < nums[i].length && nums[i][q][3]; q++) { nums[i][q][0] = v; at(i, q).querySelector('[data-c="0"]').value = v; L.push(q); } }
    if (!k) L.forEach(q => tick(i, q, [...at(i, q).querySelectorAll('input')].every(good) ? 1 : 0));
    count();
  };
  B.onclick = ev => {
    const a = ev.target.closest('[data-add]'), t = ev.target.closest('.tk');
    if (a) { const L = nums[a.dataset.add], z = L.at(-1); L.push(z ? [...z] : ['', x.ex[a.dataset.add].t[1], 0, 0]); draw(); } else if (t) {
      const w = t.closest('.rw'), i = +w.dataset.i, j = +w.dataset.j;
      if (k) { nums[i].splice(j, 1); draw(); } else if (nums[i][j][2]) { tick(i, j, 0); count(); } else if ([...w.querySelectorAll('input')].every(good)) { tick(i, j, 1); count(); } else w.querySelector('input:placeholder-shown, input:invalid')?.focus();
    }
  };
  draw();
}
function sure(x, k, nums) {
  const dr = x.id === 'draft', keep = nums.map(a => a.filter(s => k || s[2])), out = nums.flat().length - keep.flat().length;
  const keepDraft = () => { answers._saved = 1; answers._nums = keep; save(); paint(); };
  if (dr && real()) { keepDraft(); return seeDraft(); }
  if (x.link) {
    const head = `${x.n}, ${day(x.day, 1)}`, body = x.ex.map((e, i) => e.timed || keep[i].length ? `${e.n}: ${told(e, keep[i])}` : '').filter(Boolean).join('\n');
    const done = () => { if (get(x.id).end) return; change(x, s => { s.pick = k; s.nums = keep; s.end = 1; }); };
    return sheet(`<h3>${k ? 'Your version, for later' : 'Your version'}</h3>${rows(x, keep)}<p class="small">${out ? `${plural(out, 'set')} without a tick ${out > 1 ? 'are' : 'is'} left out. ` : ''}This version can’t write to Hevy yet, so copy it and add it there yourself${k ? '' : `, on ${day(x.day)}`}. ${esc(x.who)} won’t see your numbers.</p>${btns('Copy it', get(x.id).end ? 'Close' : 'Change the numbers')}`, {
      async y() { if (await copy(`${head}${keep.flat().some(v => +v[0]) ? ` (weights in ${unit})` : ''}\n${body}`, 'Copied, with your numbers')) { shut(); done(); } }, n: get(x.id).end ? shut : () => fit(x, k, nums)
    });
  }
  sheet(`<h3>${k ? 'Save it as a routine?' : 'Add it to your Hevy log?'}</h3>${k ? '' : `<dl><dt>When</dt><dd>${day(x.day)}</dd><dt>Length</dt><dd>${x.len} min</dd><dt>Who can see it</dt><dd>Only you</dd></dl>`}${rows(x, keep)}<p class="small">${out ? `${plural(out, 'set')} without a tick ${out > 1 ? 'are' : 'is'} left out. ` : ''}${k ? 'Nothing goes in your log until you train.' : 'This adds one new workout. Only add it if you really did it.'} ${dr ? '' : `${esc(x.who)} won’t see your weights. `}In this sample, nothing is sent to Hevy.</p>${btns(k ? 'Save routine' : 'Add to my workouts', 'Change the numbers')}`, {
    y() { shut(); if (dr) { keepDraft(); toast('Saved. Try not to ghost them again.'); } else change(x, s => { s.pick = k; s.nums = keep; s.end = 1; }); },
    n: () => fit(x, k, nums)
  });
}

// ---------- receipts, sharing, about
$('info').onclick = () => {
  const x = by(cur), g = G[x.g], set = x.g === 'set';
  const f = x.mu ? x.facts : x.g === 'ex' ? [['First session', day(x.first, 1)], ['Last session', day(x.last, 1)], ['Sessions together', x.s], ...(amount(x.w) ? [['Best set that day', amount(x.w)]] : []), ['Trainings without it', x.t]]
    : set ? [['Trained', day(x.day)], ...(x.len ? [['Length', x.len + ' min']] : []), ...x.ex.map(e => [e.n, e.timed ? 'By time or distance' : `${plural(e.s, 'set')}, ${amount(e.t)}`])] : x.rut ? x.facts : [['Workout', day(x.day, 1)], ...x.facts];
  sheet(`<h3>${set ? `What ${esc(x.who)} sent` : 'The receipts'}</h3><dl>${f.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><p class="small">${set ? `${esc(x.who)} chose to share this one workout. You can’t see the rest of their log here, and they can’t see yours.` : `The numbers come from the log. The feelings are ours.${x.mu ? ' An exercise that mainly works a muscle counts as a full set, and one that only helps counts as half.' : ''}`}</p>${btns('Got it', set ? '' : 'Why am I seeing this?')}`, { y: shut, n: () => sheet(`<h3>${g.n}</h3>${g.i()}${btns('Got it')}`, { y: shut }) });
};
async function copy(t, done) { try { await navigator.clipboard.writeText(t); toast(done); return true; } catch { toast('Copying is blocked here. Select the text instead.'); return false; } }
// ---------- set-ups: send one of your own workouts as a link
function choose() {
  const h = real() ? saved(me.id) : sample.mine, L = h ? h.workouts.filter(w => w.ex.length).sort((a, b) => b.start - a.start).slice(0, 10) : [];
  if (!L.length) return toast('No workouts to share yet');
  sheet(`<h3>Which workout?</h3><p>Pick one you did with a friend. They’ll put in their own numbers.</p><div class="ways">${L.map((w, i) => `<button class="btn" data-w="${i}"><b>${esc(w.title || 'Workout')}</b><span>${day(w.start)}, ${plural(w.ex.length, 'exercise')}</span></button>`).join('')}</div><div class="btns"><button class="btn" id="n">Not today</button></div>`, { n: shut });
  $('sheet').querySelectorAll('[data-w]').forEach(b => { b.onclick = () => send(L[+b.dataset.w], h); });
}
function send(w, h) {
  const make = () => setup(w, h.names, h.templates, h.unit, $('sn')?.value ?? ''), s = make();
  const link = () => `${location.origin}/#setup=${pack(make())}`, can = !!navigator.share;
  sheet(`<h3>Share ${esc(s.title || 'this workout')}</h3><label class="nm1"><span>Your first name, so they know who it’s from</span><input id="sn" maxlength="24" autocomplete="given-name" placeholder="Optional"></label><dl><dt>When</dt><dd>${day(s.start, 1)}</dd>${s.ex.map(e => `<dt>${esc(e.n)}</dt><dd>${e.sets.length ? sum(e.sets.map(([kg, r]) => [inUnit(kg ?? 0, h.unit), r]), e.sets.every(r => r[0] == null)) : 'By time or distance'}</dd>`).join('')}</dl><p class="small">The link holds this and nothing else from your log. Anyone who has it can open it, and you can’t take it back. It never reaches our server.</p><div class="btns"><button class="btn go" id="y">${can ? 'Share link' : 'Copy link'}</button><button class="btn" id="look">See what they’ll see</button></div>`, {
    async y() {
      if (!can) { if (await copy(link(), 'Link copied. Send it to your friend.')) shut(); return; }
      try { await navigator.share({ title: 'A set-up for you', text: 'We trained together. Put in your numbers:', url: link() }); shut(); } catch (e) { if (e.name !== 'AbortError') copy(link(), 'Link copied. Send it to your friend.'); }
    },
    look() { const l = link().split('#')[1]; shut(); location.hash = l; }
  });
}
function share(x) {
  const L = lines(x).filter(l => l[1] !== 2), t = L.map(([a, m]) => (m ? 'Me: ' : x.n + ': ') + a).join('\n') + `\n(Ex-ercises${mode === 'sample' ? ', sample data' : ''})`;
  sheet(`<h3>Share this chat</h3><div class="card"><div class="row">${who(x, 52)}<b>${esc(x.n)}</b></div>${L.slice(-4).map(([a, m]) => `<div class="m ${m ? 'me' : ''}">${esc(a)}</div>`).join('')}</div><p class="small">Only you decide where it goes.</p>${btns('Copy as text', 'Close')}`, { y: () => copy(t, 'Copied. Be brave.'), n: shut });
}
$('about').onclick = () => {
  const text = real() ? `<p>Connected as <b>${esc(me.username || 'you')}</b>. We read ${plural(findings.total, 'workout')}${findings.first ? `, back to ${day(findings.first, 1)}` : ''}.</p>` : guest() ? '<p>You opened a workout that a friend sent you.</p>' : '<p>You’re looking at made-up data.</p>';
  sheet(`<h3>About Ex-ercises</h3><p>It reads your workouts, explains what it sees and suggests one thing to try. Every joke is written in advance, with no AI.</p>${text}<p>This version only reads. It never changes anything in Hevy.</p><p class="small">Independent, not made by Hevy.</p>${btns('Got it', real() ? 'Check for new workouts' : guest() ? '' : 'Start the sample again')}<div class="btns" style="margin-top:-6px"><button class="btn" id="home">See the first page</button>${me.connected ? '<button class="btn" id="dis">Disconnect Hevy</button>' : ''}</div>`, {
    y: shut, home() { shut(); location.hash = 'home'; }, dis: leave,
    n: real() ? () => { shut(); location.hash = 'load'; } : () => sheet(`<h3>Start again?</h3><p>This clears your answers in this sample. Nothing else is affected.</p>${btns('Clear my answers', 'Keep them')}`, { y() { answers = {}; save(); shut(); history_('#still'); toast('Everyone is mad at you again'); }, n: shut })
  });
};
function leave() {
  sheet(`<h3>Disconnect Hevy?</h3><p>This deletes the connection, the copy of your history in this browser, your answers, and the set-ups friends sent you. Your workouts in Hevy stay exactly as they are.</p><p class="small">To remove our permission as well, open Hevy and look for Apps and AI plugins.</p>${btns('Disconnect', 'Stay connected')}`, {
    async y() {
      try { await disconnect(); } catch { return toast('That didn’t work. Try again.'); }
      for (const k of [`ex-answers:${me.id}`, 'ex-answers:guest', SETUPS, 'ex-mode']) remember.drop(k);
      me = { connected: false }; mode = null; chats = []; answers = {}; findings = null;
      shut(); history_('#home'); toast('Disconnected. They’ll get over it.');
    }, n: shut
  });
}

// ---------- before the chats: meet them, connect, wait, and the quieter endings
const MEET = [
  { a: ['legpress', 'annoyed'], b: ['legpress', 'happy'], n: 'Leg Press', area: 'Still together', say: ['Hi. I’m Leg Press. We still train together.', 'It’s been 120 kg for two months now. I’ve started finishing your sets for you.'], r: 'Wait. Are we stuck?', then: ['Maybe! I’ll text you when we’re stuck, when a number looks weird, or when your training changes.', 'I’ll tell you what I see, why it may matter and one thing to try.'] },
  { a: ['bench', 'hurt', 40], b: ['bench', 'hopeful', 2], n: 'Bench', area: 'Exes', say: ['Oh. It’s you.', 'You haven’t done split squats since March. I’ve been counting. In trainings.'], r: 'It’s not you, it’s me', then: ['That’s what they all say. I’ll show you which exercises and muscles you stopped seeing.', 'Bring us back, or tell us it’s on purpose. We’ll cope.'] },
  { a: ['bag', 'hopeful'], b: ['bag', 'happy'], n: 'A friend’s gym bag', area: 'Set-ups', say: ['Psst. You trained with your friend on Saturday.', 'Only one of you wrote it down. It wasn’t you.'], r: 'Can you help?', then: ['That’s my job. Your friend sends you that workout as a link, and you put in your own numbers.', 'You can send yours too. They only see the workout you pick.'] }
];
const Fx = $('flow'), cast = (p, size) => CAST(p[0], p[1], size, p[2]);
const bub = (t, mine) => `<div class="m ${mine ? 'me' : ''}">${t}</div>`;
const to = h => () => { location.hash = h; }, backB = `<button class="ic" id="fbk" aria-label="Back">${BACK}</button>`, empty = '<span></span>';
function flow(top, mid, low, on = {}) {
  Fx.innerHTML = `<div class="fl"><div class="ft">${top}</div><div class="fm">${mid}</div><div class="fb">${low}</div></div>`;
  for (const k in on) $(k).onclick = on[k];
}
const toSample = () => { useSample(); location.hash = 'still'; };

function meet(i) {
  const p = MEET[i], my = ++seen;
  flow(`${backB}<div class="dots" role="img" aria-label="Step ${i + 1} of 3">${MEET.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><button class="btn sk" id="skip">Skip</button>`,
    `<div class="big1" id="who1">${cast(p.a, 190)}</div><p class="nmz"><b>${p.n}</b><span>${p.area}</span></p><div class="talk" id="talk" aria-live="polite">${p.say.map(t => bub(t)).join('')}</div>`, `<button class="btn go" id="r1">${p.r}</button>`, {
      fbk: to(i ? 'meet-' + i : 'home'), skip: to('connect'),
      async r1() {
        $('r1').disabled = true; $('talk').innerHTML = bub(p.say.at(-1)) + bub(p.r, 1);
        await wait(420); if (my !== seen) return;
        $('who1').innerHTML = cast(p.b, 190); $('who1').classList.add('hop');
        for (const t of p.then) { $('talk').insertAdjacentHTML('beforeend', bub(t)); Fx.querySelector('.fm').scrollTop = 9e4; await wait(650); if (my !== seen) return; }
        $('r1').outerHTML = `<button class="btn go" id="r2">${i < 2 ? `Meet ${['Bench', 'the gym bag'][i]}` : 'Start'}</button>`;
        $('r2').onclick = to(i < 2 ? 'meet-' + (i + 2) : 'connect');
      }
    });
}
function connect() {
  const li = (t, d) => `<li>${TICK}<span><b>${t}</b>${d}</span></li>`;
  flow(backB + empty + empty, `<div class="big1 sm">${CAST('kettlebell', 'hopeful', 130)}</div><h1>Connect your Hevy account</h1><p>So we can read your log with you and see what’s going on.</p><ul class="perm">${li('Reads', 'Your workouts, exercise names, and whether you use kg or lbs.')}${li('Changes nothing', 'Hevy will also mention editing workouts and routines. That’s for later. This version can’t do it.')}${li('Stays between you and Hevy', 'Your history is kept in this browser. Our server passes it along and doesn’t store it.')}</ul><p class="small">You’ll sign in on Hevy’s own page, so we never see your password. You can disconnect at any time. For Hevy users aged 16 or over. Independent, not made by Hevy.</p>`,
    '<button class="btn go" id="cn1">Connect with Hevy</button><div class="two"><button class="btn" id="smp">Try sample data</button><button class="btn" id="pv">Privacy</button></div>', {
      fbk: to('meet-3'), smp: toSample, pv: privacy, cn1() { $('cn1').disabled = true; location.assign('/oauth/start'); }
    });
}
addEventListener('pageshow', e => { if (e.persisted && $('cn1')) $('cn1').disabled = false; });
const privacy = () => sheet(`<h3>Privacy, in plain words</h3><dl class="pp"><dt>What we use</dt><dd>Your workouts, exercise names, Hevy username and units</dd><dt>What for</dt><dd>Finding where you’re stuck, numbers that look odd, and what changed in your training</dd><dt>Who gets it</dt><dd>Nobody else. It passes from Hevy through our server at Cloudflare to your browser. No ads, no selling, no AI</dd><dt>What we keep</dt><dd>Your connection, history and answers stay in this browser until you disconnect. The connection is encrypted</dd><dt>Set-ups</dt><dd>A link holds the one workout you pick. It never reaches our server, but anyone with the link can open it</dd></dl>${btns('Got it')}`, { y: shut });

async function load(next) {
  const my = ++seen, stop = new AbortController(), roles = [['legpress', 'annoyed', 'Leg Press is checking if you’re stuck'], ['bench', 'hurt', 'Bench is counting the days since your last date'], ['dumbbell', 'over', 'Dumbbell is checking for extra zeros']];
  flow(empty + empty + '<button class="btn sk" id="cx">Cancel</button>', '<div class="big1" id="who1"></div><h1 id="lt">Reading your workouts</h1><div class="prog" role="progressbar" aria-label="Workouts read" aria-valuemin="0"><i style="width:0"></i></div><p class="cnt" id="cnt"></p><p id="ll" aria-live="polite"></p>', '<p class="small" style="text-align:center">Nothing in your log changes while we read.</p>', { cx() { stop.abort(); location.hash = 'connect'; } });
  let role = -1;
  const act = i => { if (i === role) return; role = i; $('who1').innerHTML = CAST(roles[i][0], roles[i][1], 170); $('ll').textContent = roles[i][2]; };
  act(0);
  try {
    me = await whoami();
    if (my !== seen) return;
    if (!me.connected) { location.hash = 'connect'; return; }
    const h = await history({ signal: stop.signal, onProgress(n, total) {
      if (my !== seen) { stop.abort(); return; }
      const part = total ? n / total : 1, bar = Fx.querySelector('.prog');
      $('cnt').textContent = `${n} of ${total}`; bar.firstChild.style.width = part * 100 + '%'; bar.setAttribute('aria-valuenow', n); bar.setAttribute('aria-valuemax', total);
      act(Math.min(2, Math.floor(part * 3)));
    } });
    if (my !== seen) return;
    useHistory(h);
    lastSync = Date.now();
    history_('#' + (next || result()));
  } catch (e) {
    if (my !== seen || stop.signal.aborted) return;
    trouble(e);
  }
}
const result = () => findings.after.length || findings.still.length || findings.exes.length || findings.muscles.length ? 'found' : findings.total < RULES.enoughWorkouts ? 'few' : 'clean';
function trouble(e) {
  if (e.code === 'signed_out') { disconnect().catch(forget); me = { connected: false }; mode = null; history_('#ended'); } else history_(e.code === 'scope' ? '#scope' : '#error');
}

function found() {
  const { muscles, total, first } = findings, still = of('still'), exes = [...findings.exes, ...muscles.filter(m => m.kind === 'muscle')], met = !exes.length && muscles.length, two = [[still.length, 'still together'], met ? [met, 'you never met'] : [exes.length, exes.length === 1 ? 'ex' : 'exes']];
  flow(empty + empty + empty, `<div class="trio3">${CAST('legpress', still.length ? 'annoyed' : 'happy', 116)}${muscles.length ? av({ mu: muscles[0].m, never: met }, met ? 'hopeful' : 'hurt', 116) : CAST('bench', exes.length ? 'hurt' : 'happy', 116, exes.length ? 40 : 0)}</div><h1>We need to talk</h1><p>${plural(total, 'workout')}, going back to ${day(first, 1)}. Here’s who’s been waiting.</p><div class="tally two">${two.map(([n, t]) => `<span><b>${n}</b>${t}</span>`).join('')}</div>`, '<button class="btn go" id="gg">Open your chats</button>', { gg: to(still.length ? 'still' : 'ex') });
}
function few() {
  const n = findings.total, all = RULES.enoughWorkouts;
  flow(backB + empty + empty, `<div class="big1">${CAST('kettlebell', 'hopeful', 170)}</div><h1>We’ve only just met</h1><p>You have ${plural(n, 'workout')} in Hevy. That’s too soon to see if you’re stuck, or to have exes.</p><div class="meter"><span class="row"><b class="grow">Until you can have an ex</b><span>${n} of ${all} trainings</span></span><div class="prog"><i style="width:${n / all * 100}%"></i></div></div><p class="small">Keep logging and come back. Odd numbers show up first, after five sessions of an exercise.</p>`, '<button class="btn go" id="a1">See it with sample data</button>', { fbk: to('connect'), a1: toSample });
}
const COUPLE = ['You two are disgusting.', 'Finishes your sentences.', 'Has a drawer at your place.'];
function clean() {
  const C = findings.couples.map(c => ({ ...c, n: c.name, eq: c.equipment, mg: c.muscle }));
  flow(backB + empty + empty, `<div class="trio3">${C.map(c => av(c, 'happy', 104)).join('')}</div><h1>Nobody is mad at you</h1><p>${plural(findings.total, 'workout')}, nobody stuck, no odd numbers, no big changes, no exes. Who hurt you into being this organised?</p><h2 class="cph">Your happiest couples</h2><ul class="cpl">${C.map((c, i) => `<li>${av(c, 'happy', 46)}<span><b>${esc(c.n)}</b><span class="small">${COUPLE[i]}</span></span><span class="tm">${plural(c.sessions, 'time')}</span></li>`).join('')}</ul>`, '<button class="btn go" id="a1">See the drama with sample data</button>', { fbk: to('home'), a1: toSample });
}
const OOPS = {
  no: [['kettlebell', 'over'], 'No hard feelings', 'Nothing was connected and nothing was read. You can look around with sample data first.', 'Connect with Hevy', 'connect'],
  error: [['bike', 'nostalgic'], 'Hevy isn’t answering', 'It’s them, not you. Nothing in your log changed. Give it a minute and try again.', 'Try again', null],
  setup: [['box', 'nostalgic'], 'We’re not ready yet', 'This one’s on us, not on Hevy. The app is missing a setting, so nobody can connect right now. You can look around with sample data.', 'Try again', 'connect'],
  ended: [['band', 'nostalgic'], 'We lost touch', 'Hevy says we’re not connected any more. Connect again and we’ll pick up where we left off.', 'Connect with Hevy', 'connect'],
  badlink: [['bag', 'nostalgic'], 'This link lost its workout', 'Part of it is missing or changed on the way. Ask your friend to send it again.', 'See the first page', 'home'],
  scope: [['box', 'nostalgic'], 'We can’t see your workouts', 'Hevy connected us, but without permission to read your workouts. Connect again and allow it.', 'Connect again', 'connect']
};
function oops(k) {
  const [who, title, text, a, h] = OOPS[k];
  flow(backB + empty + empty, `<div class="big1">${cast(who, 180)}</div><h1>${title}</h1><p>${text}</p>`, `<button class="btn go" id="a1">${a}</button><button class="btn" id="a2">Use sample data</button>`, { fbk: to('connect'), a1: () => { location.hash = h || (me.connected ? 'load' : 'connect'); }, a2: toSample });
}

// ---------- moving around
const FLOW = { 'meet-1': () => meet(0), 'meet-2': () => meet(1), 'meet-3': () => meet(2), connect, load: () => load(), no: () => oops('no'), error: () => oops('error'), setup: () => oops('setup'), ended: () => oops('ended'), scope: () => oops('scope'), badlink: () => oops('badlink') };
const RESULT = { found, few, clean };
$('trio').innerHTML = Object.entries(G).map(([k, v]) => `<button data-go="${k}"><span class="pt">${area(k, 120)}</span><b>${v.n}</b><span>${v.land}</span></button>`).join('');
$('hello').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (G[b.dataset.go] && !real() && !(guest() && b.dataset.go === 'set')) useSample(); location.hash = me.connected && b.dataset.go === 'meet-1' ? 'still' : b.dataset.go; };
let deep = false, lastSync = 0;
$('back').onclick = () => { if (deep) window.history.back(); else history_('#' + tab); };

function show(what) { $('hello').hidden = what !== 'hello'; Fx.hidden = what !== 'flow'; $('app').hidden = what !== 'app'; }
function flowScreen(f) { show('flow'); cur = null; run++; f(); }
function route() {
  shut(); hideToast(); seen++;
  let h = location.hash.slice(1);
  if (h.startsWith('setup=')) return arrive(h.slice(6));
  try { h = decodeURIComponent(h); } catch { h = ''; }
  if (FLOW[h]) return flowScreen(FLOW[h]);
  if (!h || h === 'home') { show('hello'); cur = null; run++; return; }
  if (!mode) { if (me.connected) return flowScreen(() => load(h)); useSample(); }
  if (RESULT[h]) { if (findings) return flowScreen(RESULT[h]); h = 'still'; }
  const x = by(h), was = $('app').hidden;
  show('app');
  if (x) { deep = !was && !cur; tab = x.g; if (h !== cur) openChat(h); return; }
  cur = null; run++; $('app').classList.remove('open');
  if (G[h] && tab !== h) { $('inbox').scrollTop = 0; tab = h; }
  paint();
}

// Looks for new workouts quietly, and only redraws while the list is showing.
async function catchUp() {
  if (!real() || Date.now() - lastSync < 5 * 6e4) return;
  lastSync = Date.now();
  try {
    const h = await history();
    if (!real() || cur || $('dlg').open || $('app').hidden) return;
    useHistory(h); paint();
  } catch (e) { if (e.code === 'signed_out' && real()) trouble(e); }
}
addEventListener('visibilitychange', () => { if (!document.hidden) catchUp(); });

async function begin() {
  try { me = await whoami(); } catch { /* the first page and the sample still work */ }
  const wants = remember.get('ex-mode'), h = me.connected && saved(me.id);
  if (me.connected && wants !== 'sample' && h) useHistory(h);
  else if (wants === 'sample') useSample();
  else if (wants === 'guest' && arrived().length) useGuest();
  if (me.connected) document.querySelectorAll('[data-go="meet-1"]').forEach(b => { b.textContent = 'Open your chats'; });
  if (!location.hash && real()) window.history.replaceState(null, '', '#still');
  addEventListener('hashchange', route);
  route();
  catchUp();
}
begin();
