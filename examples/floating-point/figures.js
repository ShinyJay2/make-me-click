// Why is 0.1 + 0.2 not 0.3? Three figures: the bits never end, 52 bits then a cut, the tie that rounds up.
const {register, figure, poly, seg, lab, dot, op, lerp, compact} = globalThis.FX;

// ---------------------------------------------------------------- the model
// Binary expansion of 1/10 by repeated doubling, in exact tenths (no floating point involved).
// Each row: [x, 2x, bit], x and 2x as integers counting tenths.
const ROWS = (() => {const r = [];let t = 1;for (let i = 0; i < 6; i++) {const d = 2 * t;r.push([t, d, d >= 10 ? 1 : 0]);t = d % 10;}return r;})();
const tenths = t => (t / 10).toFixed(1);
// Bits of 0.1 after the binary point: 0 0011 0011 0011 ...
const BIT = i => (i === 0 ? 0 : [0, 0, 1, 1][(i - 1) % 4]);
// Near 0.3, neighbouring doubles are 2^-54 apart. Offsets in those steps, from d0 (the double that 0.3 becomes):
// real 0.3 = +0.2, stored 0.1 carries +0.1, stored 0.2 carries +0.2, so the exact sum is +0.5: a tie.
// Verified with BigInt: sum - d0 = d1 - sum = 2 × 2^-56; d0 = 0x3FD3333333333333 (odd), d1 = ...334 (even).
const ULP = 2 ** -54;

const css = `.fx .fp-mono{font:calc(15px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text)}.fx .fp-mono.fp-dim{fill:var(--mmc-muted)}
.fx .fp-mono.fx-a{fill:var(--mmc-accent)}.fx .fp-small{font:calc(12px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-muted)}.fx .fp-small.fx-a{fill:var(--mmc-accent)}
.fx .fp-box{fill:none;stroke:var(--mmc-muted);stroke-opacity:.55;stroke-width:1}.fx .fp-box.fx-a{stroke:var(--mmc-accent);stroke-opacity:1;fill:var(--mmc-accent);fill-opacity:.08}
.fx .fp-row{fill:var(--mmc-accent);fill-opacity:.07}.fx .fp-arc{fill:none;stroke:var(--mmc-accent);stroke-width:1.4;stroke-linecap:round}
.fx .fp-head{fill:var(--mmc-accent)}.fx .fp-cut{stroke:var(--mmc-text);stroke-width:1.2;stroke-dasharray:4 3}
.fx .fp-arrow{stroke:var(--mmc-second);stroke-width:1.8;stroke-linecap:round}.fx .fp-arrow-h{fill:var(--mmc-second)}
.fx .fp-tickm{stroke:var(--mmc-text);stroke-width:1.4}.fx .fp-val{font:calc(12.5px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text)}`;
if (!document.getElementById('fp-style')) {const st = document.createElement('style');st.id = 'fp-style';st.textContent = css;document.head.appendChild(st);}

const T = (x, y, t, cls, anchor = 'start', o = 1) => `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}"${o < 1 ? op(o) : ''}>${t}</text>`;
const clamp = v => Math.max(0, Math.min(1, v));
const head = (x, y, dir, cls) => poly([[x, y], [x - 7 * dir, y - 3.5], [x - 7 * dir, y + 3.5]], cls);
const headDown = (x, y, cls) => poly([[x, y], [x - 3.5, y - 7], [x + 3.5, y - 7]], cls);

// ---------------------------------------------------------------- figure 1: the bits never end
register('fp-bits', host => {
  const small = compact(host), MX = small ? 212 : 205, X2 = small ? 288 : 270, BC = small ? 396 : 350, RX = small ? 426 : 420, RW = small ? 326 : 300;  // bit column, bracket, row width
  figure(host, {
  W: 600, H: 330,
  title: 'Doubling 0.1 never reaches a clean stop',
  desc: 'To write a fraction in base 2, double it: the whole part (0 or 1) is the next bit, and the fraction carries on. This is the real number one tenth, computed exactly. Because a fraction already seen comes back, the bits cycle forever, just as 1/3 = 0.333… never ends in base 10.',
  init: {n: 1, loop: 0, tail: 0},
  tau: {n: .5},
  steps: [
    {caption: 'Double 0.1. The whole part of the result is the first bit after the point.', to: {n: 1, loop: 0, tail: 0}, hold: 2.6},
    {caption: '0.2, 0.4, 0.8: each doubling stays below 1, so the next bits are 0.', to: {n: 3}},
    {caption: '1.6 gives a 1; keep the fraction 0.6. Doubling that gives 1.2, another 1.', to: {n: 5}},
    {caption: '0.2 is back. From here the same four bits, 0011, repeat forever.', to: {n: 6, loop: 1}, push: true, hold: 4.5},
    {caption: 'So 0.1 has no finite binary form, as 1/3 has none in decimal.', to: {tail: 1}, hold: 4}
  ],
  equation: k => k < 3 ? '0.1_{10} = 0.0\\,0011\\,0011\\,0011\\ldots_2' : '0.1_{10} = 0.0\\,\\htmlClass{fx-a}{\\overline{0011}}_2',
  readout: s => {const i = Math.max(0, Math.min(5, Math.round(s.n) - 1)), [x, d, b] = ROWS[i];return `x   = ${tenths(x)}\n2x  = ${tenths(d)}\nbit = ${b}`;},
  render: s => {
    const out = [], n = s.n;
    // The binary expansion, growing as rows appear.
    out.push(...(small ? [T(40, 50, '0.1 = 0.', 'fp-mono')] : [T(40, 50, '0.1 =', 'fp-mono'), T(96, 50, '0.', 'fp-mono')]));
    const bx = small ? (i => 146 + i * 21 + Math.floor((i + 3) / 4) * 8) : (i => 118 + i * 19 + Math.floor((i + 3) / 4) * 8);
    for (let i = 0; i < 13; i++) {
      const o = i < 6 ? clamp(n - i) : s.tail;
      if (o > .01) out.push(T(bx(i), 50, BIT(i), i >= 1 && i <= 4 && s.loop > .5 ? 'fp-mono fx-a' : 'fp-mono', 'start', o));
    }
    out.push(T(bx(13), 50, '…', 'fp-mono', 'start', s.tail));
    if (s.loop > .01) out.push(seg([bx(1), 30], [bx(5) - 12, 30], 'fp-arc', op(s.loop)));
    if (s.tail > .01) out.push(seg([bx(5), 30], [bx(9) - 12, 30], 'fp-arc', op(s.tail)), seg([bx(9), 30], [bx(13) - 12, 30], 'fp-arc', op(s.tail * .5)));
    // The doubling table.
    const y = i => 122 + i * 34;
    out.push(T(150, 92, 'x', 'fx-lab', 'end'), T(X2, 92, '2x', 'fx-lab', 'end'), T(BC, 92, 'bit', 'fx-lab', 'middle'));
    out.push(seg([100, 100], [100 + RW, 100], 'fx-axis'));
    ROWS.forEach(([x, d, b], i) => {
      const o = clamp(n - i);
      if (o < .01) return;
      if (s.loop > .01 && i >= 1 && i <= 4) out.push(`<rect class="fp-row" x="100" y="${y(i) - 21}" width="${RW}" height="30" rx="3"${op(s.loop)}/>`);
      out.push(`<g${op(o)}>` + T(150, y(i), tenths(x), 'fp-mono', 'end') + T(MX, y(i), '× 2 =', 'fp-small', 'middle') + T(X2, y(i), tenths(d), 'fp-mono', 'end') + T(BC, y(i), b, 'fp-mono fx-a', 'middle') + '</g>');
      if (d >= 10 && i < 5) out.push(T(X2 + 12, y(i) - 1, `keep ${tenths(d - 10)}`, 'fp-small', 'start', o * clamp(n - i - .5) * (1 - .6 * s.loop)));
    });
    // The fraction that comes back: row 6 starts where row 2 did.
    if (s.loop > .01) {
      const a = [96, y(5) - 5], b = [96, y(1) - 5];
      out.push(`<g${op(s.loop)}><path class="fp-arc" d="M${a[0]},${a[1]} C${a[0] - 50},${a[1] - 24} ${b[0] - 50},${b[1] + 24} ${b[0] - 2},${b[1]}"/>` + head(b[0] + 4, b[1], 1, 'fp-head') + T(56, (a[1] + b[1]) / 2 + 4, 'again', 'fx-lab fx-a', 'end') + '</g>');
      out.push(`<g${op(s.loop)}>` + seg([RX, y(1) - 21], [RX, y(4) + 9], 'fx-axis') + seg([RX - 7, y(1) - 21], [RX, y(1) - 21], 'fx-axis') + seg([RX - 7, y(4) + 9], [RX, y(4) + 9], 'fx-axis') + T(RX + 12, (y(1) + y(4)) / 2, '0011', 'fp-mono fx-a') + T(RX + 12, (y(1) + y(4)) / 2 + 22, 'repeats', 'fp-small') + '</g>');
    }
    return out.join('');
  }
});
});

// ---------------------------------------------------------------- figure 2: 52 bits, then a cut
register('fp-cut', host => {
  const small = compact(host);
  figure(host, {
  W: 600, H: 290,
  title: 'A double keeps 52 bits, then rounds',
  desc: 'A 64-bit double (IEEE 754) stores a number as 1.(52 bits) times a power of two. For 0.1 the 52 bits are thirteen copies of 1001. The bits that do not fit start 1001…, more than half of the last kept bit, so the last group rounds up. The result, hex 3FB999999999999A, is exactly the decimal shown.',
  init: {g: 1, cut: 0, round: 0, val: 0},
  tau: {g: .9},
  steps: [
    {caption: 'Move the point four places: 0.1 = 1.1001 1001 1001… × 2⁻⁴.', to: {g: 1, cut: 0, round: 0, val: 0}, hold: 2.6},
    {caption: 'A double keeps 52 bits after the leading 1: thirteen groups of 1001.', to: {g: 13}},
    {caption: 'Everything after bit 52 is cut off. The cut-off part starts 1001…', to: {cut: 1}},
    {caption: 'That is more than half of the last bit, so the last group rounds up to 1010.', to: {round: 1}, push: true, hold: 4.5},
    {caption: 'Rounding up makes the stored 0.1 a little larger than one tenth.', to: {val: 1}, hold: 4.5}
  ],
  equation: k => k < 4 ? '0.1 = 1.\\underbrace{1001\\,\\cdots\\,1001}_{52\\text{ bits}}\\;1001\\cdots \\times 2^{-4}' : '\\text{stored}(0.1) = 0.1 + \\htmlClass{fx-a}{5.55\\times10^{-18}}',
  readout: s => `kept bits ${String(Math.min(52, Math.round(s.g) * 4)).padStart(3)}\nhex       ${s.round > .5 ? '3FB999999999999A' : '3FB9999999999999'}`,
  render: s => {
    const out = [], W = 62, G = 8, x0 = 50, rowY = [82, 146];
    out.push(`<text class="fp-mono" x="22" y="38">0.1 = 1.1001 1001 1001 … × 2<tspan class="fp-small" dy="-8">−4</tspan></text>`);
    out.push(T(24, rowY[0] + 21, '1.', 'fp-mono'));
    for (let i = 0; i < 13; i++) {
      const o = clamp(s.g - i);
      if (o < .01) continue;
      const r = i < 7 ? 0 : 1, c = i < 7 ? i : i - 7, x = x0 + c * (W + G), yy = rowY[r];
      const hot = i === 12 && s.round > .01;
      out.push(`<g${op(o)}><rect class="fp-box${hot ? ' fx-a' : ''}" x="${x}" y="${yy}" width="${W}" height="30" rx="3"/>`);
      if (hot) out.push(T(x + W / 2, yy + 21, '1001', 'fp-mono', 'middle', 1 - s.round) + T(x + W / 2, yy + 21, '1010', 'fp-mono fx-a', 'middle', s.round));
      else out.push(T(x + W / 2, yy + 21, '1001', 'fp-mono', 'middle'));
      out.push('</g>');
    }
    out.push(T(x0, rowY[0] + 48, 'bits 1–28', 'fp-small', 'start', clamp(s.g - 1)), T(x0, rowY[1] + 48, 'bits 29–52', 'fp-small', 'start', clamp(s.g - 8)));
    // The cut after bit 52, and what falls off.
    const cx = x0 + 6 * (W + G) - G / 2;
    if (s.cut > .01) out.push(`<g${op(s.cut)}>` + seg([cx, rowY[1] - 10], [cx, rowY[1] + 40], 'fp-cut') + T(cx + 12, rowY[1] + 21, small ? '1001…' : '1001 1001…', 'fp-mono fp-dim') + T(cx + 12, rowY[1] + 48, 'cut off', 'fp-small') + '</g>');
    if (s.round > .01) out.push(T(x0 + 5 * (W + G) + W, rowY[1] + 48, '+1 in the last place', 'fp-small fx-a', 'end', s.round));
    // The exact stored value.
    if (s.val > .01) out.push(`<g${op(s.val)}>` + T(300, 238, 'stored 0.1, exactly', 'fp-small', 'middle') + `<text class="fp-val" x="300" y="262" text-anchor="middle">0.1000000000000000<tspan style="fill:var(--mmc-accent)">055511151231257827021181583404541015625</tspan></text></g>`);
    return out.join('');
  }
});
});

// ---------------------------------------------------------------- figure 3: the tie
register('fp-line', host => {
  const small = compact(host);
  figure(host, {
  W: 600, H: 260,
  pushAt: [380, 120], title: 'Two small errors add up to an exact tie',
  desc: 'The axis is zoomed in around 0.3 so that one step between neighbouring doubles (2 to the power −54, about 5.55e-17) spans most of the width. The offsets are exact: real 0.3 lies 0.2 of a step above the double that 0.3 becomes, and the stored 0.1 and 0.2 are 0.1 and 0.2 of a step too large. Their exact sum lands on the midpoint, and IEEE 754 breaks ties toward the neighbour whose last bit is 0.',
  init: {dbl: 1, ex: 0, e1: 0, e2: 0, half: 0, rnd: 0},
  tau: {e1: .6, e2: .6, rnd: .7},
  steps: [
    {caption: 'Near 0.3, storable doubles are 5.55e-17 apart. Nothing in between exists.', to: {dbl: 1, ex: 0, e1: 0, e2: 0, half: 0, rnd: 0}, hold: 2.8},
    {caption: 'Real 0.3 lies between two of them. Typing 0.3 gives the nearer, lower one.', to: {ex: 1}},
    {caption: 'Stored 0.1 is too large by 0.1 of a step.', to: {e1: 1}, hold: 2.6},
    {caption: 'Stored 0.2 is too large by 0.2 of a step. The exact sum lands here.', to: {e2: 1}},
    {caption: 'That is exactly halfway between two doubles: a tie.', to: {half: 1}},
    {caption: 'Ties go to the neighbour whose last bit is 0: the upper one, 0.30000000000000004.', to: {rnd: 1}, push: 1.03, hold: 5}
  ],
  equation: k => k < 5 ? '0.1 + 0.2 = 0.3 + (0.1 + 0.2)\\,\\text{step} = 0.3 + \\htmlClass{fx-b}{0.3\\,\\text{step}}' : '0.1+0.2 \\;\\to\\; \\htmlClass{fx-a}{0.30000000000000004} \\neq 0.3',
  readout: s => `step ≈ ${ULP.toExponential(2)}\nsum  = ${s.rnd > .5 ? '0.30000000000000004' : s.e2 > .5 ? 'd₀ + 0.5 step' : '?'}`,
  render: s => {
    const out = [], ay = 150, X = u => 60 + (u + .3) * 312;
    out.push(seg([30, ay], [570, ay], 'fx-axis'));
    // The two neighbouring doubles and their last bits.
    for (const [u, name, bits, even] of [[0, '0.29999999999999998…', 'ends …0011, odd', false], [1, '0.30000000000000004…', 'ends …0100, even', true]]) {
      out.push(`<g${op(s.dbl)}>` + seg([X(u), ay - 9], [X(u), ay + 9], 'fp-tickm') + T(X(u), ay + 26, name, 'fp-small', 'middle') + '</g>');
      out.push(T(X(u), ay + 44, bits, even ? 'fp-small fx-a' : 'fp-small', 'middle', s.half));
    }
    out.push(T(X(0), ay + 62, 'what 0.3 becomes', 'fp-small', 'middle', s.ex));
    // Real 0.3, dashed, and its rounding down.
    if (s.ex > .01) out.push(`<g${op(s.ex)}>` + seg([X(.2), ay], [X(.2), ay - 74], 'fx-ref') + T(X(.2), ay - 82, 'real 0.3', 'fx-lab', 'middle') + '</g>');
    // The two errors, tip to tail.
    const ey = ay - 34;
    const arrow = (u0, u1, t, label) => {if (t < .01) return '';const x1 = lerp(X(u0), X(u1), t);return `<g${op(Math.min(1, t * 3))}>` + seg([X(u0), ey], [x1 - 2, ey], 'fp-arrow') + head(x1, ey, 1, 'fp-arrow-h') + T(Math.max(X(u0) + 5, (X(u0) + X(u1)) / 2 - 15), ey - 10 - (small && u0 < .25 ? 16 : 0), label, 'fp-small', 'start') + '</g>';};
    out.push(arrow(.2, .3, s.e1, '+0.1'), arrow(.3, .5, s.e2, '+0.2'));
    if (s.e2 > .5) out.push(`<g${op(s.e2 * 2 - 1)}>` + seg([X(.5), ey + 6], [X(.5), ay - 6], 'fx-ref') + dot([X(.5), ay]) + T(X(.5) + 12, ay - 82, 'exact sum', 'fx-lab fx-a', 'start') + '</g>');
    if (s.half > .01) out.push(T(X(.5), ay + 26, 'halfway', 'fp-small fx-a', 'middle', s.half * (1 - .7 * s.rnd)));
    // Round to even: the sum moves to the upper neighbour.
    if (s.rnd > .01) {
      const a = X(.5), b = X(1), peak = ay - 70, t = s.rnd;
      // Partial quadratic curve from a toward b (de Casteljau split at t).
      const c = (a + b) / 2, q0 = [a, ay - 8], q1 = [lerp(a, c, t), lerp(ay - 8, peak, t)], q2 = [lerp(lerp(a, c, t), lerp(c, b, t), t), lerp(lerp(ay - 8, peak, t), ay - 8, t)];
      out.push(`<path class="fp-arc" d="M${q0[0]},${q0[1]} Q${q1[0]},${q1[1]} ${q2[0]},${q2[1]}"/>`);
      if (t > .95) out.push(`<g${op((t - .95) * 20)}>` + headDown(b, ay - 6, 'fp-head') + dot([b, ay]) + '</g>');
      out.push(T(c + 14, ay - 54, 'round to even', 'fx-lab fx-a', 'start', t));
    }
    return out.join('');
  }
});
});
