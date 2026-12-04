// Why does binary search need only log₂ n steps?
const {register, figure, f2, seg, lab, op, slider, choice, compact} = globalThis.FX;

// ---------- The model ----------
// 64 sorted, distinct numbers from a seeded generator.
const N = 64;
const A = (() => {let s = 7, v = 2;return Array.from({length: N}, () => {s = (Math.imul(s, 1103515245) + 12345) >>> 0;v += 1 + (s >>> 16) % 5;return v;});})();

// Standard binary search, recording every comparison.
function search(t) {
  const trace = [];let lo = 0, hi = N - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, v = A[mid], rel = v === t ? '=' : v < t ? '<' : '>';
    trace.push({lo, hi, mid, v, rel});
    if (rel === '=') return {trace, found: mid};
    if (rel === '<') lo = mid + 1;else hi = mid - 1;
  }
  return {trace, found: -1, lo, hi};
}
// Targets: a value that takes the most comparisons, and a value that is not in the array.
// A target that needs at least 6 comparisons and changes direction most, so both halves get dropped.
const PRESENT = (() => {let best = -1, bi = 0;A.forEach((v, i) => {const tr = search(v).trace, turns = tr.slice(1).filter((c, j) => c.rel !== '=' && c.rel !== tr[j].rel).length, score = (tr.length >= 6 ? 100 : 0) + turns * 10 + tr.length;if (score > best) {best = score;bi = i;}});return A[bi];})();
const MISSING = (() => {for (let i = 40; i < N - 1; i++) if (A[i + 1] - A[i] > 1 && search(A[i] + 1).trace.length >= 6) return A[i] + 1;return A[N - 1] + 1;})();
const runs = {present: search(PRESENT), missing: search(MISSING)};
const fmt = n => Math.round(n).toLocaleString('en-US');

const style = document.createElement('style');
style.textContent = `
.fx .bs-bar{fill:color-mix(in srgb,var(--mmc-muted) 22%,var(--mmc-bg));stroke:var(--mmc-muted);stroke-width:.6}
.fx .bs-bar.mid{fill:color-mix(in srgb,var(--mmc-accent) 40%,var(--mmc-bg));stroke:var(--mmc-accent);stroke-width:1.2}
.fx .bs-bar.hit{fill:var(--mmc-accent);stroke:var(--mmc-accent)}
.fx .bs-target{stroke:var(--mmc-second);stroke-width:1.3;stroke-dasharray:5 4}
.fx .bs-brk{stroke:var(--mmc-accent);stroke-width:1.4;fill:none}
.fx .bs-rung{fill:color-mix(in srgb,var(--mmc-accent) 20%,var(--mmc-bg));stroke:var(--mmc-accent);stroke-width:1}
.fx .bs-lin{fill:color-mix(in srgb,var(--mmc-muted) 22%,var(--mmc-bg));stroke:var(--mmc-muted);stroke-width:1}
.fx .bs-bin{fill:var(--mmc-accent);stroke:var(--mmc-accent);stroke-width:1}
`;
document.head.appendChild(style);

// Phone legibility: when the drawing is shown below ~90% of its view box, enlarge label text so the
// smallest (12 px) labels render at about 10 px. Applied after figure(), which sets its own default.
const legible = (host, W, min = 10) => {const r = (host.clientWidth || W) / W;if (r < .9) host.style.setProperty('--fx-ts', Math.max(+getComputedStyle(host).getPropertyValue('--fx-ts') || 1, min / (12 * r)).toFixed(2));};

// ---------- Figure 1: the interval halves ----------
register('bs-halving', host => {
  const X0 = 30, BW = 8.5, BASE = 214, HS = 150 / A[N - 1];
  const bx = i => X0 + i * BW, by = v => BASE - v * HS;
  // One sequence per target: the setup, then one step per comparison, then the result.
  const steps = [];
  for (const key of ['present', 'missing']) {
    const {trace, found} = runs[key], t = key === 'present' ? PRESENT : MISSING;
    steps.push({caption: `64 sorted numbers. Find ${t}. It could be anywhere: 64 candidates.`, to: {target: key, lo: 0, hi: N - 1, mid: 31, midOn: 0, done: 0, k: 0, gap: 0}, hold: 2.4});
    trace.forEach((c, i) => {
      const left = c.hi - c.lo + 1;
      const verdict = c.rel === '=' ? `${c.v} = ${t}: found it.` : c.rel === '<' ? `${c.v} < ${t}, so drop the left half.` : `${c.v} > ${t}, so drop the right half.`;
      steps.push({caption: `${i ? `${left} left. ` : ''}Middle is ${verdict}`, to: {lo: c.lo, hi: c.hi, mid: c.mid, midOn: 1, k: i + 1, done: c.rel === '=' ? 1 : 0}, push: c.rel === '=', hold: c.rel === '=' ? 4.5 : 2.6});
    });
    if (found < 0) steps.push({caption: `Nothing left: ${t} would sit between ${A[runs.missing.hi]} and ${A[runs.missing.lo]}, so it is absent.`, to: {lo: runs.missing.lo, hi: runs.missing.hi, midOn: 0, k: trace.length, gap: 1}, push: true, hold: 4.5});
  }
  const FW = 600;
  figure(host, {
    W: 600, H: 262,
    title: 'Each comparison throws away half of what is left',
    desc: `The bars are the 64 sorted numbers, as tall as their values; the dashed line is the target. Because the array is sorted, one comparison with the middle number tells which half the target must be in, so the other half is never looked at again. Found or not, it takes at most 7 comparisons here; a linear scan may need all 64.`,
    controls: choice('target', 'Search for', [['present', `${PRESENT} (in the array)`], ['missing', `${MISSING} (not in the array)`]]),
    init: {target: 'present', lo: 0, hi: N - 1, mid: 31, midOn: 0, done: 0, k: 0, gap: 0},
    tau: {lo: .55, hi: .55, mid: .45},
    steps,
    equation: (k, t) => {
      const run = runs[t.target], c = Math.round(t.k), list = run.trace.slice(0, Math.max(1, c)).map(x => x.hi - x.lo + 1);
      if (run.found < 0 && c === run.trace.length && t.midOn < .5) list.push(0);
      return `\\text{candidates: } ${list.map((x, i) => i === list.length - 1 ? `\\htmlClass{fx-a}{${x}}` : x).join(' \\to ')}`;
    },
    readout: s => {
      const t = s.target === 'present' ? PRESENT : MISSING, lo = Math.round(s.lo), hi = Math.round(s.hi);
      return `target       ${t}\ncandidates   ${Math.max(0, hi - lo + 1)}\ncomparisons  ${Math.round(s.k)}`;
    },
    render: s => {
      const t = s.target === 'present' ? PRESENT : MISSING, out = [];
      out.push(seg([X0 - 6, BASE], [bx(N) + 4, BASE], 'fx-axis'));
      const mid = Math.round(s.mid);
      for (let i = 0; i < N; i++) {
        const inside = i >= s.lo - .5 && i <= s.hi + .5, isMid = s.midOn > .5 && i === mid;
        const cls = 'bs-bar' + (isMid ? (s.done > .5 ? ' hit' : ' mid') : '');
        out.push(`<rect class="${cls}" x="${(bx(i) + .8).toFixed(1)}" y="${by(A[i]).toFixed(1)}" width="${BW - 1.6}" height="${(A[i] * HS).toFixed(1)}" rx="1"${inside || isMid ? '' : op(.18)}/>`);
      }
      // target line and its value
      const yt = by(t);
      out.push(seg([X0 - 6, yt], [bx(N) + 4, yt], 'bs-target'), lab([X0 - 4, yt - 7], `target ${t}`, 'fx-lab fx-b'));
      // the live interval as a bracket under the bars
      if (s.hi >= s.lo - .5) {
        const x1 = bx(s.lo) + 1, x2 = bx(s.hi + 1) - 1, y = BASE + 14;
        out.push(`<path class="bs-brk" d="M${x1.toFixed(1)},${y - 6}V${y}H${x2.toFixed(1)}V${y - 6}"/>`);
      }
      // the comparison above the middle bar
      if (s.midOn > .02) {
        const v = A[mid], rel = v === t ? '=' : v < t ? '<' : '>', x = bx(mid) + BW / 2, y = Math.min(by(v), yt) - 14;
        out.push(`<g${op(s.midOn)}>${lab([x, y], `${v} ${rel} ${t}`, 'fx-lab fx-a', 0, 0, ' text-anchor="middle"')}</g>`);
      }
      // where a missing target would have to be
      if (s.gap > .02 && s.target === 'missing') {
        const x = bx(runs.missing.lo);
        out.push(`<g${op(s.gap)}>` + seg([x, BASE + 4], [x, yt - 4], 'bs-brk') + lab([x, BASE + 22], `${t} would go here`, 'fx-lab fx-a', 0, 0, ' text-anchor="middle"') + '</g>');
      }
      out.push(lab([X0, BASE + 34], 'index 0', 'fx-tick'), lab([bx(N), BASE + 34], '63', 'fx-tick', 0, 0, ' text-anchor="end"'));
      return out.join('');
    }
  });
  legible(host, FW);
});

// ---------- Figure 2: counting the halvings ----------
register('bs-count', host => {
  const small = compact(host), LX = small ? 66 : 46, BWID = small ? 300 : 330, TOP = 40, SPAN = 250;
  const FW = 480;
  figure(host, {
    W: 480, H: 392,
    title: 'Halving reaches 1 after log₂ n steps',
    desc: 'Each row is what is left after one more comparison: n, n/2, n/4 and so on, drawn to scale. The number of rows is how many times n can be halved before one item remains, which is log₂ n. For sizes that are not powers of two, and counting the final equality check, the worst case is ⌊log₂ n⌋ + 1 comparisons; the growth is the same.',
    controls: slider('k', 'Array size n = 2ᵏ', 1, 20, 1, 6),
    format: (name, v) => `n = ${fmt(2 ** +v)}`,
    init: {k: 6, rows: 0, cmp: 0},
    tau: {k: .8, rows: 1.2, cmp: .6},
    steps: [
      {caption: 'Start with n = 64 candidates.', to: {k: 6, rows: 0, cmp: 0}, hold: 1.8},
      {caption: 'Each comparison halves what is left. Six halvings reach 1: log₂ 64 = 6.', to: {rows: 6}, hold: 3.6},
      {caption: 'Doubling n adds just one row. 1,024 items need 10 halvings.', to: {k: 10, rows: 10}, hold: 3.6},
      {caption: 'A million items: just 20 halvings.', to: {k: 20, rows: 20}, push: true, hold: 3.6},
      {caption: 'A linear scan may need all 1,048,576 checks. Binary search needs about 20.', to: {cmp: 1}, hold: 5}
    ],
    onInput: (t, name, v) => {if (name === 'k') t.rows = +v;},
    equation: (k, t) => `\\underbrace{n \\to \\tfrac{n}{2} \\to \\tfrac{n}{4} \\to \\cdots \\to 1}_{\\log_2 n \\text{ halvings}} \\qquad \\log_2 ${fmt(2 ** Math.round(t.k)).replace(/,/g, '{,}')} = \\htmlClass{fx-a}{${Math.round(t.k)}}`,
    readout: s => {
      const k = Math.round(s.k), n = 2 ** k;
      return `n            ${fmt(n)}\nlog₂ n       ${k}\nbinary, worst ${k + 1}\nlinear, worst ${fmt(n)}`;
    },
    render: s => {
      const out = [], K = s.k, rh = Math.min(26, SPAN / (K + 1)), n = 2 ** Math.round(K);
      const step = rh < 15 ? (rh < 9 ? 4 : 2) : 1;   // label fewer rows when they get thin
      for (let r = 0; r <= Math.ceil(K - 1e-6); r++) {
        const vis = Math.max(0, Math.min(1, s.rows + 1 - r)) * Math.max(0, Math.min(1, K + 1 - r));
        if (vis < .02) continue;
        const y = TOP + r * rh, w = Math.max(1.5, BWID * 2 ** -r), size = n / 2 ** r, show = r % step === 0 || size === 1;
        out.push(`<g${op(vis)}><rect class="bs-rung" x="${LX}" y="${(y + rh * .18).toFixed(1)}" width="${w.toFixed(1)}" height="${(rh * .64).toFixed(1)}" rx="1.5"/>`
          + (show ? lab([LX - 10, y + rh / 2 + 4], String(r), 'fx-tick', 0, 0, ' text-anchor="end"') + lab([LX + w + 8, y + rh / 2 + 4], fmt(size), 'fx-tick') : '') + '</g>');
      }
      out.push(lab([LX - 10, TOP - 8], 'step', 'fx-tick', 0, 0, ' text-anchor="end"'), lab([LX, TOP - 8], 'candidates left', 'fx-tick'));
      // linear scan versus binary search, to the same scale
      if (s.cmp > .02) {
        const y = TOP + SPAN + 30, k = Math.round(K);
        out.push(`<g${op(s.cmp)}>`
          + lab([LX - 10, y + 12], 'linear', 'fx-tick', 0, 0, ' text-anchor="end"') + `<rect class="bs-lin" x="${LX}" y="${y}" width="${BWID}" height="16" rx="2"/>` + lab([LX + BWID + 8, y + 12], fmt(n), 'fx-tick')
          + lab([LX - 10, y + 40], 'binary', 'fx-tick fx-a', 0, 0, ' text-anchor="end"') + `<rect class="bs-bin" x="${LX}" y="${y + 28}" width="${Math.max(1.5, BWID * (k + 1) / n).toFixed(1)}" height="16" rx="1"/>` + lab([LX + Math.max(1.5, BWID * (k + 1) / n) + 8, y + 40], String(k + 1), 'fx-tick fx-a')
          + '</g>');
      }
      return out.join('');
    }
  });
  legible(host, FW);
});
