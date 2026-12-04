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
  if (!targets || targets.length === 0) {
    console.error('Could not connect to Chrome on port 9224');
    chrome.kill();
    process.exit(1);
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

  console.log('Navigating to http://localhost:8080/?screen=today ...');
  await send('Page.navigate', { url: 'http://localhost:8080/?screen=today' });

  console.log('Waiting for GLTFAvatarGroup to mount and dismissing intro overlays...');
  for (let i = 0; i < 30; i++) {
    await send('Runtime.evaluate', {
      expression: `(() => {
        const v = document.getElementById('woobiMobileVideoIntro');
        if (v) v.remove();
        const c = document.getElementById('mobileCurtainIntro');
        if (c) c.remove();
        const w = document.getElementById('woobiRedCarpetIntro');
        if (w) w.remove();
        if (window.Studio3D && typeof window.Studio3D.setRenderingPaused === 'function') {
          window.Studio3D.setRenderingPaused(false);
        }
        if (window.app && typeof window.app.goToScreen === 'function') {
          window.app.goToScreen('today');
        }
      })()`
    });

    const check = await send('Runtime.evaluate', {
      expression: '!!(window.Studio3D && window.Studio3D.avatarRoot && window.Studio3D.avatarRoot.getObjectByName("GLTFAvatarGroup"))',
      returnByValue: true
    });
    if (check.result && check.result.value) {
      console.log('GLTFAvatarGroup mounted at ' + (i * 500) + 'ms');
      break;
    }
    await new Promise(r => setTimeout(r, 500));
  }
  await new Promise(r => setTimeout(r, 2000));

  // Inspect Studio3D meshes before equip
  const stateRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      const gltf = s ? s.gltfAvatarGroup : null;
      const meshes = [];
      if (gltf) {
        gltf.traverse(c => {
          if (c.isMesh) {
            meshes.push({
              name: c.name,
              color: c.material ? (c.material.color ? '#' + c.material.color.getHexString() : 'none') : 'none',
              hasMap: !!(c.material && c.material.map)
            });
          }
        });
      }
      return {
        isInitialized: s?.isInitialized,
        activeAvatarType: s?.activeAvatarType,
        meshCount: meshes.length,
        meshes: meshes
      };
    })()`,
    returnByValue: true
  });
  console.log('Initial studio state:', JSON.stringify(stateRes.result?.value, null, 2));

  // Equip garments: Navy shirt, beige chinos, sneakers
  console.log('\n--- Equipping Navy Shirt, Beige Chinos, White Sneakers ---');
  const equipRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      const rTop = s.equipGarment('top', 'navy_shirt');
      const rBot = s.equipGarment('bottom', 'beige_chinos');
      const rShoe = s.equipGarment('shoes', 'white_sneakers');

      const gltf = s.gltfAvatarGroup;
      const meshes = [];
      if (gltf) {
        gltf.traverse(c => {
          if (c.isMesh) {
            meshes.push({
              name: c.name,
              color: c.material ? (c.material.color ? '#' + c.material.color.getHexString() : 'none') : 'none',
              hasMap: !!(c.material && c.material.map)
            });
          }
        });
      }
      return { rTop, rBot, rShoe, meshes };
    })()`,
    returnByValue: true
  });
  console.log('Equip result:', JSON.stringify(equipRes.result?.value, null, 2));

  // Test raycasting clicks
  console.log('\n--- Testing Raycast Clicks with 3D Projected Screen Coordinates ---');
  const raycastRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      const canvas = document.getElementById('seren3dCanvas');
      const rect = canvas.getBoundingClientRect();
      const gltf = s.gltfAvatarGroup;
      const results = {};
      
      ['Wolf3D_Outfit_Top', 'Wolf3D_Outfit_Bottom', 'Wolf3D_Outfit_Footwear', 'Wolf3D_Head'].forEach(name => {
        const obj = gltf.getObjectByName(name);
        if (obj) {
          const box = new window.THREE.Box3().setFromObject(obj);
          const center = new window.THREE.Vector3();
          box.getCenter(center);
          
          const screenPos = center.clone().project(s.camera);
          const clientX = rect.left + ((screenPos.x + 1) / 2) * rect.width;
          const clientY = rect.top + ((-screenPos.y + 1) / 2) * rect.height;
          
          const zone = s.raycastMannequinZone(clientX, clientY);
          results[name] = {
            screenX: Math.round(clientX),
            screenY: Math.round(clientY),
            zone
          };
        }
      });
      return { rect: { width: Math.round(rect.width), height: Math.round(rect.height) }, results };
    })()`,
    returnByValue: true
  });
  console.log('Raycast zones:', JSON.stringify(raycastRes.result?.value, null, 2));

  // Take screenshot of styled mannequin in 3D studio
  await new Promise(r => setTimeout(r, 1000));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/mannequin_styled_live.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot to:', outPath);

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
