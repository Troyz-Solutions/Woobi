const http = require('http');
const fs = require('fs');
const { spawn } = require('child_process');

async function main() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProcess = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1280,800',
    'http://localhost:8080/index.html'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  const pages = await new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9223/json/list', (r) => {
      let data = '';
      r.on('data', chunk => data += chunk);
      r.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });

  const appTab = pages.find(p => p.url.includes('localhost:8080'));
  const ws = new WebSocket(appTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const pending = new Map();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const curId = id++;
      const timer = setTimeout(() => {
        if (pending.has(curId)) {
          pending.delete(curId);
          reject(new Error(`Timeout on ${method}`));
        }
      }, 8000);
      pending.set(curId, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      ws.send(JSON.stringify({ id: curId, method, params }));
    });
  }

  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.method === 'Runtime.consoleAPICalled') {
      const text = d.params.args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      console.log(`[BROWSER] ${text}`);
    }
    if (d.id && pending.has(d.id)) {
      const { resolve, reject } = pending.get(d.id);
      pending.delete(d.id);
      if (d.error) reject(d.error); else resolve(d.result);
    }
  };

  await send('Runtime.enable');

  console.log('1. Calling app.enterWoobi() to enter today screen with 3D studio...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      try {
        localStorage.setItem('woobi_user_registered', 'true');
        localStorage.setItem('woobi_onboarding_completed', 'true');
        localStorage.setItem('woobi_welcome_seen', 'true');
      } catch (e) {}
      if (window.app && typeof window.app.enterWoobi === 'function') {
        window.app.enterWoobi();
      }
      return { ok: true };
    })()`,
    returnByValue: true
  });

  console.log('2. Waiting 5s for model to load and mount...');
  await new Promise(r => setTimeout(r, 5000));

  console.log('3. Inspecting Studio3D state and mannequin meshes...');
  const inspectRes = await send('Runtime.evaluate', {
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
        hasStudio: !!s,
        isInitialized: s ? s.isInitialized : false,
        activeAvatarType: s ? s.activeAvatarType : null,
        meshCount: meshes.length,
        meshes
      };
    })()`,
    returnByValue: true
  });
  console.log('Studio state:', JSON.stringify(inspectRes.result?.value, null, 2));

  console.log('\n4. Equipping Navy Shirt, Beige Chinos, White Sneakers...');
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

  console.log('\n5. Testing raycast click zones...');
  const clickRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      const canvas = document.getElementById('seren3dCanvas');
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      
      const zoneTop = s.raycastMannequinZone(cx, rect.top + rect.height * 0.38);
      const zoneBot = s.raycastMannequinZone(cx, rect.top + rect.height * 0.58);
      const zoneShoe = s.raycastMannequinZone(cx, rect.top + rect.height * 0.82);

      return { zoneTop, zoneBot, zoneShoe };
    })()`,
    returnByValue: true
  });
  console.log('Raycast test result:', JSON.stringify(clickRes.result?.value, null, 2));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/mannequin_equipped_live.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot to:', outPath);

  chromeProcess.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
