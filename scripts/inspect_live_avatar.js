const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA = path.join(process.cwd(), '.chrome_cdp_profile_test');

async function main() {
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9230',
    '--user-data-dir=' + USER_DATA,
    '--use-gl=angle',
    '--use-angle=d3d11',
    'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch('http://127.0.0.1:9230/json/list');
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
  await new Promise(r => setTimeout(r, 4500));

  const result = await send('Runtime.evaluate', {
    expression: `(() => {
      try {
        const v = document.getElementById('woobiMobileVideoIntro'); if (v) v.remove();
        const c = document.getElementById('mobileCurtainIntro'); if (c) c.remove();
        const w = document.getElementById('woobiRedCarpetIntro'); if (w) w.remove();
        const s = window.Studio3D;

        const gltf = s.avatarModel ? s.avatarModel.gltfAvatarGroup : null;
        if (!gltf) return { err: 'no gltf' };
        
        const beforeTop = gltf.getObjectByName('Wolf3D_Outfit_Top');
        const beforeColor = beforeTop?.material?.color ? beforeTop.material.color.getHexString() : 'none';

        s.equipGarment('top', 'navy_shirt');

        const afterTop = gltf.getObjectByName('Wolf3D_Outfit_Top');
        const afterColor = afterTop?.material?.color ? afterTop.material.color.getHexString() : 'none';

        return {
          beforeColor,
          afterColor,
          materialIsSame: beforeTop.material === afterTop.material
        };
      } catch (err) {
        return { error: err.message, stack: err.stack };
      }
    })()`,
    returnByValue: true
  });

  console.log(JSON.stringify(result.result?.value, null, 2));

  ws.close();
  chrome.kill();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
