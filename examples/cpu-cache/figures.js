// Why is looping over rows faster than columns?
const {register, figure, pad, seg, lab, op, slider, choice} = globalThis.FX;

// ---- Model: a 6 x 8 array of 8-byte numbers, row-major, 64-byte lines (8 elements), LRU cache.
const ROWS = 6, COLS = 8, LINE = 8;
const addr = (i, j) => i * COLS + j;                 // row-major: a row is contiguous
const lineOf = a => Math.floor(a / LINE);
const order = mode => {const o = [];if (mode === 'row') {for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) o.push([i, j]);} else {for (let j = 0; j < COLS; j++) for (let i = 0; i < ROWS; i++) o.push([i, j]);}return o;};
// Run the first n accesses through an LRU cache that holds `cap` lines.
function simulate(mode, n, cap) {
  const seq = order(mode), lru = [], result = [];   // lru: most recently used last
  let hits = 0, misses = 0, evicted = null;
  for (let k = 0; k < n; k++) {
    const [i, j] = seq[k], L = lineOf(addr(i, j)), at = lru.indexOf(L);
    evicted = null;
    if (at >= 0) {hits++;lru.splice(at, 1);} else {misses++;if (lru.length >= cap) evicted = lru.shift();}
    lru.push(L);
    result.push(at >= 0);
  }
  return {seq, lru, result, hits, misses, evicted, cur: n ? seq[n - 1] : null, next: seq[n] || null};
}

if (!document.getElementById('cc-style')) {
  const st = document.createElement('style');st.id = 'cc-style';
  st.textContent = `.fx .cc-cell{fill:none;stroke:var(--mmc-grid);stroke-width:.7}
.fx .cc-box{fill:none;stroke:var(--mmc-muted);stroke-width:1}
.fx .cc-hit{fill:var(--mmc-second);fill-opacity:.32}
.fx .cc-miss{fill:var(--mmc-accent);fill-opacity:.55}
.fx .cc-cur{fill:none;stroke:var(--mmc-text);stroke-width:1.6}
.fx .cc-live{fill:var(--mmc-accent);fill-opacity:.07;stroke:var(--mmc-accent);stroke-width:1.1}
.fx .cc-arc{fill:none;stroke:var(--mmc-text);stroke-width:1.2;stroke-dasharray:4 3}
.fx .cc-load{stroke:var(--mmc-accent);stroke-width:1;stroke-opacity:.55;stroke-dasharray:2 3}
.fx .cc-h{font:600 calc(10.5px * var(--fx-ts, 1) * var(--cc-n, 1)) var(--mmc-ui);letter-spacing:.12em;text-transform:uppercase;fill:var(--mmc-muted)}`;
  document.head.appendChild(st);
}

register('cache-order', host => {
  // Desktop: array and cache side by side, memory strip below. Phone: everything stacked in one column.
  const narrow = globalThis.FX.compact(host);
  host.style.setProperty('--cc-n', narrow ? '1.2' : '1');
  const W = narrow ? 400 : 640, H = narrow ? 604 : 384;
  const C = 24, gx = narrow ? 40 : 46, gy = narrow ? 50 : 62;        // array grid
  const cx = narrow ? 40 : 330, cy = narrow ? 262 : 62, cc = 18, ch = 24;  // cache slots
  const mx = narrow ? 32 : 44, my = narrow ? 548 : 332, mc = narrow ? 7 : 11.5;  // memory strip
  const head = narrow ? [26, cy - 16, my - 66] : [30, 30, my - 74];   // y of the three section headings
  const cellA = (i, j) => [gx + j * C, gy + i * C];
  const cellM = a => [mx + a * mc, my];
  figure(host, {
    W, H,
    pushAt: [200, 150], title: 'Same 48 reads, different order',
    desc: 'Reduced scale: a 6 × 8 array of 8-byte numbers, 64-byte cache lines (8 elements each) and a cache that holds 4 lines with least-recently-used eviction. A real L1 cache holds hundreds of lines, but real arrays are far larger, so a column walk still needs a new line on almost every read. Hardware prefetchers soften the gap but do not remove it. A cache hit takes about a nanosecond; a trip to main memory takes tens of nanoseconds.',
    controls: choice('mode', 'Loop order', [['row', 'Row by row: for i, then j'], ['col', 'Column by column: for j, then i']]) + slider('cap', 'Cache size (lines)', 2, 8, 1, 4),
    init: {mode: 'row', t: 0, cap: 4, stride: 0},
    tau: {t: .9, stride: .5},
    steps: [
      {caption: 'A 6 × 8 array. In memory it is stored one row after another.', to: {mode: 'row', t: 0, cap: 4, stride: 0}, hold: 2.6},
      {caption: 'Read a[0][0]: a miss. Its whole 8-element line enters the cache.', to: {t: 1}},
      {caption: 'The next 7 reads are in that same line: 7 hits.', to: {t: 8}, hold: 3},
      {caption: 'Row order steps +1 in memory, so each loaded line is used fully.', to: {t: 10, stride: 1}, hold: 4},
      {caption: 'All 48 reads: 6 misses, 42 hits. One miss per line.', to: {t: 48, stride: 0}, push: 1.03, hold: 4.5},
      {caption: 'Same array, now read down each column.', to: {mode: 'col', t: 0, cap: 4, stride: 0}, hold: 2.6},
      {caption: 'Read a[0][0]: a miss, and its line comes in.', to: {t: 1}},
      {caption: 'a[1][0] is 8 elements further on, in a different line: another miss.', to: {t: 2, stride: 1}, hold: 4},
      {caption: 'Each read down the column needs a new line. The cache overflows.', to: {t: 6, stride: 0}, hold: 3.5},
      {caption: 'Back to the top for column 1: row 0\u2019s line is gone. Miss again.', to: {t: 7}, hold: 4},
      {caption: 'All 48 reads miss: each line is loaded 8 times for one element each.', to: {t: 48}, push: 1.03, hold: 4.5},
      {caption: 'With room for all 6 lines, columns would hit. Real arrays never fit.', to: {cap: 8, t: 48}, hold: 4.5}
    ],
    format: (n, v) => v,
    equation: (k, t) => t.mode === 'row'
      ? '\\text{addr}(i,\\,j{+}1)=\\text{addr}(i,j)\\htmlClass{fx-b}{\\;+\\;1}'
      : '\\text{addr}(i{+}1,\\,j)=\\text{addr}(i,j)\\htmlClass{fx-a}{\\;+\\;8}',
    readout: s => {const n = Math.round(s.t), r = simulate(s.mode, n, Math.round(s.cap));
      return `reads     ${pad(n, 2)} / 48\nhits      ${r.hits}\nmisses    ${r.misses}\nhit rate  ${n ? Math.round(100 * r.hits / n) + '%' : '-'}`;},
    render: s => {
      const n = Math.round(s.t), cap = Math.round(s.cap), r = simulate(s.mode, n, cap), out = [];
      const lastHit = n ? r.result[n - 1] : null;
      // The array, as the program sees it.
      out.push(lab([gx, head[0]], 'The array, as the code sees it', 'cc-h'));
      for (let j = 0; j < COLS; j++) out.push(lab([gx + j * C + C / 2, gy - 8], j, 'fx-tick', 0, 0, ' text-anchor="middle"'));
      for (let i = 0; i < ROWS; i++) out.push(lab([gx - 9, gy + i * C + C / 2 + 4], i, 'fx-tick', 0, 0, ' text-anchor="end"'));
      out.push(lab([gx + COLS * C + 8, gy - 6], 'j', 'fx-lab'), lab([gx - 30, gy + ROWS * C], 'i', 'fx-lab'));
      r.result.forEach((hit, k) => {const [x, y] = cellA(...r.seq[k]);out.push(`<rect class="${hit ? 'cc-hit' : 'cc-miss'}" x="${x + 1}" y="${y + 1}" width="${C - 2}" height="${C - 2}" rx="1.5"/>`);});
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {const [x, y] = cellA(i, j);out.push(`<rect class="cc-cell" x="${x}" y="${y}" width="${C}" height="${C}"/>`);}
      out.push(`<rect class="cc-box" x="${gx}" y="${gy}" width="${COLS * C}" height="${ROWS * C}"/>`);
      if (r.cur) {
        const [x, y] = cellA(...r.cur);
        out.push(`<rect class="cc-cur" x="${x}" y="${y}" width="${C}" height="${C}" rx="2"/>`);
        out.push(lab([gx, gy + ROWS * C + 24], `read a[${r.cur[0]}][${r.cur[1]}]: ${lastHit ? 'hit' : 'miss'}`, lastHit ? 'fx-lab fx-b' : 'fx-lab fx-a'));
      }
      // Cache slots, most recently used at the top.
      out.push(lab([cx, head[1]], `Cache: ${cap} lines`, 'cc-h'));
      const slots = [...r.lru].reverse(), gap = cap > 6 ? 3 : 6, sh = cap > 6 ? 22 : ch;
      for (let k = 0; k < cap; k++) {
        const y = cy + k * (sh + gap), L = slots[k];
        out.push(`<rect class="${L !== undefined ? 'cc-live' : 'cc-box'}" x="${cx}" y="${y}" width="${LINE * cc}" height="${sh}" rx="2"${L === undefined ? ' stroke-dasharray="3 3" opacity=".55"' : ''}/>`);
        for (let e = 1; e < LINE; e++) out.push(seg([cx + e * cc, y], [cx + e * cc, y + sh], 'cc-cell'));
        if (L !== undefined) {
          out.push(lab([cx + LINE * cc + 12, y + sh / 2 + 4], `line ${L}`, 'fx-tick'), lab([cx + LINE * cc + 58, y + sh / 2 + 4], `= row ${L}`, 'fx-tick', 0, 0, ' opacity=".6"'));
          if (r.cur && lineOf(addr(...r.cur)) === L) {const e = addr(...r.cur) % LINE;out.push(`<rect class="cc-cur" x="${cx + e * cc}" y="${y}" width="${cc}" height="${sh}" rx="2"/>`);}
        } else out.push(lab([cx + LINE * cc + 12, y + sh / 2 + 4], 'empty', 'fx-tick', 0, 0, ' opacity=".5"'));
      }
      if (r.evicted !== null) out.push(lab([cx, cy + cap * (sh + gap) + 14], `line ${r.evicted} evicted to make room`, 'fx-tick fx-a'));
      // Memory: 48 elements in address order, grouped into 6 lines.
      out.push(lab([mx, head[2]], 'Memory, one address after another', 'cc-h'));
      r.result.forEach((hit, k) => {const [x, y] = cellM(addr(...r.seq[k]));out.push(`<rect class="${hit ? 'cc-hit' : 'cc-miss'}" x="${x + .8}" y="${y + .8}" width="${mc - 1.6}" height="20.4" rx="1"/>`);});
      for (let a = 1; a < ROWS * COLS; a++) {const [x] = cellM(a);out.push(seg([x, my], [x, my + 22], a % LINE ? 'cc-cell' : 'cc-box'));}
      out.push(`<rect class="cc-box" x="${mx}" y="${my}" width="${ROWS * COLS * mc}" height="22"/>`);
      for (let L = 0; L < ROWS; L++) out.push(lab([mx + (L * LINE + LINE / 2) * mc, my + 38], `line ${L}`, r.lru.includes(L) ? 'fx-tick fx-a' : 'fx-tick', 0, 0, ' text-anchor="middle"'));
      if (r.cur) {const [x] = cellM(addr(...r.cur));out.push(`<rect class="cc-cur" x="${x}" y="${my}" width="${mc}" height="22" rx="1"/>`);}
      // Lines currently in the cache are outlined in memory too.
      for (const L of r.lru) out.push(`<rect class="cc-live" x="${mx + L * LINE * mc}" y="${my - 3}" width="${LINE * mc}" height="28" rx="2" fill-opacity="0"/>`);
      // Stride: where the next read lands in memory.
      if (s.stride > .01 && r.cur && r.next) {
        const a0 = addr(...r.cur), a1 = addr(...r.next), x0 = cellM(a0)[0] + mc / 2, x1 = cellM(a1)[0] + mc / 2, h = 10 + Math.min(32, Math.abs(a1 - a0) * 3.5);
        out.push(`<g${op(s.stride)}><path class="cc-arc" d="M${x0},${my - 2} C${x0},${my - 2 - h} ${x1},${my - 2 - h} ${x1},${my - 2}"/>` + lab([(x0 + x1) / 2, my - 6 - h * .78], `+${a1 - a0}`, a1 - a0 > 1 ? 'fx-lab fx-a' : 'fx-lab fx-b', 0, 0, ' text-anchor="middle"') + `</g>`);
      }
      return out.join('');
    }
  });
});
