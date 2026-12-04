#!/usr/bin/env node
// Scaffold an explainer: node new.mjs <folder> "The question the reader is stuck on?" [topic]
// Creates <folder>/index.html from templates/page.html and <folder>/figures.js from templates/figure.js.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [dir, question, topic = ''] = process.argv.slice(2);
if (!dir || !question) {console.error('Usage: node new.mjs <folder> "Question?" [topic]');process.exit(2);}
const target = path.resolve(dir);
if (fs.existsSync(path.join(target, 'index.html'))) {console.error(`${target}/index.html already exists`);process.exit(1);}
fs.mkdirSync(target, {recursive: true});
const engine = path.relative(target, path.resolve(here, '../engine')).split(path.sep).join('/');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const page = fs.readFileSync(path.join(here, '../templates/page.html'), 'utf8')
  .replaceAll('../engine/', `${engine}/`)
  .replaceAll('{{QUESTION}}', esc(question))
  .replaceAll('{{TOPIC}}', esc(topic))
  .replaceAll('{{GIST}}', 'One or two sentences that answer the question directly. The figures below show why.')
  .replace('{{BODY}}', '<p>Set up what the reader needs to know before the first figure.</p>\n    <div data-figure="tangent"></div>\n    <p>Explain what the figure just showed and what follows from it.</p>');
fs.writeFileSync(path.join(target, 'index.html'), page);
fs.copyFileSync(path.join(here, '../templates/figure.js'), path.join(target, 'figures.js'));
console.log(`Created ${path.join(target, 'index.html')} and figures.js`);
console.log(`Preview: open the folder through any static server, or build one file with:\n  node ${path.relative(process.cwd(), path.join(here, 'build.mjs'))} ${path.join(dir, 'index.html')}`);
