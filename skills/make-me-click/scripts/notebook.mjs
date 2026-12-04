#!/usr/bin/env node
// The study notebook: every explanation of a session lands in one page instead of a new page each time.
//
//   node notebook.mjs add <explainer-folder> [--chapter "Title"] [--dir make-me-click] [--home]
//       Add an explainer made with new.mjs (index.html + figures.js) as a new section.
//       --chapter starts a new chapter (use it for the first explanation of a conversation).
//   node notebook.mjs serve [--dir ...] [--home]     Serve the notebook with live refresh and open it once.
//   node notebook.mjs open  [--dir ...] [--home]     Open the notebook in the browser.
//   node notebook.mjs path  [--dir ...] [--home]     Print where the notebook lives.
//
// Where: ./make-me-click in the current folder (the project you are working in), or with --home,
// ~/make-me-click for studying that is not tied to a project. The notebook is one self-contained
// index.html: it opens from disk, and when served it refreshes and scrolls to each new section.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const engineDir = path.resolve(here, '../engine');
const args = process.argv.slice(2), cmd = args[0];
const opt = k => args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined;
const dir = path.resolve(args.includes('--home') ? path.join(os.homedir(), 'make-me-click') : opt('dir') || 'make-me-click');
const dataFile = path.join(dir, 'notebook.json'), pageFile = path.join(dir, 'index.html'), portFile = path.join(dir, '.server');
const load = () => fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {title: path.basename(path.resolve(dir, '..')), chapters: []};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'section';

function add(src) {
  const page = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  const mod = fs.existsSync(path.join(src, 'figures.js')) ? fs.readFileSync(path.join(src, 'figures.js'), 'utf8') : '';
  const pick = re => (page.match(re) || [])[1]?.trim() ?? '';
  const question = pick(/<h1>([\s\S]*?)<\/h1>/), gist = pick(/<p class="mmc-gist">([\s\S]*?)<\/p>/);
  let body = pick(/<div class="mmc-body">([\s\S]*?)<\/div>\s*<\/main>/).replace(/<!--[\s\S]*?-->/g, '');
  const data = load(), now = new Date();
  if (!data.chapters.length || args.includes('--chapter')) data.chapters.push({title: opt('chapter') || question, date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, sections: []});
  const n = data.chapters.reduce((a, c) => a + c.sections.length, 0) + 1, id = `s${n}`;
  // Give each figure a name unique to this section so sections never collide.
  const names = [...new Set([...mod.matchAll(/register\(\s*['"]([^'"]+)['"]/g)].map(m => m[1]))];
  let code = mod;
  for (const name of names) {
    code = code.replaceAll(`register('${name}'`, `register('${id}-${name}'`).replaceAll(`register("${name}"`, `register("${id}-${name}"`);
    body = body.replaceAll(`data-figure="${name}"`, `data-figure="${id}-${name}"`);
  }
  const chapter = data.chapters[data.chapters.length - 1];
  chapter.sections.push({id, anchor: `${id}-${slug(question)}`, question, gist, body, code, time: now.toTimeString().slice(0, 5)});
  fs.mkdirSync(dir, {recursive: true});
  // Inside a git repository, keep the notebook out of commits unless the user decides otherwise.
  const repo = path.resolve(dir, '..'), exclude = path.join(repo, '.git', 'info', 'exclude');
  if (fs.existsSync(path.join(repo, '.git', 'info'))) {const cur = fs.existsSync(exclude) ? fs.readFileSync(exclude, 'utf8') : '';const line = '/' + path.basename(dir) + '/';if (!cur.split('\n').includes(line)) fs.appendFileSync(exclude, (cur.endsWith('\n') || !cur ? '' : '\n') + line + '\n');}
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 1));
  render(data);
  const port = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').trim() : '';
  console.log(`Added "${question.replace(/<[^>]+>/g, '')}" to ${pageFile}`);
  console.log(port ? `Live at http://127.0.0.1:${port}/#${chapter.sections.at(-1).anchor}` : `Open it with: node ${path.relative(process.cwd(), fileURLToPath(import.meta.url))} serve`);
}

function render(data) {
  const css = fs.readFileSync(path.join(engineDir, 'figures.css'), 'utf8'), engine = fs.readFileSync(path.join(engineDir, 'figures.js'), 'utf8');
  const all = data.chapters.flatMap(c => c.sections), latest = all.at(-1);
  const toc = data.chapters.map(c => `<li><span class="nb-ch">${esc(c.title.replace(/<[^>]+>/g, ''))}</span><ol>${c.sections.map(s => `<li><a href="#${s.anchor}">${s.question}</a></li>`).join('')}</ol></li>`).join('');
  const chapters = data.chapters.map(c => `<section class="nb-chapter"><header class="nb-chhead"><span>${esc(c.date)}</span><h2>${esc(c.title.replace(/<[^>]+>/g, ''))}</h2></header>${c.sections.map(s => `<article class="nb-sec" id="${s.anchor}"><p class="nb-meta">${esc(s.time)}</p><h3>${s.question}</h3><p class="nb-gist">${s.gist}</p><div class="nb-body">${s.body}</div></article>`).join('')}</section>`).join('');
  const modules = all.map(s => `<script type="module">\n${s.code.replace(/<\/script/gi, '<\\/script')}\n</script>`).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(data.title)} notebook | MakeMeClick</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/katex.min.css" crossorigin="anonymous">
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/katex.min.js" crossorigin="anonymous"></script>
<style>
${css}
html{background:var(--mmc-bg);color:var(--mmc-text);scroll-behavior:smooth;scroll-padding-top:24px}body{margin:0;font:18px/1.75 var(--mmc-serif)}
.nb{display:grid;grid-template-columns:250px minmax(0,760px);gap:56px;max-width:1080px;margin:0 auto;padding:48px 24px 80px}
.nb-side{position:sticky;top:32px;align-self:start;max-height:calc(100vh - 64px);overflow:auto;font:14px/1.5 var(--mmc-ui)}
.nb-brand{font:600 11px var(--mmc-ui);letter-spacing:.16em;text-transform:uppercase;color:var(--mmc-muted);display:flex;justify-content:space-between;align-items:center}
.nb-brand button{font:inherit;letter-spacing:inherit;color:var(--mmc-muted);background:none;border:1px solid var(--mmc-line);border-radius:999px;padding:3px 10px;cursor:pointer}
.nb-title{font:400 22px/1.3 var(--mmc-serif);margin:14px 0 22px}
.nb-side ol{list-style:none;margin:0;padding:0}.nb-side>ol>li{margin:0 0 18px}.nb-ch{display:block;font-weight:600;color:var(--mmc-text);margin:0 0 6px}
.nb-side ol ol li{margin:0 0 6px;padding-left:10px;border-left:1px solid var(--mmc-line)}.nb-side a{color:var(--mmc-muted);text-decoration:none}.nb-side a:hover,.nb-side a.on{color:var(--mmc-accent)}
.nb-chhead{margin:0 0 8px;padding-top:8px}.nb-chhead span{font:600 11px var(--mmc-ui);letter-spacing:.14em;text-transform:uppercase;color:var(--mmc-muted)}
.nb-chhead h2{font-weight:400;font-size:34px;line-height:1.2;margin:6px 0 0}
.nb-chapter+.nb-chapter{margin-top:96px;border-top:1px solid var(--mmc-line);padding-top:40px}
.nb-sec{margin:56px 0 0}.nb-meta{font:12px var(--mmc-mono);color:var(--mmc-muted);margin:0}
.nb-sec h3{font-weight:400;font-size:28px;line-height:1.25;margin:6px 0 10px}.nb-gist{font-size:19px;color:var(--mmc-muted);margin:0 0 8px}
.nb-body p{margin:0 0 18px}.nb-new{animation:nbnew 2.4s ease-out}@keyframes nbnew{from{box-shadow:-14px 0 0 -11px var(--mmc-accent)}to{box-shadow:-14px 0 0 -11px transparent}}
.nb-empty{color:var(--mmc-muted)}
@media(max-width:900px){.nb{grid-template-columns:1fr;gap:24px}.nb-side{position:static;max-height:none}}
</style></head><body><div class="nb">
<nav class="nb-side" aria-label="Contents"><div class="nb-brand"><span>MakeMeClick notebook</span><button type="button" id="nb-theme">Theme</button></div><p class="nb-title">${esc(data.title)}</p><ol>${toc}</ol></nav>
<main>${chapters || '<p class="nb-empty">No explanations yet.</p>'}</main></div>
<script>
(function(){var r=document.documentElement,k='mmc-theme',s=localStorage.getItem(k);if(s)r.dataset.theme=s;
document.getElementById('nb-theme').onclick=function(){var d=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');r.dataset.theme=d==='dark'?'light':'dark';localStorage.setItem(k,r.dataset.theme);};
// Live refresh when served: reload on change and jump to the newest section.
var go=sessionStorage.getItem('mmc-go');if(go){sessionStorage.removeItem('mmc-go');addEventListener('load',function(){var e=document.getElementById(go);if(e){e.scrollIntoView();e.classList.add('nb-new');}});}
if(location.protocol.indexOf('http')===0&&window.EventSource){var es=new EventSource('/__mmc');es.onmessage=function(m){if(m.data&&m.data!==${JSON.stringify(latest?.anchor ?? '')}){sessionStorage.setItem('mmc-go',m.data);location.reload();}};}
var links=[].slice.call(document.querySelectorAll('.nb-side a'));if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id);});});},{rootMargin:'-30% 0px -60% 0px'});[].forEach.call(document.querySelectorAll('.nb-sec'),function(x){io.observe(x);});}})();
</script>
<script type="module">
${engine.replace(/<\/script/gi, '<\\/script')}
</script>
${modules}
</body></html>`;
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(pageFile, html);
}

function openInBrowser(url) {
  const c = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(c[0], c[1], {stdio: 'ignore', detached: true}).unref();
}

function serve() {
  if (!fs.existsSync(pageFile)) render(load());
  const clients = new Set(), latest = () => load().chapters.flatMap(c => c.sections).at(-1)?.anchor ?? '';
  const server = http.createServer((req, res) => {
    if (req.url === '/__mmc') {res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});res.write(`data: ${latest()}\n\n`);clients.add(res);req.on('close', () => clients.delete(res));return;}
    const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {res.writeHead(404);return res.end();}
    res.writeHead(200, {'Content-Type': file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'Cache-Control': 'no-store'});
    fs.createReadStream(file).pipe(res);
  });
  let last = fs.existsSync(dataFile) ? fs.statSync(dataFile).mtimeMs : 0;
  setInterval(() => {const m = fs.existsSync(dataFile) ? fs.statSync(dataFile).mtimeMs : 0;if (m !== last) {last = m;const a = latest();for (const c of clients) c.write(`data: ${a}\n\n`);}}, 400);
  server.listen(+opt('port') || 0, '127.0.0.1', () => {
    const port = server.address().port, url = `http://127.0.0.1:${port}/`;
    fs.writeFileSync(portFile, String(port));
    const clean = () => {try {fs.unlinkSync(portFile);} catch {}process.exit(0);};
    process.on('SIGINT', clean);process.on('SIGTERM', clean);
    console.log(`Notebook live at ${url}  (Ctrl-C to stop)`);
    if (!args.includes('--no-open')) openInBrowser(url);
  });
}

if (cmd === 'add' && args[1]) add(path.resolve(args[1]));
else if (cmd === 'serve') {
  // One server per notebook: if one is already running, just say where.
  const port = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').trim() : '';
  if (port) {
    const ok = await new Promise(r => http.get(`http://127.0.0.1:${port}/`, res => {res.resume();r(res.statusCode === 200);}).on('error', () => r(false)));
    if (ok) {console.log(`Notebook already live at http://127.0.0.1:${port}/`);process.exit(0);}
  }
  serve();
} else if (cmd === 'open') {const port = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').trim() : '';openInBrowser(port ? `http://127.0.0.1:${port}/` : pageFile);}
else if (cmd === 'path') console.log(pageFile);
else {console.error('Usage: node notebook.mjs add <explainer-folder> [--chapter "Title"] | serve | open | path  [--dir d] [--home]');process.exit(2);}
