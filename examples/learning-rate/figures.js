// Why does a learning rate that's too big make training blow up?
const {register, figure, camera, path3, batch, face, P, f2, pad, pline, poly, seg, lab, dot, op, slider, choice, compact} = globalThis.FX;

// Model. Gradient descent on f(x) = a x² / 2 has gradient a x, so one step is
//   x ← x − η a x = (1 − η a) x.
// Every step multiplies the distance to the minimum by r = 1 − ηa: it shrinks iff |r| < 1, i.e. 0 < η < 2/a.
const step = (x, eta, a) => x - eta * a * x;
const path = (x0, eta, a, n) => {const xs = [x0];for (let k = 0; k < n; k++) xs.push(step(xs[k], eta, a));return xs;};
const sign = v => (v < 0 ? '−' : '') + f2(Math.abs(v));
const big = v => Math.abs(v) > 99 ? (v < 0 ? '−' : '') + '>99' : sign(v);
const once = (id, css) => {if (!document.getElementById(id)) {const s = document.createElement('style');s.id = id;s.textContent = css;document.head.appendChild(s);}};
once('lr-style', `.fx .lr-step{fill:none;stroke:var(--mmc-accent);stroke-width:1.3;stroke-linecap:round}
.fx .lr-old{fill:var(--mmc-accent);opacity:.45}.fx .lr-min{fill:none;stroke:var(--mmc-muted);stroke-width:1}
.fx .lr-contour{fill:none;stroke:var(--mmc-muted);stroke-width:.8;opacity:.45}
.fx .lr-drop{stroke:var(--mmc-muted);stroke-width:.7;stroke-dasharray:2 3}
.fx .lr-mesh path{fill:var(--mmc-accent);stroke:var(--mmc-accent);stroke-width:.35}
.fx .lr-ring{fill:none;stroke:var(--mmc-accent);stroke-width:.6;stroke-opacity:.42}
.fx .lr-ring.lr-rim{stroke-width:1;stroke-opacity:.7}
.fx .lr-spoke{fill:none;stroke:var(--mmc-accent);stroke-width:.5;stroke-opacity:.22}
.fx .lr-path{fill:none;stroke:var(--mmc-accent);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.fx .lr-shadow{fill:none;stroke:var(--mmc-accent);stroke-width:1;stroke-opacity:.3;stroke-linecap:round}
.fx .lr-iter{fill:var(--mmc-accent)}
.fx .lr-floor{fill:none;stroke:var(--mmc-muted);stroke-width:.8;stroke-dasharray:1.5 3;opacity:.7}`);

// Draw the first `n` iterates (n may be fractional: the last jump is drawn partway).
function walk(n, P) {
  const out = [], full = Math.min(Math.floor(n), P.length - 1), frac = n - Math.floor(n);
  for (let k = 0; k < full; k++) out.push(seg(P[k], P[k + 1], 'lr-step'));
  if (full < P.length - 1 && frac > .01) {const a = P[full], b = P[full + 1];out.push(seg(a, [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac], 'lr-step'));}
  for (let k = 0; k < full; k++) out.push(`<circle class="lr-old" cx="${P[k][0].toFixed(1)}" cy="${P[k][1].toFixed(1)}" r="2.6"/>`);
  return {lines: out.join(''), head: P[full]};
}

// Figure 1: one dimension. The whole story is the factor 1 − ηa.
register('lr-1d', host => {
  const a = 1, x0 = 3, N = 8;
  const W = 600, H = 350, cx = 300, by = 290;
  const regimes = {
    small: {eta: .3, steps: [['Small step η = 0.3. Start at x = 3; the bottom is at 0.', 0], ['Each step keeps 70% of the distance: safe, but slow.', N]]},
    exact: {eta: 1, steps: [['η = 1 = 1/a. Start at x = 3.', 0], ['One step lands exactly on the minimum: the factor is 0.', N]]},
    bounce: {eta: 1.7, steps: [['η = 1.7. Start at x = 3.', 0], ['The step overshoots to the other side of the valley.', 1], ['Factor −0.7: it flips sides every step, but still shrinks.', N]]},
    blow: {eta: 2.15, steps: [['η = 2.15, just past 2/a = 2. Start at x = 3.', 0], ['It overshoots by more than the distance it had.', 1], ['Factor −1.15: every bounce is bigger than the last. It diverges.', 6, 1.75]]}
  };
  figure(host, {
    W, H,
    title: 'Every step multiplies the distance by 1 − ηa',
    desc: 'Gradient descent on f(x) = ax²/2 with curvature a = 1, starting at x = 3. A step moves against the slope ax, so the distance to the minimum is multiplied by 1 − ηa each time. Pick a regime, or drag η to find the edge at η = 2/a = 2.',
    controls: choice('regime', 'Regime', [['small', 'Too small'], ['exact', 'Just right'], ['bounce', 'Bouncing'], ['blow', 'Too big']]) + slider('eta', 'Learning rate η', .05, 2.4, .05, .3),
    init: {regime: 'small', eta: .3, n: 0, zoom: 1},
    tau: {n: .8, eta: .5, zoom: 1.2},
    steps: Object.entries(regimes).flatMap(([r, g]) => g.steps.map(([caption, n, zoom = 1], i) => ({caption, to: i ? {n, zoom} : {regime: r, eta: g.eta, n, zoom}, hold: i === g.steps.length - 1 ? 4.6 : 2.2}))),
    format: (k, v) => k === 'eta' ? f2(+v) : v,
    equation: () => 'x_{k+1}=x_k-\\eta\\,a\\,x_k=\\htmlClass{fx-a}{(1-\\eta a)}\\,x_k,\\qquad |1-\\eta a|<1\\iff \\eta<\\tfrac{2}{a}',
    readout: s => {const r = 1 - s.eta * a, k = Math.floor(s.n + 1e-3), x = path(x0, s.eta, a, k)[k];return `η      = ${f2(s.eta)}\n1 − ηa = ${sign(r)}\nstep   = ${k}\nx      = ${big(x)}`;},
    render: (s, id) => {
      // The view widens when the iterates escape, so the reader never loses the point.
      const X = 4.6 * s.zoom, sx = 280 / X, sy = 266 / (X * X / 2 * .96), P = (x, y) => [cx + x * sx, by - y * sy];
      const out = [`<defs><clipPath id="${id}c"><rect x="20" y="14" width="560" height="${by - 10}"/></clipPath></defs>`];
      let g = '';const ymax = X * X / 2, ys = ymax > 16 ? 6 : 2;
      for (let x = -Math.floor(X); x <= X; x++) g += seg(P(x, 0), P(x, ymax), 'fx-grid');
      for (let y = ys; y <= ymax; y += ys) g += seg(P(-X, y), P(X, y), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg(P(-X, 0), P(X, 0), 'fx-axis'));
      for (const x of [-3, 3]) out.push(lab(P(x, 0), x < 0 ? '−3' : '3', 'fx-tick', 0, 18, ' text-anchor="middle"'));
      out.push(lab(P(0, 0), 'minimum', 'fx-tick', 0, 18, ' text-anchor="middle"'), lab(P(X, 0), 'x', 'fx-lab', 6, 4));
      out.push(pline(Array.from({length: 161}, (_, i) => {const x = -X * .92 + i * X * 1.84 / 160;return P(x, a * x * x / 2);}), 'fx-curve', ' opacity=".55"'));
      out.push(`<circle class="lr-min" cx="${P(0, 0)[0]}" cy="${P(0, 0)[1]}" r="5"/>`);
      const pts = path(x0, s.eta, a, N).map(x => P(x, a * x * x / 2)), w = walk(s.n, pts);
      out.push(`<g clip-path="url(#${id}c)">${w.lines}${seg(w.head, [w.head[0], by], 'lr-drop')}${dot(w.head)}</g>`);
      return out.join('');
    }
  });
});

// Figure 2: the same rule on a real loss surface. L(w1, w2) = (0.5 w1² + 4 w2²) / 2 is a function of two
// inputs, so its honest picture is a 3D bowl. Each direction keeps its own factor per step:
//   along (curvature 0.5): 1 − 0.5η      across (curvature 4): 1 − 4η
// Stable iff both |factors| < 1, i.e. η < 2 / 4 = 0.5. Best rate 2 / (0.5 + 4) ≈ 0.44 (equal |factors| ≈ 0.78).
const A1 = .5, A2 = 4, LMAX = A2;
const FX_hidden = globalThis.FX.hidden;
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm3 = a => {const l = Math.hypot(...a) || 1;return [a[0] / l, a[1] / l, a[2] / l];};
const loss = (w1, w2) => (A1 * w1 * w1 + A2 * w2 * w2) / 2;
const descend = (eta, n, w = [-3.6, .5]) => {const p = [w];for (let k = 0; k < n; k++) {const [a, b] = p[k];p.push([a - eta * A1 * a, b - eta * A2 * b]);}return p;};
register('lr-bowl', host => {
  const small = compact(host);
  const W = small ? 420 : 640, H = small ? 345 : 430, SC = small ? 43 : 66, CX = W / 2, CY = small ? 190 : 248;
  const KX = .9, KY = 1.4, KZ = .5, FLOOR = -.55;                         // world units -> drawing units
  const R1 = 4.4, R2 = Math.sqrt(2 * 4.84 / A2);                                              // rim: L = 4.84 on both axes, a level set
  const N = 30, HOME = {az: -.62, el: .5}, TOP = {az: 0, el: 1.565}, SIDE = {az: 1.5708, el: .03};
  const regimes = {
    small: {eta: .05, steps: [
      ['A long valley: steep across it (curvature 4), shallow along it (0.5).', 0, HOME, 2.6],
      ['η = 0.05: each step goes a little way downhill.', 8, HOME, 2.6],
      ['Thirty steps later it is still far from the bottom. Safe, but it crawls.', 30, HOME, 3.6, true],
      ['From above, it has crossed barely a few contour rings.', 30, TOP, 4.2]]},
    right: {eta: .44, steps: [
      ['η = 0.44, close to the best rate for this bowl, 2 / (0.5 + 4).', 0, HOME, 2.6],
      ['It overshoots across the valley, but each zig-zag is smaller.', 4, HOME, 3],
      ['Then it runs straight down to the bottom.', 30, HOME, 3.4, true],
      ['From above: the path cuts across the contour rings to the centre.', 30, TOP, 4.2]]},
    big: {eta: .55, steps: [
      ['η = 0.55, just past 2 / 4 = 0.5.', 0, HOME, 2.6],
      ['Each step overshoots the steep wall and lands higher on the other side.', 3, HOME, 3],
      ['The zig-zag climbs the walls and leaves the bowl.', 7, HOME, 3.6, true],
      ['From the side: every bounce is 1.2× wider, so 1.44× higher. It diverges.', 7, SIDE, 4.6]]}
  };
  const toW = (w1, w2, L) => [w1 * KX, w2 * KY, L * KZ];
  figure(host, {
    W, H,
    title: 'The same rule on a loss surface',
    desc: 'Gradient descent on L(w₁, w₂) = (0.5 w₁² + 4 w₂²)/2, starting at (−3.6, 0.5). The rings are contour lines (equal loss); the rim is L = 4.84. The steep direction multiplies its distance by 1 − 4η each step, the shallow one by 1 − 0.5η, so η must stay below 2/4 = 0.5. Drag the bowl to turn it. Iterates outside the rim are drawn where the formula puts them.',
    controls: choice('regime', 'Learning rate', [['small', 'Too small'], ['right', 'About right'], ['big', 'Too big']]) + slider('eta', 'η', .02, .6, .01, .05),
    init: {regime: 'small', eta: .05, n: 0, az: HOME.az, el: HOME.el},
    tau: {n: 1, eta: .5, az: .9, el: .9},
    rotate: [-1.75, 1.75, 0, 1.565],
    steps: Object.entries(regimes).flatMap(([r, g]) => g.steps.map(([caption, n, cam, hold, push], i) => ({caption, hold, push, to: i ? {n, ...cam} : {regime: r, eta: g.eta, n, ...cam}}))),
    pushAt: [CX, CY - SC * .6],
    format: (k, v) => k === 'eta' ? f2(+v) : v,
    equation: () => (small ? '' : 'L=\\tfrac12(0.5\\,w_1^2+4\\,w_2^2),\\qquad ') + '\\text{across: }\\htmlClass{fx-a}{(1-4\\eta)},\\;\\; \\text{along: }\\htmlClass{fx-b}{(1-0.5\\eta)},\\qquad \\eta<\\tfrac{2}{4}',
    readout: s => {const k = Math.floor(s.n + 1e-3), [w1, w2] = descend(s.eta, k)[k], L = t => pad(t, 13);
      return `${L('η')}= ${f2(s.eta)}\n${L('across 1−4η')}= ${sign(1 - A2 * s.eta)}\n${L('along 1−0.5η')}= ${sign(1 - A1 * s.eta)}\n${L('step ' + k)}L = ${big(loss(w1, w2))}`;},
    render: (s, id) => {
      const cam = camera(s.az, s.el, SC, CX, CY), V = p => cam(toW(...p)), out = [];
      // Floor grid under the bowl, fading at the edges.
      let g = '';
      for (let x = -5; x <= 5; x++) g += seg(cam([x * KX, -2.4 * KY, FLOOR]), cam([x * KX, 2.4 * KY, FLOOR]), 'fx-grid');
      for (let y = -2; y <= 2; y += .5) g += seg(cam([-5.2 * KX, y * KY, FLOOR]), cam([5.2 * KX, y * KY, FLOOR]), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`);
      // Axes on the floor through the minimum, and the vertical loss axis.
      const ax = (a, b, t, dx, dy) => {const A = cam(a), B = cam(b), len = Math.hypot(B[0] - A[0], B[1] - A[1]);return seg(A, B, 'fx-axis') + lab(B, t, 'fx-lab', dx, dy, op(Math.min(1, (len - 30) / 40)));};
      out.push(ax([-4.7 * KX, 0, FLOOR], [4.7 * KX, 0, FLOOR], 'w₁', 6, 4), ax([0, -2.3 * KY, FLOOR], [0, 2.3 * KY, FLOOR], 'w₂', 4, -4), ax([0, 0, FLOOR], [0, 0, 6 * KZ], 'L', -4, -8));
      // Surface: elliptical rings are level sets of L. Quads painted far to near, lit by their slope and
      // fading into fog toward the back, then hairline rings and spokes that fade with depth too.
      const RN = 12, TN = 40, ring = (r, t) => [R1 * r * Math.cos(t), R2 * r * Math.sin(t)];
      const wpt = (r, t) => {const [a, b] = ring(r, t);return toW(a, b, loss(a, b));};
      const v = cam.view, Lt = nrm3([v[0] - .45, v[1] - .25, v[2] + .9]);
      const quads = [];let dmin = Infinity, dmax = -Infinity;
      for (let i = 0; i < RN; i++) for (let j = 0; j < TN; j++) {
        const r0 = i / RN, r1 = (i + 1) / RN, t0 = j / TN * 2 * Math.PI, t1 = (j + 1) / TN * 2 * Math.PI;
        const w = [wpt(r0, t0), wpt(r1, t0), wpt(r1, t1), wpt(r0, t1)], q = w.map(cam);
        const da = sub3(w[2], w[0]), db = sub3(w[3], w[1]), n = nrm3([da[1] * db[2] - da[2] * db[1], da[2] * db[0] - da[0] * db[2], da[0] * db[1] - da[1] * db[0]]);
        const d = q.reduce((m, p) => m + p[2], 0) / 4;dmin = Math.min(dmin, d);dmax = Math.max(dmax, d);
        quads.push({d, q, lit: Math.abs(dot3(n, Lt))});
      }
      const near = d => 1 - .6 * (d - dmin) / (dmax - dmin || 1);
      quads.sort((a, b) => b.d - a.d);
      out.push('<g class="lr-mesh">' + batch(quads.map(o => {const k = near(o.d), l = .35 + .65 * o.lit;return {d: face(o.q), fill: (.025 + .1 * l) * k, stroke: (.05 + .12 * l) * k};}), '', 200) + '</g>');
      // Rings and spokes fade with depth; pieces with the same fade share one path.
      const pieces = {}, fogLine = (pts, cls) => {const c = pts.map(cam);(pieces[cls] ??= []);for (let k = 0; k + 1 < c.length; k += 4) {const part = c.slice(k, k + 5);pieces[cls].push({d: P(part), opacity: near((part[0][2] + part[part.length - 1][2]) / 2)});}};
      for (let i = 1; i <= RN; i++) fogLine(Array.from({length: 97}, (_, j) => wpt(i / RN, j / 96 * 2 * Math.PI)), i === RN ? 'lr-ring lr-rim' : 'lr-ring');
      for (let j = 0; j < 24; j++) fogLine(Array.from({length: RN + 1}, (_, i) => wpt(i / RN, j / 24 * 2 * Math.PI)), 'lr-spoke');
      for (const cls in pieces) out.push(batch(pieces[cls], cls, 16));
      // The path: iterates on the surface, its shadow on the floor, and a drop line under the current point.
      // Where the near wall hides the path, path3 draws it faint.
      const pts = descend(s.eta, N), full = Math.min(Math.floor(s.n), N), frac = s.n - Math.floor(s.n);
      const on = ([a, b]) => [a, b, loss(a, b)], floor = ([a, b]) => cam([a * KX, b * KY, FLOOR]);
      const seq = pts.slice(0, full + 1).map(on);
      if (full < N && frac > .01) {const a = pts[full], b = pts[full + 1], m = [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];seq.push([m[0], m[1], loss(a[0], a[1]) + (loss(b[0], b[1]) - loss(a[0], a[1])) * frac]);}
      out.push(pline(seq.map(p => floor(p)), 'lr-shadow'));
      // Surface height in drawing units; no surface outside the rim.
      const fw = (x, y) => {const a = x / KX, b = y / KY;return (a / R1) ** 2 + (b / R2) ** 2 <= 1 ? loss(a, b) * KZ : -1e9;};
      const fine = [];
      for (let k = 0; k + 1 < seq.length; k++) for (let u = 0; u < 12; u++) {const a = toW(...seq[k]), b = toW(...seq[k + 1]), t = u / 12;fine.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + .01]);}
      if (seq.length) {const e = toW(...seq[seq.length - 1]);fine.push([e[0], e[1], e[2] + .01]);}
      const dom = {x: [-R1 * KX, R1 * KX], y: [-R2 * KY, R2 * KY]};
      if (fine.length > 1) out.push(path3(cam, fw, fine, 'lr-path', dom));
      const shown = p => {const w = toW(...p);return Math.abs(Math.hypot(...cam.view)) && !FX_hidden(cam, fw, [w[0], w[1], w[2] + .01], dom);};
      for (let k = 0; k < Math.min(full, seq.length - 1); k++) {const p = V(seq[k]);out.push(`<circle class="lr-iter" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" opacity="${shown(seq[k]) ? .55 : .18}"/>`);}
      const head = seq[seq.length - 1];
      out.push(seg(V(head), floor(head), 'lr-drop'), shown(head) ? dot(V(head)) : `<g opacity=".4">${dot(V(head))}</g>`);
      out.push(`<circle class="lr-min" cx="${floor([0, 0])[0].toFixed(1)}" cy="${floor([0, 0])[1].toFixed(1)}" r="4"/>`);
      return out.join('');
    }
  });
});
