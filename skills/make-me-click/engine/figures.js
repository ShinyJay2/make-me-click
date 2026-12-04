// MakeMeClick engine: step-by-step explanatory figures.
// One change per step, play stays inside the selected category, draw only when something changes.
// Shared visual language: hairline strokes, fading grids, site palette, calm eased motion.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const f2 = (x, n = 2) => (Math.abs(x) < .5 * 10 ** -n ? 0 : x).toFixed(n);
const pad = (s, n) => String(s).padEnd(n);
const esc = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]);
// KaTeX is optional. Without it, equations fall back to readable plain text.
// Some chat viewers (Claude.ai artifacts) run KaTeX's script but block its stylesheet and fonts. Then render
// native MathML, which browsers draw without any stylesheet.
let mathOut = null;
const katexStyled = () => {const p = document.createElement('span');p.className = 'katex';p.style.position = 'absolute';p.style.visibility = 'hidden';document.body.appendChild(p);const ok = /KaTeX/i.test(getComputedStyle(p).fontFamily);p.remove();return ok;};
const tex = (s, display = false) => {
  if (!globalThis.katex) return `<code class="fx-tex">${esc(s.replace(/\\htmlClass\{[^}]*\}/g, ''))}</code>`;
  mathOut ??= katexStyled() ? 'htmlAndMathml' : 'mathml';
  return globalThis.katex.renderToString(s, {displayMode: display, throwOnError: false, trust: true, strict: false, output: mathOut});
};
const P = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
const poly = (pts, cls, extra = '') => `<path class="${cls}" d="${P(pts)}Z"${extra}/>`;
const pline = (pts, cls, extra = '') => `<path class="${cls}" d="${P(pts)}"${extra}/>`;
const seg = (a, b, cls, extra = '') => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"${extra}/>`;
const lab = (p, t, cls = 'fx-lab', dx = 0, dy = 0, extra = '') => `<text class="${cls}" x="${(p[0] + dx).toFixed(1)}" y="${(p[1] + dy).toFixed(1)}"${extra}>${t}</text>`;
const dot = (p, cls = '') => `<circle class="fx-halo ${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="8"/><circle class="fx-dot ${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6"/>`;
const op = o => ` opacity="${Math.max(0, Math.min(1, o)).toFixed(3)}"`;
const lerp = (a, b, t) => a + (b - a) * t;

// Orthographic camera. az turns about the vertical axis, el tilts the view down.
// cam(p) gives [screenX, screenY, depth]; larger depth is farther. cam.view points from the scene to the viewer.
function camera(az, el, scale, cx, cy) {
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  const cam = ([x, y, z]) => {const X = x * ca - y * sa, Y = x * sa + y * ca;return [cx + scale * X, cy - scale * (z * ce + Y * se), Y * ce - z * se];};
  cam.view = [-sa * ce, -ca * ce, se];
  return cam;
}

// A height surface z = f(x, y) with depth: quads painted far to near, lit by their slope, fading into fog
// toward the back. Returns SVG. opts: {x: [x0, x1], y: [y0, y1], n: [nx, ny], cls, fog (0..1), light}
function surface(cam, f, opts = {}) {
  const [x0, x1] = opts.x || [-1, 1], [y0, y1] = opts.y || [-1, 1], [nx, ny] = opts.n || [20, 20];
  const v = cam.view, L = norm(opts.light || [v[0] - .45, v[1] - .25, v[2] + .9]), quads = [];
  let dmin = Infinity, dmax = -Infinity;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx, ya = y0 + (y1 - y0) * j / ny, yb = y0 + (y1 - y0) * (j + 1) / ny;
    const w = [[xa, ya], [xb, ya], [xb, yb], [xa, yb]].map(([x, y]) => [x, y, f(x, y)]);
    const a = sub(w[2], w[0]), b = sub(w[3], w[1]), nrm = norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
    const pts = w.map(cam), d = (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4;
    dmin = Math.min(dmin, d);dmax = Math.max(dmax, d);
    quads.push({pts, d, lit: Math.abs(dot3(nrm, L)), back: dot3(nrm, v) < 0});
  }
  const fog = opts.fog ?? .55, span = dmax - dmin || 1;
  quads.sort((p, q) => q.d - p.d);
  return `<g class="${opts.cls || 'fx-mesh fx-depth'}">` + batch(quads.map(q => {
    const near = 1 - fog * (q.d - dmin) / span, lit = .35 + .65 * q.lit;
    return {d: face(q.pts), fill: (q.back ? .035 : .05 + .13 * lit) * near, stroke: (.16 + .5 * lit) * near};
  })) + '</g>';
}

// A closed polygon path with a fixed winding. Merged shapes must all wind the same way, or overlapping
// pieces (the front and back of a bowl) cancel out under the nonzero fill rule and leave holes.
function face(pts) {
  let a = 0;for (let i = 0; i < pts.length; i++) {const p = pts[i], q = pts[(i + 1) % pts.length];a += p[0] * q[1] - q[0] * p[1];}
  return P(a < 0 ? [...pts].reverse() : pts) + 'Z';
}

// Speed: draw many small shapes as a few paths. Items with (nearly) the same opacities share one <path>,
// so a 500-quad surface costs about a dozen elements per frame. items: [{d, fill?, stroke?, opacity?}]
function batch(items, cls = '', steps = 64) {
  const q = v => v === undefined ? '' : (Math.round(v * steps) / steps).toFixed(3), groups = new Map();
  for (const it of items) {const key = q(it.fill) + '|' + q(it.stroke) + '|' + q(it.opacity);if (!groups.has(key)) groups.set(key, []);groups.get(key).push(it.d);}
  let out = '';
  for (const [key, ds] of groups) {
    const [f, s, o] = key.split('|'), style = (f ? `fill-opacity:${f};` : '') + (s ? `stroke-opacity:${s};` : '') + (o ? `opacity:${o};` : '');
    if (o === '0.000' || (f === '0.000' && s === '0.000')) continue;
    out += `<path${cls ? ` class="${cls}"` : ''} d="${ds.join('')}"${style ? ` style="${style}"` : ''}/>`;
  }
  return out;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => {const l = Math.hypot(...a) || 1;return [a[0] / l, a[1] / l, a[2] / l];};

// Is a point on or above the height surface f hidden behind it? Marches toward the viewer and reports
// whether the ray passes under the surface inside the domain. Use it to dim the hidden part of a path.
function hidden(cam, f, p, opts = {}) {
  const [x0, x1] = opts.x || [-1, 1], [y0, y1] = opts.y || [-1, 1], reach = opts.reach ?? Math.hypot(x1 - x0, y1 - y0), n = opts.samples ?? 48, v = cam.view;
  for (let i = 1; i <= n; i++) {
    const t = reach * i / n, x = p[0] + v[0] * t, y = p[1] + v[1] * t, z = p[2] + v[2] * t;
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    if (z < f(x, y) - (opts.eps ?? 1e-3)) return true;
  }
  return false;
}
// A 3D polyline that is solid where visible and faint where the surface hides it.
function path3(cam, f, pts, cls = 'fx-curve', opts = {}) {
  let out = '', run = [], was = null;
  const flush = () => {if (run.length > 1) out += pline(run.map(cam), cls, was ? ' style="opacity:.22"' : '');};
  for (const p of pts) {
    const h = hidden(cam, f, p, opts);
    if (was !== null && h !== was) {run.push(p);flush();run = [run[run.length - 2] ?? p];}
    run.push(p);was = h;
  }
  flush();
  return out;
}

// Move labels apart so they do not cover each other. labels: [{p: [x, y], t: 'text', size?}]
// Returns the same labels with nudged positions; estimate widths from the font size.
function spread(labels, opts = {}) {
  const fs = opts.size ?? 13, gap = opts.gap ?? 2, placed = [];
  const box = (l, y) => {const w = String(l.t).replace(/<[^>]+>/g, '').length * (l.size ?? fs) * .56, h = (l.size ?? fs) * 1.05, x = l.anchor === 'middle' ? l.p[0] - w / 2 : l.anchor === 'end' ? l.p[0] - w : l.p[0];return {x, y: y - h * .8, w, h};};
  const hit = (a, b) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  return labels.map(l => {
    let best = l.p[1];
    for (let k = 0; k < 24; k++) {const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (fs * .55), b = box(l, l.p[1] + dy);if (!placed.some(q => hit(b, q))) {best = l.p[1] + dy;break;}}
    placed.push(box(l, best));
    return {...l, p: [l.p[0], best]};
  });
}

// A grid that fades toward its edges through a radial mask.
function fadeDefs(id) {return `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="${id}m" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${id}g)"/></mask></defs>`;}

const icon = {
  prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>',
  next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>',
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3v10M10.5 3v10"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10l8-5z"/></svg>'
};
const slider = (name, title, min, max, step, value) => `<label>${title}<output data-for="${name}">${value}</output><input name="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const choice = (name, title, items) => `<label>${title}<select name="${name}">${items.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;

let uid = 0, wantMore = false;
// A render function calls again() while it runs a timed effect of its own.
const again = () => {wantMore = true;};
function figure(host, cfg) {
  const id = 'fx' + (++uid), {W, H, steps} = cfg;
  host.classList.add('fx');
  host.tabIndex = 0;
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', cfg.title + '. Left and right arrows change the step, space plays or pauses.');
  host.innerHTML = `<div class="fx-head">${(cfg.num ?? host.dataset.num) ? `<span class="fx-num">Figure ${cfg.num ?? host.dataset.num}</span>` : ''}<h3>${cfg.title}</h3></div>
<div class="fx-stage"><p class="fx-caption" aria-live="polite"></p><svg class="fx-svg" viewBox="0 0 ${W} ${H}" role="img"></svg><pre class="fx-readout${cfg.readoutTop || cfg.readoutAt === 'top' ? ' fx-corner-top' : cfg.readoutAt === 'bottom' ? ' fx-corner-bottom' : ''}" aria-hidden="true"></pre></div>
<div class="fx-eq"></div>
<div class="fx-bar"><button type="button" class="fx-btn" data-act="prev" aria-label="Previous step">${icon.prev}</button><button type="button" class="fx-btn" data-act="play" aria-label="Pause">${icon.pause}</button><button type="button" class="fx-btn" data-act="next" aria-label="Next step">${icon.next}</button><ol class="fx-steps"></ol></div>
${cfg.controls ? `<div class="fx-controls">${cfg.controls}</div>` : ''}
<p class="fx-desc">${cfg.desc}</p>`;
  // When the drawing is shown much smaller than its view box (a phone), scale label text up so it stays
  // readable. Custom text classes can use calc(13px * var(--fx-ts, 1)) to follow along.
  {const ratio = (host.clientWidth || W) / W;host.style.setProperty('--fx-ts', ratio < .72 ? Math.min(1.6, .8 / ratio).toFixed(2) : '1');}
  const svg = host.querySelector('svg'), cap = host.querySelector('.fx-caption'), read = host.querySelector('.fx-readout'), eq = host.querySelector('.fx-eq'), playBtn = host.querySelector('[data-act=play]');
  const s = {_push: 1, ...cfg.init}, t = {_push: 1, ...cfg.init};
  cfg.tau = {_push: .9, ...cfg.tau};
  let k = -1, playing = !reduce.matches, since = 0, last = 0, raf = 0, visible = false;
  const sync = () => host.querySelectorAll('.fx-controls [name]').forEach(inp => {if (inp.name in t && document.activeElement !== inp) {inp.value = t[inp.name];} const o = host.querySelector(`output[data-for="${inp.name}"]`);if (o) o.textContent = cfg.format ? cfg.format(inp.name, inp.value) : inp.value;});
  // Steps are grouped by a category select (cfg.groupBy, or the first select whose value the steps change).
  // Prev, next, play and the step dots stay inside the category that is currently selected.
  const selects = [...(cfg.controls || '').matchAll(/<select name="(\w+)"/g)].map(m => m[1]);
  const gkey = cfg.groupBy === false ? null : cfg.groupBy ?? selects.find(n => new Set(steps.map((_, i) => String(cumulative(i)[n]))).size > 1);
  function cumulative(i) {const st = {...cfg.init};for (let j = 0; j <= i; j++) Object.assign(st, steps[j].to);return st;}
  const groups = steps.map((_, i) => gkey ? String(cumulative(i)[gkey]) : '');
  host.dataset.group = gkey || '';
  let list = steps.map((_, i) => i), group = null;
  const pinned = {};  // other selects the reader chose stay as chosen while stepping
  const setGroup = g => {
    if (g === group) return;group = g;list = steps.map((_, i) => i).filter(i => !gkey || groups[i] === g);
    host.querySelector('.fx-steps').innerHTML = list.map((i, n) => `<li><button type="button" data-step="${i}" aria-label="Step ${n + 1}: ${steps[i].caption}"></button></li>`).join('');
    host.querySelector('.fx-bar').hidden = list.length < 2;
  };
  const move = d => {const n = list.indexOf(k);go(list[((n < 0 ? 0 : n + d) % list.length + list.length) % list.length]);};
  const go = i => {
    k = (i + steps.length) % steps.length;since = 0;clearTimeout(timer);timer = 0;
    // Every step is the initial state plus steps 1..k, so jumping to any step lands in the same place.
    for (const key in cfg.init) if (typeof cfg.init[key] !== 'object') t[key] = cfg.init[key];
    for (let j = 0; j <= k; j++) Object.assign(t, steps[j].to);
    Object.assign(t, pinned);
    // Camera push: the step that answers the question can lean in a little. push: true or a scale like 1.08.
    t._push = steps[k].push === true ? 1.06 : steps[k].push || 1;capDirty = true;
    setGroup(groups[k]);
    cap.textContent = steps[k].caption;svg.setAttribute('aria-label', steps[k].caption);
    host.querySelectorAll('.fx-steps button').forEach(b => b.toggleAttribute('aria-current', +b.dataset.step === k));
    if (cfg.equation) eq.innerHTML = tex(cfg.equation(k, t), true);
    sync();kick();
  };
  const setPlay = p => {playing = p;clearTimeout(timer);timer = 0;playBtn.innerHTML = p ? icon.pause : icon.play;playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play');since = 0;kick();};
  let timer = 0, dirty = true;
  // The camera push never pushes a label out of frame: the scale is capped by the labels' room to grow.
  let pushCap = Infinity, capDirty = true;
  const pushed = (body, k, px, py) => `<g transform="translate(${px} ${py}) scale(${k.toFixed(4)}) translate(${-px} ${-py})">${body}</g>`;
  const capFor = (px, py) => {let cap = Infinity;for (const t of svg.querySelectorAll('g[transform] text')) {let b;try {b = t.getBBox();} catch {continue;}if (!b.width) continue;
    for (const [v, lo, hi, c] of [[b.x, 0, W, px], [b.x + b.width, 0, W, px], [b.y, 0, H, py], [b.y + b.height, 0, H, py]]) {const d = v - c;if (d > 1e-6) cap = Math.min(cap, (hi - 2 - c) / d);else if (d < -1e-6) cap = Math.min(cap, (lo + 2 - c) / d);}}
    return Math.max(1, cap);};
  const draw = () => {wantMore = false;const [px, py] = cfg.pushAt || [W / 2, H / 2], body = cfg.render(s, id);let k = Math.min(s._push ?? 1, pushCap);
    svg.innerHTML = fadeDefs(id) + (k - 1 > 1e-3 ? pushed(body, k, px, py) : body);
    // Measuring labels forces layout, so do it once per step, not every frame.
    if (k - 1 > 1e-3 && capDirty) {capDirty = false;const cap = capFor(px, py);if (cap < k - 1e-4) {pushCap = cap;k = cap;svg.innerHTML = fadeDefs(id) + (k - 1 > 1e-3 ? pushed(body, k, px, py) : body);}}read.textContent = cfg.readout(s);const more = wantMore;wantMore = false;return more;};
  const frame = now => {
    raf = 0;const dt = Math.min(.05, last ? (now - last) / 1000 : 0);last = now;
    let moving = false;
    for (const key in t) {
      if (typeof t[key] !== 'number') {if (s[key] !== t[key]) {s[key] = t[key];dirty = true;}continue;}
      if (typeof s[key] !== 'number' || !Number.isFinite(s[key])) {s[key] = t[key];dirty = true;continue;}
      const tau = reduce.matches ? 0 : (cfg.tau?.[key] ?? .35), d = t[key] - s[key];
      if (d === 0) continue;
      // Snap once the remaining gap is invisible, relative to the size of the value.
      if (!tau || Math.abs(d) < 5e-4 * Math.max(1, Math.abs(t[key]))) s[key] = t[key];else {s[key] += d * (1 - Math.exp(-dt / tau));moving = true;}
      dirty = true;
    }
    // Draw only when something changed; a figure may ask for more frames for its own timed effects.
    let more = false;
    if (dirty) {dirty = false;more = draw();}
    if (playing) {since += dt;if (since > (steps[k].hold ?? 3.4) + 1.5) {move(1);return;}}
    if (moving || more) {if (more) dirty = true;raf = requestAnimationFrame(frame);return;}
    last = 0;
    // Settled: wait for the next step with a timer instead of drawing frames.
    if (playing && visible) {clearTimeout(timer);timer = setTimeout(() => {timer = 0;if (playing && visible) move(1);}, Math.max(0, (steps[k].hold ?? 3.4) - since) * 1000);}
  };
  function kick() {dirty = true;if (!raf && visible) {last = 0;raf = requestAnimationFrame(frame);}}
  const setVisible = v => {visible = v && !document.hidden;if (visible) kick();else {clearTimeout(timer);timer = 0;if (raf) {cancelAnimationFrame(raf);raf = 0;}}};
  host.addEventListener('click', e => {
    const b = e.target.closest('button');if (!b) return;
    if (b.dataset.act === 'play') setPlay(!playing);
    else if (b.dataset.act === 'prev') {setPlay(false);move(-1);}
    else if (b.dataset.act === 'next') {setPlay(false);move(1);}
    else if (b.dataset.step) {setPlay(false);go(+b.dataset.step);}
  });
  host.addEventListener('input', e => {const n = e.target.name;if (!n) return;
    if (gkey && n === gkey) {for (const key in pinned) delete pinned[key];const first = groups.indexOf(String(e.target.value));if (first >= 0) {go(first);setPlay(!reduce.matches && list.length > 1);return;}setGroup(String(e.target.value));}
    if (e.target.tagName === 'SELECT' && n !== gkey) pinned[n] = e.target.value;
    setPlay(false);const v = e.target.type === 'range' ? +e.target.value : e.target.value;t[n] = v;cfg.onInput?.(t, n, v);if (cfg.equation) eq.innerHTML = tex(cfg.equation(k, t), true);sync();kick();});
  host.addEventListener('keydown', e => {
    if (e.target.matches('input,select')) return;
    if (e.key === 'ArrowRight') {setPlay(false);move(1);e.preventDefault();}
    else if (e.key === 'ArrowLeft') {setPlay(false);move(-1);e.preventDefault();}
    else if (e.key === ' ' && e.target === host) {setPlay(!playing);e.preventDefault();}
  });
  if (cfg.rotate) {
    let drag = null;
    svg.addEventListener('pointerdown', e => {drag = {x: e.clientX, y: e.clientY, az: t.az, el: t.el};svg.setPointerCapture(e.pointerId);setPlay(false);});
    svg.addEventListener('pointermove', e => {if (!drag) return;const [a0, a1, e0, e1] = cfg.rotate;t.az = Math.max(a0, Math.min(a1, drag.az + (e.clientX - drag.x) / 160));t.el = Math.max(e0, Math.min(e1, drag.el + (e.clientY - drag.y) / 220));kick();});
    svg.addEventListener('pointerup', () => drag = null);
    svg.classList.add('fx-rotatable');
  }
  let inView = false;
  new IntersectionObserver(entries => {inView = entries[entries.length - 1].isIntersecting;setVisible(inView);}, {rootMargin: '120px 0px'}).observe(host);
  document.addEventListener('visibilitychange', () => setVisible(inView));
  reduce.addEventListener?.('change', () => setPlay(false));
  playBtn.innerHTML = playing ? icon.pause : icon.play;
  go(0);
  draw();
}


// Figures live in separate modules named by data-module. A module is fetched and mounted
// only when its figure comes within reach of the viewport, so long posts stay light.
const figures = {}, loading = {}, ready = () => document.readyState !== 'loading';
const HASH = '__FX_HASHES__';
const hashes = HASH.startsWith('{') ? JSON.parse(HASH) : {};
let numbered = false;
function number() {if (numbered) return;numbered = true;document.querySelectorAll('[data-figure]').forEach((el, i) => {if (!el.dataset.num) el.dataset.num = i + 1;});}
// Narrow containers get a compact layout: figures read compact(host) and lay out for a phone.
// Crossing the breakpoint (rotating a phone, resizing a window) remounts the figure.
const compact = host => (host.clientWidth || innerWidth) < 520;
function mount(el) {
  const fn = figures[el.dataset.figure];if (!fn || el.dataset.mounted || !ready()) return;
  el.dataset.mounted = 1;const was = compact(el);fn(el);
  if (!globalThis.ResizeObserver) return;
  const ro = new ResizeObserver(() => requestAnimationFrame(() => {if (compact(el) === was || !el.isConnected) return;ro.disconnect();const n = el.cloneNode(false);delete n.dataset.mounted;el.replaceWith(n);mount(n);}));
  ro.observe(el);
}
function load(el) {
  const mod = el.dataset.module;
  if (mod && !loading[mod]) loading[mod] = import(`./${mod}.js${hashes[mod + '.js'] ? '?v=' + hashes[mod + '.js'] : ''}`);
  (loading[mod] || Promise.resolve()).then(() => mount(el));
}
export function register(name, fn) {figures[name] = fn;document.querySelectorAll(`[data-figure="${name}"][data-near]`).forEach(mount);}
const FX = {register, figure, camera, surface, batch, face, hidden, path3, spread, tex, f2, pad, P, poly, pline, seg, lab, dot, op, lerp, slider, choice, reduce, again, compact};
globalThis.FX = FX;
function start() {
  number();
  // Figures whose code is already on the page mount at once: inline chat viewers can start at zero height,
  // where a figure waiting to be scrolled into view would never draw. Only data-module figures load lazily.
  const io = new IntersectionObserver(entries => entries.forEach(e => {if (e.isIntersecting) {io.unobserve(e.target);e.target.dataset.near = 1;load(e.target);}}), {rootMargin: '800px 0px'});
  document.querySelectorAll('[data-figure]').forEach(el => {if (el.dataset.module) io.observe(el);else {el.dataset.near = 1;load(el);}});
}
if (ready()) start();else addEventListener('DOMContentLoaded', start, {once: true});
export {figure, camera, surface, batch, face, hidden, path3, spread, tex, f2, pad, P, poly, pline, seg, lab, dot, op, lerp, slider, choice, reduce, again, compact};
