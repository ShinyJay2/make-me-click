// What does backpropagation actually send backward?
const {register, figure, f2, seg, pline, lab, dot, op, slider, compact} = globalThis.FX;

// Model: L = (w·x + b − y)², one weight, one bias, one example.
const X = 3, Y = 4, W0 = .5, B0 = 1, ETA = .02;
function forward(w, b) {const z = w * X, p = z + b, e = p - Y;return {z, p, e, L: e * e};}
function backward(w, b) {
  const {e} = forward(w, b);
  const dL = 1, de = dL * 2 * e, dp = de * 1, dz = dp * 1, db = dp * 1, dw = dz * X;   // chain rule, local slope by local slope
  return {dL, de, dp, dz, db, dw};
}
const F0 = forward(W0, B0), G = backward(W0, B0);                   // z 1.5, p 2.5, e −1.5, L 2.25; de −3, dw −9, db −3
const W1 = W0 - ETA * G.dw, B1 = B0 - ETA * G.db, F1 = forward(W1, B1); // w 0.68, b 1.06, L 0.81
const num = v => (v < 0 ? '−' : '') + String(+Math.abs(v).toFixed(4));
const clamp = v => Math.max(0, Math.min(1, v));
const once = (id, css) => {if (!document.getElementById(id)) {const s = document.createElement('style');s.id = id;s.textContent = css;document.head.appendChild(s);}};
once('bp-style', `.fx .bp-node{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .bp-edge{stroke:var(--mmc-muted);stroke-width:1;opacity:.7}
.fx .bp-in{fill:var(--mmc-muted)}
.fx .bp-op{font:calc(19px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-text);text-anchor:middle}
.fx .bp-val{font:calc(15px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text);text-anchor:middle}
.fx .bp-grad{font:calc(15px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-accent);text-anchor:middle}
.fx .bp-local{font:italic calc(14px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-second);text-anchor:middle}
.fx .bp-pulse{fill:var(--mmc-accent)}.fx .bp-fpulse{fill:var(--mmc-muted)}`);

register('bp-graph', host => {
  // Phone: a narrower view box with the same graph squeezed horizontally, so text keeps its size.
  const C = compact(host), W = C ? 470 : 640, H = 330, R = C ? 19 : 21, row = 170;
  const cx = C ? {in: 34, mul: 132, add: 222, sub: 312, sq: 398, L: 452} : {in: 70, mul: 185, add: 300, sub: 415, sq: 528, L: 610};
  const N = {w: [cx.in, 95], x: [cx.in, 245], mul: [cx.mul, row], b: [cx.add, 286], add: [cx.add, row], y: [cx.sub, 282], sub: [cx.sub, row], sq: [cx.sq, row], L: [cx.L, row]};
  // Points where an edge leaves one node and enters the next.
  const edge = (a, b) => {const [x1, y1] = N[a], [x2, y2] = N[b], d = Math.hypot(x2 - x1, y2 - y1), ra = a in ops ? R : 5, rb = b in ops ? R : 5;return [[x1 + (x2 - x1) * ra / d, y1 + (y2 - y1) * ra / d], [x2 - (x2 - x1) * rb / d, y2 - (y2 - y1) * rb / d]];};
  const ops = {mul: '×', add: '+', sub: '−', sq: '( )²'};
  const opLab = k => k === 'sq' && C ? 'e²' : ops[k];
  const along = ([a, b], t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // Which edges a pulse travels during each unit of progress; forward then backward.
  const fwdLegs = [[['w', 'mul'], ['x', 'mul']], [['mul', 'add'], ['b', 'add']], [['add', 'sub'], ['y', 'sub']], [['sub', 'sq']], [['sq', 'L']]];
  const bwdLegs = [[['L', 'sq']], [['sq', 'sub']], [['sub', 'add']], [['add', 'mul'], ['add', 'b']], [['mul', 'w']]];
  const pulses = (legs, t, cls) => {const i = Math.floor(t), f = t - i;if (f < .02 || f > .98 || !legs[i]) return '';return legs[i].map(([a, b]) => {const p = along(edge(a, b), f);return `<circle class="${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/>`;}).join('');};
  figure(host, {
    W, H,
    pushAt: [200, 140], title: 'Forward computes values; backward multiplies local slopes',
    desc: 'One example: x = 3, target y = 4, weight w = 0.5, bias b = 1, learning rate η = 0.02. Every node knows only its own local slope (the teal labels). Backpropagation starts from 1 at the loss and multiplies by each local slope on the way back, so every node receives ∂L/∂(its value): how much the loss changes per unit change at that node. The inputs x and y also get gradients, but they are data, not parameters, so they are not updated.',
    init: {fwd: 0, bwd: 0, upd: 0},
    tau: {fwd: .9, bwd: .9, upd: .6},
    steps: [
      {caption: 'The computation: L = (w·x + b − y)², with input x = 3 and target y = 4.', to: {fwd: 0, bwd: 0, upd: 0}, hold: 2.6},
      {caption: 'Forward: w·x = 0.5 × 3 = 1.5.', to: {fwd: 1}, hold: 2.2},
      {caption: 'Add b, subtract the target y: the error is −1.5.', to: {fwd: 3}, hold: 2.4},
      {caption: 'Square it: the loss is 2.25.', to: {fwd: 5}, hold: 2.4},
      {caption: 'Backward starts at the loss with gradient 1.', to: {bwd: 1}, hold: 2.2},
      {caption: 'Through the square: multiply by its local slope 2e = −3.', to: {bwd: 2}, hold: 3},
      {caption: 'Through − and +: the local slope is 1, so −3 passes on unchanged, to b and to w·x.', to: {bwd: 4}, hold: 3.4},
      {caption: 'Through ×: the local slope is x = 3, so ∂L/∂w = −3 × 3 = −9.', to: {bwd: 5}, push: 1.03, hold: 4.4},
      {caption: 'Each parameter steps against its gradient: w becomes 0.68, b becomes 1.06.', to: {upd: 1}, hold: 3.4},
      {caption: 'Run forward again: the loss falls from 2.25 to 0.81.', to: {upd: 2}, hold: 4.6}
    ],
    equation: k => [
      'L=(w\\,x+b-y)^2',
      'z=w\\,x=0.5\\cdot 3=1.5',
      'e=z+b-y=1.5+1-4=-1.5',
      'L=e^2=2.25',
      '\\frac{\\partial L}{\\partial L}=\\htmlClass{fx-a}{1}',
      '\\frac{\\partial L}{\\partial e}=1\\cdot\\htmlClass{fx-b}{2e}=\\htmlClass{fx-a}{-3}',
      '\\frac{\\partial L}{\\partial b}=\\frac{\\partial L}{\\partial z}=-3\\cdot\\htmlClass{fx-b}{1}=\\htmlClass{fx-a}{-3}',
      '\\frac{\\partial L}{\\partial w}=\\underbrace{1\\cdot 2e\\cdot 1\\cdot 1}_{-3}\\cdot\\htmlClass{fx-b}{x}=\\htmlClass{fx-a}{-9}',
      'w\\leftarrow 0.5-0.02\\cdot(\\htmlClass{fx-a}{-9})=0.68,\\qquad b\\leftarrow 1-0.02\\cdot(\\htmlClass{fx-a}{-3})=1.06',
      'L:\\;2.25\\;\\to\\;\\htmlClass{fx-a}{0.81}'
    ][k],
    readout: s => {
      const after = s.upd > 1.5, F = after ? F1 : F0;
      const lines = [`L      = ${s.fwd > 4.5 ? num(F.L) : '·'}`];
      lines.push(`∂L/∂w  = ${s.bwd > 4.5 && s.upd < .5 ? num(G.dw) : '·'}`, `∂L/∂b  = ${s.bwd > 3.5 && s.upd < .5 ? num(G.db) : '·'}`);
      return lines.join('\n');
    },
    render: s => {
      const out = [], gradOn = j => clamp((s.bwd - (j - 1)) * 2 - .6) * (1 - clamp(s.upd)), newVals = clamp(s.upd - 1);
      const allEdges = [['w', 'mul'], ['x', 'mul'], ['mul', 'add'], ['b', 'add'], ['add', 'sub'], ['y', 'sub'], ['sub', 'sq'], ['sq', 'L']];
      for (const [a, b] of allEdges) out.push(seg(...edge(a, b), 'bp-edge'));
      // Inputs. Parameters show the old value fading out and the new value fading in.
      const ins = [];
      for (const [k, name, v0, v1, dx, dy, anchor] of [['w', 'w', W0, W1, C ? -8 : 0, -14, C ? 'start' : 'middle'], ['b', 'b', B0, B1, 0, 26, 'middle'], ['x', 'x', X, X, C ? -8 : 0, 26, C ? 'start' : 'middle'], ['y', 'y', Y, Y, 0, 26, 'middle']]) {
        const p = N[k], a = ` style="text-anchor:${anchor}"`;
        ins.push(`<circle class="bp-in" cx="${p[0]}" cy="${p[1]}" r="4"/>`);
        if (v0 === v1) ins.push(lab(p, `${name} = ${num(v0)}`, 'bp-val', dx, dy, a));
        else ins.push(lab(p, `${name} = ${num(v0)}`, 'bp-val', dx, dy, a + op(1 - clamp(s.upd))), lab(p, `${name} = ${num(v1)}`, 'bp-grad', dx, dy, a + op(clamp(s.upd))));
      }
      out.push(...ins);
      // Operation nodes with forward values above them.
      const vals = {mul: ['z', 'z', 1], add: ['p', 'p', 2], sub: ['e', 'e', 3], sq: ['L', 'L', 4]};
      for (const k of Object.keys(ops)) {
        const [x, y] = N[k], [key, , i] = vals[k], show = clamp(s.fwd - i + 1);
        out.push(`<circle class="bp-node" cx="${x}" cy="${y}" r="${R}"/>`, lab([x, y], opLab(k), 'bp-op', 0, 6));
        const fv = k === 'sq' ? 'L' : key;
        out.push(lab([x, y], num(F0[fv]), 'bp-val', 0, -R - 10, op(show * (1 - newVals))), lab([x, y], num(F1[fv]), 'bp-val', 0, -R - 10, op(newVals)));
      }
      out.push(lab(N.L, 'L', 'fx-lab', 8, 5));
      // What travels back along each edge (accent, under the edge) and the local slope it was multiplied by (teal, over it).
      const back = [[['sq', 'L'], G.dL, '', 1], [['sub', 'sq'], G.de, '× 2e', 2], [['add', 'sub'], G.dp, '× 1', 3], [['mul', 'add'], G.dz, '× 1', 3.5], [['b', 'add'], G.db, '× 1', 3.5], [['w', 'mul'], G.dw, '× x', 4]];
      for (const [[a, b], g, t, lvl] of back) {
        const m = along(edge(a, b), .5), o = clamp((s.bwd - lvl + .6) * 2) * (1 - clamp(s.upd));
        if (a === 'b') out.push(lab(m, num(g), 'bp-grad', -10, 4, ' style="text-anchor:end"' + op(o)), lab(m, t, 'bp-local', 10, 4, ' style="text-anchor:start"' + op(o)));
        else if (a === 'w') out.push(lab(m, num(g), 'bp-grad', -6, 16, ' style="text-anchor:end"' + op(o)), lab(m, t, 'bp-local', 8, -8, ' style="text-anchor:start"' + op(o)));
        else out.push(lab(m, num(g), 'bp-grad', 0, 20, op(o)), t ? lab(m, t, 'bp-local', 0, -8, op(o)) : '');
      }
      // The payoff: the gradient that reaches each parameter.
      out.push(lab(N.w, `∂L/∂w = ${num(G.dw)}`, 'bp-grad', C ? -8 : 0, -34, (C ? ' style="text-anchor:start"' : '') + op(clamp((s.bwd - 4) * 2) * (1 - clamp(s.upd)))));
      out.push(lab(N.b, `∂L/∂b = ${num(G.db)}`, 'bp-grad', -14, 5, ' style="text-anchor:end"' + op(clamp((s.bwd - 3) * 2) * (1 - clamp(s.upd)))));
      out.push(pulses(fwdLegs, s.fwd, 'bp-fpulse'), pulses(bwdLegs, s.bwd, 'bp-pulse'));
      return out.join('');
    }
  });
});

// Figure 2: the number sent back is a slope, and the update is a step down it.
register('bp-slope', host => {
  const Lw = w => forward(w, B0).L;                    // with b fixed: L(w) = (3w − 3)² = 9(w − 1)²
  const W = 600, H = 320, ox = 56, sx = 200, by = 280, sy = 20;
  const P = (w, L) => [ox + (w + .2) * sx, by - L * sy];
  figure(host, {
    W, H,
    title: 'The gradient is the slope; the update is a step down it',
    desc: 'The loss as a function of w alone, with b held at 1, so L(w) = 9(w − 1)². Its slope at w = 0.5 is 18(w − 1) = −9, the same number backpropagation computed without ever drawing this curve. With b fixed, one step at η = 0.02 reaches L = 0.92; updating b as well (figure above) gives 0.81. Drag η to see the step from the learning-rate question: too large and it jumps past the minimum.',
    controls: slider('eta', 'Learning rate η', .005, .18, .005, ETA),
    init: {tan: 0, mv: 0, eta: ETA},
    tau: {mv: .8, eta: .7},
    steps: [
      {caption: 'With b fixed at 1, the loss as a function of w alone: L(w) = (3w − 3)².', to: {tan: 0, mv: 0, eta: ETA}, hold: 2.6},
      {caption: 'At w = 0.5 its slope is −9: exactly the number backprop sent back.', to: {tan: 1}, push: true, hold: 3.4},
      {caption: 'Step against the slope: w moves by −η × (−9) = +0.18 and the loss drops.', to: {mv: 1}, hold: 3.6},
      {caption: 'With η = 0.15 the same gradient jumps past the minimum to w = 1.85.', to: {eta: .15}, hold: 4.4}
    ],
    format: (k, v) => f2(+v, 3),
    equation: () => '\\frac{dL}{dw}=18(w-1)\\big|_{w=0.5}=\\htmlClass{fx-a}{-9},\\qquad w_{\\text{new}}=w-\\eta\\cdot(\\htmlClass{fx-a}{-9})',
    readout: s => {const w1 = W0 - s.eta * G.dw;const wn = W0 + (w1 - W0) * s.mv;return `slope at 0.5  = −9\nη             = ${f2(s.eta, 3)}\nnew w         = ${f2(wn)}\nL(new w)      = ${f2(Lw(wn))}`;},
    render: (s, id) => {
      const out = [`<defs><clipPath id="${id}c"><rect x="20" y="10" width="560" height="${by - 6}"/></clipPath></defs>`];
      let g = '';
      for (let w = 0; w <= 2; w += .5) g += seg(P(w, 0), P(w, 13), 'fx-grid');
      for (let L = 3; L <= 12; L += 3) g += seg(P(-.2, L), P(2.25, L), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg(P(-.2, 0), P(2.3, 0), 'fx-axis'), seg(P(0, 0), P(0, 13.2), 'fx-axis'));
      for (const w of [.5, 1, 1.5, 2]) out.push(lab(P(w, 0), String(w), 'fx-tick', 0, 17, ' text-anchor="middle"'));
      out.push(lab(P(2.3, 0), 'w', 'fx-lab', 6, 4), lab(P(0, 13.2), 'L', 'fx-lab', -16, 6));
      out.push(`<g clip-path="url(#${id}c)">` + pline(Array.from({length: 121}, (_, i) => {const w = -.2 + i * 2.45 / 120;return P(w, Lw(w));}), 'fx-curve') + '</g>');
      // Tangent at w = 0.5, slope −9, in the secondary colour.
      out.push(`<g${op(s.tan)}>` + seg(P(.25, F0.L + G.dw * -.25), P(.74, F0.L + G.dw * .24), 'fx-vec-b') + lab(P(.25, F0.L + G.dw * -.25), 'slope −9', 'fx-lab fx-b', 8, -6) + '</g>');
      const w1 = W0 - s.eta * G.dw, wNow = W0 + (w1 - W0) * s.mv;
      if (s.mv > .01) {
        const a0 = P(W0, 0), a1 = P(wNow, 0);
        out.push(seg(a0, a1, 'bp-step'), `<path class="bp-head" d="M${a1[0]},${a1[1]}l-7,-4v8z"/>`, `<circle class="lr-old" cx="${P(W0, F0.L)[0]}" cy="${P(W0, F0.L)[1]}" r="3"/>`);
        out.push(seg(P(wNow, 0), P(wNow, Math.min(Lw(wNow), 13)), 'fx-ref', ' opacity=".6"'));
      }
      out.push(`<g clip-path="url(#${id}c)">${dot(P(wNow, Lw(wNow)))}</g>`);
      return out.join('');
    }
  });
});
once('bp-style-2', `.fx .bp-step{stroke:var(--mmc-accent);stroke-width:2;stroke-linecap:round}.fx .bp-head{fill:var(--mmc-accent)}.fx .lr-old{fill:var(--mmc-accent);opacity:.4}`);
