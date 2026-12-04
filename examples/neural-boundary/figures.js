// How does a neural network bend a straight line into a curve? Two figures: one ReLU unit is a folded plane;
// adding folded planes bends the line where the output crosses zero.
const {register, figure, camera, compact, f2, pad, poly, pline, seg, lab, op, lerp, slider, hidden, batch, face} = globalThis.FX;

// ---------------------------------------------------------------- the model
const relu = v => Math.max(0, v);
// The small network of figure 2, weights fixed by hand (two inputs x, y; five ReLU units; one output):
//   f(x, y) = 1·relu(y + 2) − ½·relu(x) − ½·relu(−x) − 1·relu(x − 1) − 1·relu(−x − 1) − 1
// On the drawn square, y + 2 ≥ 0, so the first unit is a plain tilted plane and the zero line is
//   y = −1 + ½|x| + relu(|x| − 1): a polyline through (0, −1), (±1, −0.5), (±2, 1),
// which follows the parabola y = x²/2 − 1 to within 0.125.
// k2 and k3 scale the units added in steps 2 and 3, so the figure can grow the network one fold at a time.
const net = (x, y, k2, k3) => relu(y + 2) - .5 * k2 * (relu(x) + relu(-x)) - k3 * (relu(x - 1) + relu(-x - 1)) - 1;
const truth = (x, y) => y > x * x / 2 - 1;   // the curve that labels the points
// Points: fixed pseudo-random sample, labelled by the parabola, at least 0.25 away from it (so 5 units get every one).
const POINTS = (() => {
  let st = 1013632;   // fixed seed; a sample where each added fold fixes some points (38, 44, 48 of 48)
  const rnd = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pts = [];
  while (pts.length < 48) {const x = rnd() * 3.8 - 1.9, y = rnd() * 3.8 - 1.9;if (Math.abs(y - (x * x / 2 - 1)) > .25) pts.push([x, y, truth(x, y)]);}
  return pts;
})();
const correct = (k2, k3) => POINTS.filter(([x, y, up]) => (net(x, y, k2, k3) > 0) === up).length;

const css = `.fx .nb-mesh path{stroke-width:.55;stroke-linejoin:round}
.fx .nb-pos{fill:var(--mmc-accent);fill-opacity:.1;stroke:var(--mmc-accent);stroke-opacity:.45}
.fx .nb-neg{fill:var(--mmc-second);fill-opacity:.1;stroke:var(--mmc-second);stroke-opacity:.45}
.fx .nb-flat{fill:var(--mmc-muted);fill-opacity:.05;stroke:var(--mmc-muted);stroke-opacity:.35}
.fx .nb-floor{fill:none;stroke:var(--mmc-muted);stroke-opacity:.5;stroke-width:.8}
.fx .nb-bound{fill:none;stroke:var(--mmc-text);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.fx .nb-crease{stroke:var(--mmc-text);stroke-width:1.2;stroke-dasharray:5 4}
.fx .nb-pa{fill:var(--mmc-accent)}.fx .nb-pb{fill:var(--mmc-second)}
.fx .nb-wrong{fill:none;stroke:var(--mmc-text);stroke-width:1.3}
.fx .nb-sea{fill:var(--mmc-bg);fill-opacity:.72;stroke:var(--mmc-text);stroke-opacity:.35;stroke-width:.8}`;
if (!document.getElementById('nb-style')) {const st = document.createElement('style');st.id = 'nb-style';st.textContent = css;document.head.appendChild(st);}

// ---------------------------------------------------------------- shared 3D drawing
const R = 2, ZS = .45, N = 16;   // square [-2, 2]², height scale, mesh resolution
// The engine's surface() lit by slope and fogged with depth, here with one colour per sign of the output
// (purple above zero, teal below) and split at height zero so a "sea level" plane can sit between the halves.
function surface(cam, fn, split = false) {
  const quads = [], v = cam.view, Lt = unit([v[0] - .45, v[1] - .25, v[2] + .9]);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = -R + 2 * R * i / N, x1 = -R + 2 * R * (i + 1) / N, y0 = -R + 2 * R * j / N, y1 = -R + 2 * R * (j + 1) / N;
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, fn(x, y)]);
    const m = (c[0][2] + c[1][2] + c[2][2] + c[3][2]) / 4, flat = c.every(p => Math.abs(p[2]) < 1e-9);
    const w = c.map(([x, y, z]) => [x, y, z * ZS]), a = sub(w[2], w[0]), b = sub(w[3], w[1]);
    const n = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
    const pts = w.map(cam);
    quads.push({d: pts.reduce((s, p) => s + p[2], 0) / 4, pts, m, lit: Math.abs(dot3(n, Lt)), cls: flat ? 'nb-flat' : m > 0 ? 'nb-pos' : 'nb-neg'});
  }
  const dmin = Math.min(...quads.map(q => q.d)), span = (Math.max(...quads.map(q => q.d)) - dmin) || 1;
  quads.sort((a, b) => b.d - a.d);
  // Same-looking quads share one path per class (far fewer elements, so camera moves stay smooth).
  const draw = list => ['nb-flat', 'nb-pos', 'nb-neg'].map(cls => batch(list.filter(q => q.cls === cls).map(q => {
    const near = 1 - .55 * (q.d - dmin) / span, lit = .35 + .65 * q.lit, flat = cls === 'nb-flat';
    return {d: face(q.pts), fill: (flat ? .05 : .04 + .12 * lit) * near, stroke: (flat ? .3 : .18 + .5 * lit) * near};
  }), cls, 200)).join('');
  if (!split) return draw(quads);
  return {below: draw(quads.filter(q => q.m <= 0)), above: draw(quads.filter(q => q.m > 0))};
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => {const l = Math.hypot(...a) || 1;return [a[0] / l, a[1] / l, a[2] / l];};
function floor(cam, id, s) {
  const out = [];
  let g = '';
  for (let k = -R; k <= R + 1e-9; k += .5) g += seg(cam([k, -R, 0]), cam([k, R, 0]), 'fx-grid') + seg(cam([-R, k, 0]), cam([R, k, 0]), 'fx-grid');
  out.push(`<g mask="url(#${id}m)">${g}</g>`, poly([[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, y]) => cam([x, y, 0])), 'nb-floor'));
  out.push(seg(cam([-R, 0, 0]), cam([R + .35, 0, 0]), 'fx-axis'), seg(cam([0, -R, 0]), cam([0, R + .35, 0]), 'fx-axis'));
  out.push(lab(cam([R + .5, 0, 0]), 'x', 'fx-lab', -3, 5), lab(cam([0, R + .5, 0]), 'y', 'fx-lab', -3, 5));
  return out.join('');
}
// Where a line a·x + b·y + c = 0 crosses the square, as two points (or null).
function clipLine(a, b, c) {
  const hits = [];
  for (const x of [-R, R]) if (Math.abs(b) > 1e-9) {const y = -(a * x + c) / b;if (y >= -R - 1e-9 && y <= R + 1e-9) hits.push([x, y]);}
  for (const y of [-R, R]) if (Math.abs(a) > 1e-9) {const x = -(b * y + c) / a;if (x >= -R - 1e-9 && x <= R + 1e-9) hits.push([x, y]);}
  return hits.length >= 2 ? [hits[0], hits.find(h => Math.hypot(h[0] - hits[0][0], h[1] - hits[0][1]) > 1e-6) || hits[1]] : null;
}

// ---------------------------------------------------------------- figure 1: one unit
register('nb-unit', host => {const C = compact(host), W = C ? 440 : 600;return figure(host, {
  W, H: C ? 300 : 320,
  title: 'One hidden unit is a plane, folded flat',
  desc: 'A unit with two inputs computes w₁x + w₂y + b, a tilted plane, then ReLU keeps the positive side and sets the negative side to 0. The crease (dashed) is the line w₁x + w₂y + b = 0. Here w = (cos θ, sin θ), so θ turns the crease and b slides it. Drag the figure to turn it.',
  controls: slider('th', 'Weight direction θ (degrees)', 0, 360, 5, 30) + slider('b', 'Bias b', -1.5, 1.5, .05, 0),
  init: {az: -.55, el: .52, fold: 0, th: 30, b: 0},
  tau: {az: .8, el: .8, fold: .7, th: .9, b: .7},
  rotate: [-1.4, .5, .1, 1.3],
  steps: [
    {caption: 'A hidden unit first computes a tilted plane: w·x + b.', to: {fold: 0, th: 30, b: 0, az: -.55, el: .52}, hold: 2.8},
    {caption: 'ReLU sets every negative value to 0. The plane folds flat along a line.', to: {fold: 1}, hold: 4},
    {caption: 'The weights turn the direction of the fold.', to: {th: 150}, hold: 3.6},
    {caption: 'The bias slides the fold line across the input plane.', to: {b: .8}, hold: 3.6}
  ],
  format: (n, v) => n === 'th' ? `${Math.round(v)}°` : f2(+v),
  equation: k => k < 1 ? 'h(x,y) = w_1x + w_2y + b' : 'h(x,y) = \\max(0,\\; w_1x + w_2y + b)',
  readout: s => {const t = s.th * Math.PI / 180;return `w = (${f2(Math.cos(t))}, ${f2(Math.sin(t))})\nb = ${f2(s.b)}`;},
  render: (s, id) => {
    const cam = camera(s.az, s.el, C ? 56 : 64, W / 2, C ? 158 : 165), t = s.th * Math.PI / 180, w1 = Math.cos(t), w2 = Math.sin(t);
    const fn = (x, y) => {const l = w1 * x + w2 * y + s.b;return lerp(l, relu(l), s.fold);};
    const out = [floor(cam, id, s), `<g class="nb-mesh">${surface(cam, fn)}</g>`];
    const cr = clipLine(w1, w2, s.b);
    if (cr) out.push(seg(cam([...cr[0], 0]), cam([...cr[1], 0]), 'nb-crease', op(s.fold)));
    out.push(seg(cam([-R, -R, 0]), cam([-R, -R, 1.5]), 'fx-axis'), lab(cam([-R, -R, 1.65]), 'h', 'fx-lab', -4, 0, op(Math.cos(s.el) * 1.2)));
    return out.join('');
  }
});});

// ---------------------------------------------------------------- figure 2: folds add up to a bent boundary
register('nb-sum', host => {const C = compact(host), W = C ? 440 : 600, shore = {key: '', pts: []};return figure(host, {
  W, H: C ? 360 : 390,
  title: 'Adding folded planes bends the boundary',
  desc: 'The network has two inputs, five ReLU units and one output f. Weights are set by hand to show the mechanism: f = relu(y + 2) − ½relu(x) − ½relu(−x) − relu(x − 1) − relu(−x − 1) − 1. Purple is f > 0, teal is f < 0, and the bold line is f = 0, the decision boundary. The 48 points are labelled by the curve y = x²/2 − 1 and lie at least 0.25 from it. A trained network finds its own folds; the geometry is the same. Drag the figure to turn it.',
  init: {az: -.55, el: .5, k2: 0, k3: 0, mesh: 1, sea: 0},
  tau: {az: .9, el: .9, k2: .8, k3: .8, mesh: .6, sea: .6},
  rotate: [-1.4, .5, .1, 1.5707],
  steps: [
    {caption: 'With one unit the output is a tilted plane. It crosses zero along a straight line.', to: {k2: 0, k3: 0, mesh: 1, sea: 0, az: -.55, el: .5}, hold: 3.6},
    {caption: 'Two more units fold it along x = 0. The zero line now bends once.', to: {k2: 1}, hold: 3.8},
    {caption: 'Two more fold it at x = ±1. The line bends in three places.', to: {k3: 1}, hold: 4},
    {caption: 'Flood it to height zero: the shoreline is the decision boundary.', to: {sea: 1}, hold: 4.6, push: true},
    {caption: 'From above, the bent shoreline separates the two classes. Every point is on its side.', to: {az: 0, el: 1.5707, mesh: .45, sea: 0}, hold: 4.8},
    {caption: 'Each extra pair of units adds a bend; with enough bends the line can follow any curve.', to: {az: -.55, el: .5, mesh: 1}, hold: 4}
  ],
  equation: () => C ? 'f(\\mathbf{x}) = \\textstyle\\sum_i v_i\\,\\mathrm{relu}(\\mathbf{w}_i\\cdot\\mathbf{x} + b_i) + c' : 'f(\\mathbf{x}) = \\sum_i v_i \\max(0,\\; \\mathbf{w}_i\\cdot\\mathbf{x} + b_i) + c, \\qquad \\text{boundary: } \\htmlClass{fx-a}{f(\\mathbf{x}) = 0}',
  readout: s => {const u = 1 + 2 * Math.round(s.k2) + 2 * Math.round(s.k3), bends = Math.round(s.k2) + 2 * Math.round(s.k3);return `units   ${u}\nbends   ${bends}\ncorrect ${correct(s.k2, s.k3)}/${POINTS.length}`;},
  render: (s, id) => {
    const tv = Math.max(0, (s.el - .5) / 1.07), cam = camera(s.az, s.el, (C ? 54 : 62) + (C ? 12 : 16) * tv, W / 2, (C ? 186 : 200) + (C ? 12 : 14) * tv), fn = (x, y) => net(x, y, s.k2, s.k3), out = [floor(cam, id, s)];
    const surf = surface(cam, fn, true);
    out.push(`<g class="nb-mesh"${op(s.mesh)}>${surf.below}</g>`);
    // Sea level: the plane f = 0. Parts of the surface below it sink out of sight; the shoreline is the boundary.
    if (s.sea > .01) out.push(poly([[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, y]) => cam([x, y, 0])), 'nb-sea', op(s.sea)));
    // Seen from the side, the raised surface passes in front of points on the floor; from above, points stay on top.
    const above = `<g class="nb-mesh"${op(s.mesh)}>${surf.above}</g>`, fromAbove = s.el > 1.1;
    if (fromAbove) out.push(above);
    // The decision boundary f = 0, found by bisection in y (f increases with y on the square).
    // The shoreline only depends on the weights, so it is solved once per weight setting and reused while the camera moves.
    const key = s.k2.toFixed(4) + ',' + s.k3.toFixed(4);
    if (shore.key !== key) {
      shore.key = key;shore.pts = [];
      for (let i = 0; i <= 120; i++) {
        const x = -R + 2 * R * i / 120;let lo = -R, hi = R;
        if (fn(x, lo) > 0 || fn(x, hi) < 0) continue;
        for (let it = 0; it < 22; it++) {const m = (lo + hi) / 2;if (fn(x, m) > 0) hi = m;else lo = m;}
        shore.pts.push([x, (lo + hi) / 2, 0]);
      }
    }
    const line = shore.pts.map(cam);
    if (line.length > 1) out.push(pline(line, 'nb-bound'));
    // The points, on the floor; a ring marks every point on the wrong side.
    // Points sit on the floor. From the side the raised surface stands in front of some of them: hidden()
    // marches from each point toward the viewer, and the points the surface covers are drawn faint.
    if (!fromAbove) out.push(above);
    const hz = (x, y) => fn(x, y) * ZS * s.mesh, dom = {x: [-R, R], y: [-R, R], reach: 4 * R, samples: 28};
    for (const [x, y, up] of POINTS) {
      const p = cam([x, y, 0]), ok = (fn(x, y) > 0) === up, hid = !fromAbove && hidden(cam, hz, [x, y, 0], dom);
      const o = hid ? ' style="opacity:.28"' : '';
      out.push(`<circle class="${up ? 'nb-pa' : 'nb-pb'}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2"${o}/>`);
      if (!ok) out.push(`<circle class="nb-wrong" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7"${o}/>`);
    }
    out.push(seg(cam([-R, -R, 0]), cam([-R, -R, 1.5]), 'fx-axis'), lab(cam([-R, -R, 1.65]), 'f', 'fx-lab', -4, 0, op(Math.cos(s.el) * 1.2)));
    return out.join('');
  }
});});
