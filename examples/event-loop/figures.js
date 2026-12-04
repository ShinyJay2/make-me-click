// How does JavaScript run async code on one thread?
const {register, figure, lab, op, lerp, compact} = globalThis.FX;

// ---- Model: the program and where each piece of work is at every phase.
const CODE = [
  "console.log('A');",
  "setTimeout(() => {",
  "  console.log('B');",
  "}, 0);",
  "Promise.resolve().then(() => {",
  "  console.log('C');",
  "});",
  "console.log('D');"
];
const LINES = [[0, 0], [1, 3], [4, 6], [7, 7]];   // statement -> first and last display line
// Places: stack slots (0 = bottom), timer box, microtask queue, task queue.
// Each phase lists where every piece of work is; absent means not there yet or finished.
const PHASES = [
  {line: -1, out: '', items: {}},
  {line: 0, out: 'A', items: {script: ['stack', 0], logA: ['stack', 1]}},
  {line: 1, out: 'A', items: {script: ['stack', 0], setT: ['stack', 1], cbB: ['timer', 0]}},
  {line: 1, out: 'A', items: {script: ['stack', 0], cbB: ['task', 0]}},
  {line: 2, out: 'A', items: {script: ['stack', 0], then: ['stack', 1], cbB: ['task', 0], cbC: ['micro', 0]}},
  {line: 3, out: 'AD', items: {script: ['stack', 0], logD: ['stack', 1], cbB: ['task', 0], cbC: ['micro', 0]}},
  {line: -1, out: 'AD', items: {cbB: ['task', 0], cbC: ['micro', 0]}, loop: 1},
  {line: 2, out: 'ADC', items: {cbB: ['task', 0], cbC: ['stack', 0]}, loop: 1},
  {line: 1, out: 'ADCB', items: {cbB: ['stack', 0]}, loop: 1}
];
const LABEL = {script: 'main script', logA: "console.log('A')", setT: 'setTimeout(…, 0)', then: 'Promise…then(…)', logD: "console.log('D')", cbB: "() => log('B')", cbC: "() => log('C')"};
const KIND = {cbB: 'task', cbC: 'micro'};

if (!document.getElementById('el-style')) {
  const st = document.createElement('style');st.id = 'el-style';
  st.textContent = `.fx .el-box{fill:none;stroke:var(--mmc-muted);stroke-width:1}
.fx .el-zone{fill:none;stroke:var(--mmc-line);stroke-width:1}
.fx .el-h{font:600 calc(10.5px * var(--fx-ts, 1)) var(--mmc-ui);letter-spacing:.12em;text-transform:uppercase;fill:var(--mmc-muted)}
.fx .el-code{font:calc(12.5px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-muted)}
.fx .el-code.on{fill:var(--mmc-text)}
.fx .el-hl{fill:var(--mmc-accent);fill-opacity:.1}
.fx .el-frame{fill:var(--mmc-bg);stroke:var(--mmc-muted);stroke-width:1}
.fx .el-frame.micro{fill:var(--mmc-accent);fill-opacity:.12;stroke:var(--mmc-accent)}
.fx .el-frame.task{fill:var(--mmc-second);fill-opacity:.12;stroke:var(--mmc-second)}
.fx .el-ft{font:calc(11.5px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text)}
.fx .el-out{font:calc(22px * var(--fx-ts, 1)) var(--mmc-mono);fill:var(--mmc-text)}
.fx .el-out.new{fill:var(--mmc-accent)}
.fx .el-loop{fill:none;stroke:var(--mmc-accent);stroke-width:1.4}
  .fx .el-h.fx-a{fill:var(--mmc-accent)}.fx .el-h.fx-b{fill:var(--mmc-second)}
.fx .el-loopt{font:italic calc(14px * var(--fx-ts, 1)) var(--mmc-serif);fill:var(--mmc-accent)}`;
  document.head.appendChild(st);
}

register('event-loop', host => {
  // Two layouts: three columns on a wide screen; on a phone, code and console on top, then the
  // stack beside the timers, then the two queues full width.
  const small = compact(host), FW = small ? 150 : 140, FH = 24;
  const L = small
    ? {W: 400, H: 452, code: [16, 46], codeW: 248, con: [270, 32, 120], stack: [24, 222, 92], timer: [204, 222, 186, 92], qx: 24, qw: 366, micro: 346, task: 408, loopX: 12, loopLabel: [390, 338, 'end'], conLetter: 26}
    : {W: 640, H: 400, code: [24, 54], codeW: 256, con: [18, 230, 256], stack: [300, 44, 200], timer: [476, 44, FW + 20, 90], qx: 300, qw: 326, micro: 282, task: 342, loopX: 288, loopLabel: [280, 322, 'end'], conLetter: 30};
  const stackX = L.stack[0], stackBase = L.stack[1] + L.stack[2] - 30;   // bottom slot's top edge
  const where = ([place, k]) => place === 'stack' ? [stackX + 10, stackBase - k * (FH + 6)]
    : place === 'timer' ? [L.timer[0] + 10, L.timer[1] + 26]
    : place === 'micro' ? [L.qx + 10 + k * (FW + 8), L.micro + 4]
    : [L.qx + 10 + k * (FW + 8), L.task + 4];
  figure(host, {
    W: L.W, H: L.H,
    title: 'One thread, two queues',
    desc: 'The browser (or Node) runs JavaScript on one call stack. Timers, network and other waiting happen outside it; when they finish, their callbacks are queued. The event loop only takes new work when the stack is empty: first every queued microtask (promise callbacks, queueMicrotask), then one task (timers, events), then microtasks again. Real timers fire after a delay of at least the requested time, so the exact moment B is queued varies; the order A, D, C, B does not.',
    init: {ph: 0},
    tau: {ph: .55},
    steps: [
      {caption: 'Four lines, one thread. Guess the printed order before you play.', to: {ph: 0}, hold: 3},
      {caption: "console.log('A') runs on the call stack and prints A.", to: {ph: 1}},
      {caption: 'setTimeout gives its callback to a timer and returns at once.', to: {ph: 2}},
      {caption: "0 ms means soon, not now: the callback waits in the task queue.", to: {ph: 3}, hold: 4},
      {caption: 'The promise is already resolved, so .then queues a microtask.', to: {ph: 4}, hold: 4},
      {caption: 'The script is still running, so nothing queued can run yet. D prints.', to: {ph: 5}, hold: 4},
      {caption: 'The script ends. With the stack empty, the event loop takes over.', to: {ph: 6}, hold: 3.5},
      {caption: 'Microtasks always go first, before any task. C prints.', to: {ph: 7}, push: true, hold: 4.5},
      {caption: 'Only then the next task, the timer callback. B prints: A D C B.', to: {ph: 8}, hold: 5}
    ],
    equation: () => '\\text{one task}\\;\\rightarrow\\;\\htmlClass{fx-a}{\\text{every microtask}}\\;\\rightarrow\\;\\text{next task}',
    readout: s => {const p = PHASES[Math.round(s.ph)], it = Object.values(p.items);
      const n = q => it.filter(([pl]) => pl === q).length;
      return `printed      ${p.out.split('').join(' ') || '-'}\nstack depth  ${n('stack')}\nmicrotasks   ${n('micro')}\ntasks        ${n('task')}`;},
    render: s => {
      const p0 = Math.floor(s.ph), p1 = Math.min(PHASES.length - 1, p0 + 1), f = s.ph - p0, A = PHASES[p0], B = PHASES[p1], cur = PHASES[Math.round(s.ph)], out = [];
      // Code.
      const [cx, cy] = L.code;
      out.push(lab([cx, cy - 24], 'Script', 'el-h'));
      const [l0, l1] = cur.line >= 0 ? LINES[cur.line] : [-1, -2];
      if (l0 >= 0) out.push(`<rect class="el-hl" x="${cx - 6}" y="${cy + l0 * 19 - 14}" width="${L.codeW}" height="${(l1 - l0 + 1) * 19 + 2}" rx="2"/>`);
      CODE.forEach((c, i) => out.push(lab([cx, cy + i * 19], c.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/ /g, '\u00a0'), i >= l0 && i <= l1 ? 'el-code on' : 'el-code')));
      // Console.
      const [kx, ky, kw] = L.con;
      out.push(lab([kx + 6, ky - 8], 'Console', 'el-h'), `<rect class="el-zone" x="${kx}" y="${ky}" width="${kw}" height="44" rx="3"/>`);
      const prev = PHASES[Math.max(0, Math.round(s.ph) - 1)].out;
      cur.out.split('').forEach((ch, i) => out.push(lab([kx + 18 + i * L.conLetter, ky + 30], ch, i >= prev.length && Math.round(s.ph) > 0 ? 'el-out new' : 'el-out')));
      // Zones.
      const [tx, ty, tw, th] = L.timer;
      out.push(lab([stackX, L.stack[1] - 14], 'Call stack', 'el-h'), `<rect class="el-zone" x="${stackX}" y="${L.stack[1]}" width="${FW + 20}" height="${L.stack[2]}" rx="3"/>`);
      out.push(lab([tx, ty - 14], 'Timers (outside JS)', 'el-h'), `<rect class="el-zone" x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="3"/>`);
      out.push(lab([L.qx, L.micro - 6], 'Microtask queue', 'el-h fx-a'), `<rect class="el-zone" x="${L.qx}" y="${L.micro}" width="${L.qw}" height="32" rx="3"/>`);
      out.push(lab([L.qx, L.task - 6], 'Task queue', 'el-h fx-b'), `<rect class="el-zone" x="${L.qx}" y="${L.task}" width="${L.qw}" height="32" rx="3"/>`);
      if (B.items.cbB?.[0] === 'timer' || A.items.cbB?.[0] === 'timer') out.push(lab([tx + 12, ty + th - 18], '0 ms timer', 'fx-tick', 0, 0, op(Math.max(A.items.cbB?.[0] === 'timer' ? 1 - f : 0, B.items.cbB?.[0] === 'timer' ? f : 0))));
      // Event loop arrow from the queues up into the empty stack.
      const loopOn = lerp(A.loop || 0, B.loop || 0, f);
      const lx = L.loopX, [llx, lly, lla] = L.loopLabel;
      if (loopOn > .01) out.push(`<g${op(loopOn)}><path class="el-loop" d="M${L.qx},${L.micro + 16} H${lx} M${L.qx},${L.task + 16} H${lx} V${stackBase + 12} H${stackX + 6}"/><path class="el-loop" d="M${stackX + 6},${stackBase + 12} l-7,-4 m7,4 l-7,4"/>` + lab([llx, lly], 'event loop', 'el-loopt', 0, 0, ` text-anchor="${lla}"`) + '</g>');
      // Pieces of work: move between places, fade in or out.
      const ids = new Set([...Object.keys(A.items), ...Object.keys(B.items)]);
      for (const k of ids) {
        const a = A.items[k], b = B.items[k];
        let pos, o;
        if (a && b) {const pa = where(a), pb = where(b);pos = [lerp(pa[0], pb[0], f), lerp(pa[1], pb[1], f)];o = 1;}
        else if (a) {pos = where(a);o = 1 - f;} else {pos = where(b);o = f;}
        if (o < .02) continue;
        const cls = KIND[k] ? `el-frame ${KIND[k]}` : 'el-frame';
        out.push(`<g${op(o)}><rect class="${cls}" x="${pos[0].toFixed(1)}" y="${pos[1].toFixed(1)}" width="${FW}" height="${FH}" rx="3"/>` + lab([pos[0] + 8, pos[1] + 16], LABEL[k].replace(/'/g, '&#39;'), 'el-ft') + '</g>');
      }
      if (Math.round(s.ph) === 6) out.push(lab([stackX + 20, L.stack[1] + L.stack[2] / 2 + 4], 'empty', 'fx-lab', 0, 0, ' opacity=".7"'));
      return out.join('');
    }
  });
});
