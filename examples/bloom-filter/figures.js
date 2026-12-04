// How can a Bloom filter say "definitely not" but only "maybe yes"?
const {register, figure, f2, pad, seg, lab, op, slider, compact} = globalThis.FX;

// ---------- Model ----------
// A real hash: 32-bit FNV-1a with a final mix, one seed per hash function.
function hash(word, seed) {
  let h = (2166136261 ^ seed) >>> 0;
  for (const c of word) {h ^= c.charCodeAt(0);h = Math.imul(h, 16777619) >>> 0;}
  h ^= h >>> 15;h = Math.imul(h, 0x2c1b3c6d) >>> 0;h ^= h >>> 12;
  return h >>> 0;
}
const M = 16, SEEDS = [0x1b873593, 0xcc9e2d51, 0x85ebca6b];          // 16 bits, k = 3 hash functions
const bitsOf = word => SEEDS.map(s => hash(word, s) % M);
const INSERTED = ['apple', 'pear', 'plum'];
const SET = new Set(INSERTED.flatMap(bitsOf));
const lookup = word => bitsOf(word).every(b => SET.has(b));             // true means "maybe"
// The queries the tour uses, checked against the hash: grape hits a 0, quince is a false positive.
const QUERIES = ['grape', 'pear', 'quince'];
const list = b => b.slice(0, -1).join(', ') + ' and ' + b.at(-1);
const zeroOf = w => bitsOf(w).find(b => !SET.has(b));
const owner = b => INSERTED.find(w => bitsOf(w).includes(b));

// False-positive rate after n items in m bits with k hashes.
const fill = (n, m, k) => 1 - Math.exp(-k * n / m);
const fpRate = (n, m, k) => fill(n, m, k) ** k;
const oneIn = p => p > .2 ? `about ${Math.round(p * 100)}%` : `1 in ${Math.round(1 / p)}`;

if (!document.getElementById('bf-style')) document.head.insertAdjacentHTML('beforeend', `<style id="bf-style">
.fx .bf-cell{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .bf-on{fill:var(--mmc-accent)}
.fx .bf-zero{fill:none;stroke:var(--mmc-second);stroke-width:2.2}
.fx .bf-bit{font:calc(15px * var(--fx-ts, 1)) var(--mmc-mono);text-anchor:middle;fill:var(--mmc-muted)}
.fx .bf-bit.one{fill:var(--mmc-accent);font-weight:700}
.fx .bf-ins{stroke:var(--mmc-accent);stroke-width:1.2}
.fx .bf-q1{stroke:var(--mmc-accent);stroke-width:1.3}
.fx .bf-q0{stroke:var(--mmc-second);stroke-width:1.8;stroke-dasharray:5 4}
.fx .bf-word{font:italic calc(17px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-text);text-anchor:middle}
.fx .bf-verdict{font:600 calc(12px * var(--fx-ts, 1)) var(--mmc-ui);letter-spacing:.12em;text-transform:uppercase;text-anchor:middle}
.fx .bf-no{fill:var(--mmc-second)}.fx .bf-maybe{fill:var(--mmc-accent)}
.fx .bf-h{font:600 calc(10.5px * var(--fx-ts, 1)) var(--mmc-ui);letter-spacing:.12em;text-transform:uppercase;fill:var(--mmc-muted)}
.fx .fx-controls input[type=text]{display:block;width:100%;box-sizing:border-box;margin-top:7px;padding:7px 8px;font:14px var(--mmc-mono);color:var(--mmc-text);background:transparent;border:1px solid var(--mmc-line);border-radius:4px}
</style>`);

// ---------- Figure 1: inserting and asking ----------
register('bf-filter', host => {
  // Phone: the 16 bits wrap into two rows of 8, so each cell and its number stay readable.
  const C = compact(host), PER = C ? 8 : M, CW = C ? 40 : 34, CH = 38;
  const W = C ? 400 : 640, X0 = (W - PER * CW) / 2, AY = C ? 112 : 150, ROWH = CH + 30, H = 400;
  const cx = b => X0 + (b % PER + .5) * CW, cy = b => AY + Math.floor(b / PER) * ROWH;   // cell centre x, cell top y
  const WX = C ? [75, 200, 325] : [130, 320, 510], QY = C ? 316 : 318;
  const keys = {apple: 'a', pear: 'p', plum: 'u'}, lineKeys = {apple: 'la', pear: 'lp', plum: 'lu'};
  const qKeys = {grape: 'qg', pear: 'qp', quince: 'qq'};
  const [g, , q] = QUERIES;
  const steps = [
    {caption: 'An empty Bloom filter: 16 bits, all 0. It will never store the words themselves.', to: {a: 0, p: 0, u: 0, la: 0, lp: 0, lu: 0, qg: 0, qp: 0, qq: 0, qc: 0}, hold: 2.6},
    {caption: `Insert “apple”: three hash functions pick bits ${list(bitsOf('apple'))}. Set them to 1.`, to: {a: 1, la: 1}},
    {caption: `Insert “pear”: bits ${list(bitsOf('pear'))}.`, to: {p: 1, lp: 1, la: .16}, hold: 2.6},
    {caption: `Insert “plum”: bits ${list(bitsOf('plum'))}. Only the 1s remain, not the words.`, to: {u: 1, lu: 1, lp: .16}},
    {caption: `Ask for “${g}”: bit ${zeroOf(g)} is still 0, so it was never inserted. Definitely not.`, to: {lu: .16, qg: 1}, hold: 4.5},
    {caption: 'Ask for “pear”: all three bits are 1. Maybe yes, and here it is true.', to: {qg: 0, qp: 1}},
    {caption: `Ask for “${q}”: its bits were set by other words. Maybe yes, but wrong.`, to: {qp: 0, qq: 1}, push: true, hold: 5}
  ];
  figure(host, {
    W, H,
    title: 'A 1 can be anyone’s, a 0 is proof',
    desc: `Real hashes: 32-bit FNV-1a with a final mix, three seeds, taken modulo 16. A 0 can only mean no inserted word ever hashed there, so “no” is certain. A 1 may have been set by any word, so “yes” is only likely. Type any word to test it against this filter. Real filters use thousands or millions of bits, next figure.`,
    controls: `<label>Try a word<input name="word" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="banana"></label>`,
    init: {a: 0, p: 0, u: 0, la: 0, lp: 0, lu: 0, qg: 0, qp: 0, qq: 0, qc: 0, word: ''},
    tau: {la: .5, lp: .5, lu: .5},
    onInput: (t, n, v) => {if (n === 'word') Object.assign(t, {qg: 0, qp: 0, qq: 0, qc: v.trim() ? 1 : 0, a: 1, p: 1, u: 1, la: .16, lp: .16, lu: .16});},
    steps,
    equation: k => k < 4 ? '\\text{insert } x:\\; \\text{bit}[\\,h_i(x) \\bmod 16\\,] \\leftarrow 1,\\;\\; i = 1, 2, 3' : '\\text{all bits } 1 \\Rightarrow \\htmlClass{fx-a}{\\text{maybe}},\\qquad \\text{any bit } 0 \\Rightarrow \\htmlClass{fx-b}{\\text{definitely not}}',
    readout: s => {
      const level = b => Math.max(0, ...INSERTED.map(w => bitsOf(w).includes(b) ? s[keys[w]] : 0));
      const ones = Array.from({length: M}, (_, b) => level(b) > .5).filter(Boolean).length;
      const w = s.qc > .5 ? s.word.trim().toLowerCase() : QUERIES.find(x => s[qKeys[x]] > .5);
      if (!w) return `bits set  ${ones} of ${M}`;
      return `bits set  ${ones} of ${M}\nask       ${w}\nbits      ${bitsOf(w).join(', ')}\nanswer    ${lookup(w) ? 'maybe' : 'definitely not'}\ninserted  ${INSERTED.includes(w) ? 'yes' : 'no'}`;
    },
    render: s => {
      const out = [], level = b => Math.max(0, ...INSERTED.map(w => bitsOf(w).includes(b) ? s[keys[w]] : 0));
      // Insert lines under the cells.
      INSERTED.forEach((w, i) => {
        const a = s[keys[w]];
        if (a < .01) return;
        out.push(`<g${op(a)}>`, lab([WX[i], 50], w, 'bf-word'));
        out.push(`<g${op(s[lineKeys[w]])}>` + bitsOf(w).map(b => seg([WX[i], 58], [cx(b), cy(b)], 'bf-ins')).join('') + '</g></g>');
      });
      // Queries: the word, a line to each of its bits, the answer.
      const drawQuery = (w, a) => {
        if (a < .01) return;
        const bits = bitsOf(w), maybe = lookup(w);
        out.push(`<g${op(a)}>`);
        bits.forEach(b => out.push(seg([W / 2, QY - 20], [cx(b), cy(b) + CH + 21], SET.has(b) ? 'bf-q1' : 'bf-q0')));
        out.push(lab([W / 2, QY], `“${w}”?`, 'bf-word'));
        const verdict = maybe ? (INSERTED.includes(w) ? 'maybe yes: correct' : 'maybe yes: false positive') : 'definitely not';
        out.push(lab([W / 2, QY + 26], verdict, `bf-verdict ${maybe ? 'bf-maybe' : 'bf-no'}`));
        if (!maybe) out.push(lab([W / 2, QY + 48], `bit ${zeroOf(w)} is 0: no inserted word sets it`, 'fx-tick', 0, 0, ' text-anchor="middle"'));
        else if (!INSERTED.includes(w)) out.push(lab([W / 2, QY + 48], 'set by ' + bits.map(b => `${owner(b)} (bit ${b})`).join(', '), 'fx-tick', 0, 0, ' text-anchor="middle"'));
        out.push('</g>');
      };
      QUERIES.forEach(w => drawQuery(w, s[qKeys[w]]));
      const custom = s.word.trim().toLowerCase();
      if (custom) drawQuery(custom, s.qc);
      // The cells, on top of the lines.
      for (let b = 0; b < M; b++) {
        const l = level(b), x = cx(b) - CW / 2, y = cy(b);
        out.push(`<rect class="bf-cell" x="${x}" y="${y}" width="${CW}" height="${CH}"/>`);
        if (l > .01) out.push(`<rect class="bf-on" x="${x + 1}" y="${y + 1}" width="${CW - 2}" height="${CH - 2}" fill-opacity="${(.16 * l).toFixed(3)}"/>`);
        out.push(`<text class="bf-bit${l > .5 ? ' one' : ''}" x="${cx(b)}" y="${y + 25}">${l > .5 ? 1 : 0}</text>`);
        out.push(lab([cx(b), y + CH + 15], b, 'fx-tick', 0, 0, ' style="text-anchor:middle"'));
      }
      // A query that hits a 0 rings that cell.
      const ringed = [...QUERIES.map(w => [w, s[qKeys[w]]]), [custom, custom ? s.qc : 0]].filter(([w, a]) => w && a > .01 && !lookup(w));
      ringed.forEach(([w, a]) => {const b = zeroOf(w);out.push(`<rect class="bf-zero" x="${cx(b) - CW / 2 - 2}" y="${cy(b) - 2}" width="${CW + 4}" height="${CH + 4}" rx="3"${op(a)}/>`);});
      return out.join('');
    }
  });
});

// ---------- Figure 2: how often "maybe" is wrong ----------
register('bf-rate', host => {
  const C = compact(host), W = C ? 420 : 600, H = 330, XL = C ? 62 : 64, XR = C ? 404 : 560, YT = 26, YB = 250, NMAX = 400, Mbits = 1000;
  const X = n => XL + (XR - XL) * n / NMAX, Y = v => YT + (YB - YT) * Math.min(4, -Math.log10(Math.max(v, 1e-4))) / 4;
  const at = (n, k) => oneIn(fpRate(n, Mbits, k));
  figure(host, {
    W, H,
    pushAt: [150, 170], title: 'Fuller array, more wrong maybes',
    desc: `A filter with m = 1,000 bits. The share of bits set after n items is about 1 − e^(−kn/m), and a false positive needs all k of a word's bits set. The vertical axis is logarithmic. A simulation with the hash from figure 1 (20 filters, 20,000 absent words each) gave 0.83% at n = 100, k = 7, against 0.82% from the formula. The best k is (m/n) ln 2, about 7 for 100 items.`,
    controls: slider('n', 'Items inserted n', 0, NMAX, 5, 100) + slider('k', 'Hash functions k', 1, 12, 1, 7),
    init: {n: 100, k: 7, rf: 0, rp: 0, mk: 0},
    tau: {rf: .9, rp: .9, n: .8, k: .6},
    steps: [
      {caption: 'With 1,000 bits and k = 7, each item sets up to 7 bits. The share of 1s climbs.', to: {n: 100, k: 7, rf: 1, rp: 0, mk: 0}, hold: 3.4},
      {caption: 'A wrong “maybe” needs all 7 of a word’s bits set: the share to the 7th power.', to: {rp: 1}, hold: 3.6},
      {caption: `At 100 items half the bits are 1, yet only ${at(100, 7)} lookups is a false positive.`, to: {mk: 1}, push: 1.03, hold: 4.2},
      {caption: `Keep inserting. At 300 items the filter is crowded: ${at(300, 7)} wrong.`, to: {n: 300}, hold: 4},
      {caption: `Back to 100 items with only k = 2: ${at(100, 2)}. Two bits are easy to collide on.`, to: {n: 100, k: 2}, hold: 4},
      {caption: `k = 12: ${at(100, 12)}. Too many bits per item fill the array.`, to: {k: 12}, hold: 4.5}
    ],
    format: (n, v) => String(v),
    equation: () => '\\htmlClass{fx-a}{p} \\approx \\big(\\htmlClass{fx-b}{1 - e^{-kn/m}}\\big)^{k}',
    readout: s => {const p = fpRate(s.n, Mbits, s.k);return `m          ${Mbits} bits\nn          ${Math.round(s.n)} items\nk          ${f2(s.k, 0)}\nbits set   ${f2(100 * fill(s.n, Mbits, s.k), 1)}%\nfalse pos  ${p < .001 ? f2(100 * p, 3) : f2(100 * p, 2)}%  (${oneIn(p)})`;},
    readoutAt: 'below',
    render: (s, id) => {
      const out = [];
      let g = '';
      for (let e = 0; e <= 4; e++) g += seg([XL, Y(10 ** -e)], [XR, Y(10 ** -e)], 'fx-grid');
      for (let n = 0; n <= NMAX; n += 100) g += seg([X(n), YT], [X(n), YB], 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg([XL, YB], [XR, YB], 'fx-axis'), seg([XL, YT], [XL, YB], 'fx-axis'));
      ['1', '1/10', '1/100', '1/1,000', '1/10,000'].forEach((t, e) => out.push(lab([XL - 8, Y(10 ** -e) + 4], t, 'fx-tick', 0, 0, ' text-anchor="end"')));
      for (let n = 0; n <= NMAX; n += 100) out.push(lab([X(n), YB + 18], n, 'fx-tick', 0, 0, ' text-anchor="middle"'));
      out.push(lab([XR, YB + 40], 'items inserted', 'fx-lab', 0, 0, ' text-anchor="end"'));
      const curve = (f, reveal, cls) => {
        const pts = [];
        for (let i = 0; i <= 200; i++) {const n = NMAX * i / 200;if (n > NMAX * reveal + 1e-9) break;const v = f(n);if (v < 1e-4) continue;pts.push([X(n), Y(v)]);}
        return pts.length > 1 ? `<path class="${cls}" d="M${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join('L')}"/>` : '';
      };
      out.push(curve(n => fill(n, Mbits, s.k), s.rf, 'fx-curve bf-fillc'));
      out.push(curve(n => fpRate(n, Mbits, s.k), s.rp, 'fx-curve'));
      if (s.rf > .95) out.push(lab([X(150), Y(fill(150, Mbits, s.k)) - 10], 'share of bits set', 'fx-lab fx-b', 0, 0, op((s.rf - .95) * 20)));
      if (s.rp > .95) {const yp = Y(fpRate(160, Mbits, s.k));out.push(lab([X(160) + 14, yp + 22], 'false positive rate', 'fx-lab fx-a', 0, 0, op((s.rp - .95) * 20)));}
      if (s.mk > .01) {
        const x = X(s.n), a = Y(fill(s.n, Mbits, s.k)), b = Y(fpRate(s.n, Mbits, s.k));
        out.push(`<g${op(s.mk)}>`, seg([x, YT], [x, YB], 'fx-ref'));
        out.push(`<circle class="fx-halo bf-sec" cx="${x.toFixed(1)}" cy="${a.toFixed(1)}" r="8"/><circle class="bf-secdot" cx="${x.toFixed(1)}" cy="${a.toFixed(1)}" r="3.6"/>`);
        out.push(`<circle class="fx-halo" cx="${x.toFixed(1)}" cy="${b.toFixed(1)}" r="8"/><circle class="fx-dot" cx="${x.toFixed(1)}" cy="${b.toFixed(1)}" r="3.6"/>`, '</g>');
      }
      return out.join('');
    }
  });
});

if (!document.getElementById('bf-style2')) document.head.insertAdjacentHTML('beforeend', `<style id="bf-style2">
.fx .bf-fillc{stroke:var(--mmc-second)}
.fx .bf-secdot{fill:var(--mmc-second)}.fx .fx-halo.bf-sec{fill:var(--mmc-second)}
</style>`);
