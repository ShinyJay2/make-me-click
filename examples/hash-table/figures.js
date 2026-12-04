// Why is a hash table O(1), and when does it stop being?
const {register, figure, f2, pad, seg, op, lerp, slider, compact} = globalThis.FX;

// ---------- The model ----------
// Teaching hash: add the character codes, keep the remainder. Real tables use stronger mixing.
const codes = w => [...w].map(c => c.charCodeAt(0));
const sumHash = w => codes(w).reduce((a, c) => a + c, 0);
const WORDS = ['cat', 'fox', 'bee', 'cow', 'dog', 'owl'];   // owl collides with dog in bucket 2
const B1 = 8;
const bucketOf = w => sumHash(w) % B1;

// Chain position of each key: how many earlier keys share its bucket.
function chainPos(keys, bucket) {
  const count = {};
  return keys.map(k => {const b = bucket(k);count[b] = (count[b] ?? -1) + 1;return count[b];});
}

// 48 fixed 32-bit hash values from a seeded xorshift generator, for the load-factor figure.
const HASHES = (() => {let s = 2463534242;return Array.from({length: 48}, () => {s ^= s << 13;s >>>= 0;s ^= s >>> 17;s ^= s << 5;s >>>= 0;return s;});})();
const buckets = level => 16 << level;   // 16, 32, 64

const style = document.createElement('style');
style.textContent = `
.fx .ht-box{fill:none;stroke:var(--mmc-muted);stroke-width:1}
.fx .ht-key{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .ht-key.on{fill:color-mix(in srgb,var(--mmc-accent) 16%,var(--mmc-bg));stroke:var(--mmc-accent);stroke-width:1.4}
.fx .ht-key.hit{fill:color-mix(in srgb,var(--mmc-accent) 34%,var(--mmc-bg));stroke:var(--mmc-accent);stroke-width:1.6}
.fx .ht-word{font:italic calc(15px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-text);text-anchor:middle}
.fx .ht-idx{font:calc(12px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-muted);text-anchor:end}
.fx .ht-link{stroke:var(--mmc-muted);stroke-width:1;fill:none}
.fx .ht-hash{stroke:var(--mmc-accent);stroke-width:1.4;fill:none;stroke-dasharray:4 3}
.fx .ht-cell{fill:color-mix(in srgb,var(--mmc-muted) 14%,var(--mmc-bg));stroke:var(--mmc-muted);stroke-width:.7}
.fx .ht-cell.worst{fill:color-mix(in srgb,var(--mmc-accent) 24%,var(--mmc-bg));stroke:var(--mmc-accent)}
.fx .ht-slot{stroke:var(--mmc-muted);stroke-width:.8}
.fx .ht-avg{stroke:var(--mmc-second);stroke-width:1.4;stroke-dasharray:5 4}
`;
document.head.appendChild(style);

// Phone legibility: when the drawing is shown below ~90% of its view box, enlarge label text so the
// smallest (12 px) labels render at about 10 px. Applied after figure(), which sets its own default.
const legible = (host, W, min = 10) => {const r = (host.clientWidth || W) / W;if (r < .9) host.style.setProperty('--fx-ts', Math.max(+getComputedStyle(host).getPropertyValue('--fx-ts') || 1, min / (12 * r)).toFixed(2));};

// ---------- Figure 1: from key to bucket ----------
register('ht-buckets', host => {
  const rowY = b => 30 + b * 34, X0 = 150, CW = 70, GAP = 30, cellX = p => X0 + 30 + p * (CW + GAP);  // chain cells
  const pos = chainPos(WORDS, bucketOf);
  const LOOK = 5;  // look up "owl"
  const FW = 480;
  figure(host, {
    W: 480, H: 296,
    title: 'A hash turns a key into a bucket number',
    desc: 'Eight buckets and a teaching hash: add the character codes, keep the remainder after dividing by 8. Real hash functions mix the bits far better, but the idea is the same: the key itself says where to look, so other buckets are never searched.',
    init: {n: 0, look: 0, probe: 0},
    tau: {n: .55, probe: .5},
    steps: [
      {caption: 'Eight empty buckets, numbered 0 to 7.', to: {n: 0, look: 0, probe: 0}, hold: 2},
      {caption: 'Hash a key: add its letter codes, keep the remainder after dividing by 8.', to: {n: 1}},
      {caption: 'Every key goes straight to its own bucket. Nothing is searched.', to: {n: 4}},
      {caption: '"owl" also lands in bucket 2: a collision. The two keys form a chain.', to: {n: 6}, hold: 4},
      {caption: 'Look up "owl": hash it, jump to bucket 2, walk the chain. Two probes.', to: {look: 1, probe: 2}, push: true, hold: 4.5}
    ],
    equation: (k, t) => {
      if (k === 0) return 'h(\\text{key}) = \\Big(\\textstyle\\sum \\text{character codes}\\Big) \\bmod 8';
      const w = WORDS[k === 4 ? LOOK : Math.max(0, Math.round(t.n) - 1)];
      return `h(\\text{${w}}) = ${codes(w).join(' + ')} = ${sumHash(w)},\\quad ${sumHash(w)} \\bmod 8 = \\htmlClass{fx-a}{${bucketOf(w)}}`;
    },
    readout: s => {
      const n = Math.round(s.n), last = WORDS[Math.max(0, n - 1)];
      return s.look > .5
        ? `lookup  "owl"\nbucket  ${bucketOf('owl')}\nprobes  ${Math.min(2, Math.round(s.probe))}`
        : `keys    ${n}\nbuckets ${B1}${n ? `\nlast    "${last}" → ${bucketOf(last)}` : ''}`;
    },
    render: s => {
      const out = [];
      for (let b = 0; b < B1; b++) {
        const y = rowY(b);
        out.push(`<text class="ht-idx" x="${X0 - 10}" y="${y + 5}">${b}</text>`, `<rect class="ht-box" x="${X0}" y="${y - 11}" width="16" height="22" rx="2"/>`);
      }
      const shown = Math.floor(s.n + 1e-6), frac = s.n - shown;
      WORDS.forEach((w, i) => {
        if (i > shown || (i === shown && frac < .02)) return;
        const f = i < shown ? 1 : frac, b = bucketOf(w), y = rowY(b), x = lerp(470 - CW, cellX(pos[i]), f);
        const from = pos[i] === 0 ? X0 + 16 : cellX(pos[i] - 1) + CW;
        if (f > .9) out.push(`<g${op((f - .9) * 10)}><path class="ht-link" d="M${from},${y}H${x - 3}"/><path class="ht-link" d="M${x - 8},${y - 4}L${x - 3},${y}L${x - 8},${y + 4}"/></g>`);
        let cls = 'ht-key';
        if (s.look > .5) {if (b === bucketOf('owl') && s.probe >= pos[i] + .6) cls += i === LOOK ? ' hit' : ' on';}
        else if (i === Math.round(s.n) - 1) cls += ' on';
        out.push(`<g${op(f)}><rect class="${cls}" x="${x.toFixed(1)}" y="${y - 12}" width="${CW}" height="24" rx="3"/><text class="ht-word" x="${(x + CW / 2).toFixed(1)}" y="${y + 5}">${w}</text></g>`);
      });
      // The key being placed or looked up, its hash, and a dashed jump straight to its bucket.
      const cur = s.look > .5 ? WORDS[LOOK] : (Math.round(s.n) > 0 ? WORDS[Math.round(s.n) - 1] : null);
      if (cur) {
        const y = rowY(bucketOf(cur)), ym = rowY(3.5), o = s.look > .5 ? s.look : Math.min(1, s.n);
        out.push(`<g${op(o)}><text class="ht-word" x="44" y="${ym - 4}" style="fill:var(--mmc-accent)">${cur}</text>`
          + `<text class="fx-tick" x="44" y="${ym + 14}" text-anchor="middle">${sumHash(cur)} mod 8</text>`
          + `<path class="ht-hash" d="M78,${ym}C${X0 - 50},${ym} ${X0 - 60},${y} ${X0 - 26},${y}"/>`
          + `<path class="ht-link" style="stroke:var(--mmc-accent)" d="M${X0 - 31},${y - 4}L${X0 - 26},${y}L${X0 - 31},${y + 4}"/></g>`);
      }
      return out.join('');
    }
  });
  legible(host, FW);
});

// ---------- Figure 2: load factor and resizing ----------
register('ht-load', host => {
  // On a phone: a narrower, taller drawing so 64 thin columns and short chains stay visible.
  const small = compact(host), X0 = 16, WD = small ? 344 : 540, BASE = small ? 196 : 150, CH = small ? 23 : 16;
  // Every key's bucket and chain position at one table size.
  const layout = (level, n) => {
    const m = buckets(level), count = new Array(m).fill(0);
    return HASHES.slice(0, n).map(h => {const b = h % m;return {b, r: count[b]++};});
  };
  const stats = (level, n) => {
    const m = buckets(level), L = layout(level, n), count = new Array(m).fill(0);
    L.forEach(k => count[k.b]++);
    const worst = Math.max(0, ...count), hit = n ? L.reduce((a, k) => a + k.r + 1, 0) / n : 0;
    return {m, alpha: n / m, worst, worstB: count.indexOf(worst), hit};
  };
  const FW = small ? 392 : 600;
  figure(host, {
    W: small ? 392 : 600, H: small ? 230 : 184,
    pushAt: [150, 100], title: 'Chains grow with the load factor; resizing shrinks them',
    desc: 'The same 48 keys, placed by fixed 32-bit hash values. Each cell is one key and each column one bucket; the longest chain is highlighted and the dashed line marks the average chain length. A lookup walks one chain, so its cost is the chain length. With n keys in m buckets the average chain length is the load factor α = n / m, and a successful lookup takes about 1 + α/2 probes. Doubling the table whenever α passes a threshold keeps α bounded, which is what makes the cost O(1). Java’s HashMap, for example, resizes at 0.75.',
    controls: slider('n', 'Keys stored', 4, 48, 1, 8) + slider('g', 'Table size', 0, 2, 1, 0),
    format: (name, v) => name === 'n' ? `${v}` : `${16 << +v} buckets`,
    init: {n: 8, g: 0},
    tau: {n: .9, g: 1.1},
    steps: [
      {caption: '8 keys, 16 buckets: α = 0.5. The dashed line is the average chain length, α.', to: {n: 8, g: 0}, hold: 2.6},
      {caption: '16 keys: α = 1. One key per bucket on average, a few more by chance.', to: {n: 16}},
      {caption: '48 keys, still 16 buckets: α = 3. Lookups now walk chains, not one cell.', to: {n: 48}, push: 1.03, hold: 4},
      {caption: 'Double to 32 buckets and rehash. Each key moves to h mod 32.', to: {g: 1}, hold: 4},
      {caption: 'Double again: α = 0.75. Rare doublings keep inserts O(1) on average.', to: {g: 2}, hold: 4.5}
    ],
    equation: () => '\\text{probes} \\approx 1 + \\frac{\\htmlClass{fx-b}{\\alpha}}{2}, \\qquad \\htmlClass{fx-b}{\\alpha} = \\frac{n}{m}',
    readout: s => {
      const st = stats(Math.round(s.g), Math.round(s.n));
      return `n = ${pad(Math.round(s.n), 3)} m = ${st.m}\nα = n/m        ${f2(st.alpha)}\nprobes (avg)   ${f2(st.hit)}\n  expected     ${f2(1 + st.alpha / 2)}\nlongest chain  ${st.worst}`;
    },
    render: s => {
      const out = [], L0 = Math.min(1, Math.floor(s.g + 1e-6)), L1 = L0 + 1, f = Math.max(0, Math.min(1, s.g - L0));
      const nShow = Math.ceil(s.n - 1e-6), frac = s.n - Math.floor(s.n + 1e-6);
      const A = layout(L0, nShow), Bl = layout(L1, nShow), wA = WD / buckets(L0), wB = WD / buckets(L1), w = lerp(wA, wB, f);
      const st = stats(f < .5 ? L0 : L1, nShow);
      // bucket boundaries along the base, crossfading between table sizes
      for (const [lv, o] of [[L0, 1 - f], [L1, f]]) {
        if (o < .02) continue;
        const m = buckets(lv), bw = WD / m;
        let g = '';
        for (let b = 0; b <= m; b++) g += `<line class="ht-slot" x1="${(X0 + b * bw).toFixed(1)}" y1="${BASE}" x2="${(X0 + b * bw).toFixed(1)}" y2="${BASE + 5}"/>`;
        out.push(`<g${op(o)}>${g}<text class="fx-tick" x="${X0}" y="${BASE + 21}">bucket 0</text><text class="fx-tick" x="${X0 + WD}" y="${BASE + 21}" text-anchor="end">${m - 1}</text></g>`);
      }
      out.push(seg([X0, BASE], [X0 + WD, BASE], 'fx-axis'));
      for (let i = 0; i < nShow; i++) {
        const a = A[i], b = Bl[i], x = lerp(X0 + a.b * wA, X0 + b.b * wB, f), y = BASE - 1 - (lerp(a.r, b.r, f) + 1) * CH;
        const worst = (f < .5 ? a.b : b.b) === st.worstB;
        out.push(`<rect class="ht-cell${worst ? ' worst' : ''}" x="${(x + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, w - 2).toFixed(1)}" height="${CH - 2}" rx="1.5"${i === nShow - 1 && frac > .02 ? op(frac) : ''}/>`);
      }
      // average chain length = load factor
      const alpha = s.n / lerp(buckets(L0), buckets(L1), f), ya = BASE - alpha * CH;
      out.push(seg([X0, ya], [X0 + WD + 4, ya], 'ht-avg'), `<text class="fx-lab fx-b" x="${X0 + WD + 10}" y="${(ya + 5).toFixed(1)}">α</text>`);
      return out.join('');
    }
  });
  legible(host, FW);
});
