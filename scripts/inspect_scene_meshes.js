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

  console.log('Equipping Navy Shirt, Beige Chinos, White Sneakers and dismissing curtain...');
  const result = await send('Runtime.evaluate', {
    expression: `(() => {
      const v = document.getElementById('woobiMobileVideoIntro');
      if (v) v.remove();
      const c = document.getElementById('mobileCurtainIntro');
      if (c) c.remove();
      const w = document.getElementById('woobiRedCarpetIntro');
      if (w) w.remove();

      const s = window.Studio3D;
      if (s && typeof s.setRenderingPaused === 'function') {
        s.setRenderingPaused(false);
      }
      if (window.app && typeof window.app.goToScreen === 'function') {
        window.app.goToScreen('today');
      }

      const r1 = s.equipGarment('top', 'navy_shirt');
      const r2 = s.equipGarment('bottom', 'beige_chinos');
      const r3 = s.equipGarment('shoes', 'white_sneakers');

      const topObj = s.gltfAvatarGroup.getObjectByName('Wolf3D_Outfit_Top');
      const botObj = s.gltfAvatarGroup.getObjectByName('Wolf3D_Outfit_Bottom');
      const shoeObj = s.gltfAvatarGroup.getObjectByName('Wolf3D_Outfit_Footwear');
      const headObj = s.gltfAvatarGroup.getObjectByName('Wolf3D_Head');

      return {
        top: {
          color: '#' + topObj.material.color.getHexString(),
          hasMap: !!topObj.material.map,
          roughness: topObj.material.roughness
        },
        bottom: {
          color: '#' + botObj.material.color.getHexString(),
          hasMap: !!botObj.material.map,
          roughness: botObj.material.roughness
        },
        shoes: {
          color: '#' + shoeObj.material.color.getHexString(),
          hasMap: !!shoeObj.material.map,
          roughness: shoeObj.material.roughness
        },
        head: {
          color: '#' + headObj.material.color.getHexString(),
          hasMap: !!headObj.material.map
        }
      };
    })()`,
    returnByValue: true
  });
  console.log('After equip details:', JSON.stringify(result.result?.value, null, 2));

  await new Promise(r => setTimeout(r, 1200));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/mannequin_styled_live.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot to:', outPath);

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(console.error);
