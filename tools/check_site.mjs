// Browser check: starts tools/serve.py twice (real data and fixtures), drives headless Chromium over CDP,
// and fails on console errors, CSP violations, sideways scroll, a dead chase or a broken repo menu.
// Screenshots go to out/. Usage: node tools/check_site.mjs   (needs node >= 22 and chromium)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'out');
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kids = [];
const start = (cmd, args) => { const p = spawn(cmd, args, { cwd: root, stdio: 'ignore' }); kids.push(p); return p; };
const fails = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails.push(msg); };

start('python3', ['tools/serve.py', '--port', '8796']);
start('python3', ['tools/serve.py', '--port', '8797', '--data', 'tools/fixtures']);
start('chromium', ['--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9334', 'about:blank']);
await sleep(2000);

const tabs = await (await fetch('http://127.0.0.1:9334/json')).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = {}; const problems = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending[m.id]) { pending[m.id](m.result || m); delete pending[m.id]; return; }
  if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + m.params.exceptionDetails.exception?.description);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console: ' + m.params.args.map((a) => a.value).join(' '));
  const expected404 = m.method === 'Log.entryAdded' && (m.params.entry.url || '').includes('/no/such/page');
  if (m.method === 'Log.entryAdded' && !expected404 && (m.params.entry.level === 'error' || m.params.entry.source === 'violation')) problems.push(`log(${m.params.entry.source}): ${m.params.entry.text}`);
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
const size = (w, h, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
const shot = async (name, full = false) => {
  const metrics = full ? await evaluate('[innerWidth, document.documentElement.scrollHeight]') : null;
  const r = await send('Page.captureScreenshot', full ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width: metrics[0], height: metrics[1], scale: 1 } } : {});
  writeFileSync(join(out, name), Buffer.from(r.data, 'base64'));
};
const go = async (url) => { await send('Page.navigate', { url }); await sleep(1500); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

// 1. desktop, real data
await size(1280, 900);
await go('http://127.0.0.1:8796/');
await evaluate('document.fonts.ready.then(() => true)');
check(await evaluate(`document.fonts.check('20px "CB Display"') && document.fonts.check('20px "CB Display SC"', '仓库')`), 'display fonts load from the site');
check(await evaluate('!!document.getElementById("c-body")'), 'burger sprite injected');
await shot('desktop-hero.png');
await sleep(7000);
const score = Number(await evaluate('document.getElementById("score").textContent'));
check(score > 0, `chase runs on its own (caught ${score} times in ~8 s)`);
check(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'no sideways scroll at 1280');
const realCount = JSON.parse(readFileSync(join(root, 'site/data/repos.json'), 'utf8')).repos.length;
check(await evaluate('document.getElementById("repoCount").textContent') === `公开仓库 ${realCount} 道`, `real data: ${realCount} public repos counted`);
check(await evaluate(`document.querySelectorAll("#repoList li").length === ${realCount} && document.getElementById("repoEmpty").hidden === ${realCount > 0}`), 'real data: list or empty state matches the data');
await evaluate('document.getElementById("pause").click()');
const x1 = await evaluate('document.getElementById("chaser").getAttribute("transform")');
await sleep(600);
check(x1 === await evaluate('document.getElementById("chaser").getAttribute("transform")'), 'pause stops the chase');
await shot('desktop-full.png', true);

// 2. pointer steering: hold the pointer at the left edge and the chaser should head there
await evaluate('document.getElementById("pause").click()');
await evaluate('scrollTo(0,0)');
const box = await evaluate('(() => { const r = document.getElementById("stage").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
for (let i = 0; i < 12; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box[0] + 20 + (i % 2), y: box[1] + box[3] * 0.6 }); await sleep(150); }
const cx = await evaluate('parseFloat(document.getElementById("chaser").getAttribute("transform").slice(10))');
check(cx < 200, `pointer steers the chaser (x=${cx.toFixed(0)} near the left edge)`);

// 3. phone width
await size(390, 844, true);
await go('http://127.0.0.1:8796/');
await sleep(3000);
check(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'no sideways scroll at 390');
await shot('phone-hero.png');
await shot('phone-full.png', true);

// 4. fixture repos: list renders, hostile text stays text
await size(1280, 900);
await go('http://127.0.0.1:8797/#menu');
await sleep(800);
check(await evaluate('document.querySelectorAll("#repoList li").length') === 2, 'fixture: two repos listed');
check(await evaluate('document.getElementById("repoEmpty").hidden'), 'fixture: empty state hidden');
check(await evaluate('document.querySelectorAll("#repoList img").length') === 0, 'fixture: description HTML is not parsed');
await evaluate('document.getElementById("menu").scrollIntoView()');
await sleep(400);
await shot('desktop-menu-fixture.png');

// 5. reduced motion
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await go('http://127.0.0.1:8796/');
check(await evaluate('document.getElementById("pause").textContent') === '开始追', 'reduced motion: chase starts paused');
await send('Emulation.setEmulatedMedia', { features: [] });

// 6. dark mode + 404
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
await go('http://127.0.0.1:8796/');
await sleep(1500);
await shot('desktop-dark.png');
const status = (await fetch('http://127.0.0.1:8796/no-such-page')).status;
check(status === 404, `missing page answers 404 (${status})`);
await go('http://127.0.0.1:8796/no/such/page');
check(await evaluate('document.querySelector("h1").textContent') === '404', '404 page renders with its styles');
await shot('404-dark.png');

check(problems.length === 0, `no console errors or CSP violations${problems.length ? ': ' + problems.join(' | ') : ''}`);
ws.close();
for (const k of kids) k.kill();
console.log(fails.length ? `${fails.length} check(s) failed` : 'all checks passed', '· screenshots in out/');
process.exit(fails.length ? 1 : 0);
