/**
 * Browser test for the on-device garment AI (real Chrome, headless, over CDP; no extra npm deps).
 *
 *   node scripts/testing/on-device-ai-browser-test.mjs [--images <dir> ...] [--python <index.json>] [--json out.json]
 *
 * - starts server.js on a free port and loads scripts/testing/on-device-ai-harness.html
 * - loads MediaPipe (WASM + 2 TFLite models) from the app's own files
 * - analyses each image (passed in as a data: URL; nothing is uploaded anywhere)
 * - records EVERY network request: the test fails if any request leaves 127.0.0.1
 * - optionally compares with the Python service's results (export_parity_fixtures.py index.json)
 * Without --images it uses the repo's own sample garments in assets/ (navy_shirt, beige_chinos, white_sneakers).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const imageDirs = args.flatMap((a, i) => (args[i - 1] === '--images' ? [a] : []));
const pythonIndex = opt('--python') ? JSON.parse(readFileSync(opt('--python'), 'utf8')) : null;
const jsonOut = opt('--json');
const PORT = 8790 + Math.floor(Math.random() * 100);
const CDP_PORT = 9330 + Math.floor(Math.random() * 100);
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(p => existsSync(p));

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const images = imageDirs.length
  ? imageDirs.flatMap(d => readdirSync(d).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).map(f => path.join(d, f)))
  : ['navy_shirt.jpg', 'beige_chinos.jpg', 'white_sneakers.jpg'].map(f => path.join(root, 'assets', f)).filter(existsSync);

const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const profile = mkdtempSync(path.join(os.tmpdir(), 'woobi-ai-cdp-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--disable-gpu', '--disable-background-networking', '--disable-component-update', 'about:blank'], { stdio: 'ignore' });

let failed = false;
const cleanup = () => { try { chrome.kill(); } catch {} try { server.kill(); } catch {} setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 500); };

try {
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
  }
  if (!target) throw new Error('Chrome CDP not reachable');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const requests = [];
  const consoleErrors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
    if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: 120000 });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'evaluate failed');
    return r.result?.result?.value;
  };
  await send('Network.enable');
  await send('Runtime.enable');
  await send('Page.enable');

  // wait for the dev server, then load the harness
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/index.html`); break; } catch { await sleep(250); } }
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/scripts/testing/on-device-ai-harness.html` });
  let ready;
  for (let i = 0; i < 240 && !ready; i++) { await sleep(250); ready = await evaluate('window.__aiReady || null'); }
  if (!ready?.ok) throw new Error(`AI init failed: ${ready?.error || 'timeout'}`);
  console.log(`[on-device-ai] runtime + models loaded in ${ready.loadMs} ms`);

  const rows = [];
  let cmp = { n: 0, category: 0, colour: 0, pattern: 0 };
  for (const file of images) {
    const stem = path.basename(file, path.extname(file));
    const mime = /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg';
    const dataUrl = `data:${mime};base64,${readFileSync(file).toString('base64')}`;
    const r = await evaluate(`window.__analyzeDataUrl(${JSON.stringify(dataUrl)})`);
    const row = { image: stem, mode: r.mode, category: r.suggestion?.category ?? null, slot: r.suggestion?.slot ?? null,
      confidence: r.suggestion?.confidence ?? null, colours: r.colours.slice(0, 2).map(c => c.name), pattern: r.pattern.label,
      ms: r.timings_ms, cutout: r.cutout_bytes > 0 };
    const py = pythonIndex?.[stem];
    if (py) {
      row.python = { category: py.predictions[0]?.category ?? null, colours: py.colours.slice(0, 2).map(c => c.name), pattern: py.pattern.label, mode: py.mode };
      row.match = { category: row.category === row.python.category, colour_top1: row.colours[0] === row.python.colours[0],
        pattern: row.pattern === row.python.pattern };
      cmp.n++; cmp.category += row.match.category; cmp.colour += row.match.colour_top1; cmp.pattern += row.match.pattern;
    }
    rows.push(row);
    console.log(`${stem.padEnd(32)} ${r.mode.padEnd(7)} ${String(row.category).padEnd(10)} ${String(row.slot).padEnd(5)} ` +
      `${row.colours.join('+').padEnd(20)} ${row.pattern.padEnd(10)} ${r.timings_ms.total} ms` +
      (py ? `  | py: ${row.python.category}/${row.python.colours.join('+')}/${row.python.pattern} ` +
        `${row.match.category ? '' : '[cat≠]'}${row.match.colour_top1 ? '' : '[col≠]'}${row.match.pattern ? '' : '[pat≠]'}` : ''));
  }

  const local = (u) => u.startsWith(`http://127.0.0.1:${PORT}/`) || u.startsWith('data:') || u.startsWith('blob:');
  const external = [...new Set(requests.filter(u => !local(u)))];
  const summary = {
    images: rows.length, load_ms: ready.loadMs, requests: requests.length, external_requests: external,
    console_errors: consoleErrors.slice(0, 10), python_comparison: pythonIndex ? cmp : null,
    median_total_ms: rows.map(r => r.ms.total).sort((a, b) => a - b)[Math.floor(rows.length / 2)]
  };
  console.log(JSON.stringify(summary, null, 1));
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ summary, rows }, null, 1));
  if (external.length) { console.error('FAIL: requests left the device:', external); failed = true; }
  if (!rows.length || rows.some(r => !r.category && r.mode !== 'person')) { console.error('FAIL: missing predictions'); failed = true; }
  ws.close();
} catch (e) {
  console.error('FAIL:', e.message);
  failed = true;
} finally {
  cleanup();
}
process.exitCode = failed ? 1 : 0;
