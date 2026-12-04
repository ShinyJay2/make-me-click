// Minimal headless Chrome over the DevTools protocol, shared by check.mjs and record.mjs.
// No dependencies: Node 22+ has a built-in WebSocket.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

export function findChrome() {
  const c = [process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
  const pw = path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  if (fs.existsSync(pw)) for (const d of fs.readdirSync(pw).filter(d => d.startsWith('chromium-')).sort().reverse()) {
    for (const sub of ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome']) c.push(path.join(pw, d, sub));
  }
  return c.find(p => p && fs.existsSync(p));
}

export async function launch() {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome not found. Set CHROME_PATH.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mmc-chrome-'));
  const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    chrome.stderr.on('data', d => {buf += d;const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);if (m) {clearTimeout(timer);resolve(m[1]);}});
    chrome.on('error', e => reject(new Error('Chrome could not start (' + e.message + '). Inside an agent sandbox, rerun this command with permission to launch a browser, or skip check.mjs and verify by hand.')));
    const timer = setTimeout(() => {chrome.kill();reject(new Error('Chrome did not start within 15 s. Agent sandboxes often block launching a browser: rerun check.mjs with permission to launch Chrome, or skip it and verify by hand (references/verification.md).'));}, 15000);
  });
  const ws = new WebSocket(wsUrl);
  await new Promise(r => ws.addEventListener('open', r, {once: true}));
  let id = 0;const pending = new Map(), listeners = [];
  ws.addEventListener('message', e => {const m = JSON.parse(e.data);if (m.id && pending.has(m.id)) {const {resolve, reject} = pending.get(m.id);pending.delete(m.id);m.error ? reject(new Error(m.error.message)) : resolve(m.result);} else listeners.forEach(fn => fn(m));});
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {const i = ++id;pending.set(i, {resolve, reject});ws.send(JSON.stringify({id: i, method, params, sessionId}));});
  const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
  const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
  const S = (m, p) => send(m, p, sessionId);
  const errors = [];
  listeners.push(m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) errors.push(m.params.entry.text);
  });
  await S('Page.enable');await S('Runtime.enable');await S('Log.enable');
  const evaluate = async expression => {const r = await S('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'evaluate failed');return r.result.value;};
  const close = async () => {ws.close();chrome.kill();await new Promise(r => {chrome.once('exit', r);setTimeout(r, 3000);});try {fs.rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});} catch {}};
  const on = (method, fn) => listeners.push(m => {if (m.sessionId === sessionId && m.method === method) fn(m.params);});
  return {S, evaluate, errors, close, on};
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
