// "Your training changed": who left, who moved in, and how the ones who stayed are doing.
// It describes what the log shows before and after. It never says the change was the reason.
export const CHANGE_RULES = {
  together: 21,   // two or more exercises coming or going within three weeks is a change
  sessions: 4,    // an exercise needs this many sessions to count as part of the training
  before: 56,     // eight weeks of history before it
  after: 28,      // and at least four weeks since
  recent: 180,    // older changes are left alone
  look: 4,        // compare the last four sessions before with the last four now
  same: .05,      // within 5% is about the same: even tested one-rep maxes vary by about 4%
  pause: 28       // after a longer break, we can't tell
};
const DAY = 864e5;
const mid = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// came and left are { t, at, sessions }. scores(t) gives the best set of each session as { start, top, set, value }.
export function changed(list, came, left, stayed, scores, now) {
  const R = CHANGE_RULES;
  if (!list.length) return null;
  const all = [...came.map(e => ({ ...e, in: true })), ...left].filter(e => e.sessions >= R.sessions && e.at - list[0].start >= R.before * DAY && now - e.at >= R.after * DAY && now - e.at <= R.recent * DAY).sort((a, b) => b.at - a.at);
  // The most recent moment when several things moved at once.
  const group = all.map((e, i) => all.slice(i).filter(o => e.at - o.at <= R.together * DAY)).find(g => g.length >= 2);
  if (!group) return null;
  const from = group.at(-1).at, to = group[0].at, names = new Set(group.map(e => e.t));
  const near = list.filter(w => w.start >= from - R.before * DAY), pause = near.some((w, i) => i && w.start - near[i - 1].start > R.pause * DAY);
  const pace = (a, b) => list.filter(w => w.start >= a && w.start < b).length / ((b - a) / DAY / 7);
  const kept = pause ? [] : stayed.filter(t => !names.has(t)).flatMap(t => {
    const s = scores(t), old = s.filter(x => x.start < from && x.start >= from - R.before * DAY).slice(-R.look), is = s.filter(x => x.start > to).slice(-R.look);
    if (old.length < R.look || is.length < R.look) return [];
    const by = mid(is.map(x => x.value)) / mid(old.map(x => x.value)) - 1;
    return [{ t, was: mid(old.map(x => x.top)), kg: mid(is.map(x => x.top)), by, way: by > R.same ? 'up' : by < -R.same ? 'down' : 'same', n: s.length, old: old.map(x => x.set), is: is.map(x => x.set) }];
  }).sort((a, b) => b.n - a.n);
  return { kind: 'change', from, to, start: list.at(-1).start, came: group.filter(e => e.in), left: group.filter(e => !e.in), kept, pause,
    pace: [pace(from - R.before * DAY, from), pace(to, Math.max(now, to + DAY))] };
}
