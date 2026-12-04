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

  console.log('Coloring submeshes: Top=RED, Bottom=GREEN, Shoes=BLUE, Head=YELLOW...');
  const res = await send('Runtime.evaluate', {
    expression: `(() => {
      document.querySelectorAll('#woobiMobileVideoIntro, #mobileCurtainIntro, #woobiRedCarpetIntro').forEach(el => el.remove());
      const s = window.Studio3D;
      s.setRenderingPaused(false);
      
      const gltf = s.gltfAvatarGroup;
      const topObj = gltf.getObjectByName('Wolf3D_Outfit_Top');
      const botObj = gltf.getObjectByName('Wolf3D_Outfit_Bottom');
      const shoeObj = gltf.getObjectByName('Wolf3D_Outfit_Footwear');
      const headObj = gltf.getObjectByName('Wolf3D_Head');

      if (topObj) topObj.material = new window.THREE.MeshBasicMaterial({ color: 0xFF0000 });
      if (botObj) botObj.material = new window.THREE.MeshBasicMaterial({ color: 0x00FF00 });
      if (shoeObj) shoeObj.material = new window.THREE.MeshBasicMaterial({ color: 0x0000FF });
      if (headObj) headObj.material = new window.THREE.MeshBasicMaterial({ color: 0xFFFF00 });

      return {
        hasTop: !!topObj,
        hasBot: !!botObj,
        hasShoe: !!shoeObj,
        hasHead: !!headObj
      };
    })()`,
    returnByValue: true
  });
  console.log('Mesh color assignment result:', res.result?.value);

  await new Promise(r => setTimeout(r, 1000));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/rgb_mannequin_test.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved rgb_mannequin_test.png');

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(console.error);
