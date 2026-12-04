// Figure module for one explainer page. Copy this pattern; keep the module self-contained.
// The engine (engine/figures.js) puts its helpers on globalThis.FX.
const {register, figure, f2, pline, seg, lab, dot, op, slider} = globalThis.FX;

// 1. The model: small pure functions. Every number on screen comes from here.
const f = x => x * x;          // the curve
const slope = x => 2 * x;      // its derivative, checked by hand: d/dx x² = 2x

// 2. The figure.
register('tangent', host => {
  const W = 600, H = 360, x0 = 300, y0 = 300, sx = 85, sy = 60;   // drawing frame
  const P = (x, y) => [x0 + x * sx, y0 - y * sy];                  // model -> screen
  figure(host, {
    W, H,
    title: 'A derivative is the slope of a zoomed-in curve',
    desc: 'The curve is y = x². The dashed line joins two points a distance h apart; as h shrinks it becomes the tangent, whose slope is 2x.',
    controls: slider('x', 'Point x', -1.5, 1.5, .05, 1) + slider('h', 'Gap h', .02, 1.5, .01, 1.2),
    // State: numbers ease toward their targets; strings switch at once.
    init: {x: 1, h: 1.2, secant: 0, tangent: 0},
    tau: {h: .7},                                   // seconds; slower easing for the shrinking gap
    steps: [
      {caption: 'The curve y = x².', to: {secant: 0, tangent: 0, h: 1.2}},
      {caption: 'Join two points a gap h apart.', to: {secant: 1}},
      {caption: 'Shrink the gap. The line settles onto one slope.', to: {h: .02}, hold: 4},
      {caption: 'That limit is the tangent. Its slope is 2x.', to: {tangent: 1}}
    ],
    format: (name, v) => f2(+v),
    equation: () => "f'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}=\\htmlClass{fx-a}{2x}",
    readout: s => `x     = ${f2(s.x)}\nh     = ${f2(s.h)}\nslope = ${f2((f(s.x + s.h) - f(s.x)) / s.h)}\n2x    = ${f2(slope(s.x))}`,
    render: (s, id) => {
      const out = [];
      // Faded grid (mask from the engine), then axes and labels.
      let g = '';
      for (let x = -3; x <= 3; x++) g += seg(P(x, -.2), P(x, 4.6), 'fx-grid');
      for (let y = 0; y <= 4; y++) g += seg(P(-3.2, y), P(3.2, y), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg(P(-3.2, 0), P(3.2, 0), 'fx-axis'), seg(P(0, -.2), P(0, 4.6), 'fx-axis'));
      out.push(lab(P(3.3, 0), 'x', 'fx-lab', 4, 4), lab(P(0, 4.7), 'y', 'fx-lab', -4, 0));
      // The curve, in the accent colour.
      out.push(pline(Array.from({length: 121}, (_, i) => {const x = -2.1 + i * 4.2 / 120;return P(x, f(x));}), 'fx-curve'));
      // Secant through x and x + h: a reference, so dashed.
      const a = [s.x, f(s.x)], b = [s.x + s.h, f(s.x + s.h)], m = (b[1] - a[1]) / (b[0] - a[0]);
      const line = (k, x) => [x, a[1] + k * (x - a[0])];
      out.push(`<g${op(s.secant)}>` + seg(P(...line(m, a[0] - 1.2)), P(...line(m, a[0] + 1.6)), 'fx-ref') + dot(P(...b)) + '</g>');
      // Tangent in the secondary colour.
      out.push(`<g${op(s.tangent)}>` + seg(P(...line(slope(s.x), a[0] - 1)), P(...line(slope(s.x), a[0] + 1)), 'fx-vec-b') + lab(P(...line(slope(s.x), a[0] + 1)), 'tangent', 'fx-lab fx-b', 6, 0) + '</g>');
      out.push(dot(P(...a)));
      return out.join('');
    }
  });
});
