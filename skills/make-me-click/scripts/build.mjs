#!/usr/bin/env node
// Inline the engine and a page's local scripts and styles into one shareable HTML file.
// Usage: node build.mjs path/to/page.html [-o out.html] [--artifact]
//   --artifact  compact version for showing inside a chat (Claude.ai and Claude Desktop artifacts, or any
//               chat that renders HTML): no page chrome, transparent ground, fluid width, one file.
// Local <link rel="stylesheet"> and <script type="module" src> are inlined. Any reference to
// engine/figures.js or engine/figures.css is taken from this skill, wherever the page lives.
// Figure modules must be self-contained (no import statements) so the result is one file.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const engineDir = path.resolve(here, '../engine');
const args = process.argv.slice(2);
const input = args.find(a => !a.startsWith('-'));
const outIndex = args.indexOf('-o');
if (!input) {console.error('Usage: node build.mjs page.html [-o out.html]');process.exit(2);}
const pageDir = path.dirname(path.resolve(input));
const output = outIndex >= 0 ? args[outIndex + 1] : input.replace(/\.html$/, '.standalone.html');

const resolveLocal = ref => {
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) return null;
  const clean = ref.split(/[?#]/)[0];
  if (/(^|\/)engine\/figures\.(js|css)$/.test(clean)) return path.join(engineDir, path.basename(clean));
  const file = path.resolve(pageDir, clean);
  return fs.existsSync(file) ? file : null;
};
const problems = [];
let html = fs.readFileSync(input, 'utf8');
html = html.replace(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g, (m, ref) => {
  const file = resolveLocal(ref);
  return file ? `<style>\n${fs.readFileSync(file, 'utf8')}\n</style>` : m;
});
html = html.replace(/<script\s+type="module"\s+src="([^"]+)"><\/script>/g, (m, ref) => {
  const file = resolveLocal(ref);
  if (!file) return m;
  const code = fs.readFileSync(file, 'utf8');
  if (/^\s*import\s/m.test(code) && !file.startsWith(engineDir)) problems.push(`${path.basename(file)} uses import; keep figure modules self-contained`);
  return `<script type="module">\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});
if (problems.length) {console.error(problems.join('\n'));process.exit(1);}
// Inline chat viewers may not run module scripts: turn a module into a plain script in its own scope.
const classic = code => '(function () {\n' + code.replace(/^export \{[^}]*\};?\s*$/m, '').replace(/^export (function|const|let|class) /gm, '$1 ').replace(/<\/script/gi, '<\\/script') + '\n})();';
if (args.includes('--artifact')) {
  // Rebuild from the draft's parts into the inline template.
  const src = fs.readFileSync(input, 'utf8'), pick = re => (src.match(re) || [])[1]?.trim() ?? '';
  const figFile = path.join(pageDir, 'figures.js');
  const tpl = fs.readFileSync(path.resolve(here, '../templates/artifact.html'), 'utf8');
  const out = tpl.replaceAll('{{QUESTION}}', pick(/<h1>([\s\S]*?)<\/h1>/)).replace('{{GIST}}', pick(/<p class="mmc-gist">([\s\S]*?)<\/p>/))
    .replace('{{BODY}}', () => pick(/<div class="mmc-body">([\s\S]*?)<\/div>\s*<\/main>/).replace(/<!--[\s\S]*?-->/g, ''))
    .replace('{{ENGINE_CSS}}', () => fs.readFileSync(path.join(engineDir, 'figures.css'), 'utf8'))
    .replace('{{ENGINE_JS}}', () => classic(fs.readFileSync(path.join(engineDir, 'figures.js'), 'utf8')))
    .replace('{{FIGURES_JS}}', () => classic(fs.existsSync(figFile) ? fs.readFileSync(figFile, 'utf8') : ''))
    .replaceAll('<script type="module">', '<script>');
  const dest = outIndex >= 0 ? args[outIndex + 1] : input.replace(/\.html$/, '.artifact.html');
  fs.writeFileSync(dest, out);
  console.log(`${dest}  ${(Buffer.byteLength(out) / 1024).toFixed(1)} KB (artifact)`);
  process.exit(0);
}
fs.writeFileSync(output, html);
console.log(`${output}  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
