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
      pending.set(curId, { resolve, reject });
      ws.send(JSON.stringify({ id: curId, method, params }));
    });
  }

  const logs = [];
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.method === 'Runtime.consoleAPICalled') {
      const text = d.params.args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      logs.push(`[CONSOLE] ${d.params.type}: ${text}`);
      console.log(`[BROWSER CONSOLE] ${text}`);
    } else if (d.method === 'Log.entryAdded') {
      logs.push(`[LOG] ${d.params.entry.level}: ${d.params.entry.text}`);
      console.log(`[BROWSER LOG] ${d.params.entry.text}`);
    }
    if (d.id && pending.has(d.id)) {
      const { resolve, reject } = pending.get(d.id);
      pending.delete(d.id);
      if (d.error) reject(d.error); else resolve(d.result);
    }
  };

  await send('Runtime.enable');
  await send('Log.enable');

  console.log('Waiting 6s for app and mannequin to load...');
  await new Promise(r => setTimeout(r, 6000));

  const inspect = await send('Runtime.evaluate', {
    expression: `(() => {
      const s = window.Studio3D;
      if (!s) return { error: 'No Studio3D' };
      return {
        activeAvatarType: s.activeAvatarType,
        gltfAvatarGroup: !!s.gltfAvatarGroup,
        avatarModel: !!s.avatarModel,
        avatarModelGender: s.avatarModel?.currentGender,
        genderModels: s.avatarModel ? Object.keys(s.avatarModel.genderModels || {}) : null,
        femaleModelLoaded: !!s.avatarModel?.genderModels?.female,
        maleModelLoaded: !!s.avatarModel?.genderModels?.male,
        avatarRootChildren: (s.avatarRoot?.children || []).map(c => ({
          name: c.name,
          type: c.type,
          visible: c.visible,
          children: (c.children || []).map(k => ({ name: k.name, type: k.type, visible: k.visible }))
        }))
      };
    })()`,
    returnByValue: true
  });
  console.log('Inspect result:', JSON.stringify(inspect.result?.value, null, 2));

  chromeProcess.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
