#!/usr/bin/env node
// Record the README media: one framed GIF per example and the 2x2 hero of the 3D figures.
// Usage: FFMPEG_PATH=... node scripts/media.mjs [slug ...]
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = path.join(root, 'skills/make-me-click/scripts');
const media = path.join(root, 'media'), tmp = fs.mkdtempSync('/tmp/mmc-media-');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
fs.mkdirSync(media, {recursive: true});
const order = JSON.parse(fs.readFileSync(path.join(root, 'examples/order.json'), 'utf8'));
const only = process.argv.slice(2);
const run = (args) => execFileSync(process.execPath, args, {stdio: 'inherit'});
const ff = (args) => execFileSync(ffmpeg, ['-v', 'error', '-y', ...args], {stdio: 'inherit'});
const gif = (src, out, w = 640) => ff(['-i', src, '-vf', `fps=18,scale=${w}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, out]);

for (const o of order) {
  if (only.length && !only.includes(o.slug) && !only.includes('all')) continue;
  const page = path.join(tmp, `${o.slug}.html`);
  run([path.join(skill, 'build.mjs'), path.join(root, 'examples', o.slug, 'index.html'), '-o', page]);
  if (only.includes('hero') && !only.includes(o.slug)) continue;
  const fig = o.figure, args = [path.join(skill, 'record.mjs'), page, '--figure', fig, '--frame', '--theme', o.theme || 'light', '--width', '900', '--out', path.join(tmp, `${o.slug}.mp4`)];
  if (o.category) args.push('--category', o.category);
  if (o.seconds) args.push('--seconds', String(o.seconds));
  run(args);
  gif(path.join(tmp, `${o.slug}.mp4`), path.join(media, `${o.slug}.gif`));
}

// Hero: the four 3D figures playing side by side, in dark and light.
if (!only.length || only.includes('hero') || only.includes('all')) {
  const hero = [['neural-boundary', 'nb-sum'], ['learning-rate', 'lr-bowl', 'big'], ['embeddings', 'embed-space'], ['llm-sampling', 'sampling-terrain']];
  for (const theme of ['dark', 'light']) {
    const clips = hero.map(([slug, fig, cat], i) => {
      const page = path.join(tmp, `${slug}.html`);
      if (!fs.existsSync(page)) run([path.join(skill, 'build.mjs'), path.join(root, 'examples', slug, 'index.html'), '-o', page]);
      const out = path.join(tmp, `hero-${theme}-${i}.mp4`), args = [path.join(skill, 'record.mjs'), page, '--figure', fig, '--frame', '--theme', theme, '--width', '900', '--seconds', '13', '--out', out];
      if (cat) args.push('--category', cat);
      run(args);
      return out;
    });
    const bg = theme === 'dark' ? '0x0d0b14' : '0xffffff';
    const inputs = clips.flatMap(c => ['-i', c]);
    const cells = clips.map((_, i) => `[${i}:v]fps=30,scale=480:-2,pad=480:500:(ow-iw)/2:(oh-ih)/2:color=${bg},setsar=1[v${i}]`).join(';');
    const mp4 = path.join(media, `hero-${theme}.mp4`);
    ff([...inputs, '-filter_complex', `${cells};[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[out]`, '-map', '[out]', '-t', '12.5', '-c:v', 'libx264', '-crf', '22', '-pix_fmt', 'yuv420p', mp4]);
    gif(mp4, path.join(media, `hero-${theme}.gif`), 880);
  }
}
fs.rmSync(tmp, {recursive: true, force: true});
console.log('media done');
