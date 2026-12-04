// How does a database index find one row among millions so fast?
const {register, figure, f2, seg, lab, op, slider, compact} = globalThis.FX;

// ---------- Model ----------
// A reduced B-tree: fanout 3, 27 keys (3, 6, ..., 81), 9 leaf pages of 3 keys each.
const KEYS = Array.from({length: 27}, (_, i) => 3 * (i + 1));
const LEAVES = Array.from({length: 9}, (_, j) => KEYS.slice(3 * j, 3 * j + 3));
const INNER = [0, 1, 2].map(i => [LEAVES[3 * i + 1][0], LEAVES[3 * i + 2][0]]);  // first key of the 2nd and 3rd child
const ROOT = [LEAVES[3][0], LEAVES[6][0]];                                         // 30 and 57
// Child index in a page with separators [a, b]: below a goes left, below b middle, else right.
const childOf = (seps, key) => seps.filter(s => key >= s).length;
function path(key) {
  const r = childOf(ROOT, key), i = childOf(INNER[r], key), leaf = 3 * r + i;
  return {r, i, leaf, found: LEAVES[leaf].includes(key)};
}
// The table heap: the same 27 rows in insertion order (a fixed shuffle), 9 pages of 3.
const HEAP = (() => {let s = 7;const a = [...KEYS];for (let i = a.length - 1; i > 0; i--) {s = (s * 1103515245 + 12345) % 2147483648;const j = s % (i + 1);[a[i], a[j]] = [a[j], a[i]];}return Array.from({length: 9}, (_, p) => a.slice(3 * p, 3 * p + 3));})();
const heapPage = key => HEAP.findIndex(p => p.includes(key));

// Levels a B-tree needs: each page holds about f keys, so h levels reach f^h rows.
const levels = (rows, f) => Math.max(1, Math.ceil(Math.log(rows) / Math.log(f) - 1e-9));
// Short counts with three significant digits: 125 million, 62.5 billion.
const sig = x => String(Number(x.toPrecision(3)));
const fmt = n => n >= 1e12 ? `${sig(n / 1e12)} trillion` : n >= 1e9 ? `${sig(n / 1e9)} billion` : n >= 1e6 ? `${sig(n / 1e6)} million` : Math.round(n).toLocaleString('en-US');

if (!document.getElementById('bt-style')) document.head.insertAdjacentHTML('beforeend', `<style id="bt-style">
.fx .bt-page{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .bt-page.on{stroke:var(--mmc-accent);stroke-width:1.6;fill:color-mix(in srgb,var(--mmc-accent) 10%,var(--mmc-bg))}
.fx .bt-page.read{stroke:var(--mmc-second);fill:color-mix(in srgb,var(--mmc-second) 9%,var(--mmc-bg))}
.fx .bt-key{font:calc(12.5px * var(--fx-ts, 1) * var(--bt-s, 1)) var(--mmc-mono);fill:var(--mmc-text);text-anchor:middle}
.fx .bt-key.hit{fill:var(--mmc-accent);font-weight:700}
.fx .bt-div{stroke:var(--mmc-line);stroke-width:.8}
.fx .bt-ptr{stroke:var(--mmc-muted);stroke-width:.8;opacity:.55}
.fx .bt-ptr.on{stroke:var(--mmc-accent);stroke-width:1.8;opacity:1}
.fx .bt-note{font:italic calc(14px * var(--fx-ts, 1) * var(--bt-s, 1)) var(--mmc-serif);fill:var(--mmc-accent)}
.fx .bt-h{font:600 calc(10.5px * var(--fx-ts, 1) * var(--bt-s, 1)) var(--mmc-ui);letter-spacing:.12em;text-transform:uppercase;fill:var(--mmc-muted)}
.fx .bt-bar{fill:var(--mmc-muted);fill-opacity:.12;stroke:var(--mmc-muted);stroke-width:.8}
.fx .bt-bar.on{fill:var(--mmc-accent);fill-opacity:.18;stroke:var(--mmc-accent)}
.fx .bt-bar.scan{fill:var(--mmc-second);fill-opacity:.18;stroke:var(--mmc-second)}
.fx .bt-note,.fx .bt-halo{paint-order:stroke;stroke:var(--mmc-bg);stroke-width:4px;stroke-linejoin:round}
.fx .bt-row{stroke:var(--mmc-text);stroke-width:1.2;stroke-dasharray:5 4;opacity:.7}
</style>`);

// ---------- Figure 1: full scan vs descending the tree ----------
register('bt-lookup', host => {
  // Phone: pages turn upright (keys stacked) so nine of them fit across a narrow screen at a readable size.
  const C = compact(host);
  host.style.setProperty('--bt-s', C ? '1.15' : '1');
  const W = C ? 420 : 640, PW = C ? 34 : 64, GAP = C ? 8 : 5, X0 = (W - 9 * PW - 8 * GAP) / 2, KH = 17;
  const PH = C ? 3 * KH + 6 : 28, NH = C ? 2 * KH + 6 : 28;   // leaf and inner page heights
  const leafX = j => X0 + j * (PW + GAP);
  const HY = C ? 58 : 52, RY = C ? 214 : 196, IY = C ? 300 : 290, LY = C ? 384 : 384, NW = C ? PW : 52, H = C ? 486 : 470;
  const innerCX = i => leafX(3 * i + 1) + PW / 2, rootCX = W / 2;
  const page = (x, y, w, keys, cls, hit) => {
    const h = C ? keys.length * KH + 6 : PH;
    let g = `<rect class="bt-page ${cls}" x="${x.toFixed(1)}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
    const cw = w / keys.length;
    keys.forEach((k, i) => {
      if (C) {
        if (i) g += seg([x + 5, y + 3 + i * KH], [x + w - 5, y + 3 + i * KH], 'bt-div');
        g += `<text class="bt-key${k === hit ? ' hit' : ''}" x="${(x + w / 2).toFixed(1)}" y="${y + 3 + i * KH + 12.5}">${k}</text>`;
      } else {
        if (i) g += seg([x + i * cw, y + 5], [x + i * cw, y + PH - 5], 'bt-div');
        g += `<text class="bt-key${k === hit ? ' hit' : ''}" x="${(x + (i + .5) * cw).toFixed(1)}" y="${y + 18.5}">${k}</text>`;
      }
    });
    return g;
  };
  figure(host, {
    W, H,
    pushAt: [400, 340], title: 'Every page, or one page per level',
    desc: 'A reduced example: 27 rows, pages of 3 keys, a tree with fanout 3. Real pages are 8 or 16 KB and hold hundreds of keys, which is what keeps the tree short (next figure). Without an index the database cannot know where a value is, or whether it appears again, so a full scan reads every page. The leaf entry points to the row in the table, and the top levels of a real index usually stay cached in memory.',
    controls: slider('target', 'Key to find', 3, 81, 3, 60),
    init: {target: 60, scan: 0, heapDim: 1, tree: 0, d: 0},
    tau: {target: 0, scan: .9, tree: .6, d: .45, heapDim: .5},
    steps: [
      {caption: 'A table of 27 rows, stored in 9 pages in the order they were inserted.', to: {target: 60, scan: 0, heapDim: 1, tree: 0, d: 0}, hold: 2.6},
      {caption: 'No index: to find the key, read the pages one after another.', to: {scan: 9}, hold: 4.2},
      {caption: 'That is a full scan. Every page is read, because the key could be anywhere.', to: {}, hold: 3},
      {caption: 'An index keeps the keys sorted in a tree of pages that point to pages below.', to: {tree: 1, heapDim: .3}, hold: 3},
      {caption: 'Read the root page: compare with its keys and follow one pointer down.', to: {d: 1}},
      {caption: 'Read the next page: compare again, follow one pointer.', to: {d: 2}},
      {caption: 'Read the leaf page: the key is here. One page per level, nothing else.', to: {d: 3}, push: 1.025, hold: 4.5}
    ],
    format: (n, v) => String(v),
    equation: k => k < 3 ? '\\text{full scan: } \\htmlClass{fx-b}{N/r} \\text{ page reads}\\quad(27/3 = 9)' : '\\text{index: } \\htmlClass{fx-a}{\\lceil \\log_f N \\rceil} \\text{ page reads}\\quad(\\log_3 27 = 3)',
    readout: s => {const t = Math.round(s.target / 3) * 3;return `key        ${t}\nfull scan  ${Math.min(9, Math.round(s.scan))} of 9 pages\nindex      ${Math.min(3, Math.round(s.d))} of 3 pages`;},
    render: s => {
      const t = Math.round(s.target / 3) * 3, p = path(t), hp = heapPage(t), out = [];
      out.push(`<g${op(s.heapDim)}>`, lab([X0, HY - 14], 'Table pages, insertion order', 'bt-h'));
      HEAP.forEach((keys, j) => {
        const read = s.scan > j + .5;
        out.push(page(leafX(j), HY, PW, keys, read ? (j === hp ? 'on' : 'read') : '', read ? t : -1));
        out.push(lab([leafX(j) + PW / 2, HY + PH + 15], `p${j + 1}`, 'fx-tick', 0, 0, ' text-anchor="middle"'));
      });
      out.push('</g>');
      if (s.tree > .01) {
        out.push(`<g${op(s.tree)}>`, lab([X0, RY - 26], 'B-tree index, sorted', 'bt-h'));
        const lit = lvl => s.d > lvl - .5;
        const rx = rootCX - NW / 2, ptrX = (x, w, c) => x + c * w / 2;
        [0, 1, 2].forEach(i => {
          out.push(seg([ptrX(rx, NW, i), RY + NH], [innerCX(i), IY], `bt-ptr${lit(2) && p.r === i ? ' on' : ''}`));
          const ix = innerCX(i) - NW / 2;
          [0, 1, 2].forEach(c => {const j = 3 * i + c;out.push(seg([ptrX(ix, NW, c), IY + NH], [leafX(j) + PW / 2, LY], `bt-ptr${lit(3) && p.leaf === j ? ' on' : ''}`));});
        });
        out.push(page(rx, RY, NW, ROOT, lit(1) ? 'on' : '', -1));
        INNER.forEach((keys, i) => out.push(page(innerCX(i) - NW / 2, IY, NW, keys, lit(2) && p.r === i ? 'on' : '', -1)));
        LEAVES.forEach((keys, j) => out.push(page(leafX(j), LY, PW, keys, lit(3) && p.leaf === j ? 'on' : '', lit(3) && p.leaf === j ? t : -1)));
        // The comparison made at each page, written beside it.
        const dir = c => ['left', 'middle', 'right'][c];
        const cmp = (seps, c) => c === 0 ? `${t} < ${seps[0]}` : c === 1 ? `${seps[0]} ≤ ${t} < ${seps[1]}` : `${t} ≥ ${seps[1]}`;
        if (lit(1)) out.push(lab([rx + NW + 14, RY + (C ? NH / 2 + 5 : 19)], `${cmp(ROOT, p.r)}: go ${dir(p.r)}`, 'bt-note', 0, 0, op(s.d)));
        if (lit(2)) {
          const right = C ? false : p.r === 2, x = C ? Math.min(Math.max(innerCX(p.r), 90), W - 90) : right ? innerCX(p.r) - NW / 2 - 12 : innerCX(p.r) + NW / 2 + 12;
          out.push(lab([x, IY + (C ? NH + 18 : 19)], `${cmp(INNER[p.r], p.i)}: go ${dir(p.i)}`, 'bt-note', 0, 0, op(s.d - 1) + (C ? ' text-anchor="middle"' : right ? ' text-anchor="end"' : '')));
        }
        if (lit(3)) out.push(lab([Math.min(Math.max(leafX(p.leaf) + PW / 2, 50), W - 50), LY + PH + 22], p.found ? `found ${t}` : `${t} not here`, 'bt-note', 0, 0, op(s.d - 2) + ' text-anchor="middle"'));
        out.push('</g>');
      }
      return out.join('');
    }
  });
});

// ---------- Figure 2: why the tree stays short ----------
register('bt-height', host => {
  const C = compact(host), W = C ? 420 : 640, H = 320, XL = C ? 14 : 40, XR = C ? 404 : 600, MAXE = 12, AY = 262, ROWS_PER_PAGE = 100;
  const est = t => t.length * 7.3;   // rough label width in view-box units, to decide inside or outside a bar
  const X = n => XL + (XR - XL) * Math.min(MAXE, Math.max(0, Math.log10(Math.max(1, n)))) / MAXE;
  const ROWY = l => 44 + (l - 1) * 42;
  figure(host, {
    W, H,
    pushAt: [320, 110], title: 'Each level multiplies the reach by the fanout',
    desc: 'Counts on a log scale: each grid line is ten times the last. With f keys per page, h levels reach f to the power h rows, so the height grows with the logarithm of the table size. Fanout 500 is typical for 8 to 16 KB pages with small keys; the full scan assumes 100 rows per page. Estimates, not benchmarks.',
    controls: slider('lr', 'Rows', 3, 12, .1, 8) + slider('f', 'Keys per page (fanout)', 10, 1000, 10, 500),
    init: {lr: 8, f: 500, lv: 0, scanOn: 0},
    tau: {lv: .55, lr: .8, scanOn: .5, f: .5},
    onInput: t => {t.lv = levels(10 ** t.lr, t.f);},
    steps: [
      {caption: 'One page holds about 500 keys, so one page reaches 500 rows.', to: {lr: 8, f: 500, lv: 1, scanOn: 0}, hold: 3},
      {caption: 'Add a level: 500 pages below the root reach 500 × 500 = 250,000 rows.', to: {lv: 2}, hold: 3},
      {caption: 'Three levels reach 125 million. 100 million rows fit: a lookup reads 3 pages.', to: {lv: 3}, push: 1.04, hold: 4},
      {caption: 'A full scan of the same 100 million rows reads about 1,000,000 pages.', to: {scanOn: 1}, hold: 4},
      {caption: 'Ten times the rows, 1 billion: just one more level, 4 page reads.', to: {lr: 9, lv: 4}, hold: 4.5}
    ],
    format: (n, v) => n === 'lr' ? fmt(10 ** +v) : String(v),
    equation: () => '\\htmlClass{fx-a}{f^{\\,h}} \\ge N \\;\\Rightarrow\\; h = \\lceil \\log_f N \\rceil',
    readout: s => {const N = 10 ** s.lr, f = Math.round(s.f);return `rows       ${fmt(N)}\nfanout     ${f}\nindex      ${levels(N, f)} page reads\nfull scan  ${fmt(Math.ceil(N / ROWS_PER_PAGE))} pages`;},
    render: (s, id) => {
      const N = 10 ** s.lr, f = Math.round(s.f), need = levels(N, f), out = [];
      let g = '';
      for (let e = 0; e <= MAXE; e++) g += seg([X(10 ** e), 24], [X(10 ** e), AY], 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg([XL, AY], [XR, AY], 'fx-axis'));
      for (let e = 0; e <= MAXE; e += 3) out.push(lab([X(10 ** e), AY + 20], ['1', '1,000', '1 million', '1 billion', '1 trillion'][e / 3], 'fx-tick', 0, 0, ` text-anchor="${e === 0 ? 'start' : e === MAXE ? 'end' : 'middle'}"`));
      // The table size, behind the bars.
      const xr = X(N);
      out.push(seg([xr, 22], [xr, AY], 'bt-row'), lab([xr, 16], `${fmt(N)} rows`, 'fx-lab', 0, 0, ` text-anchor="${xr > W - 140 ? 'end' : xr < 140 ? 'start' : 'middle'}"`));
      const shown = Math.min(4, Math.ceil(s.lv - .02));
      for (let l = 1; l <= shown; l++) {
        const grow = Math.max(0, Math.min(1, s.lv - (l - 1))), reach = f ** l, x1 = XL + (X(reach) - XL) * grow, y = ROWY(l), on = l === need;
        out.push(`<rect class="bt-bar${on ? ' on' : ''}" x="${XL}" y="${y}" width="${Math.max(1, x1 - XL).toFixed(1)}" height="24" rx="2"/>`);
        const text = `${l} level${l > 1 ? 's' : ''}: ${fmt(reach)} rows`, inside = x1 - XL > est(text) + 16 || x1 + 8 + est(text) > XR;
        out.push(lab([inside ? x1 - 8 : x1 + 8, y + 17], text, `fx-lab bt-halo${on ? ' fx-a' : ''}`, 0, 0, op(grow) + (inside ? ' text-anchor="end"' : '')));
      }
      if (s.scanOn > .01) {
        const pages = Math.ceil(N / ROWS_PER_PAGE), y = 216, xp = X(pages), st = C ? `scan: ${fmt(pages)} pages` : `full scan: ${fmt(pages)} page reads`, inside = xp - XL > est(st) + 16 || xp + 8 + est(st) > XR;
        out.push(`<g${op(s.scanOn)}>`, `<rect class="bt-bar scan" x="${XL}" y="${y}" width="${(xp - XL).toFixed(1)}" height="22" rx="2"/>`);
        out.push(lab([inside ? xp - 8 : xp + 8, y + 15.5], st, 'fx-lab fx-b', 0, 0, inside ? ' text-anchor="end"' : ''), '</g>');
      }
      return out.join('');
    }
  });
});
