// How do two strangers agree on a secret while everyone is listening? (Diffie-Hellman)
const {register, figure, pline, seg, lab, dot, op, lerp, slider} = globalThis.FX;

// The model. Small numbers so every value fits on screen; real systems use 2048-bit p or elliptic curves.
const p = 23, g = 5;
const powmod = (b, e, m) => {let r = 1;b %= m;for (let i = 0;i < e;i++) r = r * b % m;return r;};
const dlog = target => {for (let x = 1;x < p;x++) if (powmod(g, x, p) === target) return x;return null;};  // brute force: Eve's only move here
// Checked by hand: 5^6 mod 23 = 8, 5^15 mod 23 = 19, 19^6 mod 23 = 2, 8^15 mod 23 = 2.

// Styles for this page's figures, scoped under .fx and built on the --mmc-* tokens.
if (!document.getElementById('dh-style')) {
  const st = document.createElement('style');st.id = 'dh-style';
  st.textContent = `
.fx .dh-h{font:600 calc(11px * var(--fx-ts, 1) * var(--dh-n, 1)) var(--mmc-ui);letter-spacing:.14em;text-transform:uppercase;fill:var(--mmc-muted)}
.fx .dh-t{font-family:var(--mmc-serif);font-size:calc(16px * var(--fx-ts, 1) * var(--dh-n, 1));fill:var(--mmc-text)}
.fx .dh-m{font-family:var(--mmc-serif);font-style:italic;font-size:calc(13px * var(--fx-ts, 1) * var(--dh-n, 1));fill:var(--mmc-muted)}
.fx .dh-s{font-family:var(--mmc-serif);font-size:calc(16px * var(--fx-ts, 1) * var(--dh-n, 1));fill:var(--mmc-accent)}
.fx .dh-pub{font-family:var(--mmc-serif);font-size:calc(16px * var(--fx-ts, 1) * var(--dh-n, 1));fill:var(--mmc-second)}
.fx .dh-k{font-family:var(--mmc-serif);font-size:calc(19px * var(--fx-ts, 1) * var(--dh-n, 1));fill:var(--mmc-accent)}
.fx .dh-lane{stroke:var(--mmc-grid);stroke-width:1}
.fx .dh-msg{stroke:var(--mmc-second);stroke-width:1.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
.fx .dh-pill{fill:var(--mmc-bg);stroke:var(--mmc-second);stroke-width:1.2}
.fx .dh-box{fill:none;stroke:var(--mmc-accent);stroke-width:1.2}
.fx .dh-lock{fill:none;stroke:var(--mmc-accent);stroke-width:1.3;stroke-linejoin:round}
.fx .dh-eve{fill:none;stroke:var(--mmc-muted);stroke-width:1;stroke-dasharray:4 4}
.fx .dh-tried{fill:none;stroke:var(--mmc-second);stroke-width:1.2}
.fx .dh-pt{fill:var(--mmc-muted)}
.fx .dh-card{fill:var(--mmc-bg)}`;
  document.head.appendChild(st);
}

const mid = ' text-anchor="middle"';
// A power written with a real superscript.
const pw = (b, e) => `${b}<tspan dy="-7" font-size="11">${e}</tspan><tspan dy="7"> </tspan>`;
// A small padlock: marks a value that never leaves its owner.
const lock = (x, y) => `<path class="dh-lock" d="M${x - 5},${y - 3}h10v8h-10z M${x - 3},${y - 3}v-3a3,3 0 0 1 6,0v3"/>`;

register('dh-exchange', host => {
  const narrow = host.clientWidth < 520;
  const top = 0, W = narrow ? 400 : 640, H = 462;
  host.style.setProperty('--dh-n', narrow ? '1.15' : '1');
  const xa = narrow ? 72 : 104, xm = W / 2, xb = W - xa;
  figure(host, {
    W, H,
    title: 'Only the mixtures travel; the secrets stay home',
    desc: 'The numbers are tiny so every value fits on screen: p = 23, g = 5. Real deployments use a prime p of 2048 bits or more, or the same idea on an elliptic curve (X25519). They also authenticate the messages, because this exchange on its own cannot tell Bob from someone pretending to be Bob.',
    controls: slider('a', 'Alice’s secret a', 2, 21, 1, 6) + slider('b', 'Bob’s secret b', 2, 21, 1, 15),
    init: {a: 6, b: 15, pub: 0, sec: 0, m1: 0, m2: 0, mix: 0, key: 0},
    tau: {m1: .9, m2: .9, a: .01, b: .01},
    steps: [
      {caption: 'Everyone, Eve included, hears the public numbers p and g.', to: {pub: 1, sec: 0, m1: 0, m2: 0, mix: 0, key: 0}, hold: 2.6},
      {caption: 'Alice and Bob each pick a secret. Neither secret is ever sent.', to: {sec: 1}, hold: 3},
      {caption: 'Alice sends A = gᵃ mod p. Eve copies it on the way.', to: {m1: 1}, hold: 3.4},
      {caption: 'Bob sends B = gᵇ mod p. Eve copies that too.', to: {m2: 1}, hold: 3.4},
      {caption: 'Each one raises what they received to their own secret.', to: {mix: 1}, hold: 3.2},
      {caption: 'Both land on the same key. Eve has every message, but no key.', to: {key: 1}, push: true, hold: 5}
    ],
    format: (n, v) => String(Math.round(+v)),
    equation: (k, t) => k < 2 ? 'p = 23,\\quad g = 5'
      : k === 2 ? `A = g^{\\htmlClass{fx-a}{a}} \\bmod p = 5^{${t.a}} \\bmod 23 = ${powmod(g, t.a, p)}`
      : k === 3 ? `B = g^{\\htmlClass{fx-a}{b}} \\bmod p = 5^{${t.b}} \\bmod 23 = ${powmod(g, t.b, p)}`
      : 'B^{a} = (g^{b})^{a} = \\htmlClass{fx-a}{g^{ab}} = (g^{a})^{b} = A^{b} \\pmod p',
    readout: s => {
      const a = Math.round(s.a), b = Math.round(s.b), A = powmod(g, a, p), B = powmod(g, b, p);
      return `a = ${a}   b = ${b}\nA = ${A}   B = ${B}\nAlice: B^a mod p = ${powmod(B, a, p)}\nBob:   A^b mod p = ${powmod(A, b, p)}\nEve sees p, g, A, B`;
    },
    render: s => {
      const a = Math.round(s.a), b = Math.round(s.b), A = powmod(g, a, p), B = powmod(g, b, p), K = powmod(B, a, p);
      const o = [];
      // Lanes.
      o.push(lab([xa, 26], 'Alice', 'dh-h', 0, 0, mid), lab([xm, 26], 'Public channel', 'dh-h', 0, 0, mid), lab([xb, 26], 'Bob', 'dh-h', 0, 0, mid));
      o.push(lab([xm, 44], 'Eve hears all of it', 'dh-m', 0, 0, mid));
      for (const x of [xa, xm, xb]) o.push(seg([x, 56], [x, H - top - 10], 'dh-lane'));
      // Public numbers, broadcast to both sides.
      o.push(`<g${op(s.pub)}><rect class="dh-pill" x="${xm - 62}" y="64" width="124" height="28" rx="14"/>` + lab([xm, 83], 'p = 23,  g = 5', 'dh-pub', 0, 0, mid)
        + seg([xm - 68, 78], [xa + 24, 78], 'fx-ref') + seg([xm + 68, 78], [xb - 24, 78], 'fx-ref')
        + `<rect class="dh-pill" x="${xa - 20}" y="66" width="40" height="24" rx="12"/>` + lab([xa, 83], 'p, g', 'dh-m', 0, 0, mid)
        + `<rect class="dh-pill" x="${xb - 20}" y="66" width="40" height="24" rx="12"/>` + lab([xb, 83], 'p, g', 'dh-m', 0, 0, mid) + '</g>');
      // Secrets, with a padlock: they never cross the channel.
      o.push(`<g${op(s.sec)}>` + lock(xa - 50, 131) + lab([xa + 8, 136], `secret a = ${a}`, 'dh-s', 0, 0, mid) + lock(xb - 54, 131) + lab([xb + 6, 136], `secret b = ${b}`, 'dh-s', 0, 0, mid) + '</g>');
      // A message: computed by the sender, carried across, copied by Eve as it passes the middle.
      const message = (t, y, from, to, label, value) => {
        if (t <= .005) return '';
        const x = lerp(from, to, Math.min(1, t)), dir = Math.sign(to - from), out = [];
        out.push(lab([from, y - 26], label, 'dh-t', 0, 0, mid + op(Math.min(1, t * 5))));
        out.push(seg([from, y], [x, y], 'dh-msg'));
        if (t > .97) out.push(`<path class="dh-msg" d="M${to - dir * 10},${y - 5}L${to - dir * 2},${y}L${to - dir * 10},${y + 5}"/>`);
        else out.push(`<rect class="dh-pill" x="${x - 32}" y="${y - 12}" width="64" height="24" rx="12"/>` + lab([x, y + 5], value, 'dh-pub', 0, 0, mid));
        const copied = Math.max(0, Math.min(1, (Math.abs(x - from) - Math.abs(xm - from) + 12) / 30));
        out.push(`<g${op(copied)}><rect class="dh-pill" x="${xm - 32}" y="${y + 18}" width="64" height="24" rx="12"/>` + lab([xm, y + 35], value, 'dh-pub', 0, 0, mid) + lab([xm + 40, y + 35], 'copied', 'dh-m', 0, 0, op(narrow ? 0 : 1)) + '</g>');
        if (t > .97) out.push(lab([to, y + 22], `got ${value}`, 'dh-m', 0, 0, mid));
        return out.join('');
      };
      o.push(message(s.m1, 204, xa, xb, `A = ${pw(5, a)}mod 23`, `A = ${A}`));
      o.push(message(s.m2, 300, xb, xa, `B = ${pw(5, b)}mod 23`, `B = ${B}`));
      // Mixing in the received value.
      o.push(`<g${op(s.mix)}>` + lab([xa, 386], `${pw(B, a)}mod 23 = ${K}`, 'dh-t', 0, 0, mid) + lab([xb, 386], `${pw(A, b)}mod 23 = ${powmod(A, b, p)}`, 'dh-t', 0, 0, mid) + '</g>');
      // The click: the same key on both sides, nothing Eve can use.
      const box = x => `<rect class="dh-box" x="${x - 54}" y="406" width="108" height="34" rx="6"/>` + lab([x, 429], `key = ${K}`, 'dh-k', 0, 0, mid);
      o.push(`<g${op(s.key)}>` + box(xa) + box(xb) + `<rect class="dh-eve" x="${xm - 54}" y="406" width="108" height="34" rx="6"/>` + lab([xm, 429], 'key = ?', 'dh-t', 0, 0, mid) + '</g>');
      return `<g transform="translate(0,${top})">${o.join('')}</g>`;
    }
  });
});

register('dh-discrete-log', host => {
  const narrow = host.clientWidth < 520;
  const top = 0, W = narrow ? 400 : 640, H = 400;
  host.style.setProperty('--dh-n', narrow ? '1.15' : '1');
  const x0 = 46, x1 = W - 24, y0 = 350, y1 = 108;
  const X = x => x0 + (x1 - x0) * (x - .5) / 22, Y = v => y0 - (y0 - y1) * v / 23;
  const pts = Array.from({length: 22}, (_, i) => [i + 1, powmod(g, i + 1, p)]);
  figure(host, {
    W, H,
    pushAt: [260, 220], title: 'Easy to compute, hard to undo',
    desc: 'Each dot is 5ˣ mod 23 for x from 1 to 22. Because 5 generates every value from 1 to 22, each value appears exactly once, in an order with no useful pattern. Real attackers have algorithms much faster than trying every x, but for a 2048-bit prime they are still far out of reach. This is the discrete logarithm problem.',
    controls: slider('a', 'Alice’s secret a', 2, 21, 1, 6),
    init: {a: 6, n: 0, target: 0, scan: 0, scale: 0},
    tau: {n: 1.2, scan: 1.6, a: .01},
    steps: [
      {caption: 'Going forward is easy: compute 5ˣ mod 23 for every x.', to: {n: 22, target: 0, scan: 0, scale: 0}, hold: 2.4},
      {caption: 'The results jump around. Neighbouring x give unrelated values.', to: {}, hold: 3},
      {caption: 'Eve knows A and needs the x that produced it.', to: {target: 1}, hold: 2.6},
      {caption: 'With no pattern to follow, she tries x = 1, 2, 3, … until one fits.', to: {scan: 1}, hold: 4},
      {caption: 'Here that takes a few tries. With a 617-digit p, it never finishes.', to: {scale: 1}, push: 1.03, hold: 5}
    ],
    format: (n, v) => String(Math.round(+v)),
    equation: (k, t) => {const A = powmod(g, t.a, p);return k < 2 ? '5^{x} \\bmod 23' : k < 3 ? `5^{\\htmlClass{fx-a}{x}} \\bmod 23 = ${A}` : `5^{\\htmlClass{fx-a}{${t.a}}} \\bmod 23 = ${A}`;},
    readout: s => {const a = Math.round(s.a), A = powmod(g, a, p), tries = Math.min(a, Math.floor(s.scan * a + 1e-6));return `A = ${A}\ntries = ${tries}\nfound x = ${tries === a ? dlog(A) : '…'}`;},
    render: (s, id) => {
      const a = Math.round(s.a), A = powmod(g, a, p), o = [];
      let gr = '';
      for (let v = 0;v <= 22;v += 2) gr += seg([x0, Y(v)], [x1, Y(v)], 'fx-grid');
      for (let x = 1;x <= 22;x += 3) gr += seg([X(x), y0], [X(x), y1 - 6], 'fx-grid');
      o.push(`<g mask="url(#${id}m)">${gr}</g>`, seg([x0, y0], [x1, y0], 'fx-axis'), seg([x0, y0], [x0, y1 - 10], 'fx-axis'));
      for (const x of [1, 6, 11, 16, 22]) o.push(lab([X(x), y0 + 18], x, 'fx-tick', 0, 0, mid));
      for (const v of [1, 8, 15, 22]) o.push(lab([x0 - 8, Y(v) + 4], v, 'fx-tick', 0, 0, ' text-anchor="end"'));
      o.push(lab([x1, y0 + 34], 'x', 'fx-lab', 0, 0, ' text-anchor="end"'), lab([x0 + 8, y1 - 16], '5ˣ mod 23', 'fx-lab'));
      // Forward: dots appear in order of x, joined by a faint zig-zag.
      const shown = pts.filter(([x]) => x <= s.n + .5);
      if (shown.length > 1) o.push(pline(shown.map(([x, v]) => [X(x), Y(v)]), 'fx-ref', ' stroke-opacity=".28"'));
      for (const [x, v] of shown) o.push(`<circle class="dh-pt" cx="${X(x)}" cy="${Y(v)}" r="3"/>`);
      // Eve's target value.
      if (s.target > .01) o.push(`<g${op(s.target)}>` + seg([x0, Y(A)], [x1, Y(A)], 'fx-line-b') + `<rect class="dh-card" x="${x1 - 52}" y="${Y(A) - 22}" width="52" height="18"/>` + lab([x1 - 2, Y(A) - 8], `A = ${A}`, 'fx-tick fx-b', 0, 0, ' text-anchor="end"') + '</g>');
      // The scan: a cursor sweeps x upward; each tried dot is ringed until the match.
      if (s.scan > .005) {
        const cx = Math.max(1, s.scan * a);
        o.push(seg([X(cx), y0], [X(cx), y1 - 6], 'fx-ref'));
        for (const [x, v] of pts) if (x <= cx + 1e-6 && x < a) o.push(`<circle class="dh-tried" cx="${X(x)}" cy="${Y(v)}" r="6"/>`);
        if (cx >= a - 1e-3) o.push(dot([X(a), Y(A)]) + lab([X(a) + 10, Y(A) + 20], `x = ${a}`, 'fx-lab fx-a'));
      }
      // Scale: what the same search means for a real key size, above the plot.
      if (s.scale > .01) o.push(`<g${op(s.scale)}>` + lab([W / 2, 36], narrow ? 'real p: about 10⁶¹⁶ values of x' : 'real p: about 2²⁰⁴⁸ ≈ 10⁶¹⁶ values of x to try', 'dh-t', 0, 0, mid) + lab([W / 2, 60], narrow ? 'atoms in the universe: about 10⁸⁰' : 'atoms in the observable universe: about 10⁸⁰', 'dh-m', 0, 0, mid) + '</g>');
      return `<g transform="translate(0,${top})">${o.join('')}</g>`;
    }
  });
});
