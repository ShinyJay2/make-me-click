// Why does consistent hashing move so few keys when a server joins?
const {register, figure, seg, lab, dot, op, lerp, slider, choice} = globalThis.FX;

// The model. hash(): 32-bit FNV-1a followed by the MurmurHash3 finaliser, so similar names spread out.
const hash = s => {
  let h = 0x811c9dc5;
  for (let i = 0;i < s.length;i++) {h ^= s.charCodeAt(i);h = Math.imul(h, 0x01000193) >>> 0;}
  h ^= h >>> 16;h = Math.imul(h, 0x85ebca6b) >>> 0;h ^= h >>> 13;h = Math.imul(h, 0xc2b2ae35) >>> 0;h ^= h >>> 16;
  return h >>> 0;
};
const unit = s => hash(s) / 2 ** 32;                                   // position on the ring, 0..1 clockwise from the top
const servers = n => Array.from({length: n}, (_, i) => 'cache-' + String.fromCharCode(65 + i));
const LETTER = name => name.slice(-1);
// Owner on a ring: the first server point at or clockwise after the key.
function ringOwner(points, kp) {                                       // points: sorted [{pos, server}]
  for (const pt of points) if (pt.pos >= kp) return pt.server;
  return points[0].server;
}
const ringPoints = (names, vnodes = 1) => names.flatMap(s => Array.from({length: vnodes}, (_, v) => ({pos: unit(vnodes === 1 ? s : `${s}#${v}`), server: s}))).sort((a, b) => a.pos - b.pos);
const modOwner = (k, n) => hash(k) % n;

const KEYS = Array.from({length: 36}, (_, i) => 'user:' + (1000 + i * 37));
// For n servers growing to n + 1: who owns each key before and after, under both schemes.
function plan(n) {
  const before = ringPoints(servers(n)), after = ringPoints(servers(n + 1)), newcomer = servers(n + 1)[n];
  const keys = KEYS.map(k => {
    const p = unit(k), mb = modOwner(k, n), ma = modOwner(k, n + 1), rb = ringOwner(before, p), ra = ringOwner(after, p);
    return {k, p, mb, ma, rb, ra, modMoved: mb !== ma, ringMoved: rb !== ra};
  });
  // The newcomer owns the arc from the previous point (clockwise) up to itself.
  const np = unit(newcomer), prev = [...after].reverse().find(pt => pt.pos < np) ?? after[after.length - 1];
  const arc = ((np - prev.pos) % 1 + 1) % 1, next = after.find(pt => pt.pos > np) ?? after[0];
  return {keys, newcomer, np, prevPos: prev.pos, arc, loser: next.server, modMoved: keys.filter(x => x.modMoved).length, ringMoved: keys.filter(x => x.ringMoved).length};
}
// Checked: with 4 servers growing to 5, 27 of 36 keys move under mod N and 7 of 36 on the ring.

if (!document.getElementById('ch-style')) {
  const st = document.createElement('style');st.id = 'ch-style';
  st.textContent = `
.fx .ch-key{fill:var(--mmc-muted)}
.fx .ch-key.on{fill:var(--mmc-accent)}
.fx .ch-srv{fill:var(--mmc-bg);stroke:var(--mmc-text);stroke-width:1.1}
.fx .ch-srv.new{stroke:var(--mmc-accent);stroke-width:1.5}
.fx .ch-name{font-family:var(--mmc-serif);font-size:14px;fill:var(--mmc-text)}
.fx .ch-name.new{fill:var(--mmc-accent)}
.fx .ch-ring{fill:none;stroke:var(--mmc-line);stroke-width:1.2}
.fx .ch-arc{fill:none;stroke:var(--mmc-accent);stroke-width:5;stroke-linecap:round;stroke-opacity:.35}
.fx .ch-trace{fill:none;stroke:var(--mmc-second);stroke-width:2;stroke-linecap:round}
.fx .ch-trail{stroke:var(--mmc-accent);stroke-width:.7;stroke-opacity:.45}
.fx .ch-big{font-family:var(--mmc-serif);font-size:20px;fill:var(--mmc-accent)}
.fx .ch-note{font-family:var(--mmc-serif);font-style:italic;font-size:13px;fill:var(--mmc-muted)}
.fx .ch-col{stroke:var(--mmc-grid);stroke-width:1}
.fx .ch-pt{fill:var(--mmc-accent)}
.fx .ch-pt.b{fill:var(--mmc-second)}`;
  document.head.appendChild(st);
}
const mid = ' text-anchor="middle"';

register('ch-assign', host => {
  const narrow = host.clientWidth < 520;
  const top = narrow ? 34 : 0, W = narrow ? 460 : 640, H = 460 + top;
  const plans = {};for (let n = 2;n <= 7;n++) plans[n] = plan(n);
  // Ring geometry: 0 at the top, clockwise.
  const cx = W / 2, cy = 236, R = narrow ? 138 : 150;
  const at = (t, r = R) => [cx + r * Math.sin(2 * Math.PI * t), cy - r * Math.cos(2 * Math.PI * t)];
  const arcPath = (t0, t1, r = R) => {const d = ((t1 - t0) % 1 + 1) % 1, a = at(t0, r), b = at(t0 + d, r);return `M${a[0].toFixed(1)},${a[1].toFixed(1)}A${r},${r} 0 ${d > .5 ? 1 : 0} 1 ${b[0].toFixed(1)},${b[1].toFixed(1)}`;};
  // An example key for the "clockwise" step: the one with the longest walk to its owner, among short-ish walks.
  const example = n => {const P = plans[n], pts = ringPoints(servers(n));
    const back = x => Math.min(...pts.map(pt => ((x.p - pt.pos) % 1 + 1) % 1));
    return P.keys.map(x => {const owner = pts.find(pt => pt.server === x.rb);return {x, walk: ((owner.pos - x.p) % 1 + 1) % 1, back: back(x)};}).filter(e => e.walk > .04 && e.walk < .2 && e.back > .06).sort((a, b) => (b.back + b.walk) - (a.back + a.walk))[0];};
  figure(host, {
    W, H,
    title: 'Adding one server: remap almost everything, or almost nothing',
    desc: 'Thirty-six keys and a real 32-bit hash. With hash mod N, a key’s server depends on N itself, so changing N reshuffles roughly N out of every N + 1 keys. On the ring, a key depends only on the nearest server clockwise, so a newcomer can only take keys from the arc it lands in. One point per server makes arcs uneven, so the share the newcomer takes varies; real systems give each server many points (virtual nodes) to even it out, as the next figure shows.',
    controls: choice('mode', 'Placement rule', [['mod', 'hash(key) mod N'], ['ring', 'Hash ring']]) + slider('n', 'Servers before the new one', 2, 7, 1, 4),
    init: {mode: 'mod', n: 4, place: 0, add: 0, move: 0, mark: 0, trace: 0},
    tau: {n: .01, move: .9, add: .6, trace: .9},
    steps: [
      {caption: 'Each key goes to server number hash(key) mod N.', to: {mode: 'mod', place: 1, add: 0, move: 0, mark: 0, trace: 0}, hold: 3},
      {caption: 'Add one server. The rule becomes hash(key) mod (N + 1).', to: {add: 1}, hold: 2.4},
      {caption: 'Almost every key gets a new server number and has to move.', to: {move: 1}, hold: 3.2},
      {caption: 'Count them: about N out of every N + 1 keys moved.', to: {mark: 1}, push: true, hold: 5},
      {caption: 'Hash servers and keys onto the same circle.', to: {mode: 'ring', place: 1, add: 0, move: 0, mark: 0, trace: 0}, hold: 3},
      {caption: 'A key belongs to the first server clockwise from it.', to: {trace: 1}, hold: 3.4},
      {caption: 'Add a server. It lands at one spot on the circle.', to: {add: 1}, hold: 2.6},
      {caption: 'Only the keys in its arc change owner. Everything else stays.', to: {move: 1, mark: 1}, push: true, hold: 5}
    ],
    format: (name, v) => name === 'n' ? String(Math.round(+v)) : v,
    equation: (k, t) => t.mode === 'mod'
      ? (k < 1 ? '\\text{server} = h(\\text{key}) \\bmod N' : '\\text{server} = h(\\text{key}) \\bmod \\htmlClass{fx-a}{(N+1)}')
      : '\\text{server} = \\text{first server clockwise from } h(\\text{key})',
    readout: s => {
      const n = Math.round(s.n), P = plans[n], ring = s.mode === 'ring';
      const moved = ring ? P.ringMoved : P.modMoved;
      return `servers  ${n} → ${n + 1}\nmoved    ${s.mark > .5 ? `${moved} of 36` : '…'}\n` + (ring ? `new arc  ${s.add > .5 ? (P.arc * 100).toFixed(0) + '% of circle' : '…'}\nshare    1/(N+1) = ${(100 / (n + 1)).toFixed(0)}%` : `share    N/(N+1) = ${(100 * n / (n + 1)).toFixed(0)}%`);
    },
    render: s => {
      const n = Math.round(s.n), P = plans[n], o = [];
      if (s.mode === 'mod') {
        // Fixed slots for n + 1 servers; the last one is empty until it is added.
        const m = narrow ? 34 : 50, colW = (W - 2 * m) / (n + 1), colX = j => m + colW * (j + .5);
        const sp = Math.min(16, colW / 3.4), y0 = 162;
        // Within a column: keys that stay first, so they keep their spot when others leave or arrive.
        const slot = (col, list, x) => {const ks = list.filter(z => z[col] === x[col]);const stay = ks.filter(z => !z.modMoved), go = ks.filter(z => z.modMoved);return [...stay, ...go].indexOf(x);};
        const posOf = (col, x) => {const i = slot(col, P.keys, x), j = x[col];return [colX(j) + ((i % 3) - 1) * sp, y0 + Math.floor(i / 3) * sp];};
        for (let j = 0;j <= n;j++) {
          const isNew = j === n, a = isNew ? s.add : 1, x = colX(j);
          o.push(`<g${op(a * s.place)}>` + seg([x, 132], [x, 330], 'ch-col') + `<rect class="ch-srv${isNew ? ' new' : ''}" x="${x - colW * .36}" y="92" width="${colW * .72}" height="30" rx="5"/>` + lab([x, 112], (narrow ? '' : 'server ') + j, `ch-name${isNew ? ' new' : ''}`, 0, 0, mid) + '</g>');
        }
        const ease = s.move;
        for (const x of P.keys) {
          const b = posOf('mb', x), a = posOf('ma', x), p = [lerp(b[0], a[0], ease), lerp(b[1], a[1], ease)];
          if (x.modMoved && ease > .02 && ease < .98) o.push(seg(b, a, 'ch-trail', op(Math.sin(Math.PI * ease))));
          const on = x.modMoved && s.move > .5;
          o.push(`<circle class="ch-key${on ? ' on' : ''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${on ? 4 : 3.4}"${op((on || s.mark < .5 ? 1 : .35) * s.place)}/>`);
        }
        o.push(`<g${op(s.mark)}>` + lab([W / 2, 380], `${P.modMoved} of 36 keys moved`, 'ch-big', 0, 0, mid) + lab([W / 2, 406], 'each one has to be copied to its new server', 'ch-note', 0, 0, mid) + '</g>');
      } else {
        const before = ringPoints(servers(n)), ex = example(n);
        o.push(`<circle class="ch-ring" cx="${cx}" cy="${cy}" r="${R}"/>`);
        o.push(seg(at(0, R - 4), at(0, R + 4), 'fx-axis'), lab(at(0, R - 34), 'hash 0', 'ch-note', 0, 4, mid));
        // The newcomer's arc: everything it can take.
        if (s.add > .01) o.push(`<path class="ch-arc" d="${arcPath(P.prevPos, P.np)}"${op(s.add)}/>`);
        // Example: walk clockwise from one key to its server.
        if (ex && s.trace > .01 && s.add < .5) {
          o.push(`<path class="ch-trace" d="${arcPath(ex.x.p, ex.x.p + ex.walk * s.trace, R + 12)}"${op(1 - s.add * 2)}/>`);
          const tip = at(ex.x.p + ex.walk * s.trace, R + 12), q = at(ex.x.p + ex.walk * s.trace - .004, R + 12), d = [tip[0] - q[0], tip[1] - q[1]], L = Math.hypot(...d) || 1, u = [d[0] / L, d[1] / L], v = [-u[1], u[0]];
          o.push(`<path class="fx-head-b" d="M${tip[0] + u[0] * 4},${tip[1] + u[1] * 4}L${tip[0] - u[0] * 5 + v[0] * 4},${tip[1] - u[1] * 5 + v[1] * 4}L${tip[0] - u[0] * 5 - v[0] * 4},${tip[1] - u[1] * 5 - v[1] * 4}Z"${op(1 - s.add * 2)}/>`);
        }
        for (const x of P.keys) {
          const on = x.ringMoved && s.mark > .5, p = at(x.p, R - 12);
          o.push(`<circle class="ch-key${on ? ' on' : ''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${on ? 4 : 3.4}"${op(s.place * (on || s.mark < .5 ? 1 : .45))}/>`);
          if (ex && x === ex.x && s.trace > .01 && s.add < .5) o.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" fill="none" stroke="var(--mmc-second)" stroke-width="1.2"${op(s.trace * (1 - s.add * 2))}/>`);
        }
        const square = (pos, name, cls, a, r = R) => {const p = at(pos, r), t = at(pos, r + 24);return `<g${op(a)}><rect class="ch-srv${cls}" x="${(p[0] - 7).toFixed(1)}" y="${(p[1] - 7).toFixed(1)}" width="14" height="14" rx="2"/>` + lab([t[0], t[1] + 5], LETTER(name), `ch-name${cls}`, 0, 0, mid) + '</g>';};
        for (const pt of before) o.push(square(pt.pos, pt.server, '', s.place));
        if (s.add > .01) o.push(square(P.np, P.newcomer, ' new', s.add, R + 30 * (1 - s.add)));
        // Only one server loses keys: the next one clockwise after the newcomer.
        o.push(`<g${op(s.mark)}>` + lab([cx, cy - 6], `${P.ringMoved} of 36`, 'ch-big', 0, 0, mid) + lab([cx, cy + 18], `keys moved, all from ${LETTER(P.loser)} to ${LETTER(P.newcomer)}`, 'ch-note', 0, 0, mid) + '</g>');
      }
      return `<g transform="translate(0,${top})">${o.join('')}</g>`;
    }
  });
});

register('ch-scale', host => {
  const narrow = host.clientWidth < 520;
  const top = narrow ? 34 : 0, W = narrow ? 460 : 640, H = 360 + top;
  const x0 = 56, x1 = W - 30, y0 = 300, y1 = 40, NMAX = 10;
  const X = n => x0 + (x1 - x0) * (n - 1) / (NMAX - 1), Y = f => y0 - (y0 - y1) * f;
  // 1,000 keys, the cluster grows from n to n + 1 servers for n = 1..10. Counted, not estimated.
  const keys = Array.from({length: 1000}, (_, i) => 'user:' + i);
  const modFrac = [], ringFrac = {1: [], 10: [], 100: []};
  for (let n = 1;n <= NMAX;n++) {
    modFrac.push(keys.filter(k => modOwner(k, n) !== modOwner(k, n + 1)).length / keys.length);
    for (const vn of [1, 10, 100]) {
      const b = ringPoints(servers(n), vn), a = ringPoints(servers(n + 1), vn);
      ringFrac[vn].push(keys.filter(k => ringOwner(b, unit(k)) !== ringOwner(a, unit(k))).length / keys.length);
    }
  }
  figure(host, {
    W, H,
    pushAt: [300, 180], title: 'The gap grows with the cluster',
    desc: 'Each point counts how many of 1,000 keys change server when one more server joins a cluster of N. The dashed curves are the averages you would expect: N/(N + 1) for hash mod N and 1/(N + 1) for the ring. With one point per server the ring is uneven and its counts scatter; with many virtual nodes per server they settle onto 1/(N + 1).',
    controls: choice('vn', 'Points per server on the ring', [['100', '100 (virtual nodes)'], ['10', '10'], ['1', '1']]),
    groupBy: false,
    init: {vn: '100', m: 0, r: 0, ref: 0},
    tau: {m: 1.3, r: 1.3},
    steps: [
      {caption: 'Grow a cluster one server at a time and count the keys that move.', to: {m: 0, r: 0, ref: 0}, hold: 2.2},
      {caption: 'Hash mod N: every new server reshuffles most of the keys.', to: {m: 1}, hold: 3.2},
      {caption: 'Ring: every new server takes only its own share.', to: {r: 1}, push: 1.03, hold: 3.4},
      {caption: 'The expected shares: N/(N + 1) against 1/(N + 1).', to: {ref: 1}, hold: 5}
    ],
    format: (n, v) => v,
    equation: k => k < 3 ? '\\text{moved fraction when } N \\to N+1' : '\\text{mod } N:\\ \\htmlClass{fx-b}{\\tfrac{N}{N+1}} \\qquad \\text{ring:}\\ \\htmlClass{fx-a}{\\tfrac{1}{N+1}}',
    readout: s => {const rf = ringFrac[s.vn];return `N = 10 → 11\nmod N  ${(modFrac[9] * 100).toFixed(1)}% moved\nring   ${(rf[9] * 100).toFixed(1)}% moved`;},
    render: (s, id) => {
      const o = [];let gr = '';
      for (let f = 0;f <= 1.001;f += .25) gr += seg([x0, Y(f)], [x1, Y(f)], 'fx-grid');
      for (let n = 1;n <= NMAX;n++) gr += seg([X(n), y0], [X(n), y1], 'fx-grid');
      o.push(`<g mask="url(#${id}m)">${gr}</g>`, seg([x0, y0], [x1, y0], 'fx-axis'), seg([x0, y0], [x0, y1 - 8], 'fx-axis'));
      for (const f of [0, .5, 1]) o.push(lab([x0 - 8, Y(f) + 4], `${f * 100}%`, 'fx-tick', 0, 0, ' text-anchor="end"'));
      for (const n of [1, 4, 7, 10]) o.push(lab([X(n), y0 + 18], n, 'fx-tick', 0, 0, mid));
      o.push(lab([x1, y0 + 36], 'servers before one joins, N', 'fx-lab', 0, 0, ' text-anchor="end"'), lab([x0 + 8, y1 - 14], 'keys moved', 'fx-lab'));
      if (s.ref > .01) {
        const ns = Array.from({length: 91}, (_, i) => 1 + i * (NMAX - 1) / 90);
        o.push(`<path class="fx-ref" d="M${ns.map(n => `${X(n).toFixed(1)},${Y(n / (n + 1)).toFixed(1)}`).join('L')}"${op(s.ref)}/>`);
        o.push(`<path class="fx-ref" d="M${ns.map(n => `${X(n).toFixed(1)},${Y(1 / (n + 1)).toFixed(1)}`).join('L')}"${op(s.ref)}/>`);
      }
      const series = (vals, cls, t, label, dy) => {
        const shown = Math.min(vals.length, Math.floor(t * vals.length + 1e-6));
        let out = '';
        for (let i = 0;i < shown;i++) out += `<circle class="ch-pt${cls}" cx="${X(i + 1).toFixed(1)}" cy="${Y(vals[i]).toFixed(1)}" r="4"/>`;
        if (shown === vals.length) out += lab([X(6.5), (Y(vals[5]) + Y(vals[6])) / 2 + dy], label, `fx-lab ${cls ? 'fx-b' : 'fx-a'}`, 0, 0, mid);
        return out;
      };
      o.push(series(modFrac, ' b', s.m, 'hash mod N', -16));
      o.push(series(ringFrac[s.vn], '', s.r, 'ring', 26));
      return `<g transform="translate(0,${top})">${o.join('')}</g>`;
    }
  });
});
