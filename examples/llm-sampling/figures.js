// How does an LLM pick the next word? Temperature reshapes the odds; top-p trims the tail; a random number picks.
const {register, figure, camera, compact, f2, seg, lab, op, lerp, slider, poly, pline, dot, spread} = globalThis.FX;

// ---- Model (illustrative logits for the prompt "The cat sat on the") ----
const TOKENS = ['mat', 'floor', 'couch', 'bed', 'rug', 'chair', 'roof', 'moon'];
const LOGITS = [4.0, 3.1, 2.6, 2.3, 1.5, 1.2, 0.8, 0.2];
const softmax = (z, T) => {const m = Math.max(...z), e = z.map(v => Math.exp((v - m) / T)), s = e.reduce((a, b) => a + b, 0);return e.map(v => v / s);};
// Smallest set of top words whose probabilities add up to at least `top` (probabilities sorted high to low).
const nucleus = (p, top) => {let c = 0, k = 0;while (k < p.length) {c += p[k++];if (c >= top - 1e-12) break;}return k;};
const pick = (p, k, r) => {const S = p.slice(0, k).reduce((a, b) => a + b, 0);let c = 0;for (let i = 0; i < k; i++) {c += p[i] / S;if (r < c) return i;}return k - 1;};
const bits = p => -p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0);
const pct = v => v >= .9995 ? '100%' : v < .0005 ? '<0.1%' : `${(v * 100).toFixed(1)}%`;
const PROMPT = 'The cat sat on the ___';

if (!document.getElementById('mmc-llm-style')) {
  const st = document.createElement('style');st.id = 'mmc-llm-style';
  st.textContent = `.fx .ls-bar{fill:var(--mmc-accent);fill-opacity:.14;stroke:var(--mmc-accent);stroke-width:1}
.fx .ls-bar.lead{fill-opacity:.32}
.fx .ls-val{font:12px var(--mmc-mono);fill:var(--mmc-text)}
.fx .ls-word{font:italic 15px var(--mmc-serif);fill:var(--mmc-text)}
.fx .ls-word.mut,.fx .ls-val.mut{fill:var(--mmc-muted);opacity:.6}
.fx .ls-prompt{font:15px var(--mmc-serif);fill:var(--mmc-text)}
.fx .ls-seg{fill:var(--mmc-accent);fill-opacity:.16;stroke:var(--mmc-accent);stroke-width:1}
.fx .ls-seg.drop{fill:var(--mmc-muted);fill-opacity:.1;stroke:var(--mmc-muted);stroke-opacity:.5}
.fx .ls-seg.hit{fill-opacity:.45}
.fx .ls-strike{stroke:var(--mmc-muted);stroke-width:.8}
.fx .ls-row{fill:var(--mmc-accent);fill-opacity:.1}
.fx .ls-mark{fill:var(--mmc-second)}
.fx .ls-mark-l{font:12px var(--mmc-mono);fill:var(--mmc-second)}`;
  document.head.append(st);
}


// ---- Figure 0 (hero, 3D): probability over token and temperature ----
// Honest 3D: p depends on two things, which word and which temperature. Each word is a curtain whose
// top edge is p(word | T) along the temperature axis (log scale). Words are discrete, so curtains are
// separate; nothing is interpolated between them. A slice at one T is the familiar bar chart.
if (!document.getElementById('mmc-llm3d-style')) {
  const st = document.createElement('style');st.id = 'mmc-llm3d-style';
  st.textContent = `.fx .lt-cur{stroke-width:.6;stroke-linejoin:round}
.fx .lt-top{fill:none;stroke-width:1.2;stroke-linejoin:round}
.fx .lt-top.lead{stroke-width:2}
.fx .lt-bar{stroke:var(--mmc-accent);stroke-width:3;stroke-linecap:round}
.fx .lt-word{font:italic calc(13px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-text)}
.fx .lt-word.lead{fill:var(--mmc-accent)}`;
  document.head.append(st);
}
register('sampling-terrain', host => {
  const C = compact(host), W = C ? 420 : 640, H = C ? 380 : 420, AZ = C ? -.3 : -.62, EL = C ? .42 : .48;
  const TMIN = .1, TMAX = 3, YR = 1.7, XS = .48, ZH = 2.2, NT = 48;
  // Low temperature at the back, high at the front: the ridge on "mat" climbs into the distance.
  const yOf = T => YR - ((Math.log(T) - Math.log(TMIN)) / (Math.log(TMAX) - Math.log(TMIN))) * 2 * YR;
  const xOf = i => (i - 3.5) * XS;
  const at = T => softmax(LOGITS, Math.max(TMIN, T));
  const Ts = Array.from({length: NT + 1}, (_, k) => TMIN * (TMAX / TMIN) ** (k / NT));
  const curves = Ts.map(at);   // curves[k][i] = p(word i | T_k), precomputed once
  figure(host, {
    W, H,
    title: 'One terrain holds every temperature',
    desc: 'Each curtain is one candidate word; its top edge is that word’s probability as the temperature goes from 0.1 to 3 (log scale). The logits are the same illustrative ones as below, for the prompt “The cat sat on the”. Probabilities are exact softmax(z / T). Drag to turn the terrain.',
    controls: slider('T', 'Temperature T', .1, 3, .01, 1),
    init: {az: AZ, el: EL, sl: 0, cur: 1, T: 1},
    tau: {az: .9, el: .9, sl: .6, cur: .7, T: 1.1},
    rotate: [-1.3, .6, .02, 1.2],
    steps: [
      {caption: 'Every word has a probability at every temperature. Together they form a terrain.', to: {az: AZ, el: EL, sl: 0, cur: 1, T: 1}, hold: 3},
      {caption: 'Cut it at T = 1: the familiar odds for the next word.', to: {sl: 1}},
      {caption: 'Slide toward low T: the ridge collapses onto “mat”. That is greedy decoding.', to: {T: .12}, hold: 4.5, push: true},
      {caption: 'Slide toward high T: the terrain flattens and rare words rise.', to: {T: 3}, hold: 4},
      {caption: 'Turn to face the cut: the slice is an ordinary bar chart.', to: {az: 0, el: .04, cur: .07}, hold: 3.6},
      {caption: 'Lower T again and watch the bars sharpen toward one word.', to: {T: .3}, hold: 4.5}
    ],
    format: (n, v) => f2(+v),
    equation: () => 'p(\\text{word}_i \\mid \\htmlClass{fx-a}{T})=\\frac{e^{z_i/\\htmlClass{fx-a}{T}}}{\\sum_j e^{z_j/\\htmlClass{fx-a}{T}}}',
    readout: s => {const T = Math.max(TMIN, s.T), p = at(T), Hb = bits(p);return `T       = ${f2(T)}\np(mat)  = ${pct(p[0])}\np(moon) = ${pct(p[7])}\nentropy = ${f2(Hb)} bits`;},
    render: (s, id) => {
      // Fit the box (with room for labels) into the view at the current camera angle, so turning never clips.
      const c0 = camera(s.az, s.el, 1, 0, 0), box = [];
      for (const x of [xOf(-1.3), xOf(9.6)]) for (const y of [-YR - .55, YR + .3]) for (const z of [0, ZH * 1.14]) box.push(c0([x, y, z]));
      const bx0 = Math.min(...box.map(q => q[0])), bx1 = Math.max(...box.map(q => q[0])), by0 = Math.min(...box.map(q => q[1])), by1 = Math.max(...box.map(q => q[1]));
      const mx = C ? 10 : 34, my = C ? 8 : 16, sc = Math.min((W - 2 * mx) / (bx1 - bx0), (H - 2 * my) / (by1 - by0));
      const cam = camera(s.az, s.el, sc, W / 2 - sc * (bx0 + bx1) / 2, H / 2 - sc * (by0 + by1) / 2), T = Math.max(TMIN, s.T), yT = yOf(T), p = at(T), out = [];
      // Floor grid over the token × temperature rectangle, faded at the edges.
      let g = '';
      for (let i = 0; i < 8; i++) g += seg(cam([xOf(i), -YR, 0]), cam([xOf(i), YR, 0]), 'fx-grid');
      for (const t of [.1, .3, 1, 3]) g += seg(cam([xOf(-.6), yOf(t), 0]), cam([xOf(7.6), yOf(t), 0]), 'fx-grid');
      out.push(`<g mask="url(#${id}m)">${g}</g>`);
      // Temperature axis with ticks, on the left edge; probability axis at the far left corner.
      // Temperature axis on the right floor edge; probability axis at the back-left corner, so the two never mix.
      const xa = xOf(-.7), xt = xOf(7.7), side = Math.min(1, Math.max(0, Math.abs(Math.sin(s.az)) * 3 + Math.sin(s.el) * 2 - .25) ** 2);
      out.push(seg(cam([xt, -YR - .1, 0]), cam([xt, YR, 0]), 'fx-axis'));
      out.push(`<g${op(side)}>` + [.1, .3, 1, 3].map(t => lab(cam([xt, yOf(t), 0]), String(t), 'fx-tick', 8, 6)).join('') + lab(cam([xt, yOf(.55), 0]), C ? 'T' : 'temperature T', 'fx-lab', 14, 22) + '</g>');
      out.push(seg(cam([xa, YR, 0]), cam([xa, YR, ZH * 1.05]), 'fx-axis'), lab(cam([xa, YR, ZH * 1.12]), 'p', 'fx-lab', -4, 0, ' text-anchor="middle"'));
      out.push(lab(cam([xa, YR, ZH]), '1', 'fx-tick', -6, 4, ' text-anchor="end"'), lab(cam([xa, YR, ZH / 2]), '0.5', 'fx-tick', -6, 4, ' text-anchor="end"'), seg(cam([xa, YR, ZH / 2]), cam([xOf(7.7), YR, ZH / 2]), 'fx-grid', op(.6 * (1 - side))));
      // Curtains, far to near. Each is the area under p(word | T) along the temperature axis.
      const cur = [...Array(8).keys()].map(i => {
        const top = Ts.map((t, k) => cam([xOf(i), yOf(t), curves[k][i] * ZH]));
        const base = [cam([xOf(i), YR, 0]), cam([xOf(i), -YR, 0])];
        return {i, d: cam([xOf(i), 0, .2])[2], top, base};
      }).sort((a, b) => b.d - a.d);
      // Depth: each curtain fades toward the back along a gradient running from its near end to its far end,
      // and curtains nearer the viewer are filled a little more strongly than the ones behind them.
      const dOf = (i, y) => cam([xOf(i), y, ZH * .3])[2];
      const all = cur.flatMap(c => [dOf(c.i, -YR), dOf(c.i, YR)]), dmin = Math.min(...all), span = (Math.max(...all) - dmin) || 1;
      const near = d => 1 - .62 * (d - dmin) / span;
      const defs = cur.map(c => {
        const a = cam([xOf(c.i), -YR, 0]), b = cam([xOf(c.i), YR, 0]), na = near(a[2]), nb = near(b[2]), lead = c.i === 0;
        const stop = (o, n) => `<stop offset="${o}" style="stop-color:var(--mmc-accent);stop-opacity:${n.toFixed(3)}"/>`;
        const g = (k, f) => `<linearGradient id="${id}${k}${c.i}" gradientUnits="userSpaceOnUse" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}">${stop(0, f(na))}${stop(1, f(nb))}</linearGradient>`;
        return g('f', n => (lead ? .2 : .09) * n * n) + g('s', n => (lead ? .5 : .3) * n) + g('t', n => (lead ? 1 : .8) * (.25 + .75 * n));
      }).join('');
      out.push(`<defs>${defs}</defs><g${op(s.cur)}>` + cur.map(c => poly([...c.top, ...c.base], c.i === 0 ? 'lt-cur lead' : 'lt-cur', ` style="fill:url(#${id}f${c.i});stroke:url(#${id}s${c.i})"`) + pline(c.top, c.i === 0 ? 'lt-top lead' : 'lt-top', ` style="stroke:url(#${id}t${c.i})"`)).join('') + '</g>');
      // The slice at the current temperature: a plane and one bar per word.
      if (s.sl > .01) {
        const plane = [[-.7, 0], [7.7, 0], [7.7, ZH * 1.02], [-.7, ZH * 1.02]].map(([i, z]) => cam([xOf(i), yT, z]));
        out.push(poly(plane, 'fx-plane-b', op((.3 + .55 * side) * s.sl)));
        const bars = p.map((v, i) => seg(cam([xOf(i), yT, 0]), cam([xOf(i), yT, v * ZH]), 'lt-bar') + (v > .02 ? dot(cam([xOf(i), yT, v * ZH])) : '')).join('');
        out.push(`<g${op(s.sl)}>${bars}</g>`);
      }
      // Word labels just in front of the high-temperature (front) edge.
      // spread() nudges labels apart when a turned camera brings them close (mostly on phones).
      const fs = parseFloat(getComputedStyle(host).getPropertyValue('--fx-ts')) || 1;
      const words = spread(TOKENS.map((w, i) => {const q = cam([xOf(i), -YR - .22, 0]);return {p: [q[0], q[1] + 12], t: w, i, anchor: 'middle'};}), {size: 13 * fs, gap: 3});
      out.push(words.map(l => lab(l.p, l.t, `lt-word${l.i === 0 ? ' lead' : ''}`, 0, 0, ' text-anchor="middle"')).join(''));
      return out.join('');
    }
  });
});

// ---- Figure 1: temperature ----
register('sampling-temperature', host => {
  // Phones get a narrower drawing so text stays readable; TOP leaves room for a two-line caption.
  const C = host.clientWidth < 520, W = C ? 400 : 640, TOP = C ? 30 : 0;
  const X0 = C ? 40 : 74, GAP = C ? 45 : 68, BW = C ? 28 : 40, BASE = 306, HMAX = 220, L0 = C ? 30 : 44, R0 = W - 14;
  const at = T => softmax(LOGITS, Math.max(.05, T));
  figure(host, {
    W, H: 346 + TOP,
    title: 'Temperature decides how sure the model sounds',
    desc: 'Eight of the roughly 100,000 tokens a real model scores. The logits are illustrative, not taken from a specific model. Temperature divides every logit before softmax, so it changes the spread of the probabilities but never their order.',
    controls: slider('T', 'Temperature T', .05, 3, .05, 1),
    init: {pm: 0, T: 1},
    tau: {pm: .6, T: .8},
    steps: [
      {caption: 'For "The cat sat on the", the model gives every candidate word a score: a logit.', to: {pm: 0, T: 1}, hold: 3},
      {caption: 'Softmax turns the scores into probabilities that add up to 1.', to: {pm: 1}},
      {caption: 'Lower the temperature to 0.3: the leading word takes almost everything.', to: {T: .3}},
      {caption: 'At T → 0 only the top word is left. That is greedy decoding.', to: {T: .05}, hold: 4},
      {caption: 'Raise it to 3: the odds flatten, and unlikely words get a real chance.', to: {T: 3}, hold: 4.5}
    ],
    format: (n, v) => f2(+v),
    equation: () => 'p_i=\\frac{e^{\\,z_i/\\htmlClass{fx-a}{T}}}{\\sum_j e^{\\,z_j/\\htmlClass{fx-a}{T}}}',
    readout: s => {const p = at(s.T), H = bits(p);return `T              = ${f2(Math.max(.05, s.T))}\np(mat)         = ${pct(p[0])}\nentropy        = ${f2(H)} bits\nlikely choices ≈ ${f2(2 ** H, 1)}`;},
    render: (s, id) => {
      const p = at(s.T), out = [];
      let g = '';
      for (let i = 0; i <= 4; i++) {const y = BASE - HMAX * i / 4;g += seg([L0, y], [R0, y], 'fx-grid');}
      out.push(`<g mask="url(#${id}m)">${g}</g>`, seg([L0, BASE], [R0, BASE], 'fx-axis'));
      out.push(lab([L0, 22], PROMPT, 'ls-prompt'));
      // Axis ticks and title: logits (0..4) crossfade into probabilities (0..1) on the same grid.
      out.push(`<g${op(1 - s.pm)}>` + [0, 1, 2, 3, 4].map(v => lab([L0 - 8, BASE - HMAX * v / 4 + 4], v, 'fx-tick', 0, 0, ' text-anchor="end"')).join('') + lab([L0, 50], 'logit z', 'fx-lab') + '</g>');
      out.push(`<g${op(s.pm)}>` + ['0', '.25', '.5', '.75', '1'].map((v, i) => lab([L0 - 8, BASE - HMAX * i / 4 + 4], v, 'fx-tick', 0, 0, ' text-anchor="end"')).join('') + lab([L0, 50], 'probability p', 'fx-lab') + '</g>');
      TOKENS.forEach((w, i) => {
        const x = X0 + i * GAP, h = lerp(LOGITS[i] / 4 * HMAX, p[i] * HMAX, s.pm), cx = x + BW / 2;
        out.push(`<rect class="ls-bar${i === 0 ? ' lead' : ''}" x="${x}" y="${(BASE - h).toFixed(1)}" width="${BW}" height="${Math.max(.5, h).toFixed(1)}" rx="1.5"/>`);
        const top = BASE - Math.max(h, 2) - 8;
        out.push(`<g${op(1 - s.pm)}>` + lab([cx, top], LOGITS[i].toFixed(1), 'ls-val', 0, 0, ' text-anchor="middle"') + '</g>');
        out.push(`<g${op(s.pm)}>` + lab([cx, top], pct(p[i]), `ls-val${p[i] < .005 ? ' mut' : ''}`, 0, 0, ' text-anchor="middle"') + '</g>');
        out.push(lab([cx, BASE + 22], w, 'ls-word', 0, 0, ' text-anchor="middle"'));
      });
      return `<g transform="translate(0 ${TOP})">${out.join('')}</g>`;
    }
  });
});

// ---- Figure 2: top-p and the draw ----
register('sampling-top-p', host => {
  const C = host.clientWidth < 520, W = C ? 400 : 640, TOP = C ? 30 : 0;
  const SX = C ? 16 : 40, SW = W - 2 * SX, SY = 74, SH = 34, ROW0 = 190, RH = 24;
  const cols = C ? {word: 26, p: 180, cum: 268, kept: 386} : {word: 56, p: 250, cum: 370, kept: 560};
  figure(host, {
    W, H: 400 + TOP,
    title: 'Top-p trims the tail, then a random number picks',
    desc: 'Nucleus (top-p) sampling keeps the smallest set of most likely words whose probabilities add up to at least p, rescales them to sum to 1, and draws one with a uniform random number r. Same logits as above; r is a fixed example so the figure is repeatable. A real run draws a new r every time, which is why the same prompt can give different answers.',
    controls: slider('top', 'Top-p', .3, 1, .01, .8) + slider('T', 'Temperature T', .1, 2, .05, 1) + slider('r', 'Random number r', 0, .999, .001, .35),
    init: {top: .8, T: 1, r: .35, cut: 0, rn: 0, draw: 0},
    tau: {r: .6, rn: .6},
    steps: [
      {caption: 'Lay the probabilities end to end. Together they fill a strip of length 1.', to: {cut: 0, rn: 0, draw: 0, r: .35}, hold: 3},
      {caption: 'Top-p = 0.8: keep the most likely words until they cover at least 80%.', to: {cut: 1}},
      {caption: 'Drop the rest and stretch the survivors to fill the strip again.', to: {rn: 1}},
      {caption: 'Sampling is a random point on the strip. r = 0.35 lands on mat.', to: {draw: 1}},
      {caption: 'r = 0.88 lands on couch: less likely words still win, just less often.', to: {r: .88}, hold: 4.5}
    ],
    format: (n, v) => f2(+v, n === 'r' ? 3 : 2),
    equation: () => '\\textstyle\\sum_{V} p_i\\ge \\htmlClass{fx-b}{p},\\quad p\'_i=p_i\\,/\\textstyle\\sum_{V} p_j',
    readout: s => {
      const p = softmax(LOGITS, s.T), k = nucleus(p, s.top), S = p.slice(0, k).reduce((a, b) => a + b, 0), i = pick(p, k, s.r);
      return `kept    ${k} of ${TOKENS.length} words\ncovers  ${pct(S)}\nr       ${f2(s.r, 3)}\npick    ${s.draw > .5 ? `${TOKENS[i]} (${pct(p[i] / S)})` : '–'}`;
    },
    render: s => {
      const p = softmax(LOGITS, s.T), k = nucleus(p, s.top), S = p.slice(0, k).reduce((a, b) => a + b, 0), hit = pick(p, k, s.r), out = [];
      out.push(lab([SX, 22], PROMPT, 'ls-prompt'));
      // The strip.
      let x = SX;
      p.forEach((v, i) => {
        const kept = i < k, w = lerp(v, kept ? v / S : 0, s.rn) * SW;
        if (w > .2) {
          const cls = 'ls-seg' + (!kept && s.cut > .5 ? ' drop' : '') + (s.draw > .5 && i === hit ? ' hit' : '');
          out.push(`<rect class="${cls}" x="${x.toFixed(1)}" y="${SY}" width="${w.toFixed(1)}" height="${SH}"/>`);
          if (w > (C ? 40 : 46)) out.push(lab([x + w / 2, SY + SH / 2 + 5], TOKENS[i], 'ls-word', 0, 0, ' text-anchor="middle"'));
        }
        x += w;
      });
      out.push(lab([SX, SY + SH + 18], '0', 'fx-tick', 0, 0, ' text-anchor="middle"'), lab([SX + SW, SY + SH + 18], '1', 'fx-tick', 0, 0, ' text-anchor="middle"'));
      // The top-p cut, on the original strip.
      const cx = SX + s.top * SW, co = s.cut * (1 - s.rn);
      out.push(`<g${op(co)}>` + seg([cx, SY - 10], [cx, SY + SH + 8], 'fx-ref') + lab([cx, SY - 16], `top-p = ${f2(s.top)}`, 'fx-tick fx-b', 0, 0, ' text-anchor="middle"') + '</g>');
      // The random point.
      const rx = SX + s.r * SW, my = SY + SH + 6;
      out.push(`<g${op(s.draw)}>` + poly([[rx, my], [rx - 6, my + 10], [rx + 6, my + 10]], 'ls-mark') + seg([rx, SY - 4], [rx, SY + SH], 'fx-line-b') + lab([rx, my + 28], `r = ${f2(s.r, 2)}`, 'ls-mark-l', 0, 0, ' text-anchor="middle"') + '</g>');
      // The table.
      const hy = ROW0 - 24;
      out.push(lab([cols.word, hy], 'word', 'fx-tick'), lab([cols.p, hy], 'p', 'fx-tick', 0, 0, ' text-anchor="end"'), lab([cols.cum, hy], 'running total', 'fx-tick', 0, 0, ' text-anchor="end"'));
      out.push(`<g${op(s.rn)}>` + lab([cols.kept, hy], 'after rescaling', 'fx-tick', 0, 0, ' text-anchor="end"') + '</g>');
      out.push(seg([cols.word - 10, hy + 8], [cols.kept + 6, hy + 8], 'fx-grid'));
      let cum = 0;
      p.forEach((v, i) => {
        cum += v;
        const y = ROW0 + i * RH, kept = i < k, mut = !kept && s.cut > .5 ? ' mut' : '';
        if (s.draw > .5 && i === hit) out.push(`<rect class="ls-row" x="${cols.word - (C ? 8 : 12)}" y="${y - 16}" width="${cols.kept - cols.word + (C ? 14 : 20)}" height="${RH - 2}" rx="2"/>`);
        out.push(lab([cols.word, y], TOKENS[i], 'ls-word' + mut), lab([cols.p, y], pct(v), 'ls-val' + mut, 0, 0, ' text-anchor="end"'), lab([cols.cum, y], pct(Math.min(1, cum)), 'ls-val' + mut, 0, 0, ' text-anchor="end"'));
        out.push(`<g${op(s.rn)}>` + lab([cols.kept, y], kept ? pct(v / S) : '0', 'ls-val' + mut, 0, 0, ' text-anchor="end"') + '</g>');
        if (!kept) out.push(`<g${op(s.cut)}>` + seg([cols.word - 6, y - 5], [cols.cum + 4, y - 5], 'ls-strike') + '</g>');
      });
      return `<g transform="translate(0 ${TOP})">${out.join('')}</g>`;
    }
  });
});
