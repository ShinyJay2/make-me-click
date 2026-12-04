// What is a Git branch, really?
// Commits are nodes that point back to their parents; a branch is a movable label on one commit;
// HEAD names the branch you are on. Hashes are short and made up; the moves match real Git.
const {register, figure, seg, poly, lab, op, lerp, choice} = globalThis.FX;

if (!document.getElementById('git-fig-style')) {
  const st = document.createElement('style');
  st.id = 'git-fig-style';
  st.textContent = `
.fx .g-node{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1.2}
.fx .g-node.g-new{stroke:var(--mmc-second);stroke-width:1.8}
.fx .g-node.g-ghost{stroke-dasharray:3 3}
.fx .g-hash{font:calc(12px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text);text-anchor:middle}
.fx .g-edge{stroke:var(--mmc-muted);stroke-width:1;fill:none}
.fx .g-tip{fill:var(--mmc-muted)}
.fx .g-box{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .g-box.g-cur{stroke:var(--mmc-accent);stroke-width:1.5}
.fx .g-name{font:italic calc(14px * var(--fx-ts, 1) * var(--g-n, 1)) var(--mmc-serif);fill:var(--mmc-text);text-anchor:middle}
.fx .g-name.g-cur{fill:var(--mmc-accent)}
.fx .g-stem{stroke:var(--mmc-muted);stroke-width:1}
.fx .g-stem.g-cur{stroke:var(--mmc-accent)}
.fx .g-head{font:600 calc(11px * var(--fx-ts, 1) * var(--g-n, 1)) var(--mmc-ui);letter-spacing:.12em;fill:var(--mmc-accent);text-anchor:middle}
.fx .g-head-tip{fill:var(--mmc-accent)}
.fx .g-head-line{stroke:var(--mmc-accent);stroke-width:1.2}`;
  document.head.appendChild(st);
}

let R = 18;                                       // commit radius
let BS = 1, OFF = 38;                             // branch label box scale and its distance from the commit
// On a phone the text grows (engine --fx-ts, plus --g-n for names), so circles and boxes grow with it.
function sizeFor(host) {
  const c = globalThis.FX.compact(host), ratio = (host.clientWidth || 520) / 520, ts = ratio < .72 ? Math.min(1.6, .8 / ratio) : 1;
  host.style.setProperty('--g-n', c ? '1.15' : '1');
  R = c ? Math.round(18 * ts) : 18;BS = c ? ts * 1.15 : 1;OFF = c ? 46 : 38;
}
const X = i => 90 + i * 85;                       // column positions
const MAIN_Y = 190, FEAT_Y = 105;                 // the two lanes
const SIDE = {main: 1, feature: -1};              // main's label hangs below, feature's sits above

// Turn a scene description into a full set of state targets, so every step is a complete snapshot.
function scene(graph, {show = [], ghost = [], fresh = [], br, head, mode}) {
  const t = {};
  for (const id in graph) {
    t['v_' + id] = show.includes(id) || ghost.includes(id) ? 1 : 0;
    t['g_' + id] = ghost.includes(id) ? 1 : 0;
    t['n_' + id] = fresh.includes(id) ? 1 : 0;
  }
  for (const name of ['main', 'feature']) {
    const at = br[name] || br.main, c = graph[at];
    t['t_' + name] = br[name] ? graph[br[name]].label || br[name] : '';  // the hash the reader sees
    t['o_' + name] = br[name] ? 1 : 0;
    t['x_' + name] = c.x;
    t['y_' + name] = c.y + SIDE[name] * 38;  // re-spaced at draw time by OFF
  }
  t.head = head;
  t.hx = t['x_' + head];
  t.hy = t['y_' + head] + SIDE[head] * 30;
  if (mode) t.mode = mode;
  return t;
}

// Draw commits (growing out of their first parent), parent arrows, branch labels and HEAD.
function draw(graph, s) {
  const out = [], pos = {};
  const place = id => {
    if (pos[id]) return pos[id];
    const c = graph[id], v = s['v_' + id], p = c.parents[0];
    const from = p ? place(p) : [c.x, c.y];
    return pos[id] = [lerp(from[0], c.x, Math.min(1, v * 1.15)), lerp(from[1], c.y, Math.min(1, v * 1.15))];
  };
  const alpha = id => s['v_' + id] * (1 - .62 * s['g_' + id]);
  // Parent arrows: a commit points back at the commit it was built on.
  for (const id in graph) for (const p of graph[id].parents) {
    const o = Math.min(alpha(id), alpha(p));
    if (o < .02) continue;
    const a = place(id), b = place(p), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    if (L < 2 * R + 6) continue;
    const ux = dx / L, uy = dy / L, s0 = [a[0] + ux * R, a[1] + uy * R], tip = [b[0] - ux * (R + 2), b[1] - uy * (R + 2)];
    out.push(`<g${op(o)}>` + seg(s0, [tip[0] - ux * 6, tip[1] - uy * 6], 'g-edge') +
      poly([tip, [tip[0] - ux * 7 - uy * 3.5, tip[1] - uy * 7 + ux * 3.5], [tip[0] - ux * 7 + uy * 3.5, tip[1] - uy * 7 - ux * 3.5]], 'g-tip') + '</g>');
  }
  for (const id in graph) {
    const o = alpha(id);
    if (o < .02) continue;
    const [x, y] = place(id), cls = 'g-node' + (s['n_' + id] > .5 ? ' g-new' : '') + (s['g_' + id] > .5 ? ' g-ghost' : '');
    out.push(`<g${op(o)}><circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R}"/>` + lab([x, y], graph[id].label || id, 'g-hash', 0, 4 * (BS > 1 ? 1.2 : 1)) + '</g>');
  }
  // Branch labels: a name in a box with a stem down (or up) to its commit.
  for (const name of ['main', 'feature']) {
    const o = s['o_' + name];
    if (o < .02) continue;
    const side = SIDE[name], x = s['x_' + name], y = s['y_' + name] + side * (OFF - 38), cur = s.head === name ? ' g-cur' : '', w = (14 + name.length * 7.6) * BS, bh = 20 * BS;
    out.push(`<g${op(o)}>` + seg([x, y - side * bh / 2], [x, y - side * (OFF - R)], 'g-stem' + cur) +
      `<rect class="g-box${cur}" x="${(x - w / 2).toFixed(1)}" y="${(y - bh / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="4"/>` +
      lab([x, y], name, 'g-name' + cur, 0, 5 * BS) + '</g>');
  }
  // HEAD: the name of the branch you are on.
  const side = SIDE[s.head] ?? 1, hy = s.hy + side * (OFF - 38 + 10 * (BS - 1)), tipY = hy - side * 10;
  out.push(lab([s.hx, hy], 'HEAD', 'g-head', 0, side > 0 ? 12 * BS : -2) +
    seg([s.hx, hy - side * 4], [s.hx, tipY + side * 4], 'g-head-line') +
    poly([[s.hx, tipY], [s.hx - 3.5, tipY + side * 5], [s.hx + 3.5, tipY + side * 5]], 'g-head-tip'));
  return out.join('');
}

const cmd = c => c ? `\\texttt{${c.replace(/&/g, '\\&').replace(/ /g, '\\ ')}}` : '';
const readout = s => `HEAD    → ${s.head}\nmain    → ${s.t_main}\nfeature → ${s.t_feature || '(none)'}`;

// Figure 1: commit, branch, switch, diverge.
const G1 = {
  '3f2a': {x: X(0), y: MAIN_Y, parents: []},
  '8c1d': {x: X(1), y: MAIN_Y, parents: ['3f2a']},
  'e47b': {x: X(2), y: MAIN_Y, parents: ['8c1d']},
  '91a0': {x: X(3), y: MAIN_Y, parents: ['e47b']},
  '5d3c': {x: X(4), y: FEAT_Y, parents: ['91a0']},
  'b72e': {x: X(4), y: MAIN_Y, parents: ['91a0']}
};
const base = ['3f2a', '8c1d', 'e47b'];
const steps1 = [
  ['Each commit is a snapshot that points back to its parent.', 'git log', {show: base, br: {main: 'e47b'}, head: 'main'}],
  ['A commit adds a node, and the branch you are on moves onto it.', 'git commit', {show: [...base, '91a0'], fresh: ['91a0'], br: {main: '91a0'}, head: 'main'}],
  ['A new branch is one more label on the same commit. Nothing is copied.', 'git branch feature', {show: [...base, '91a0'], br: {main: '91a0', feature: '91a0'}, head: 'main'}],
  ['Switching moves HEAD to the other label. No commit moves.', 'git switch feature', {show: [...base, '91a0'], br: {main: '91a0', feature: '91a0'}, head: 'feature'}],
  ['Commit again: only the branch HEAD is on moves forward.', 'git commit', {show: [...base, '91a0', '5d3c'], fresh: ['5d3c'], br: {main: '91a0', feature: '5d3c'}, head: 'feature'}],
  ['Back on main, the files are as they were at 91a0.', 'git switch main', {show: [...base, '91a0', '5d3c'], br: {main: '91a0', feature: '5d3c'}, head: 'main'}],
  ['A commit here forks history. Each branch is still just one label.', 'git commit', {show: [...base, '91a0', '5d3c', 'b72e'], fresh: ['b72e'], br: {main: 'b72e', feature: '5d3c'}, head: 'main'}]
].map(([caption, c, sc], i) => ({caption, cmd: c, to: scene(G1, sc), push: i === 2, hold: i === 2 || i === 6 ? 4.6 : 3.4}));

register('git-pointers', host => (sizeFor(host), figure(host, {
  W: 520, H: 290,
  title: 'A branch is a label that moves',
  desc: 'Circles are commits; each arrow points from a commit to the parent it was built on. The boxes are branches, and HEAD marks the branch you are on. Creating or switching a branch never copies commits; only committing adds one. Hashes are shortened and made up.',
  init: steps1[0].to,
  tau: {hx: .5, hy: .5, x_main: .5, y_main: .5, x_feature: .5, y_feature: .5},
  steps: steps1,
  equation: k => cmd(steps1[k].cmd),
  readout,
  render: s => draw(G1, s)
})));

// Figure 2: three ways to bring feature into main, each with its own sequence.
const G2 = {
  '3f2a': {x: X(0), y: MAIN_Y, parents: []},
  '8c1d': {x: X(1), y: MAIN_Y, parents: ['3f2a']},
  // fast-forward: feature continues on the same line
  'aa10': {x: X(2), y: MAIN_Y, parents: ['8c1d'], label: '7a1e'},
  'aa20': {x: X(3), y: MAIN_Y, parents: ['aa10'], label: '2c9f'},
  // forked history
  '7a1e': {x: X(2), y: FEAT_Y, parents: ['8c1d']},
  '2c9f': {x: X(3), y: FEAT_Y, parents: ['7a1e']},
  'b72e': {x: X(2), y: MAIN_Y, parents: ['8c1d']},
  'd81f': {x: X(4), y: MAIN_Y, parents: ['b72e', '2c9f']},
  // rebased copies
  'f06b': {x: X(3), y: MAIN_Y, parents: ['b72e']},
  '4be8': {x: X(4), y: MAIN_Y, parents: ['f06b']}
};
const fork = ['3f2a', '8c1d', '7a1e', '2c9f', 'b72e'];
const seq2 = {
  ff: [
    ['feature is two commits ahead of main, on the same line.', 'git log', {show: ['3f2a', '8c1d', 'aa10', 'aa20'], br: {main: '8c1d', feature: 'aa20'}, head: 'feature'}],
    ['On main, you are standing on an ancestor of feature.', 'git switch main', {show: ['3f2a', '8c1d', 'aa10', 'aa20'], br: {main: '8c1d', feature: 'aa20'}, head: 'main'}],
    ['Nothing to combine, so the merge just slides main forward. No new commit.', 'git merge feature', {show: ['3f2a', '8c1d', 'aa10', 'aa20'], br: {main: 'aa20', feature: 'aa20'}, head: 'main'}]
  ],
  merge: [
    ['Both branches have commits the other lacks: history has forked.', 'git switch main', {show: fork, br: {main: 'b72e', feature: '2c9f'}, head: 'main'}],
    ['The merge builds one new commit with two parents.', 'git merge feature', {show: [...fork, 'd81f'], fresh: ['d81f'], br: {main: 'b72e', feature: '2c9f'}, head: 'main'}],
    ['main moves onto it. Every old commit keeps its hash; feature stays put.', 'git merge feature', {show: [...fork, 'd81f'], fresh: ['d81f'], br: {main: 'd81f', feature: '2c9f'}, head: 'main'}]
  ],
  rebase: [
    ['The same fork, this time standing on feature.', 'git switch feature', {show: fork, br: {main: 'b72e', feature: '2c9f'}, head: 'feature'}],
    ['Rebase replays 7a1e’s change on top of main as a new commit.', 'git rebase main', {show: [...fork, 'f06b'], fresh: ['f06b'], br: {main: 'b72e', feature: '2c9f'}, head: 'feature'}],
    ['Then 2c9f’s change. Same changes, new parents, so new hashes.', 'git rebase main', {show: [...fork, 'f06b', '4be8'], fresh: ['f06b', '4be8'], br: {main: 'b72e', feature: '2c9f'}, head: 'feature'}],
    ['feature moves to the copies. The originals are left with no label.', 'git rebase main', {show: ['3f2a', '8c1d', 'b72e', 'f06b', '4be8'], ghost: ['7a1e', '2c9f'], fresh: ['f06b', '4be8'], br: {main: 'b72e', feature: '4be8'}, head: 'feature'}],
    ['Now history is one line, and main can fast-forward.', 'git switch main && git merge feature', {show: ['3f2a', '8c1d', 'b72e', 'f06b', '4be8'], ghost: ['7a1e', '2c9f'], br: {main: '4be8', feature: '4be8'}, head: 'main'}]
  ]
};
const steps2 = Object.entries(seq2).flatMap(([mode, list]) => list.map(([caption, c, sc], i) => ({caption, cmd: c, to: scene(G2, {...sc, mode}), push: i === {ff: 2, merge: 1, rebase: 2}[mode], hold: i === list.length - 1 ? 4.6 : 3.2})));

register('git-integrate', host => (sizeFor(host), figure(host, {
  W: 520, H: 290,
  title: 'Three ways to bring feature into main',
  desc: 'Fast-forward happens when main is an ancestor of feature: Git only moves the label. A merge of forked history adds one commit with two parents and rewrites nothing. A rebase replays each commit onto a new parent, which gives it a new hash; the originals stay in the repository until garbage collection, reachable only through the reflog. Hashes are shortened and made up.',
  controls: choice('mode', 'Way to integrate', [['ff', 'Fast-forward'], ['merge', 'Merge commit'], ['rebase', 'Rebase']]),
  init: steps2[0].to,
  tau: {hx: .5, hy: .5, x_main: .5, y_main: .5, x_feature: .5, y_feature: .5},
  steps: steps2,
  equation: k => cmd(steps2[k].cmd),
  readout,
  render: s => draw(G2, s)
})));
