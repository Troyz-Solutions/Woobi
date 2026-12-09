/**
 * End-to-end UI test of the on-device garment AI inside the real app page (index.html), headless Chrome.
 *
 *   node scripts/testing/on-device-ai-app-ui-test.mjs [--screenshot out.png]
 *
 * Flow: load index.html -> open the clothing camera (no camera in headless Chrome, so the app's own
 * sample garment is used) -> wait for the AI suggestions panel -> edit pattern + colour -> switch to the
 * AI cutout -> confirm -> check the saved wardrobe record carries the edited AI attributes.
 * Also checks: the AI Try-On entry point shows "coming soon" (flag off) instead of opening the modal,
 * the 3D libraries still load, and NO request leaves 127.0.0.1 while the AI runs.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shotArg = process.argv.indexOf('--screenshot');
const screenshot = shotArg > 0 ? process.argv[shotArg + 1] : null;
const PORT = 8890 + Math.floor(Math.random() * 100);
const CDP_PORT = 9430 + Math.floor(Math.random() * 100);
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => existsSync(p));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const profile = mkdtempSync(path.join(os.tmpdir(), 'woobi-ui-cdp-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--disable-background-networking', '--disable-component-update', '--window-size=430,932', 'about:blank'], { stdio: 'ignore' });

const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

try {
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const requests = [];
  const exceptions = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Network.requestWillBeSent') requests.push({ url: m.params.request.url, t: Date.now() });
    if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: 120000 });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'evaluate failed');
    return r.result?.result?.value;
  };
  const waitFor = async (expr, ms = 60000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const v = await evaluate(expr); if (v) return v; await sleep(200); }
    return null;
  };
  await send('Network.enable'); await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/index.html`); break; } catch { await sleep(250); } }
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
  const loaded = await waitFor('!!(window.app && window.app.openClothingCamera && window.WoobiOnDeviceAI)', 60000);
  check('app + on-device AI bridge load', loaded);
  check('3D libraries still load (THREE, GLTFLoader)', await waitFor('!!(window.THREE && window.THREE.GLTFLoader)', 20000));
  check('feature flags: AI suggestions on, try-on off', await evaluate('window.WOOBI_FEATURES.onDeviceGarmentAI === true && window.WOOBI_FEATURES.aiTryOn === false'));

  // Try-on is "coming soon": the modal must stay closed
  await evaluate('app.openFashnTryOnModal(); true');
  await sleep(300);
  const tryOnHidden = await evaluate(`(() => { const m = document.getElementById('fashnTryOnModal'); return !m || m.classList.contains('hidden') || getComputedStyle(m).display === 'none'; })()`);
  check('AI Try-On shows "coming soon" instead of opening', tryOnHidden);
  check('"Soon" badge visible on the try-on pill', await evaluate(`(() => { const b = document.querySelector('#fashnTryOnPillBtn .ai-soon-badge'); return !!b && getComputedStyle(b).display !== 'none'; })()`));

  // Add-item flow with the app's own sample garment
  const aiStart = Date.now();
  await evaluate(`app.openClothingCamera('shirt').catch(() => {}); true`);
  await sleep(800);
  await evaluate('app.loadSampleClothingPhoto(); true');
  const panelReady = await waitFor(`!!document.querySelector('#garmentAiPanel #garmentAiType')`, 90000);
  check('AI suggestions panel appears after adding a photo', panelReady);
  const suggestion = await evaluate(`({ type: document.getElementById('garmentAiType')?.value, pattern: document.getElementById('garmentAiPattern')?.value,
      colours: [...document.querySelectorAll('#garmentAiPanel .garment-ai-colour')].map(e => e.textContent.replace('×', '').trim()),
      status: document.querySelector('#garmentAiPanel .garment-ai-status')?.textContent,
      slotHint: document.querySelector('#garmentAiPanel .garment-ai-slot')?.textContent || null })`);
  check('suggests a type, colours and a pattern', suggestion.type && suggestion.colours.length && suggestion.pattern, JSON.stringify(suggestion));

  // Edits: the user can always override
  await evaluate(`app.editGarmentAi('pattern', 'striped'); app.addGarmentAiColour('mustard'); true`);
  const edited = await evaluate(`({ pattern: document.getElementById('garmentAiPattern').value,
      hasMustard: [...document.querySelectorAll('.garment-ai-colour')].some(e => /Mustard/.test(e.textContent)) })`);
  check('user edits apply (pattern -> striped, + mustard)', edited.pattern === 'striped' && edited.hasMustard);

  await evaluate(`app.setGarmentAiBackground('ai'); true`);
  const cutout = await evaluate(`(() => { const p = document.getElementById('clothingCapturedPreview'); return p && p.src.startsWith('data:image/png') ? p.src.length : 0; })()`);
  check('AI cutout replaces the preview (transparent PNG)', cutout > 1000, `${Math.round(cutout / 1024)} KB data URL`);
  if (screenshot) {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(screenshot, Buffer.from(shot.result.data, 'base64'));
  }
  await evaluate(`app.setGarmentAiBackground('auto'); true`);

  await evaluate('app.confirmClothingPhoto(); true');
  await sleep(500);
  const saved = await evaluate(`(() => { const list = JSON.parse(localStorage.getItem('woobi_captured_wardrobe_v1') || '[]'); return list[0] ? { ai: list[0].aiAttributes, pattern: list[0].pattern } : null; })()`);
  check('confirmed item stores the edited AI attributes', saved && saved.ai && saved.ai.pattern === 'striped' && saved.ai.colours.includes('mustard')
    && saved.ai.editedByUser === true && saved.ai.source === 'on-device' && saved.pattern === 'striped', JSON.stringify(saved?.ai?.suggested));
  check('panel resets for the next photo', await evaluate(`document.getElementById('garmentAiPanel').classList.contains('hidden')`));

  const local = (u) => u.startsWith(`http://127.0.0.1:${PORT}/`) || u.startsWith('data:') || u.startsWith('blob:');
  const duringAi = requests.filter(r => r.t >= aiStart).map(r => r.url);
  const externalDuringAi = [...new Set(duringAi.filter(u => !local(u)))];
  check('no request leaves the device during the AI flow', externalDuringAi.length === 0, externalDuringAi.join(', '));
  const aiAssets = duringAi.filter(u => /mediapipe|models\/ai/.test(u)).map(u => u.replace(`http://127.0.0.1:${PORT}/`, ''));
  check('MediaPipe runtime + models served locally', aiAssets.some(u => u.endsWith('.wasm')) && aiAssets.filter(u => u.endsWith('.tflite')).length === 2, aiAssets.join(', '));
  const externalPageLoad = [...new Set(requests.filter(r => r.t < aiStart && !local(r.url)).map(r => new URL(r.url).host))];
  check('page load contacts no external host (fonts + face mesh bundled)', externalPageLoad.length === 0, externalPageLoad.join(', '));
  const pageAssets = requests.map(r => r.url.replace(`http://127.0.0.1:${PORT}/`, ''));
  check('fonts served locally', pageAssets.some(u => u.startsWith('libs/fonts/') && u.endsWith('.woff2')) && pageAssets.includes('libs/fonts/fonts.css'));
  check('face mesh served locally', pageAssets.includes('libs/mediapipe/face_mesh/face_mesh.js') && await evaluate('typeof window.FaceMesh === "function"'));
  const fmStart = Date.now();
  const fmOk = await evaluate(`(async () => { const fm = new FaceMesh({ locateFile: (f) => 'libs/mediapipe/face_mesh/' + f });
      fm.setOptions({ maxNumFaces: 1, refineLandmarks: true }); await fm.initialize(); await fm.close(); return true; })()`).catch(e => e.message);
  const fmFiles = requests.filter(r => r.t >= fmStart).map(r => r.url.replace(`http://127.0.0.1:${PORT}/`, '')).filter(u => /face_mesh/.test(u));
  check('face mesh runtime initialises from local SIMD files', fmOk === true && fmFiles.some(u => u.endsWith('simd_wasm_bin.wasm')) && fmFiles.some(u => u.endsWith('packed_assets.data')),
    fmOk === true ? fmFiles.map(u => u.split('/').pop()).join(', ') : String(fmOk));
  check('web fonts actually applied', await evaluate(`document.fonts.check('16px "Plus Jakarta Sans"') && document.fonts.check('16px "DM Serif Display"')`));

  // Open-source notices (Settings)
  await evaluate('app.openOpenSourceNotices(); true');
  const notices = await evaluate(`[...document.querySelectorAll('#openSourceNoticesOverlay .oss-notice h3')].map(h => h.textContent)`);
  check('open-source notices list MediaPipe, face mesh and fonts', notices.length >= 7 && notices.some(n => /tasks-vision/.test(n)) && notices.some(n => /face_mesh/.test(n)) && notices.some(n => /Caveat/.test(n)), `${notices.length} entries`);
  check('notices state the usage-logging modification', await evaluate(`/disable usage logging/.test(document.querySelector('#openSourceNoticesOverlay .oss-notice-modified')?.textContent || '')`));
  await evaluate(`document.querySelector('#openSourceNoticesOverlay .oss-notice-files button').click(); true`);
  const licenceText = await waitFor(`(() => { const t = document.querySelector('#openSourceNoticesOverlay .oss-notice-text')?.textContent || ''; return /Apache License/.test(t) ? t.length : 0; })()`, 10000);
  check('licence text opens from the bundled file', licenceText > 5000, `${licenceText} chars`);
  await evaluate('app.closeOpenSourceNotices(); true');
  const aiExceptions = exceptions.filter(e => /garment|OnDeviceGarmentAI|GarmentAttributes|mediapipe|vision_bundle/i.test(e));
  check('no exceptions from the AI code', aiExceptions.length === 0, aiExceptions.slice(0, 2).join(' | '));
  console.log(`info: ${exceptions.length} page exception(s) in total${exceptions.length ? ': ' + exceptions.slice(0, 3).map(e => e.split('\n')[0]).join(' | ') : ''}`);
  ws.close();
} catch (e) {
  check('test harness', false, e.message);
} finally {
  try { chrome.kill(); } catch {} try { server.kill(); } catch {}
  setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 500);
}
const failedChecks = checks.filter(c => !c.ok).length;
console.log(`${checks.length - failedChecks}/${checks.length} checks passed`);
process.exitCode = failedChecks ? 1 : 0;
