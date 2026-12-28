/* @ds-bundle: {"format":4,"namespace":"ExAvatars","components":[{"name":"Avatar"},{"name":"Mood"},{"name":"Outfit"},{"name":"Dust"},{"name":"Sizes"},{"name":"Casting"},{"name":"SetUp"},{"name":"InContext"},{"name":"Muscle"},{"name":"Movement"}]} */
/* Ex-ercises avatars. No dependencies. Every function returns an SVG string. */
(function (root) {
  'use strict';
  let uid = 0;
  const FB = { // fallbacks when the tokens are not loaded
    red: '#ea3f45', 'red-shade': '#b7232f', blue: '#3b82ea', 'blue-shade': '#1f5cb8', yellow: '#ffc533', 'yellow-shade': '#e0980f',
    green: '#35b36b', 'green-shade': '#1f8449', orange: '#ff8b3d', 'orange-shade': '#d9631b', purple: '#9a72e4', 'purple-shade': '#6f49b8',
    pink: '#fb86ae', 'pink-shade': '#d65a86', teal: '#25b8ad', 'teal-shade': '#12857c', white: '#eef1f6', 'white-shade': '#b9c1cf',
    kraft: '#dfa96d', 'kraft-shade': '#b77f47', iron: '#2b3247', 'iron-shade': '#191e2d', 'iron-light': '#55607d',
    steel: '#9ca7ba', 'steel-shade': '#717c91', 'steel-light': '#dde3ec', dust: '#d8d0c2', web: '#8f98a8', muscle: '#f4695f', 'muscle-shade': '#c33d42', limb: '#c2cad8', 'limb-shade': '#98a3b6', ink: '#171a26', eye: '#ffffff', tear: '#8fd3ff', floor: '#1b20301f'
  };
  const c = n => `var(--av-${n},${FB[n]})`;
  const f1 = n => +n.toFixed(1);

  /* ---------- moods ---------- */
  // p: how far the equipment moves on its own mechanics, from -1 (let go) to 1 (fully working). lean: degrees.
  const MOODS = {
    annoyed:   { label: 'Annoyed',   area: 'Still together', p: 0.1, lean: -5 },
    hurt:      { label: 'Hurt',      area: 'Exes',           p: -1, lean: 0 },
    nostalgic: { label: 'Nostalgic', area: 'Exes',           p: -0.5, lean: 4 },
    hopeful:   { label: 'Hopeful',   area: 'Set-ups',        p: 0.6, lean: 0 },
    happy:     { label: 'Back together', area: 'After a reply', p: 1, lean: 0 },
    over:      { label: 'Over it',   area: 'After a reply',  p: 0, lean: 7 }
  };

  /* ---------- drawing helpers ---------- */
  // One light, top left. Every solid gets its shadow plane from its own outline, so no two parts disagree.
  function solid(d, col, o = {}) {
    const id = 'av' + (++uid), dx = o.dx ?? 5, dy = o.dy ?? 5, sh = o.shade || col + '-shade';
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c(sh)}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${-dx} ${-dy})" fill="${c(col)}"/>${o.in || ''}</g>`;
  }
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}A${r} ${r} 0 0 1 ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}A${r} ${r} 0 0 1 ${f1(x + w - r)} ${f1(y + h)}H${f1(x + r)}A${r} ${r} 0 0 1 ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}A${r} ${r} 0 0 1 ${f1(x + r)} ${f1(y)}Z`; };
  const ell = (x, y, a, b = a) => `M${f1(x - a)} ${f1(y)}A${a} ${b} 0 1 1 ${f1(x + a)} ${f1(y)}A${a} ${b} 0 1 1 ${f1(x - a)} ${f1(y)}Z`;
  const line = (d, col, w, extra = '') => `<path d="${d}" fill="none" stroke="${c(col)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const tube = (d, w, col = 'iron') => line(d, col + '-shade', w) + line(d, col, w * .72, `transform="translate(${-w * .1} ${-w * .12})"`);
  const rot = (a, x, y, s) => a ? `<g transform="rotate(${f1(a)} ${x} ${y})">${s}</g>` : s;

  /* ---------- the face ---------- */
  // Lids do the acting, so the mood survives when the mouth is dropped at list size.
  function eye(x, y, r, side, k) {
    const m = k.mood, id = 'av' + (++uid), w = Math.max(2, r * .3), lidc = c(k.lid);
    if (m === 'happy') return line(`M${f1(x - r)} ${f1(y + r * .35)}Q${x} ${f1(y - r * 1.15)} ${f1(x + r)} ${f1(y + r * .35)}`, 'ink', Math.max(3, r * .42));
    const look = { annoyed: [.34, .12], hurt: [0, .3], nostalgic: [-.34, -.26], hopeful: [.06, -.12], over: [.44, .1] }[m];
    const pr = r * (m === 'hopeful' ? .66 : .54);
    // lid height at the inner and outer corner, as a share of the eye, 0 = open, 1 = shut
    const [li, lo] = { annoyed: [.62, .16], hurt: [.04, .6], nostalgic: [.3, .42], hopeful: [0, 0], over: [.52, .52] }[m];
    const yi = y - r + li * 2 * r, yo = y - r + lo * 2 * r, L = side < 0 ? yo : yi, R = side < 0 ? yi : yo, e = r + 1.5;
    const lid = (li || lo) ? `<path d="M${f1(x - e)} ${f1(y - e)}H${f1(x + e)}V${f1(R)}L${f1(x - e)} ${f1(L)}Z" fill="${lidc}"/><path d="M${f1(x - e)} ${f1(L)}L${f1(x + e)} ${f1(R)}" stroke="${c('ink')}" stroke-width="${f1(w)}"/>` : '';
    const brow = m === 'hopeful' && k.tier !== 's' ? line(`M${f1(x - r * .7)} ${f1(y - r * 1.5 + (side < 0 ? 1.5 : 0))}Q${x} ${f1(y - r * 1.95)} ${f1(x + r * .7)} ${f1(y - r * 1.5 + (side > 0 ? 1.5 : 0))}`, 'ink', w * .9) : '';
    const px = x + look[0] * r, py = y + look[1] * r;
    const glint = k.tier === 's' ? '' : `<circle cx="${f1(px - pr * .34)}" cy="${f1(py - pr * .36)}" r="${f1(pr * .34)}" fill="${c('eye')}"/>` + (m === 'hopeful' || m === 'hurt' ? `<circle cx="${f1(px + pr * .36)}" cy="${f1(py + pr * .34)}" r="${f1(pr * .2)}" fill="${c('eye')}"/>` : '');
    return `<g class="av-eye"><clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${f1(r)}"/></clipPath><circle cx="${x}" cy="${y}" r="${f1(r)}" fill="${c('eye')}"/><g clip-path="url(#${id})"><circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pr)}" fill="${c('ink')}"/>${glint}${lid}</g></g>${brow}`;
  }
  function mouth(x, y, w, k) {
    if (k.tier === 's') return '';
    const h = w / 2, sw = k.tier === 'm' ? 4 : 3.2;
    if (k.mood === 'happy') return `<path d="M${x - h} ${y - 2}Q${x} ${y + 1} ${x + h} ${y - 2}Q${x + h * .8} ${y + h * 1.25} ${x} ${y + h * 1.25}Q${x - h * .8} ${y + h * 1.25} ${x - h} ${y - 2}Z" fill="${c('ink')}"/><path d="M${x - h * .5} ${f1(y + h * .95)}Q${x} ${f1(y + h * .3)} ${x + h * .5} ${f1(y + h * .95)}Q${x} ${f1(y + h * 1.35)} ${x - h * .5} ${f1(y + h * .95)}Z" fill="${c('pink')}"/>`;
    const d = {
      annoyed: `M${x - h} ${y + 2}Q${x - h * .3} ${y - 3} ${x + h * .2} ${y + 1}T${x + h} ${y - 1}`,
      hurt: `M${x - h} ${y + h * .55}Q${x} ${y - h * .85} ${x + h} ${y + h * .55}`,
      nostalgic: `M${x - h * .7} ${y + 1.5}Q${x} ${y - 2.5} ${x + h * .7} ${y}`,
      hopeful: `M${x - h * .8} ${y - 1}Q${x} ${y + h * .95} ${x + h * .8} ${y - 1}`,
      over: `M${x - h * .7} ${y}H${x + h * .7}`
    }[k.mood];
    return line(d, 'ink', sw);
  }
  // one face on one surface. g = distance between eye centres
  function face(x, y, k, lid, o = {}) {
    const s = k.tier === 's' ? 1.32 : k.tier === 'm' ? 1.12 : 1, r = (o.r || 8.5) * s, g = Math.max(o.g || 23, r * 2 + 3);
    const kk = { ...k, lid };
    const oy = k.tier === 's' ? (o.sy ?? 3) : 0;
    const tear = k.tier === 'l' && k.mood === 'hurt' ? `<path class="av-tear" d="M${x - g / 2 - 3} ${y + r + 1}c-4.5 7-4.5 10.5 0 10.500s4.5-3.5 0-10.500z" fill="${c('tear')}"/>` : '';
    return eye(x - g / 2, y + oy, r, -1, kk) + eye(x + g / 2, y + oy, r, 1, kk) + (o.nomouth ? '' : mouth(x, y + r + (o.my || 8), o.mw || 18, kk)) + tear;
  }

  /* ---------- dust: how long you have been apart ---------- */
  // <4 weeks clean, 4+ specks, 12+ a layer, 26+ a layer and a cobweb
  const dustLevel = w => w == null ? 0 : w >= 26 ? 3 : w >= 12 ? 2 : w >= 4 ? 1 : 0;
  function layer(tops, k) {
    if (!k.dust) return '';
    return tops.map(([x, y, w, curve = 0], t) => {
      if (k.dust === 1) return [.2, .47, .8].map((q, i) => `<circle cx="${f1(x + w * q)}" cy="${f1(y + 2 + (i % 2) * 2 - curve * 4 * q * (1 - q))}" r="${[2.2, 2.8, 1.9][i]}" fill="${c('dust')}"/>`).join('');
      const n = Math.max(3, Math.round(w / 9)), top = q => y - curve * 4 * q * (1 - q);
      let d = `M${f1(x)} ${f1(y + 1)}`;
      for (let i = 1; i <= 8; i++) d += `L${f1(x + w * i / 8)} ${f1(top(i / 8) - (i < 8 ? 2.6 : 0) + 1)}`;
      for (let i = n; i > 0; i--) { const q = (i - 1) / n; d += `Q${f1(x + w * (q + .5 / n))} ${f1(top(q + .5 / n) + (i % 2 ? 1 : .64) * Math.min(11, w * .6))} ${f1(x + w * q)} ${f1(top(q) + 1.5)}`; }
      return `<path d="${d}Z" fill="${c('dust')}"/>`;
    }).join('');
  }
  function web(x, y, s, k, a = 0) {
    if (k.dust < 3 || k.tier === 's') return '';
    const w = k.tier === 'm' ? 1.9 : 1.3;
    return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="none" stroke="${c('web')}" stroke-width="${w / s}" stroke-linecap="round"><path d="M0 0H20M0 0L16 9M0 0L9 16M0 0V20"/><path d="M8 0Q7 3 6.5 3.700Q4.5 5 3.7 6.500Q2 7 0 8M15 0Q13 4 12 6.800Q8.5 8.5 6.8 12Q4 13 0 15"/></g>`;
  }

  /* ---------- outfits: your best set ---------- */
  // Bumper plate colours used on competition platforms, and the usual competition kettlebell colours.
  const PLATES = [[25, 'red', 66, 13], [20, 'blue', 66, 11.5], [15, 'yellow', 66, 10], [10, 'green', 66, 9], [5, 'white', 46, 7], [2.5, 'red', 36, 6], [1.25, 'steel', 28, 5]];
  const BELLS = [[8, 'pink'], [12, 'blue'], [16, 'yellow'], [20, 'purple'], [24, 'green'], [28, 'orange'], [32, 'red'], [36, 'steel'], [40, 'white']];
  function load(kg, bar = 20) { // plates on one side of the bar, heaviest first
    let r = (kg - bar) / 2; const out = [];
    for (const p of PLATES) while (r >= p[0] - .01 && out.length < 12) { out.push(p); r -= p[0]; }
    return out;
  }
  const bellColour = kg => kg == null ? 'red' : BELLS.reduce((a, b) => Math.abs(b[0] - kg) < Math.abs(a[0] - kg) ? b : a)[1];

  /* ---------- the cast ---------- */
  const CAST = {
    kettlebell: { name: 'Kettlebell', line: 'Rolls on two little plates. Tips over when it is sad.', draw(k) {
      const col = bellColour(k.kg), b = 'M60 42C85 42 97 58 97 75C97 92 87 107 76 107H44C33 107 23 92 23 75C23 58 35 42 60 42Z';
      const h = 'M39 62C33 46 27 34 32 23C36 13 47 12 60 12S84 13 88 23C93 34 87 46 81 62';
      const foot = x => `<circle cx="${x}" cy="105" r="8.5" fill="${c('iron')}"/><circle cx="${x}" cy="105" r="3.2" fill="${c('steel')}"/>`;
      return rot(k.p < 0 ? k.p * 11 : k.lean, 60, 108, tube(h, 14) + (k.tier === 'l' ? line('M36 26C38 18 47 17.5 58 17.5', 'iron-light', 3) : '') + web(39, 21, .95, k) + solid(b, col, { dx: 6, dy: 6 }) + (k.tier === 'l' ? line('M32 66C34 58 40 53 47 50', 'eye', 3.5, 'opacity=".55"') : '') + layer([[36, 49, 48, 6]], k) + face(59, 70, k, col + '-shade', { r: 9.5, g: 25 }) + foot(35) + foot(85));
    } },
    dumbbell: { name: 'Dumbbell', line: 'One eye on each head. Gets chunkier with your best set.', draw(k) {
      const s = k.kg == null ? .5 : Math.min(1, Math.max(0, (k.kg - 4) / 36)), h = 46 + 22 * s, w = 31 + 8 * s, y = 62 - h / 2;
      const head = x => `M${x + 8} ${y}H${x + w - 8}L${x + w} ${y + 12}V${y + h - 12}L${x + w - 8} ${y + h}H${x + 8}L${x} ${y + h - 12}V${y + 12}Z`;
      const L = 60 - 13 - w, R = 73, kk = { ...k, lid: 'yellow-shade' }, r = k.tier === 's' ? 12 : 10.5;
      return `<g transform="translate(0 ${f1(45 - h / 2)})">` + rot(k.p < 0 ? k.p * 5 : k.lean, 60, 96, solid('M42 53Q60 49 78 53V73Q60 77 42 73Z', 'steel', { dx: 0, dy: 6 }) + (k.tier === 'l' ? line('M52 54v18M60 53v20M68 54v18', 'steel-shade', 1.5) : '') +
        solid(head(L), 'yellow') + solid(head(R), 'yellow') + (k.tier === 'l' ? line(`M${L + 7} ${y + 13}L${L + 11} ${y + 6}H${L + w - 13}M${R + 7} ${y + 13}L${R + 11} ${y + 6}H${R + w - 13}`, 'eye', 2.6, 'opacity=".6"') : '') +
        layer([[L + 6, y, w - 12], [R + 6, y, w - 12]], k) + eye(L + w / 2 + 1, 60, r, -1, kk) + eye(R + w / 2 - 1, 60, r, 1, kk) + mouth(60, 64, 17, k) + web(L + w, y + 12, .6, k)) + '</g>';
    } },
    barbell: { name: 'Barbell', line: 'The bar is the mouth. It wears the plates from your best set.', draw(k) {
      const set = k.kg == null ? [PLATES[1], PLATES[3]] : load(k.kg), b = { hurt: 13, nostalgic: 7, annoyed: 0, over: 0, hopeful: -7, happy: -12 }[k.mood], shown = set.slice(0, 4), sum = shown.reduce((t, q, i) => t + (i ? q[3] : 20), 0), wide = Math.min(1, 28 / sum), cy = 60;
      
      const yAt = x => cy + b * ((x - 60) / 60) ** 2 * 1.5 - b * .45, a = x => Math.atan(b * 3 * (x - 60) / 3600) * 57.3;
      const bar = `M5 ${f1(yAt(5))}Q60 ${f1(2 * yAt(60) - yAt(5))} 115 ${f1(yAt(115))}`;
      let out = line(bar, 'steel-shade', 9) + line(bar, 'steel', 6, 'transform="translate(0 -1)"');
      const kk = q => ({ ...k, lid: q + '-shade' });
      for (const s of [-1, 1]) {
        let x = 60 + s * 23, g = '', inner = '';
        const parts = shown.map(([, col, h, t], i) => { const w = i ? t * wide : Math.max(17, 20 * wide), cx = x + s * w / 2; x += s * (w + .8); return { col, h, w, cx, i }; });
        for (const q of parts.reverse()) {
          const y = yAt(q.cx), body = solid(rr(q.cx - q.w / 2, y - q.h / 2, q.w, q.h, q.i ? 4 : 9), q.col, { dx: s < 0 ? 3 : 4, dy: 4, shade: q.col === 'steel' ? 'steel-shade' : undefined }) + layer([[q.cx - q.w / 2 + 2, y - q.h / 2, q.w - 4]], k);
          g += rot(a(q.cx) * .7, f1(q.cx), f1(y), body) + (q.i ? '' : eye(f1(q.cx), f1(y - (q.h > 50 ? 6 : 0)), Math.min(q.w * .46, 9.6), s, kk(q.col)));
        }
        if (!parts.length) { const cx = 60 + s * 40, y = yAt(cx); g += solid(rr(cx - 11, y - 11, 22, 22, 7), 'steel') + eye(cx, f1(y), 8.5, s, kk('steel')); }
        out += g;
      }
      return rot(k.lean, 60, 60, out + web(37, yAt(37) + 3, .8, k));
    } },
    plate: { name: 'Plate', line: 'The hub is the nose. Coloured by its weight.', draw(k) {
      const col = k.kg == null ? 'green' : (PLATES.reduce((a, b) => Math.abs(b[0] - k.kg) < Math.abs(a[0] - k.kg) ? b : a)[1]), y = 61;
      return rot(k.p < 0 ? k.p * 16 : k.lean, 60, 108, solid(ell(60, y, 47), col, { dx: 6, dy: 6, in: `<circle cx="60" cy="${y}" r="39" fill="none" stroke="${c(col === 'steel' ? 'steel-shade' : col + '-shade')}" stroke-width="3"/>` }) + (k.tier === 'l' ? line('M21 48A41 41 0 0 1 43 23', 'eye', 3.5, 'opacity=".55"') : '') + layer([[32, 25, 56, 11]], k) +
        `<circle cx="60" cy="${y + 4}" r="8.5" fill="${c('steel')}"/><circle cx="60" cy="${y + 4}" r="5" fill="${c('iron')}"/>` + face(60, y - 13, k, col + '-shade', { r: 9.5, g: 29, my: 27, mw: 20, sy: 0 }) + web(92, 34, .8, k, 90));
    } },
    legpress: { name: 'Leg press', line: 'A loaded sled on a rail. It slides down when nobody pushes.', draw(k) {
      const t = (k.p + 1) / 2, x = 66 + 14 * t, y = 53 - 15 * t, R = k.kg == null ? 27 : 24 + 5 * Math.min(1, k.kg / 200), r1 = f1(R);
      return tube('M10 107H110M99 107V22', 8) + tube('M30 104L104 17', 8) +
        `<g transform="translate(5 1) rotate(50 24 84)">${solid(rr(-9, 77, 44, 15, 7), 'red', { dx: 3, dy: 5 })}</g>` + solid(rr(30, 89, 38, 14, 7), 'red', { dx: 3, dy: 5 }) +
        `<g transform="translate(${f1(x)} ${f1(y)}) rotate(-49)"><path d="${rr(-R - 11, -27, 10, 54, 4)}" fill="${c('steel-shade')}"/><path d="${rr(-R - 11, -27, 6.5, 52, 3)}" fill="${c('steel')}"/><path d="${rr(-R - 3, -7, 10, 14, 2)}" fill="${c('iron')}"/></g>` +
        `<path d="${ell(f1(x + 4), f1(y + 3), r1)}" fill="${c('iron')}"/>` + solid(ell(f1(x), f1(y), r1), 'teal', { in: `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R - 5)}" fill="none" stroke="${c('teal-shade')}" stroke-width="2" opacity=".6"/>` }) + (k.tier === 'l' ? line(`M${f1(x - R + 5)} ${f1(y - 5)}A${f1(R - 4)} ${f1(R - 4)} 0 0 1 ${f1(x - 9)} ${f1(y - R + 6)}`, 'eye', 3, 'opacity=".6"') : '') + layer([[x - 17, y - R + 6, 34, 7]], k) + face(f1(x), f1(y - 4), k, 'teal-shade', { r: 8.5, g: 21, mw: 16, my: 7 }) + web(94, 102, .9, k, 180);
    } },
    cable: { name: 'Cable stack', line: 'Lat bar up, or dropped on the floor. The pin sits at your weight.', draw(k) {
      const hy = 46 - 20 * k.p, q = k.kg == null ? .55 : Math.min(1, k.kg / 100), py = 60 + 38 * q, X = 50;
      const slabs = [0, 1, 2, 3].map(i => `<path d="M${X} ${72 + i * 9}H112" stroke="${c('purple-shade')}" stroke-width="2.5"/>`).join('');
      return tube('M24 13H108M106 13V106M52 13V106', 7) + tube('M40 107H116', 8) + `<circle cx="24" cy="15" r="7.5" fill="${c('steel')}"/><circle cx="24" cy="15" r="3" fill="${c('iron')}"/>` + line(`M24 22V${f1(hy + 28)}`, 'steel-shade', 2.6) +
        solid(rr(X, 26, 58, 77, 8), 'purple', { in: slabs }) + `<circle cx="${X + 50}" cy="${f1(Math.min(97, py + 1))}" r="4.5" fill="${c('yellow')}"/>` + (k.tier === 'l' ? line(`M${X + 6} 40V38Q${X + 6} 32 ${X + 12} 32H${X + 20}`, 'eye', 3, 'opacity=".5"') : '') + layer([[X + 5, 26, 48], [30, 9, 40]], k) + face(X + 28, 46, k, 'purple-shade', { r: 9, g: 24 }) +
        rot(k.p < 0 ? -10 * k.p : 0, 24, f1(hy + 28), tube(`M6 ${f1(hy + 37)}L12 ${f1(hy + 29)}H36L42 ${f1(hy + 37)}`, 6.5)) + web(46, 17, .8, k, 90);
    } },
    machine: { name: 'Machine', line: 'A seat with two arms. They drop when you stop pushing.', draw(k) {
      const a = k.p * 14, arm = s => tube(`M${60 + s * 27} 44C${60 + s * 42} 42 ${60 + s * 47} ${f1(48 - a * .5)} ${60 + s * 47} ${f1(58 - a)}V${f1(66 - a)}`, 7) + tube(`M${60 + s * 47} ${f1(61 - a)}V${f1(74 - a)}`, 10.5, 'steel');
      return tube('M60 14V106M30 107H90', 8) + tube('M34 38H86', 7) + arm(-1) + arm(1) + solid(rr(32, 10, 56, 68, 16), 'orange', { dx: 6, dy: 6 }) + (k.tier === 'l' ? line('M39 34V28Q39 17 50 17', 'eye', 3.3, 'opacity=".6"') : '') + layer([[41, 10, 38]], k) + face(59, 36, k, 'orange-shade', { r: 9.5, g: 25, my: 10 }) + solid(rr(26, 80, 68, 17, 8), 'orange', { dx: 4, dy: 5 }) + web(88, 40, .7, k, 0);
    } },
    abwheel: { name: 'Ab wheel', line: 'The whole face rolls. Sad ones have rolled away.', draw(k) {
      const a = k.p < 0 ? k.p * 22 : k.lean * 1.5, y = 70, tread = k.tier === 'l' ? Array.from({ length: 20 }, (_, i) => `<path d="M60 ${y - 36}v4" transform="rotate(${i * 18} 60 ${y})" stroke="${c('iron-light')}" stroke-width="2.4" stroke-linecap="round"/>`).join('') : '';
      return line(`M22 ${y}H98`, 'steel', 7) + solid(rr(2, y - 9, 28, 18, 7), 'iron', { dx: 0, dy: 5 }) + solid(rr(90, y - 9, 28, 18, 7), 'iron', { dx: 0, dy: 5 }) + (k.tier === 'l' ? line(`M9 ${y - 4}v6M14 ${y - 4}v6M19 ${y - 4}v6M101 ${y - 4}v6M106 ${y - 4}v6M111 ${y - 4}v6`, 'iron-light', 2) : '') +
        `<circle cx="60" cy="${y}" r="38" fill="${c('iron')}"/>${tread}` + solid(ell(60, y, 30), 'blue') + (k.tier === 'l' ? line(`M35 ${y - 7}A26 26 0 0 1 47 ${y - 23}`, 'eye', 3, 'opacity=".55"') : '') + layer([[39, y - 31, 42, 7]], k) + rot(a, 60, y, face(60, y - 5, k, 'blue-shade', { r: 9, g: 23, mw: 17 })) + web(27, y - 11, .75, k, -90);
    } },
    band: { name: 'Resistance band', line: 'The tube is the mouth. Annoyed, it ties itself in a knot.', draw(k) {
      // y of the handles, how far the handles turn, how far the tube bows (minus is up)
      const [y, turn, bow] = { hurt: [88, 118, -40], nostalgic: [78, 104, -22], annoyed: [40, 34, 40], over: [50, 46, 24], hopeful: [40, 30, 40], happy: [32, 18, 52] }[k.mood], r = k.tier === 's' ? 12 : 11, kk = { ...k, lid: 'pink-shade' };
      const T = turn * Math.PI / 180, tx = f1(28 + 17 * Math.sin(T)), ty = f1(y + 17 * Math.cos(T)), m = ty + bow;
      const d = k.mood === 'annoyed' ? `M${tx} ${ty}C46 112 86 112 79 86C73 66 47 66 41 86C34 112 74 112 ${120 - tx} ${ty}` : `M${tx} ${ty}C${f1(tx + 7)} ${f1(ty + bow * (bow > 0 ? .8 : .75))} 44 ${f1(m)} 60 ${f1(m)}S${f1(113 - tx)} ${f1(ty + bow * (bow > 0 ? .8 : .75))} ${120 - tx} ${ty}`;
      const grip = (x, s) => rot(-s * turn, x, y, `<path d="M${x - 15} ${y - 14}Q${x - 17} ${y + 11} ${x} ${y + 17}Q${x + 17} ${y + 11} ${x + 15} ${y - 14}Z" fill="${c('pink')}" stroke="${c('pink-shade')}" stroke-width="4.5" stroke-linejoin="round"/>` + solid(rr(x - 21, y - 20, 42, 11, 5.5), 'iron', { dx: 0, dy: 3 }));
      return line(d, 'pink-shade', 9) + line(d, 'pink', 6, 'transform="translate(-.8 -1)"') + grip(28, 1) + grip(92, -1) + layer(bow > 20 ? [[8, y - 19, 34], [78, y - 19, 34]] : [[44, m - 4, 32, 1]], k) + eye(29, y, r, -1, kk) + eye(91, y, r, 1, kk) + web(48, m + 5, .8, k, 20);
    } },
    straps: { name: 'Suspension straps', line: 'An eye in each handle. Hangs level only when it likes you.', draw(k) {
      const d = k.p < 0 ? k.p * -12 : 0, r = k.tier === 's' ? 11.5 : 10.5, kk = { ...k, lid: 'yellow-shade' };
      const side = (s, y) => { const x = 60 + s * 29; return line(`M60 30L${x} ${y - 24}`, 'iron', 9) + line(`M60 30L${x} ${y - 24}`, 'yellow', 4.5) + line(`M${x} ${y - 24}L${x - 17} ${y + 15}H${x + 17}Z`, 'yellow-shade', 6) + line(`M${x} ${y - 24}L${x - 17} ${y + 14}H${x + 17}Z`, 'yellow', 3.6) + solid(rr(x - 20, y + 9, 40, 13, 6), 'iron', { dx: 0, dy: 4 }) + eye(x, y - 1, r, s, kk); };
      return tube('M42 9H78', 9, 'steel') + line('M60 11V30', 'iron', 13) + line('M60 11V30', 'yellow', 7) + side(-1, 80 - d * .4) + side(1, 80 + d) + solid(rr(50, 24, 20, 13, 5), 'iron', { dx: 0, dy: 4 }) + layer([[44, 5, 32], [44, f1(66 - d * .4) - 30, 0.1]].slice(0, 1), k) + web(60, 36, .9, k, 50);
    } },
    pullup: { name: 'Pull-up bar', line: 'The grips are the mouth. Ends down, ends up.', draw(k) {
      const e = { hurt: 17, nostalgic: 9, annoyed: 3, over: 0, hopeful: -8, happy: -15 }[k.mood], y = 84;
      return rot(k.lean * .6, 60, 14, tube('M36 40V84M84 40V84', 8) + solid(rr(20, 14, 80, 46, 12), 'red', { dx: 6, dy: 6 }) + [[28, 22], [92, 22], [28, 52], [92, 52]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="2.6" fill="${c('red-shade')}"/>`).join('') + (k.tier === 'l' ? line('M40 20H56', 'eye', 3, 'opacity=".55"') : '') + layer([[30, 14, 60]], k) + face(60, 37, k, 'red-shade', { r: 11, g: 30, nomouth: 1, sy: 0 }) +
        tube(`M10 ${y + e}L28 ${y}H92L110 ${y + e}`, 9.5, 'steel') + line(`M10 ${y + e}L20 ${f1(y + e * .45)}M110 ${y + e}L100 ${f1(y + e * .45)}`, 'iron', 11) + web(40, 60, .8, k));
    } },
    bench: { name: 'Bench', line: 'A pad on two legs. It has been waiting.', draw(k) {
      const s = k.p < 0 ? -k.p * 7 : 0, top = `M22 ${40}Q60 ${40 + s * 1.6} 98 40A17 17 0 0 1 98 76Q60 ${76 + s * 1.6} 22 76A17 17 0 0 1 22 40Z`;
      return rot(k.lean * .5, 60, 107, tube('M32 74V104M88 74V104', 9) + tube('M20 106H44M76 106H100', 8) + solid(top, 'blue', { dx: 3, dy: 8 }) + (k.tier === 'l' ? line(`M14 63Q18 69 26 69.500Q60 ${69.5 + s * 1.6} 94 69.5`, 'blue-shade', 1.8, 'stroke-dasharray="4 5"') + line('M14 54Q15 46 24 46', 'eye', 3.3, 'opacity=".6"') : '') + layer([[22, 40, 76, -s * .8]], k) + face(60, 54 + s * .7, k, 'blue-shade', { r: 9, g: 27, my: 6, mw: 17 }) + web(36, 78, 1, k));
    } },
    mat: { name: 'Mat', line: 'For bodyweight moves. Rolls itself up when it is upset.', draw(k) {
      const t = (k.p + 1) / 2, y = 34 + (1 - t) * 22, R = 22 + (1 - t) * 3, yb = y + R * 2, end = 107;
      const sheet = t > .12 ? `<path d="M15 ${f1(yb - 12)}H93L${f1(93 + 14 * t)} ${end}H${f1(15 - 9 * t)}Z" fill="${c('teal-shade')}"/><path d="M15 ${f1(yb - 12)}H93L${f1(93 + 14 * t)} ${end - 4}H${f1(15 - 9 * t)}Z" fill="${c('teal')}"/><path d="M15 ${f1(yb - 12)}H93L94 ${f1(yb + 4)}H14Z" fill="${c('teal-shade')}" opacity=".55"/>` : '';
      const cx = 97, cy = y + R;
      return sheet + solid(`M20 ${f1(y)}H97V${f1(yb)}H20A${f1(R * .5)} ${f1(R)} 0 0 1 20 ${f1(y)}Z`, 'teal', { dx: 0, dy: 8 }) + `<path d="${ell(cx, cy, f1(R * .55), f1(R))}" fill="${c('teal-shade')}"/>` + line(`M${cx} ${f1(cy)}c3 -5 7 0 4 6s-9 4 -9 -5s5 -14 10 -11`, 'teal', 2.8) +
        (k.p < -.7 ? `<path d="M27 ${f1(y)}h7v${f1(R * 2)}h-7q-4 ${f1(-R)} 0 ${f1(-2 * R)}z" fill="${c('iron')}"/>` : '') + (k.tier === 'l' ? line(`M42 ${f1(y + 6)}H70`, 'eye', 3, 'opacity=".5"') : '') + layer([[36, y, 54]], k) + face(61, f1(y + R - 4), k, 'teal-shade', { r: 9.5, g: 25, my: 7, mw: 16 }) + web(16, f1(yb - 4), .8, k, 0);
    } },
    treadmill: { name: 'Treadmill', line: 'The screen is the face. The deck drops flat when it gives up.', draw(k) {
      const u = (1 - k.p) * 5;
      return tube('M84 94L76 40', 9) + tube(`M66 58L46 ${54}`, 7) + `<path d="M4 ${f1(104 - u)}L96 94V106H8Q2 106 4 ${f1(104 - u)}Z" fill="${c('iron-shade')}"/><path d="M4 ${f1(103 - u)}Q5 ${f1(95 - u)} 12 ${f1(95 - u)}L92 86Q100 86 100 94L98 97Z" fill="${c('iron')}"/>` + line(`M16 ${f1(98.5 - u)}L88 90.5`, 'steel', 3) + (k.tier === 's' ? '' : `<circle cx="16" cy="107" r="4" fill="${c('steel-shade')}"/><circle cx="90" cy="107" r="4" fill="${c('steel-shade')}"/>`) +
        rot(k.lean * .6 + (k.p < 0 ? k.p * 6 : 0), 76, 50, solid(rr(36, 8, 76, 52, 14), 'green', { dx: 6, dy: 6 }) + (k.tier === 'l' ? line('M43 27V25Q43 15 53 15', 'eye', 3.3, 'opacity=".6"') : '') + layer([[47, 8, 54]], k) + face(73, 28, k, 'green-shade', { r: 10, g: 28, my: 8 })) + web(72, 62, .9, k, 0);
    } },
    bike: { name: 'Bike', line: 'The flywheel is the face. The handlebars droop.', draw(k) {
      const h = k.p < 0 ? -k.p * 9 : 0;
      return tube('M14 107H50M74 107H112', 8) + tube('M38 104L46 62L82 72M46 62L40 36M82 70L88 28', 8) + solid('M22 30Q22 24 30 24H50Q58 25 56 31Q50 36 40 36Q24 38 22 30Z', 'iron', { dx: 1, dy: 4 }) + layer([[26, 24, 26]], k) + tube(`M88 28L94 ${f1(20 + h)}Q104 ${f1(14 + h * 2)} 112 ${f1(20 + h * 2.2)}`, 8) +
        `<circle cx="74" cy="76" r="34" fill="${c('iron')}"/>` + solid(ell(74, 76, 28), 'red') + (k.tier === 'l' ? line('M51 69A24 24 0 0 1 62 55', 'eye', 3.2, 'opacity=".55"') : '') + face(74, 72, k, 'red-shade', { r: 8.5, g: 22, mw: 16 }) + line('M38 88L28 98', 'steel', 6) + solid(rr(16, 95, 19, 8, 3), 'iron', { dx: 0, dy: 3 }) + web(47, 67, .8, k, 10);
    } },
    rower: { name: 'Rower', line: 'The fan is the face. The seat slides away from you.', draw(k) {
      const sx = 72 + 22 * (1 - (k.p + 1) / 2);
      return tube('M56 92L116 88', 8) + tube('M108 90V106M100 107H116M14 107H62M38 104V90', 7) + solid(rr(sx, 72, 24, 12, 6), 'iron', { dx: 0, dy: 4 }) + layer([[sx + 3, 72, 18]], k) + line(`M64 52L${f1(84 + 8 * k.p)} ${f1(52 + (k.p < 0 ? -k.p * 8 : 0))}`, 'steel-shade', 2.6) + tube(`M${f1(86 + 8 * k.p)} ${f1(42 + (k.p < 0 ? -k.p * 8 : 0))}V${f1(62 + (k.p < 0 ? -k.p * 8 : 0))}`, 7) + 
        `<circle cx="42" cy="58" r="40" fill="${c('iron')}"/>` + solid(ell(42, 58, 33), 'orange', { in: k.tier === 'l' ? [0, 30, 60, 90, 120, 150].map(a => `<path d="M42 27V89" transform="rotate(${a} 42 58)" stroke="${c('orange-shade')}" stroke-width="1.6" opacity=".35"/>`).join('') : '' }) + layer([[20, 27, 44, 9]], k) + face(42, 53, k, 'orange-shade', { r: 9.5, g: 24 }) + web(76, 91, .8, k, 20);
    } },
    box: { name: 'Lost property', line: 'For anything we cannot name. It still has feelings.', draw(k) {
      const u = 12 * k.p;
      return solid(`M20 46L4 ${f1(40 - u)}L12 ${f1(28 - u)}L30 38Z`, 'kraft', { dx: 0, dy: 4 }) + solid(`M100 46L116 ${f1(40 - u)}L108 ${f1(28 - u)}L90 38Z`, 'kraft', { dx: 0, dy: 4 }) + `<path d="M20 46L30 34H90L100 46Z" fill="${c('iron-shade')}"/>` +
        line('M44 44V24', 'red', 9) + line('M44 28V25', 'eye', 9) + solid(ell(74, 36, 13), 'green', { dx: 3, dy: 3 }) + solid(rr(18, 45, 84, 62, 5), 'kraft', { dx: 6, dy: 6 }) + (k.tier === 's' ? '' : `<path d="M53 45h14v11l-3.5-2.5-3.5 2.5-3.5-2.5-3.5 2.500z" fill="${c('kraft-shade')}" opacity=".7"/>`) + (k.tier === 'l' ? line('M25 58V52H34', 'eye', 3, 'opacity=".55"') : '') + layer([[22, 45, 76]], k) + face(59, 73, k, 'kraft-shade', { r: 10, g: 28 }) + web(100, 47, .8, k, 90);
    } },
    bag: { name: 'Gym bag', line: 'The set-up. Your friend packed it, the equipment peeks out.', draw(k) {
      const crew = (k.crew || []).slice(0, 2).map((id, i) => `<g transform="translate(${i ? 54 : 8} ${i ? 3 : 0}) scale(.52)">${CAST[id].draw({ ...k, kg: k.crewKg?.[i], dust: 0, tier: k.tier === 'l' ? 'm' : 's', crew: 0 })}</g>`).join('');
      const y = crew ? 50 : 38, h = 107 - y;
      return crew + (crew ? '' : tube(`M36 ${y + 14}C36 ${10 - k.p * 3} 84 ${10 - k.p * 3} 84 ${y + 14}`, 7)) + solid(rr(8, y, 104, h, 24), 'orange', { dx: 6, dy: 7 }) + `<path d="M30 ${y + 1}V106M90 ${y + 1}V106" stroke="${c('iron')}" stroke-width="7"/>` + line(`M37 ${y + 6}H83`, 'iron-shade', 5) + (k.tier === 's' ? '' : line(`M39 ${y + 6}H81`, 'steel-light', 2, 'stroke-dasharray="1 4"')) + (k.tier === 'l' ? line(`M15 ${y + 24}Q15 ${y + 10} 23 ${y + 7}`, 'eye', 3, 'opacity=".6"') : '') + layer(crew ? [] : [[24, y, 72]], k) + face(60, y + 27, k, 'orange-shade', { r: 9.5, g: 27, my: 7 }) + web(8, 62, .7, k, 0);
    } }
  };
  const ORDER = Object.keys(CAST);

  /* ---------- muscles ---------- */
  // The muscle is the character, the mannequin limb is its stage. It only makes the movement that muscle makes.
  // Each joint is drawn relaxed. o: pivot, r: degrees, x y: travel, sx sy: swell, all at full contraction.
  const JOINTS = {
    'biceps-arm': { o: [76, 88], r: -46 }, 'biceps-belly': { o: [42, 88], sx: .05, sy: .2 },
    'triceps-arm': { o: [48, 34], r: 39 }, 'triceps-belly': { o: [86, 36], sx: .04, sy: .16 },
    'shoulders-arm': { o: [74, 52], r: -50 }, 'shoulders-belly': { o: [64, 66], sx: .04, sy: .12 },
    'chest-left': { o: [40, 82], y: -5, sy: .1 }, 'chest-right': { o: [80, 82], y: -5, sy: .1 },
    'abdominals-top': { o: [60, 30], y: 9 }, 'abdominals-mid': { o: [60, 56], y: 4.5 },
    'lats-body': { o: [60, 60], y: -13 }, 'lats-belly': { o: [60, 100], sx: .09 },
    'upper_back-body': { o: [60, 60], y: -9 }, 'upper_back-belly': { o: [60, 60], sx: -.08, sy: .04 },
    'lower_back-body': { o: [38, 74], r: -32 },
    'glutes-left': { o: [56, 64], x: 2.5, y: -6, sy: .06 }, 'glutes-right': { o: [64, 64], x: -2.5, y: -6, sy: .06 },
    'quadriceps-shin': { o: [68, 54], r: -42 }, 'quadriceps-belly': { o: [38, 56], sx: .04, sy: .16 },
    'hamstrings-shin': { o: [42, 60], r: -62 }, 'hamstrings-belly': { o: [48, 34], sx: .16, sy: .03 },
    'calves-leg': { o: [44, 50], y: -12 }, 'calves-foot': { o: [14, 95], r: -20 }, 'calves-belly': { o: [48, 46], sx: .14, sy: -.02 }
  };
  // how contracted each mood rests, from 0 (let go) to 1 (squeezing)
  const REST = { annoyed: .3, hurt: 0, nostalgic: .2, hopeful: .55, happy: 1, over: .1 };
  function joint(name, k, inner) {
    // the pivot is transform-origin, here and in the stylesheet, so never add it to the transform as well
    const j = JOINTS[name], q = REST[k.mood], [x, y] = j.o, sc = j.sx || j.sy ? `scale(${f3(1 + (j.sx || 0) * q)} ${f3(1 + (j.sy || 0) * q)})` : '';
    return `<g class="mj mj-${name}" transform-origin="${x} ${y}" transform="translate(${f3((j.x || 0) * q)} ${f3((j.y || 0) * q)}) rotate(${f3((j.r || 0) * q)}) ${sc}">${inner}</g>`;
  }
  const f3 = n => +n.toFixed(3);
  const limb = (d, w) => tube(d, w, 'limb');
  const knob = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c('limb-shade')}"/>`;
  const fist = (x, y, k, r = 13) => solid(rr(x - r, y - r, r * 2, r * 2, r * .75), 'limb', { dx: 3, dy: 4 }) + (k.tier === 's' ? '' : line(`M${x - r * .45} ${y - r * .25}v${r * .6}M${x} ${y - r * .25}v${r * .6}M${x + r * .45} ${y - r * .25}v${r * .6}`, 'limb-shade', 2.2));
  // a trainer, heel at x, sole at y, toe pointing left (-1) or right (1)
  const shoe = (x, y, s) => { const X = v => f1(x + v * s); return `<path d="M${X(-9)} ${y - 20}H${X(12)}Q${X(16)} ${y - 13} ${X(28)} ${y - 11}Q${X(35)} ${y - 9} ${X(35)} ${y - 3}H${X(-10)}Z" fill="${c('iron')}"/><path d="M${X(-10)} ${y - 5}H${X(35)}Q${X(36)} ${y} ${X(31)} ${y}H${X(-7)}Q${X(-11)} ${y} ${X(-10)} ${y - 5}Z" fill="${c('steel-light')}"/>`; };
  const meat = (d, k, fibres, o = {}) => solid(d, 'muscle', { dx: 5, dy: 5, ...o, in: k.tier === 's' ? '' : line(fibres, 'muscle-shade', k.tier === 'm' ? 2 : 1.6, 'opacity=".5"') });
  const shine = (d, k) => k.tier === 'l' ? line(d, 'eye', 3.2, 'opacity=".55"') : '';
  const F = (x, y, k, o) => face(x, y, k, 'muscle-shade', o);
  const E = (x, y, s, k, r = 9.5) => eye(x, y, k.tier === 's' ? r * 1.25 : k.tier === 'm' ? r * 1.1 : r, s, { ...k, lid: 'muscle-shade' });
  // a name sticker for a muscle that was never trained: you have not met yet
  const sticker = k => k.tier === 's' ? '' : `<g class="av-hello" transform="translate(97 101) rotate(-7)"><path d="${rr(-23, -15, 46, 30, 5)}" fill="${c('eye')}"/><path d="${rr(-21, -13, 42, 26, 4)}" fill="${c('blue-shade')}"/><path d="${rr(-18.5, -3, 37, 13.5, 2)}" fill="${c('eye')}"/>${k.tier === 'l' ? `<text x="0" y="-5" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="7.5" font-weight="800" fill="${c('eye')}">HELLO</text>` : line('M-9 -8H9', 'eye', 3)}${line('M-12 4.5Q-8 -1 -5 4T2 4T9 3L13 4', 'ink', 2)}</g>`;
  const MUSCLES = {
    chest: { name: 'Chest', line: 'One eye on each side. Bounces when it is happy.', draw(k) {
      return limb('M60 34V22', 20) + solid(ell(60, 13, 12.5, 12.5), 'limb', { dx: 3, dy: 3 }) + limb('M14 50V96', 19) + limb('M106 50V96', 19) + solid('M10 50Q10 30 36 29H84Q110 30 110 50L100 62L94 112H26L20 62Z', 'limb', { dx: 5, dy: 3 }) +
        joint('chest-left', k, meat('M58.5 42H38C24 42 20 52 21 64C23 80 44 86 58.5 77Z', k, 'M28 48Q44 52 58 60M24 60Q42 62 58 68M28 72Q44 72 58 74') + layer([[28, 42, 28]], k) + shine('M27 58Q27 48 37 47.5', k) + E(41, 60, -1, k)) +
        joint('chest-right', k, meat('M61.5 42H82C96 42 100 52 99 64C97 80 76 86 61.5 77Z', k, 'M92 48Q76 52 62 60M96 60Q78 62 62 68M92 72Q76 72 62 74') + layer([[64, 42, 28]], k) + E(79, 60, 1, k)) + mouth(60, 95, 20, k) + web(100, 63, .8, k, 80);
    } },
    lats: { name: 'Lats', line: 'Hangs from a bar. Pulls itself up when you call.', draw(k) {
      return limb('M20 14L30 60M100 14L90 60', 17) + tube('M5 11H115', 7, 'steel') + fist(20, 12, k, 9) + fist(100, 12, k, 9) +
        joint('lats-body', k, `<g transform="translate(0 7)">${solid(ell(60, 28, 13, 14), 'limb', { dx: 3, dy: 3 })}${solid('M26 50Q34 42 50 42H70Q86 42 94 50L84 84L80 116H40L36 84Z', 'limb', { dx: 5, dy: 2 })}${joint('lats-belly', k, meat('M22 50C36 46 50 50 60 56C70 50 84 46 98 50C102 72 86 92 67 103Q60 107 53 103C34 92 18 72 22 50Z', k, 'M28 62Q44 78 56 100M34 54Q50 70 60 92M92 62Q76 78 64 100M86 54Q70 70 60 92') + layer([[28, 50, 24], [68, 50, 24]], k) + shine('M28 66Q26 60 28 55.5', k))}${F(60, 69, k, { r: 9.5, g: 27 })}</g>`) + web(27, 17, .8, k, 0);
    } },
    upper_back: { name: 'Upper back', line: 'The kite between your shoulders. Shrugs a lot.', draw(k) {
      return solid(ell(60, 19, 14, 15), 'limb', { dx: 4, dy: 3 }) + solid('M22 56H98L88 112H32Z', 'limb', { dx: 5, dy: 2 }) +
        joint('upper_back-body', k, `<g transform="translate(0 5)">${limb('M17 56L10 92', 18) + limb('M103 56L110 92', 18)}${solid('M8 60Q8 42 34 40H86Q112 42 112 60L98 76H22Z', 'limb', { dx: 4, dy: 4 })}${joint('upper_back-belly', k, meat('M51 27H69C71 39 88 40 102 47C98 66 74 72 65 100Q60 108 55 100C46 72 22 66 18 47C32 40 49 39 51 27Z', k, 'M26 50Q44 56 57 74M34 46Q50 50 60 64M94 50Q76 56 63 74M86 46Q70 50 60 64M60 78V102') + layer([[22, 45, 28, -1], [70, 45, 28, -1]], k) + shine('M27 48Q35 43.5 43 42', k))}${F(60, 53, k, { r: 9.5, g: 27 })}</g>`) + web(96, 82, .8, k, 90);
    } },
    shoulders: { name: 'Shoulders', line: 'Lifts its arm like it knows the answer.', draw(k) {
      return limb('M17 44V26', 19) + solid(ell(17, 15, 12.5, 13.5), 'limb', { dx: 3, dy: 3 }) + solid('M0 50Q2 38 20 37H58V84L54 112H4L0 84Z', 'limb', { dx: 4, dy: 2 }) +
        joint('shoulders-arm', k, limb('M74 56L77 84', 20) + fist(78, 90, k, 11)) + joint('shoulders-belly', k, meat('M32 64C30 36 46 22 66 22C88 22 100 42 97 72C96 82 86 84 78 78C64 68 46 78 32 64Z', k, 'M44 32Q42 50 50 68M62 25Q60 48 68 70M80 29Q80 52 86 76') + layer([[44, 28, 42, 7]], k) + shine('M39 50Q40 36 52 30', k)) + F(64, 47, k, { r: 9.5, g: 25, mw: 17, my: 7 }) + web(58, 78, .9, k, 90);
    } },
    biceps: { name: 'Biceps', line: 'Curls to get your attention. It always worked before.', draw(k) {
      return `<g transform="translate(2 6)">` + joint('biceps-arm', k, rot(32, 76, 88, limb('M76 88V44', 21) + fist(76, 36, k, 13))) + limb('M12 90H76', 25) + knob(76, 88) + joint('biceps-belly', k, meat('M8 86C8 52 26 42 42 42C60 42 72 58 74 86Q42 92 8 86Z', k, 'M16 80Q20 56 36 46M28 84Q32 60 44 46M42 85Q46 64 52 48M56 84Q58 70 60 56') + layer([[22, 46, 40, 5]], k) + shine('M17 68Q20 53 32 49', k)) + F(41, 63, k, { r: 9.5, g: 25, mw: 17 }) + web(64, 92, .8, k, 20) + '</g>';
    } },
    triceps: { name: 'Triceps', line: 'Lives behind the arm. Pushes back.', draw(k) {
      return `<g transform="translate(0 6)">` + joint('triceps-arm', k, limb('M48 34V76', 20) + fist(48, 84, k, 12)) + joint('triceps-belly', k, meat('M58 38C58 74 74 88 90 88C106 88 117 70 116 38Q88 30 58 38Z', k, 'M66 42Q68 64 82 82M78 42Q80 64 90 84M92 42Q94 64 98 84M106 42Q108 60 106 76')) + limb('M48 32H108', 24) + knob(48, 33) + layer([[62, 20, 48]], k) + F(87, 57, k, { r: 9.5, g: 25, mw: 17, my: 7 }) + web(57, 44, .8, k, 10) + '</g>';
    } },
    abdominals: { name: 'Abs', line: 'Six little cushions that fold when they crunch.', draw(k) {
      const row = (y, h, x = 0) => [[33 + x, 'M'], [61, 'N']].map(([X]) => meat(rr(X, y, 26 - x, h, 8), k, '', { dx: 3, dy: 4 })).join('');
      return solid('M14 4H106Q94 34 95 58Q97 84 102 112H18Q23 84 25 58Q26 34 14 4Z', 'limb', { dx: 6, dy: 0 }) + row(66, 22, 1) + joint('abdominals-mid', k, row(41, 24)) + joint('abdominals-top', k, row(9, 31) + layer([[35, 9, 22], [63, 9, 22]], k) + shine('M37 21Q37 14 44 14', k) + E(46, 25, -1, k) + E(74, 25, 1, k)) + joint('abdominals-mid', k, mouth(60, 52, 20, k)) +
        `<path d="M20 97Q60 104 100 97L102 113H18Z" fill="${c('iron')}"/>` + line('M21 99Q60 106 99 99', 'steel', 3) + web(98, 40, .8, k, 90);
    } },
    lower_back: { name: 'Lower back', line: 'Bows down, stands up, says nothing about the bags you carried.', draw(k) {
      const ry = 74;
      return limb(`M38 ${ry - 9}L47 86L36 100`, 23) + shoe(35, 110, 1) + '<g transform="translate(0 -9)">' + joint('lower_back-body', k, rot(-22, 38, ry, solid(ell(103, 68, 12, 12.5), 'limb', { dx: 3, dy: 3 }) + solid(rr(24, 54, 70, 36, 17), 'limb', { dx: 0, dy: 7 }) + meat('M22 72C20 48 34 38 52 38C70 38 80 50 80 66C78 80 66 82 50 82C34 84 24 84 22 72Z', k, 'M28 62Q50 50 76 58M26 72Q50 62 78 70M32 79Q52 74 70 78') + layer([[32, 43, 38, 4]], k) + shine('M28 60Q31 47 43 44', k) + rot(38, 51, 58, F(51, 55, k, { r: 9.5, g: 24, mw: 16, my: 7 })))) + '</g>' + web(58, 84, .9, k, 20);
    } },
    glutes: { name: 'Glutes', line: 'Two halves that agree on everything, except you leaving.', draw(k) {
      return limb('M37 84V118M83 84V118', 28) + solid('M32 2H88Q86 20 100 50H20Q34 20 32 2Z', 'limb', { dx: 5, dy: 0 }) + solid('M25 32Q60 40 95 32L110 66L104 104Q84 109 64 104L60 90L56 104Q36 109 16 104L10 66Z', 'iron', { dx: 4, dy: 3 }) + line('M26 34Q60 42 94 34', 'steel', 3) +
        joint('glutes-left', k, meat('M59.5 40C44 26 12 34 12 66C12 90 40 100 59.5 84Z', k, 'M20 54Q38 50 57 70M17 68Q34 66 54 82M34 40Q48 44 58 56') + layer([[20, 41, 34, 4]], k) + shine('M19 62Q21 48 33 43', k) + E(38, 62, -1, k, 10.5)) + joint('glutes-right', k, meat('M60.5 40C76 26 108 34 108 66C108 90 80 100 60.5 84Z', k, 'M100 54Q82 50 63 70M103 68Q86 66 66 82M86 40Q72 44 62 56') + layer([[66, 41, 34, 4]], k) + E(82, 62, 1, k, 10.5)) + web(52, 94, .8, k, 45);
    } },
    quadriceps: { name: 'Quads', line: 'Kicks out from the seat. Remembers every stair.', draw(k) {
      return tube('M22 76V106M8 107H40', 8) + solid(rr(-4, 68, 58, 13, 6), 'iron', { dx: 0, dy: 4 }) + joint('quadriceps-shin', k, limb('M68 56V88', 21) + shoe(66, 107, 1)) + limb('M8 57H68', 27) + knob(68, 55, 5.5) + joint('quadriceps-belly', k, meat('M2 54C0 24 18 12 36 12C56 12 74 28 74 52Q40 60 2 54Z', k, 'M8 46Q14 26 30 16M22 52Q28 28 40 16M38 54Q46 32 50 18M54 53Q60 38 62 28') + layer([[16, 16, 42, 5]], k) + shine('M9 38Q12 24 25 19', k)) + F(37, 34, k, { r: 9.5, g: 25, mw: 17 }) + web(52, 66, .8, k, 0);
    } },
    hamstrings: { name: 'Hamstrings', line: 'Behind the thigh. Kicks its own heel up.', draw(k) {
      return joint('hamstrings-shin', k, rot(-20, 42, 60, limb('M42 60V90', 20) + shoe(45, 107, -1))) + limb('M42 14V60', 27) + `<path d="M26 0H58Q74 2 78 14L60 22H25Z" fill="${c('iron')}"/>` + knob(41, 61, 5.5) + joint('hamstrings-belly', k, meat('M46 14C82 10 101 24 100 40C98 56 72 66 48 62Q40 38 46 14Z', k, 'M52 20Q80 20 94 34M50 32Q74 32 90 44M50 44Q68 46 80 54M50 54Q60 56 68 59') + layer([[56, 15, 34, 1]], k)) + F(71, 34, k, { r: 9.5, g: 25, mw: 16, my: 7 }) + web(33, 66, .8, k, 90);
    } },
    calves: { name: 'Calves', line: 'Stands on tiptoe to see if you are coming.', draw(k) {
      return solid(rr(2, 96, 62, 13, 4), 'green', { dx: 3, dy: 4 }) + joint('calves-foot', k, shoe(48, 96, -1)) + joint('calves-leg', k, limb('M20 10L44 16V78', 21) + knob(42, 17, 5.5) + joint('calves-belly', k, meat('M46 16C82 14 101 28 99 44C96 62 68 66 54 82Q46 84 46 76Q42 44 46 16Z', k, 'M52 22Q80 22 94 38M50 34Q74 34 88 50M50 46Q66 48 74 58M50 60Q58 60 62 66') + layer([[56, 17, 32, 1]], k)) + F(71, 38, k, { r: 9.5, g: 25, mw: 16, my: 7 })) + web(56, 74, .9, k, 0);
    } }
  };
  for (const id in MUSCLES) CAST['muscle-' + id] = Object.assign(MUSCLES[id], { muscle: true });

  /* ---------- casting: which character plays an exercise ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[‐-―]/g, '-').replace(/[^a-z0-9()+ -]/g, '').replace(/-/g, ' ');
  // 1. names that are a piece of equipment, whatever the category says
  const NAMES = [
    [/\bab (wheel|roller)|wheel rollout|\bab roll ?out/, 'abwheel'],
    [/leg press|hack squat|calf press|pendulum squat/, 'legpress'],
    [/treadmill|\brunning\b|\bwalking\b(?!.*lunge)|\bjog|elliptical|stair ?(master|climber|machine)|incline walk|\bhiking\b/, 'treadmill'],
    [/\bcycling\b|\bbike\b|\bspinning\b|air ?bike/, 'bike'],
    [/rowing machine|\brower\b|\browing\b|\berg\b/, 'rower'],
    [/\btrx\b|suspension|gymnastic ring|\bring (row|dip|push)/, 'straps'],
    [/pull ?ups?\b|chin ?ups?\b|muscle ?ups?\b|(?<!bench )\bdips?\b|hanging|toes to bar|dead hang/, 'pullup'],
    [/kettlebell|\bkb\b|turkish get/, 'kettlebell'],
    [/\(cable\)|\bcable\b|pull ?down|push ?down|face pull|\brope\b.*(tricep|curl|crunch|extension)|tricep.*\brope\b/, 'cable'],
    [/\(band\)|\bband(ed)?\b/, 'band'],
    [/smith/, 'barbell'], [/\bdumbbells?\b|\bdb\b/, 'dumbbell'], [/\bbarbell\b|\bez bar\b|trap bar|landmine|t bar/, 'barbell'],
    [/\(plate\)|\bplate\b|svend/, 'plate'], [/\(machine\)|\bmachine\b|pec deck/, 'machine']
  ];
  // 2. Hevy's equipment category
  const CATEGORY = { barbell: 'barbell', dumbbell: 'dumbbell', kettlebell: 'kettlebell', machine: 'machine', plate: 'plate', resistance_band: 'band', suspension: 'straps' };
  function cast(x) {
    if (typeof x === 'string') x = { title: x };
    const t = norm(x.title), eq = x.equipment || x.equipment_category, mg = x.primary_muscle_group || x.muscle_group;
    for (const [re, id] of NAMES) if (re.test(t)) {
      if (id === 'pullup' && eq === 'suspension') break;
      return { id, by: 'name' };
    }
    if (CATEGORY[eq]) return { id: CATEGORY[eq], by: 'equipment' };
    if (/split squat|step ?up|bench dip|bench\b|box jump/.test(t)) return { id: 'bench', by: 'name' };
    if (mg === 'cardio' && eq !== 'none' && eq !== 'other') return { id: 'treadmill', by: 'muscle' };
    if (eq === 'none') return { id: 'mat', by: 'equipment' };
    if (!eq && /push ?up|plank|burpee|crunch|sit ?up|squat|lunge|stretch|yoga|mountain climber|jumping jack/.test(t)) return { id: 'mat', by: 'name' };
    return { id: 'box', by: 'fallback' };
  }

  /* ---------- public ---------- */
  const tierFor = px => px < 40 ? 's' : px < 96 ? 'm' : 'l';
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  function svg(o = {}) {
    if (typeof o === 'string') o = { id: o };
    const id = CAST[o.id] ? o.id : CAST['muscle-' + o.muscle] ? 'muscle-' + o.muscle : o.title ? cast(o).id : 'box', mood = MOODS[o.mood] ? o.mood : 'hurt', size = o.size || 52, tier = o.tier || tierFor(size);
    const kg = Number.isFinite(o.kg) && o.kg > 0 ? o.kg : null;
    const k = { mood, tier, kg, p: MOODS[mood].p, lean: MOODS[mood].lean, dust: o.stranger ? 0 : dustLevel(o.weeks), crew: o.crew, crewKg: o.crewKg };
    const floor = tier === 'l' && !['straps', 'pullup', 'barbell'].includes(id) && !/^muscle-(?!lower|quad|calv)/.test(id) && o.floor !== false ? `<ellipse cx="60" cy="110" rx="50" ry="5" fill="${c('floor')}"/>` : '';
    const a11y = o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"';
    return `<svg class="av av-${tier}${CAST[id].muscle ? ` av-mu av-${mood}` : ''}${o.still ? '' : ' av-live'}" viewBox="0 0 120 120" width="${size}" height="${size}" ${a11y} focusable="false">${floor}${CAST[id].draw(k)}${o.stranger && CAST[id].muscle ? sticker(k) : ''}</svg>`;
  }
  // run the movement again, for example after a tap
  function play(el) { const e = el && (el.matches('.av') ? el : el.querySelector('.av')); if (!e) return; e.classList.remove('av-live'); e.getBoundingClientRect(); e.classList.add('av-live'); }
  root.ExAvatars = { svg, play, cast, load, bellColour, dustLevel, tierFor, moods: MOODS, characters: ORDER.map(id => ({ id, name: CAST[id].name, line: CAST[id].line })), muscles: Object.keys(MUSCLES).map(m => ({ id: 'muscle-' + m, muscle: m, name: MUSCLES[m].name, line: MUSCLES[m].line })), joints: JOINTS, rest: REST };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.ExAvatars;
