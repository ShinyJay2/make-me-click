// Why is king − man + woman close to queen? Because the man → woman step is (roughly) the same arrow everywhere.
const {register, figure, camera, spread, f2, seg, lab, op, lerp, poly, compact} = globalThis.FX;

// ---- Model: hand-made 3D word vectors (illustrative; real embeddings have hundreds of dimensions) ----
// Axes loosely mean: x royalty, y gender (woman +), z age (adult +).
const V = {
  man: [0.4, -1.0, 1.6], woman: [0.5, 1.0, 1.6], king: [2.6, -0.9, 2.0], queen: [2.7, 1.1, 1.9],
  boy: [0.3, -1.0, 0.4], girl: [0.45, 1.05, 0.5], prince: [2.4, -1.0, 0.7], princess: [2.45, 0.95, 0.55],
  uncle: [0.9, -0.95, 2.4], aunt: [1.0, 1.0, 2.35], apple: [-1.6, -0.7, 0.6], car: [-1.2, -1.2, 1.4]
};
const WORDS = Object.keys(V);
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k);
const dotp = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), nrm = a => Math.sqrt(dotp(a, a));
const cos = (a, b) => dotp(a, b) / (nrm(a) * nrm(b));
const GENDER = sub(V.woman, V.man);                                   // (0.1, 2.0, 0.0)
const RESULT = add(V.king, GENDER);                                   // king − man + woman = (2.7, 1.1, 2.0)
const INPUTS = ['king', 'man', 'woman'];
// Nearest words by cosine similarity, excluding the three inputs (the usual convention).
const RANKED = WORDS.filter(w => !INPUTS.includes(w)).map(w => [w, cos(RESULT, V[w])]).sort((a, b) => b[1] - a[1]);
const PAIRS = [['man', 'woman'], ['king', 'queen'], ['boy', 'girl'], ['prince', 'princess'], ['uncle', 'aunt']];
const DIRS = PAIRS.map(([a, b]) => sub(V[b], V[a]));
const AVG = mul(DIRS.reduce(add, [0, 0, 0]), 1 / DIRS.length);
const ANG = DIRS.map(d => Math.acos(Math.min(1, cos(d, AVG))) * 180 / Math.PI);
const CENTER = [0.5, 0, 1.2];                                         // the camera looks at this world point
const BASE = [1.7, -1.0, 1.4];                                        // where the arrows gather in the last step

if (!document.getElementById('mmc-emb3-style')) {
  const st = document.createElement('style');st.id = 'mmc-emb3-style';
  st.textContent = `.fx .e3-w{font:italic calc(14px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-text)}
.fx .e3-w.hi{fill:var(--mmc-accent)}
.fx .e3-pt{fill:var(--mmc-text)}.fx .e3-pt.hi{fill:var(--mmc-accent)}
.fx .e3-halo{fill:var(--mmc-text);opacity:.1}.fx .e3-halo.hi{fill:var(--mmc-accent);opacity:.22}
.fx .e3-drop{stroke:var(--mmc-muted);stroke-width:.7;stroke-dasharray:2 3;opacity:.7}
.fx .e3-foot{fill:var(--mmc-muted);opacity:.55}
.fx .e3-vec{stroke:var(--mmc-second);stroke-width:1.8;stroke-linecap:round}.fx .e3-head{fill:var(--mmc-second)}
.fx .e3-vec.a{stroke:var(--mmc-accent)}.fx .e3-head.a{fill:var(--mmc-accent)}
.fx .e3-res{fill:none;stroke:var(--mmc-accent);stroke-width:1.6}`;
  document.head.append(st);
}

function arrow(a, b, cls = '', extra = '') {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 3) return '';
  const ux = dx / L, uy = dy / L, h = Math.min(9, L * .4), w = 3.6, base = [b[0] - ux * h, b[1] - uy * h];
  return `<g${extra}>` + seg(a, base, `e3-vec ${cls}`) + poly([b, [base[0] - uy * w, base[1] + ux * w], [base[0] + uy * w, base[1] - ux * w]], `e3-head ${cls}`) + '</g>';
}
// Male words label to the left of their point, everything else to the right.
const LEFT = new Set(['man', 'boy', 'prince', 'uncle', 'apple']);

register('embed-space', host => {
  const C = compact(host), W = C ? 440 : 640, H = C ? 380 : 410, scale = C ? 70 : 84;
  const BX = [-2.2, 3.2], BY = [-1.6, 1.6];
  figure(host, {
    W, H,
    title: 'One arrow, everywhere in the space',
    desc: 'Hand-made 3D word vectors for illustration, with axes that loosely mean royalty, gender and age. Real embeddings are learned from text and have a few hundred dimensions, so no single axis has a clean meaning; the arithmetic works the same way. Nearest words are found by cosine similarity (the angle between vectors), leaving out the three input words. Drag the figure to turn it.',
    init: {az: -.95, el: .42, a1: 0, mv: 0, res: 0, pairs: 0, gather: 0},
    tau: {az: 1.4, el: 1.1, mv: .9, gather: .9, pairs: .6},
    // Lean in on the answer. The origin sits left of centre so the axis labels on the left edge stay in frame.
    pushAt: [W * .36, H * .5],
    rotate: [-1.6, 1.6, .05, 1.45],
    steps: [
      {caption: 'Each word is a point in a space with three directions.', to: {az: -.95, el: .42, a1: 0, mv: 0, res: 0, pairs: 0, gather: 0}, hold: 2.2},
      {caption: 'Turn it: words used alike sit near each other.', to: {az: -.4}, hold: 2.4},
      {caption: 'The arrow from man to woman is what changes between them.', to: {a1: 1}},
      {caption: 'king − man + woman: start at king, follow the same arrow.', to: {mv: 1}, hold: 3.6},
      {caption: `It lands beside queen. Nearest word by cosine: queen, ${f2(RANKED[0][1], 4)}.`, to: {res: 1}, hold: 4.4, push: true},
      {caption: 'Every gendered pair is separated by nearly the same arrow.', to: {pairs: 1, az: -.25}, hold: 3.6},
      {caption: 'Look down on them: same direction, same length.', to: {az: 0, el: 1.05}, hold: 3.8},
      {caption: `Move them to one start: they nearly coincide, all within ${Math.ceil(Math.max(...ANG))}°.`, to: {gather: 1}, hold: 4.6}
    ],
    equation: k => k < 3 ? '\\text{woman}-\\text{man}=\\htmlClass{fx-b}{(0.1,\\;2.0,\\;0.0)}'
      : k < 5 ? '\\text{king}\\htmlClass{fx-b}{\\;-\\;\\text{man}+\\text{woman}}\\approx\\htmlClass{fx-a}{\\text{queen}}'
      : C ? '\\text{woman}-\\text{man}\\approx\\text{queen}-\\text{king}' : '\\text{woman}-\\text{man}\\approx\\text{queen}-\\text{king}\\approx\\text{girl}-\\text{boy}\\approx\\cdots',
    readout: s => s.pairs > .5
      ? 'angle to average arrow\n' + PAIRS.map(([a, b], i) => `  ${(b + '−' + a).padEnd(16)}${f2(ANG[i], 1)}°`).join('\n')
      : `king − man + woman\n  = (${RESULT.map(v => f2(v, 1)).join(', ')})\nnearest by cosine\n` + RANKED.slice(0, 3).map(([w, c]) => `  ${w.padEnd(9)}${f2(c, 4)}`).join('\n'),
    render: (s, id) => {
      const cam = camera(s.az, s.el, scale, W * (C ? .5 : .47), H * .5);
      const P = p => cam(sub(p, CENTER));
      const out = [];
      // Floor grid at age = 0, fading at the edges.
      let g = '';
      for (let x = -2; x <= 3.01; x += .5) g += seg(P([x, BY[0], 0]), P([x, BY[1], 0]), 'fx-grid');
      for (let y = -1.5; y <= 1.51; y += .5) g += seg(P([BX[0], y, 0]), P([BX[1], y, 0]), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`);
      // Axes from the back-left corner of the floor, labelled with what they loosely mean.
      const o = P([BX[0], BY[0], 0]);
      const axes = [[[BX[1], BY[0], 0], 'royalty', Math.abs(Math.cos(s.az)) + Math.max(0, s.el - .9)],
        [[BX[0], BY[1], 0], 'gender', Math.abs(Math.sin(s.az)) + Math.max(0, s.el - .9)],
        [[BX[0], BY[0], 2.9], 'age', Math.cos(s.el) * 1.5]];
      for (const [p, t, vis] of axes) {const e = P(p), r = e[0] > W - 70;out.push(seg(o, e, 'fx-axis'), lab(e, t, 'fx-tick', r ? 0 : 6, r ? 16 : 4, op(Math.min(1, vis * 3 - .3)) + (r ? ' text-anchor="end"' : '')));}
      const hiWords = s.res > .5 && s.pairs < .5 ? ['king', 'queen'] : s.a1 > .5 && s.pairs < .5 ? ['man', 'woman'] : [];
      const pairWords = new Set(PAIRS.flat());
      const qs = P(V.queen), rs = P(RESULT), resRight = rs[0] >= qs[0];
      // Points far to near, with drop lines to the floor so height reads.
      const items = WORDS.map(w => ({w, p: P(V[w]), f: P([V[w][0], V[w][1], 0])})).sort((a, b) => b.p[2] - a.p[2]);
      const labelsOn = 1 - s.gather * .6;
      // Depth cues: farther points fade into fog and shrink a little; labels are spread so none overlap.
      const ds = items.map(i => i.p[2]), dmin = Math.min(...ds), span = (Math.max(...ds) - dmin) || 1;
      const labels = [];
      for (const {w, p, f} of items) {
        const hi = hiWords.includes(w) ? ' hi' : '', depth = (p[2] - dmin) / span, near = 1 - .5 * depth;
        const o2 = (s.pairs > .5 && !pairWords.has(w) ? .3 : 1) * (hi ? 1 : near), r = 3.5 - 1.1 * depth;
        let left = LEFT.has(w) && !(C && w === 'apple');
        if (w === 'queen') left = resRight;
        const dx = left ? -8 : 8, anchor = left ? 'end' : 'start';
        const dy = w === 'queen' && s.res > .5 && s.pairs < .5 ? 18 : -6;
        out.push(`<g${op(o2)}>` + seg(p, f, 'e3-drop') + `<circle class="e3-foot" cx="${f[0].toFixed(1)}" cy="${f[1].toFixed(1)}" r="1.3"/>` +
          `<circle class="e3-halo${hi}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(r * 2.2).toFixed(1)}"/><circle class="e3-pt${hi}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(2)}"/></g>`);
        labels.push({w, hi, o: o2 * labelsOn, p: [p[0] + dx, p[1] + dy], t: w, anchor, near});
      }
      const qr = P(RESULT);
      if (s.res > .01 && s.pairs < .95) {const toLeft = qr[0] > W / 2;labels.push({w: 'res', hi: ' hi', o: s.res * (1 - s.pairs), p: [qr[0] + (toLeft ? -10 : 10), qr[1] - 14], t: 'king − man + woman', anchor: toLeft ? 'end' : 'start', near: 5});}
      // Highlighted and nearer labels claim their place first.
      labels.sort((a, b) => (b.hi ? 2 : 0) + b.near - ((a.hi ? 2 : 0) + a.near));
      const fs = (C ? 14 : 14) * (parseFloat(getComputedStyle(host).getPropertyValue('--fx-ts')) || 1) * (W / Math.max(1, host.clientWidth || W));
      for (const l of spread(labels, {size: fs})) out.push(`<g${op(l.o)}>` + lab(l.p, l.t, `e3-w${l.hi}`, 0, 0, ` text-anchor="${l.anchor}"`) + '</g>');
      const solo = 1 - s.pairs;
      // The man → woman arrow, then the same arrow sliding to start at king.
      if (solo > .01) out.push(arrow(P(V.man), P(V.woman), '', op(s.a1 * solo)));
      if (s.mv > .001 && solo > .01) {
        const start = V.man.map((v, i) => lerp(v, V.king[i], s.mv));
        out.push(arrow(P(start), P(add(start, GENDER)), '', op(Math.min(1, s.mv * 4) * solo)));
      }
      // Where king − man + woman lands: a ring beside queen, labelled on the other side.
      if (s.res > .01 && solo > .05) {
        // Label below the ring, running toward the middle of the drawing so it never leaves the frame.
        const toLeft = rs[0] > W / 2;
        out.push(`<g${op(s.res * solo)}><circle class="e3-res" cx="${rs[0].toFixed(1)}" cy="${rs[1].toFixed(1)}" r="6.5"/></g>`);
      }
      // Every gendered pair's arrow, each from its male word, then gathered to one starting point.
      if (s.pairs > .01) {
        out.push(`<g${op(s.pairs)}>` + PAIRS.map(([a], i) => {
          const st = V[a].map((v, j) => lerp(v, BASE[j], s.gather));
          return arrow(P(st), P(add(st, DIRS[i])));
        }).join('') + '</g>');
        if (s.gather > .5) {
          const e = P(add(BASE, AVG));
          out.push(`<g${op((s.gather - .5) * 2)}>` + arrow(P(BASE), e, 'a') + lab(e, 'average', 'e3-w hi', 0, -12, ' text-anchor="middle"') + '</g>');
        }
      }
      return out.join('');
    }
  });
});
