const http = require('http');
const { execSync } = require('child_process');

http.get('http://127.0.0.1:9223/json', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const targets = JSON.parse(data);
    const page = targets.find(t => t.type === 'page' || t.url.includes('index.html')) || targets[0];
    const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);

    function evaluate(expr) {
      return new Promise((resolve) => {
        const id = Math.floor(Math.random() * 100000);
        const handler = (msg) => {
          const resp = JSON.parse(msg.data);
          if (resp.id === id) {
            ws.removeEventListener('message', handler);
            resolve(resp.result ? resp.result.value : null);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
      });
    }

    const waitMs = ms => new Promise(r => setTimeout(r, ms));

    ws.onopen = async () => {
      console.log('Closing any open modal first...');
      await evaluate(`if (window.app && typeof window.app.closeStreakModal === 'function') window.app.closeStreakModal()`);
      await waitMs(500);

      const screens = ['today', 'premium', 'weekly-planner', 'ai-stylist', 'profile'];
      for (const s of screens) {
        await evaluate(`window.app.goToScreen('${s}')`);
        await waitMs(1000);
        execSync(`cmd /c "C:\\Users\\suriy\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe -s ZA22386FMP exec-out screencap -p > s:\\Fashion_App\\screen-clean-${s}.png"`);
        console.log(`Captured screen-clean-${s}.png`);
      }
      ws.close();
    };
  });
});
