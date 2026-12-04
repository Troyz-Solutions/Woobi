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

  await new Promise(r => setTimeout(r, 4000));

  const debug = await send('Runtime.evaluate', {
    expression: `(() => {
      document.querySelectorAll('#woobiMobileVideoIntro, #mobileCurtainIntro, #woobiRedCarpetIntro').forEach(el => el.remove());
      const s = window.Studio3D;
      
      const allMeshes = [];
      s.scene.traverse(c => {
        if (c.isMesh) {
          allMeshes.push({
            name: c.name,
            parent: c.parent ? c.parent.name : null,
            visible: c.visible,
            matColor: c.material?.color ? '#' + c.material.color.getHexString() : null,
            matMap: !!c.material?.map
          });
        }
      });
      return {
        gltfChildren: s.gltfAvatarGroup ? s.gltfAvatarGroup.children.map(c => c.name) : null,
        allMeshes
      };
    })()`,
    returnByValue: true
  });
  console.log('All meshes in scene:');
  console.log(JSON.stringify(debug.result?.value, null, 2));

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(console.error);
