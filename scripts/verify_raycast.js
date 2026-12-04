const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA = path.join(process.cwd(), '.chrome_cdp_profile_test');

async function main() {
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9234',
    '--user-data-dir=' + USER_DATA,
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--window-size=430,932',
    'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch('http://127.0.0.1:9234/json/list');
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
  await new Promise(r => setTimeout(r, 4800));

  const result = await send('Runtime.evaluate', {
    expression: `(() => {
      try {
        const v = document.getElementById('woobiMobileVideoIntro'); if (v) v.remove();
        const c = document.getElementById('mobileCurtainIntro'); if (c) c.remove();
        const w = document.getElementById('woobiRedCarpetIntro'); if (w) w.remove();
        const s = window.Studio3D;
        const canvas = document.getElementById('seren3dCanvas');
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;

        // Test raycastMannequinZone at known correct hitbox positions
        const zoneTop = s.raycastMannequinZone(cx, rect.top + rect.height * 0.45);
        const zoneBot = s.raycastMannequinZone(cx, rect.top + rect.height * 0.55);
        const zoneShoe = s.raycastMannequinZone(cx, rect.top + rect.height * 0.65);

        // Check hitbox userData
        const hitboxNames = s.interactiveObjects
          .filter(o => o && o.name && o.name.startsWith('hitbox_'))
          .map(o => ({ name: o.name, interactiveType: o.userData?.interactiveType, zone: o.userData?.zone }));

        return { zoneTop, zoneBot, zoneShoe, hitboxNames };
      } catch (err) {
        return { error: err.message };
      }
    })()`,
    returnByValue: true
  });

  console.log('Raycast zones:', JSON.stringify(result.result?.value, null, 2));

  ws.close();
  chrome.kill();
}

main().catch(err => { console.error(err); process.exit(1); });
