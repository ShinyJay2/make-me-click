#!/usr/bin/env node
// Check an explainer page in headless Chrome, the way a careful reviewer would.
// Usage: node check.mjs page.html [--out dir] [--all-steps]
// For light and dark, at 1200 px and 390 px, every figure is stepped through with reduced motion
// (so each step lands instantly) and checked for:
//   errors     console errors and uncaught exceptions
//   values     NaN, undefined, Infinity or null in drawn text or geometry
//   overlap    labels in a figure that cover each other
//   overflow   a page or figure wider than the screen
//   bounds     labels drawn outside the figure's drawing area
//   captions   step captions longer than one line of reading (over 110 characters)
//   small text labels that render under 9 px (on a phone, lay out with compact(host))
// Every category of a grouped figure is stepped through, not only the default one.
// Screenshots of the first, middle and last step of each figure go to --out (default: ./checks).
// Read them: the script finds mechanical faults, your eyes find unclear explanations.
// Needs Chrome or Chromium; set CHROME_PATH if it is not found. Node 22+ (built-in WebSocket).
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch, sleep} from './chrome.mjs';

const args = process.argv.slice(2);
const page = args.find(a => !a.startsWith('-'));
if (!page) {console.error('Usage: node check.mjs page.html [--out dir] [--all-steps]');process.exit(2);}
const outDir = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : 'checks');
const allSteps = args.includes('--all-steps');
fs.mkdirSync(outDir, {recursive: true});

const {S, evaluate, errors, close} = await launch();

// Runs inside the page: step through each figure and report problems.
const inspect = `(async (allSteps) => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const figs = [...document.querySelectorAll('[data-figure]')];
  for (const f of figs) {f.scrollIntoView({block: 'center'});await wait(120);}
  await wait(300);
  const out = [];
  const W = document.documentElement.clientWidth;
  const pageOverflow = document.documentElement.scrollWidth > W + 1;
  for (const f of figs) {
    const name = f.dataset.figure, rep = {name, mounted: !!f.querySelector('.fx-svg'), steps: 0, issues: [], shots: []};
    if (!rep.mounted) {rep.issues.push('figure did not mount (is it registered under this name?)');out.push(rep);continue;}
    // The engine only draws figures on screen: bring this one into view before stepping it.
    f.scrollIntoView({block: 'center'});await wait(200);
    const gsel = f.dataset.group ? f.querySelector('.fx-controls select[name="' + f.dataset.group + '"]') : null;
    const cats = gsel ? [...gsel.options].map(o => o.value) : [null];
    for (const [ci, cat] of cats.entries()) {
      if (gsel && gsel.value !== cat) {gsel.value = cat;gsel.dispatchEvent(new Event('input', {bubbles: true}));await wait(80);}
      const dots = [...f.querySelectorAll('.fx-steps button')];
      const visible = !f.querySelector('.fx-bar')?.hidden;
      const n = visible && dots.length ? dots.length : 1;
      rep.steps += n;
      const visit = [...Array(n).keys()];
      const keep = allSteps ? visit : ci === 0 ? [...new Set([0, Math.floor((n - 1) / 2), n - 1])] : [n - 1];
      for (const i of visit) {
        if (visible && dots[i]) {dots[i].click();await wait(60);}
        await frame();
        const svg = f.querySelector('.fx-svg'), vb = svg.viewBox.baseVal, cap = f.querySelector('.fx-caption')?.textContent || '';
        const where = (cat !== null ? gsel.name + '=' + cat + ' ' : '') + 'step ' + (i + 1);
        const bad = (svg.innerHTML.match(/NaN|undefined|Infinity|="null"/g) || []);
        const textBad = [...f.querySelectorAll('.fx-readout, .fx-caption, .fx-eq')].map(e => e.textContent).join(' ').match(/NaN|undefined|Infinity/g) || [];
        if (bad.length || textBad.length) rep.issues.push(where + ': bad values ' + [...new Set([...bad, ...textBad])].join(', '));
        if (cap.length > 110) rep.issues.push(where + ': caption is ' + cap.length + ' characters, keep it to one line');
        const ratio = svg.getBoundingClientRect().width / (vb.width || 1);
        const shown = t => getComputedStyle(t).opacity !== '0' && +(t.closest('[opacity]')?.getAttribute('opacity') ?? 1) > .3;
        const labels = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && shown(t)).map(t => ({t: t.textContent.trim().slice(0, 24), b: t.getBBox(), px: parseFloat(getComputedStyle(t).fontSize) * ratio}));
        for (const {t, px} of labels) if (px < 9) {rep.issues.push(where + ': label "' + t + '" renders at ' + px.toFixed(1) + ' px; use compact(host) for a phone layout');break;}
        // Bounds in screen space, so labels moved by a camera push or any transform are measured where they really are.
        const S0 = svg.getBoundingClientRect();
        for (const el of [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && shown(t))) {const r = el.getBoundingClientRect();if (r.width && (r.left < S0.left - 2 || r.top < S0.top - 2 || r.right > S0.right + 2 || r.bottom > S0.bottom + 2)) {rep.issues.push(where + ': label "' + el.textContent.trim().slice(0, 24) + '" is outside the drawing area');break;}}
        for (let a = 0; a < labels.length; a++) for (let c = a + 1; c < labels.length; c++) {
          const A = labels[a].b, B = labels[c].b, ix = Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x), iy = Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y);
          if (ix > 0 && iy > 0 && ix * iy > .3 * Math.min(A.width * A.height, B.width * B.height)) rep.issues.push(where + ': labels "' + labels[a].t + '" and "' + labels[c].t + '" overlap');
        }
        const ro = f.querySelector('.fx-readout');
        if (ro && getComputedStyle(ro).position === 'absolute' && ro.textContent.trim()) {
          const R = ro.getBoundingClientRect();
          for (const t of svg.querySelectorAll('text')) {const b = t.getBoundingClientRect();if (b.width && b.right > R.left && b.left < R.right && b.bottom > R.top && b.top < R.bottom && shown(t)) {rep.issues.push(where + ': readout covers label "' + t.textContent.trim().slice(0, 24) + '"');break;}}
        }
        if (f.scrollWidth > f.clientWidth + 1) rep.issues.push(where + ': figure is wider than the page');
        if (keep.includes(i)) rep.shots.push({cat, step: i + 1});
      }
    }
    if (gsel) {gsel.value = cats[0];gsel.dispatchEvent(new Event('input', {bubbles: true}));}
    rep.issues = [...new Set(rep.issues)];
    out.push(rep);
  }
  return {figures: out, pageOverflow};
})(${allSteps})`;

const url = pathToFileURL(path.resolve(page)).href;
let failed = false;const summary = [];
for (const theme of ['light', 'dark']) for (const width of [1200, 390]) {
  errors.length = 0;
  await S('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: width < 600 ? 2 : 1, mobile: width < 600});
  await S('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}, {name: 'prefers-color-scheme', value: theme}]});
  await S('Page.navigate', {url});
  await sleep(1500);
  await evaluate(`document.documentElement.dataset.theme='${theme}'`);
  const res = await evaluate(inspect);
  const tag = `${theme} ${width}px`;
  if (res.pageOverflow) {summary.push(`${tag}: page is wider than the screen`);failed = true;}
  for (const f of res.figures) {
    for (const s of f.shots) {
      // Scroll the figure into view, pick the category and step, then capture it where it sits.
      const r = await evaluate(`(async () => {const f = document.querySelector('[data-figure="${f.name}"]');f.scrollIntoView({block: 'center'});await new Promise(r => setTimeout(r, 150));
        const cat = ${JSON.stringify(s.cat)}, g = f.dataset.group ? f.querySelector('.fx-controls select[name="' + f.dataset.group + '"]') : null;
        if (g && cat !== null && g.value !== cat) {g.value = cat;g.dispatchEvent(new Event('input', {bubbles: true}));await new Promise(r => setTimeout(r, 80));}
        const d = f.querySelectorAll('.fx-steps button')[${s.step - 1}];
        // Click until the caption matches the requested step, so a screenshot never shows a stale step.
        for (let tries = 0; d && !f.querySelector('.fx-bar').hidden && tries < 5; tries++) {d.click();await new Promise(r => setTimeout(r, 80 + tries * 120));const want = (d.getAttribute('aria-label') || '').replace(/^Step \\d+: /, '');if (!want || f.querySelector('.fx-caption').textContent === want) break;}await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));const b = f.getBoundingClientRect();return {x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height};})()`);
      const shot = await S('Page.captureScreenshot', {format: 'png', captureBeyondViewport: true, clip: {x: r.x, y: r.y, width: r.w, height: r.h, scale: 1}});
      fs.writeFileSync(path.join(outDir, `${f.name}${s.cat !== null ? '-' + String(s.cat).replace(/[^\w.-]+/g, '_') : ''}-${theme}-${width}-step${s.step}.png`), Buffer.from(shot.data, 'base64'));
    }
    if (f.issues.length) {failed = true;summary.push(`${tag} ${f.name}:\n  ` + f.issues.join('\n  '));}
  }
  if (errors.length) {failed = true;summary.push(`${tag}: console errors\n  ` + [...new Set(errors)].join('\n  '));}
  if (theme === 'light' && width === 1200) console.log(res.figures.map(f => `${f.name}: ${f.steps} step${f.steps === 1 ? '' : 's'}`).join('\n'));
}
await close();
console.log(summary.length ? '\n' + summary.join('\n') : '\nNo mechanical problems found.');
console.log(`Screenshots: ${outDir}`);
process.exit(failed ? 1 : 0);
