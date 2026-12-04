#!/usr/bin/env node
// Record one figure playing through its steps as a GIF, MP4 or WebM, for sharing or a README.
// Usage: node record.mjs page.html --figure NAME [--out clip.gif] [--category VALUE]
//        [--theme light|dark] [--width 820] [--fps 15] [--seconds N] [--scale 800]
//        [--frame] [--title "Question?"]   --frame records a clean card: padding, the page question as a
//        title, the caption, drawing, readout and equation, without controls.
// Needs ffmpeg (set FFMPEG_PATH or have it on PATH) and Chrome.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {launch, sleep} from './chrome.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : d;
const page = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const name = opt('figure');
if (!page || !name) {console.error('Usage: node record.mjs page.html --figure NAME [--out clip.gif]');process.exit(2);}
const out = path.resolve(opt('out', `${name}.gif`)), theme = opt('theme', 'light'), width = +opt('width', 820), fps = +opt('fps', 30), scale = +opt('scale', 800), category = opt('category');
const framed = args.includes('--frame'), title = opt('title');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
try {execFileSync(ffmpeg, ['-version'], {stdio: 'ignore'});} catch {console.error('ffmpeg not found. Install it or set FFMPEG_PATH.');process.exit(2);}

const {S, evaluate, close, on} = await launch();
await S('Emulation.setDeviceMetricsOverride', {width, height: 1000, deviceScaleFactor: 2, mobile: false});
await S('Emulation.setEmulatedMedia', {features: [{name: 'prefers-color-scheme', value: theme}]});
await S('Page.navigate', {url: pathToFileURL(path.resolve(page)).href});
await sleep(1500);
const sel = JSON.stringify(`[data-figure="${name}"]`);
// Bring the figure into view, pick the category, rewind to its first step, then play.
const info = await evaluate(`(async () => {
  document.documentElement.dataset.theme = ${JSON.stringify(theme)};
  const f = document.querySelector(${sel});
  if (!f) return {error: 'figure not found'};
  if (${framed}) {
    // Clean card: move the figure into a padded stage with the question on top, hide everything else.
    const q = ${JSON.stringify(title ?? null)} ?? document.querySelector('h1')?.textContent ?? '';
    const st = document.createElement('style');
    st.textContent = 'body>*:not(#mmc-rec){display:none!important}body{margin:0;background:var(--mmc-bg)}#mmc-rec{box-sizing:border-box;width:' + Math.min(innerWidth, 900) + 'px;padding:34px 40px 26px;background:var(--mmc-bg);color:var(--mmc-text)}#mmc-rec .mmc-q{font:400 29px/1.25 var(--mmc-serif);margin:0 0 6px}#mmc-rec .mmc-brand{font:600 11px var(--mmc-ui);letter-spacing:.16em;text-transform:uppercase;color:var(--mmc-muted);margin:0 0 18px}#mmc-rec .fx{margin:0}#mmc-rec .fx-bar,#mmc-rec .fx-controls,#mmc-rec .fx-desc,#mmc-rec .fx-head{display:none!important}#mmc-rec .fx-stage{border-bottom:0}#mmc-rec .fx-eq{border-top:1px solid var(--mmc-line)}';
    document.head.appendChild(st);
    const box = document.createElement('div');box.id = 'mmc-rec';
    box.innerHTML = '<p class="mmc-brand">MakeMeClick</p><h2 class="mmc-q"></h2>';box.querySelector('.mmc-q').textContent = q;
    document.body.prepend(box);box.appendChild(f);
    window.scrollTo(0, 0);
  } else {f.scrollIntoView({block: 'start'});window.scrollBy(0, -12);}
  await new Promise(r => setTimeout(r, 600));
  const cat = ${JSON.stringify(category ?? null)};
  if (cat !== null) {const s = [...f.querySelectorAll('.fx-controls select')].find(s => [...s.options].some(o => o.value === cat));if (s) {s.value = cat;s.dispatchEvent(new Event('input', {bubbles: true}));}}
  const dots = f.querySelectorAll('.fx-steps button');
  if (dots[0]) dots[0].click();
  await new Promise(r => setTimeout(r, 1200));
  return {steps: Math.max(1, dots.length)};
})()`);
if (info.error) {console.error(info.error);await close();process.exit(1);}
const seconds = +opt('seconds', Math.min(40, info.steps * 4.2 + 1));
await evaluate(`document.querySelector(${sel}).querySelector('[data-act=play]').click()`);
await sleep(300);
const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'mmc-frames-'));
const clipBox = async () => evaluate(`(() => {const r = document.getElementById('mmc-rec');if (r) {const b = r.getBoundingClientRect();return {x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: Math.ceil(b.height + 24)};}const f = document.querySelector(${sel});const a = f.querySelector('.fx-head').getBoundingClientRect(), b = (f.querySelector('.fx-eq') || f.querySelector('.fx-stage')).getBoundingClientRect();return {x: a.left + scrollX, y: a.top + scrollY, w: a.width, h: b.bottom - a.top};})()`);
const box = await clipBox();
// Screencast: Chrome pushes a frame whenever the page repaints, with its own timestamp. Encoding with
// those timestamps gives real-time, smooth motion however long each capture takes.
const shots = [];
on('Page.screencastFrame', p => {shots.push({data: p.data, t: p.metadata.timestamp});S('Page.screencastFrameAck', {sessionId: p.sessionId}).catch(() => {});});
const vp = await evaluate('({w: innerWidth, h: innerHeight, sy: scrollY})');
await S('Page.startScreencast', {format: 'png', everyNthFrame: 1, maxWidth: vp.w * 2, maxHeight: vp.h * 2});
await sleep(seconds * 1000);
await S('Page.stopScreencast');
let n = 0;const list = [];
for (const [i, f] of shots.entries()) {
  const file = path.join(frames, `f${String(i).padStart(5, '0')}.png`);
  fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
  const next = shots[i + 1]?.t ?? (shots[0].t + seconds);
  list.push(`file '${file}'`, `duration ${Math.max(.001, next - f.t).toFixed(4)}`);n++;
}
list.push(`file '${path.join(frames, `f${String(shots.length - 1).padStart(5, '0')}.png`)}'`);
fs.writeFileSync(path.join(frames, 'list.txt'), list.join('\n'));
await close();
// Frames may come at device or CSS pixels; read the PNG width to know the scale.
const k = (shots.length ? Buffer.from(shots[0].data, 'base64').readUInt32BE(16) : vp.w) / vp.w;
const even = v => Math.round(v * k / 2) * 2;
const crop = `crop=${even(box.w)}:${even(Math.min(box.h, vp.h - (box.y - vp.sy)))}:${even(box.x)}:${even(box.y - vp.sy)}`;
const input = ['-y', '-f', 'concat', '-safe', '0', '-i', path.join(frames, 'list.txt')];
const scaleF = `${crop},fps=${fps},scale=${scale}:-2:flags=lanczos`;
if (out.endsWith('.gif')) execFileSync(ffmpeg, [...input, '-vf', `${scaleF.replace(`fps=${fps}`, `fps=${Math.min(fps, 20)}`)},split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, out], {stdio: 'ignore'});
else if (out.endsWith('.webm')) execFileSync(ffmpeg, [...input, '-vf', scaleF, '-c:v', 'libvpx', '-b:v', '1.5M', out], {stdio: 'ignore'});
else execFileSync(ffmpeg, [...input, '-vf', `${scaleF},format=yuv420p`, '-c:v', 'libx264', '-crf', '20', '-movflags', '+faststart', out], {stdio: 'ignore'});
fs.rmSync(frames, {recursive: true, force: true});
console.log(`${out}  ${n} frames, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
