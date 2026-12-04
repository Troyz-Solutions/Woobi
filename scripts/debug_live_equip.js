const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA = path.join(process.cwd(), '.chrome_cdp_profile_test');

async function main() {
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9224',
    '--user-data-dir=' + USER_DATA,
    '--use-gl=angle',
    '--use-angle=d3d11',
    'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch('http://127.0.0.1:9224/json/list');
      targets = await res.json();
      if (targets && targets.length > 0) break;
    } catch (e) {}
  }

  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const curId = id++;
      pending.set(curId, { resolve, reject });
      ws.send(JSON.stringify({ id: curId, method, params }));
    });
  }
  await new Promise(r => ws.onopen = r);
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id && pending.has(d.id)) {
      const { resolve, reject } = pending.get(d.id);
      pending.delete(d.id);
      if (d.error) reject(d.error); else resolve(d.result);
    }
  };

  await send('Page.enable');
  await send('Runtime.enable');

  await send('Page.navigate', { url: 'http://localhost:8080/?welcome=entered&screen=today' });

  // Wait 4s for avatar to mount
  await new Promise(r => setTimeout(r, 4000));

  console.log('Equipping navy_shirt, beige_chinos, white_sneakers...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      const v = document.getElementById('woobiMobileVideoIntro'); if (v) v.remove();
      const c = document.getElementById('mobileCurtainIntro'); if (c) c.remove();
      const w = document.getElementById('woobiRedCarpetIntro'); if (w) w.remove();
      const s = window.Studio3D;
      s.setRenderingPaused(false);
      s.equipGarment('top', 'navy_shirt');
      s.equipGarment('bottom', 'beige_chinos');
      s.equipGarment('shoes', 'white_sneakers');
      s.renderer.render(s.scene, s.camera);
    })()`
  });

  // Give render loop 500ms to draw frame
  await new Promise(r => setTimeout(r, 500));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/mannequin_with_clothes_live.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot to:', outPath);

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(console.error);
