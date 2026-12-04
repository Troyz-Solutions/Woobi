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

  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch('http://127.0.0.1:9224/json/list');
      const tabs = await res.json();
      if (tabs.length > 0) break;
    } catch (e) {}
  }
  const tabs = await (await fetch('http://127.0.0.1:9224/json/list')).json();
  const ws = new WebSocket(tabs[0].webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const curId = id++;
    const h = (e) => {
      const d = JSON.parse(e.data);
      if (d.id === curId) { ws.removeEventListener('message', h); resolve(d.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8080/?welcome=entered&screen=today' });
  await new Promise(r => setTimeout(r, 4000));

  console.log('1. Opening wardrobe drawer...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      document.querySelectorAll('#woobiMobileVideoIntro, #mobileCurtainIntro, #woobiRedCarpetIntro').forEach(el => el.remove());
      const s = window.Studio3D;
      if (s) s.setRenderingPaused(false);
      window.app.goToScreen('today');
      window.app.serenToggleWardrobe(true);
    })()`
  });
  await new Promise(r => setTimeout(r, 1000));

  console.log('2. Clicking "Wear" on Navy Shirt...');
  const wearRes = await send('Runtime.evaluate', {
    expression: `(() => {
      // Find button to wear navy shirt or call serenWearGarment
      const s = window.Studio3D;
      window.app.serenWearGarment('tops', 'navy_shirt', true);
      
      const topObj = s.gltfAvatarGroup.getObjectByName('Wolf3D_Outfit_Top');
      return {
        color: '#' + topObj.material.color.getHexString(),
        hasMap: !!topObj.material.map,
        matType: topObj.material.type
      };
    })()`,
    returnByValue: true
  });
  console.log('Wear result:', JSON.stringify(wearRes.result?.value, null, 2));

  await new Promise(r => setTimeout(r, 1000));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/mannequin_wearing_navy_shirt.png';
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot to:', outPath);

  ws.close();
  chrome.kill();
  process.exit(0);
}
main().catch(console.error);
