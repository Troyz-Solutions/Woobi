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
  const send = (m, p = {}) => new Promise(r => {
    const cur = id++;
    const h = (e) => {
      const d = JSON.parse(e.data);
      if (d.id === cur) { ws.removeEventListener('message', h); r(d.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: cur, method: m, params: p }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8080/?welcome=entered&screen=today' });
  await new Promise(r => setTimeout(r, 4000));

  const res = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      const avatarRoot = s.avatarRoot;
      const gltf = s.gltfAvatarGroup;
      
      const details = [];
      avatarRoot.traverse(c => {
        if (c.isMesh) {
          details.push({
            name: c.name,
            parent: c.parent ? c.parent.name : null,
            vertCount: c.geometry ? c.geometry.attributes.position.count : 0,
            visible: c.visible,
            color: c.material ? (c.material.color ? '#' + c.material.color.getHexString() : null) : null,
            hasMap: !!c.material?.map,
            matType: c.material?.type
          });
        }
      });
      return {
        avatarRootPos: avatarRoot.position,
        gltfPos: gltf ? gltf.position : null,
        gltfScale: gltf ? gltf.scale : null,
        details
      };
    })()`,
    returnByValue: true
  });
  console.log('Avatar details in scene:');
  console.log(JSON.stringify(res.result?.value, null, 2));
  ws.close();
  chrome.kill();
  process.exit(0);
}
main().catch(console.error);
