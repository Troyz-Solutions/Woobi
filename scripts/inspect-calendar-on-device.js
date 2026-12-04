const http = require('http');
const { execSync } = require('child_process');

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

      ws.onopen = async () => {
        const info = await evaluate(`(() => {
          const m = document.getElementById('streakDetailsModal');
          if (!m) return 'No streakDetailsModal';
          window.app.openStreakModal();
          const s = window.getComputedStyle(m);
          return {
            classes: m.className,
            display: s.display,
            visibility: s.visibility,
            opacity: s.opacity,
            zIndex: s.zIndex,
            position: s.position,
            cardClasses: m.firstElementChild ? m.firstElementChild.className : 'no-card',
            cardDisplay: m.firstElementChild ? window.getComputedStyle(m.firstElementChild).display : 'none'
          };
        })()`);
        console.log('Modal Info:', info);

        await new Promise(r => setTimeout(r, 600));
        execSync(`cmd /c "${ADB} -s ${DEVICE} exec-out screencap -p > s:\\Fashion_App\\cal-test.png"`);
        console.log('Saved cal-test.png');
        ws.close();
        process.exit(0);
      };
    });
  });
}

main().catch(console.error);
