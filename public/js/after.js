// "What happened next": someone chose something to try, and a few sessions later we look at the log again.
// It counts what the log shows. It never says that what they tried was the reason.
export const AFTER_RULES = {
  sessions: 3,    // look after three sessions of an exercise
  trainings: 10,  // or after ten trainings without enough of them
  look: 4,        // what "before" means: the last four sessions
  most: 6,        // a chat never lists more than six sessions
  pause: 28,      // a longer break makes the comparison unfair
  keep: 28,       // a changed training gets four weeks first
  old: 180        // older plans are left alone
};
const DAY = 864e5;

// The heaviest weight, the most reps at it, and the most sets at it, over the last few sessions.
function mark(sessions) {
  const kg = Math.max(...sessions.map(s => s.top)), at = sessions.map(s => s.rows.filter(r => r[0] === kg));
  return { kg, reps: Math.max(...at.flat().map(r => r[1])), sets: Math.max(...at.map(r => r.length)) };
}
// Heavier, or more reps or more sets at the same weight.
export const past = (rows, m) => rows.some(r => r[0] > m.kg || (r[0] === m.kg && r[1] > m.reps)) || rows.filter(r => r[0] === m.kg).length > m.sets;
const brief = s => { const at = s.rows.filter(r => r[0] === s.top); return { start: s.start, kg: s.top, reps: at.map(r => r[1]) }; };

// plan = { at, kind: 'lift' | 'back', ts, m, did, days }. list = workouts oldest first.
// lifts(t) gives an exercise's weighted sessions, and all(plan) the start of every session that counts for a return.
// Once someone has answered, `until` keeps the chat about the same sessions.
export function outcome(plan, list, lifts, all, now) {
  if (plan.until) { const { until, ...p } = plan, seen = s => s.filter(x => (x.start ?? x) <= until); return outcome(p, seen(list), t => seen(lifts(t)), q => seen(all(q)), until); }
  const R = AFTER_RULES, since = list.filter(w => w.start > plan.at).length;
  if (!(plan.at > 0) || now - plan.at > R.old * DAY || now - plan.at < (plan.days || 0) * DAY) return null;
  const long = starts => { const s = [plan.at, ...starts]; return Math.max(0, ...s.slice(1).map((x, i) => x - s[i])) > R.pause * DAY; };
  if (plan.kind === 'back') {
    const met = all(plan).filter(s => s > plan.at), n = met.length;
    if (n >= R.sessions) return { verdict: 'back', n, since, met: met.slice(0, R.most) };
    return since >= R.trainings ? { verdict: n ? 'few' : 'gone', n, since, met } : null;
  }
  const items = plan.ts.map(t => {
    const s = lifts(t), old = s.filter(x => x.start <= plan.at).slice(-R.look), is = s.filter(x => x.start > plan.at).slice(-R.most);
    if (!old.length) return null;
    const m = mark(old), over = is.filter(x => past(x.rows, m)).length;
    return { t, was: m, n: is.length, over, up: is.length >= R.sessions && over >= 2 && over * 2 >= is.length, seen: is.map(brief), ready: is.length >= R.sessions };
  }).filter(Boolean);
  if (!items.length) return null;
  const judged = items.filter(i => i.ready);
  if (judged.length * 2 < items.length) {
    const n = Math.max(...items.map(i => i.n));
    return since >= R.trainings ? { verdict: n ? 'few' : 'gone', n, since, items } : null;
  }
  const up = judged.filter(i => i.up).length;
  return { verdict: long(judged[0].seen.map(s => s.start)) ? 'pause' : up * 2 >= judged.length && up ? 'moved' : 'notyet', since, items: judged, up, n: judged[0].n };
}
