const http = require('http');
const { execSync } = require('child_process');
const fs = require('fs');

const ADB = 'C:\\Users\\suriy\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
const DEVICE = 'ZA22386FMP';

function runAdb(cmd) {
  try {
    return execSync(`"${ADB}" -s ${DEVICE} ${cmd}`, { encoding: 'utf-8' }).trim();
  } catch (e) {
    return '';
  }
}

async function main() {
  const pid = runAdb('shell pidof com.woobi.fashion');
  console.log('App PID on Moto G35:', pid);
  runAdb(`forward tcp:9223 localabstract:webview_devtools_remote_${pid}`);

  http.get('http://127.0.0.1:9223/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', async () => {
      let targets = JSON.parse(data);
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

      function capture(filename) {
        execSync(`cmd /c "${ADB} -s ${DEVICE} exec-out screencap -p > s:\\Fashion_App\\${filename}"`);
        console.log(`✓ Captured ${filename}`);
      }

      ws.onopen = async () => {
        console.log('Connected to phone webview!');
        await waitMs(1500);

        // 1. Trigger Apple Exit Capsule
        console.log('Opening Exit Capsule...');
        await evaluate('window.app.showExitCallModal()');
        await waitMs(800);
        capture('phone-live-exit-capsule.png');
        await evaluate('window.app.dismissExitCallModal()');
        await waitMs(600);

        // 2. Trigger Streak Calendar Modal
        console.log('Opening Streak Calendar...');
        await evaluate('window.app.openStreakModal()');
        await waitMs(800);
        capture('phone-live-calendar.png');
        await evaluate('window.app.closeStreakModal()');

        console.log('Done capturing live views from Moto G35!');
        ws.close();
        process.exit(0);
      };
    });
  });
}

main().catch(console.error);
