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
  console.log('=== 1. Checking / Forwarding WebView DevTools ===');
  const pid = runAdb('shell pidof com.woobi.fashion');
  console.log('App PID:', pid);
  if (!pid) {
    console.error('App not running! Starting app...');
    runAdb('shell am start -n com.woobi.fashion/com.example.aurawardrobe.MainActivity');
    await new Promise(r => setTimeout(r, 4000));
  }
  const pidNow = runAdb('shell pidof com.woobi.fashion');
  console.log('App PID now:', pidNow);
  runAdb(`forward tcp:9223 localabstract:webview_devtools_remote_${pidNow}`);

  console.log('=== 2. Connecting to DevTools on 127.0.0.1:9223 ===');
  http.get('http://127.0.0.1:9223/json', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', async () => {
      let targets;
      try {
        targets = JSON.parse(data);
      } catch (err) {
        console.error('Failed to parse DevTools targets:', err);
        return;
      }
      const page = targets.find(t => t.type === 'page' || t.url.includes('index.html')) || targets[0];
      if (!page) {
        console.error('No page target found!');
        return;
      }

      console.log('Target found:', page.title, page.url);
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

      function capture(name) {
        const dest = `s:\\Fashion_App\\verify-${name}.png`;
        execSync(`cmd /c "${ADB} -s ${DEVICE} exec-out screencap -p > ${dest}"`);
        console.log(`✓ Saved screenshot: verify-${name}.png`);
      }

      ws.onopen = async () => {
        console.log('Connected to WebView over WebSocket!');
        await waitMs(1500);

        // 1. Home screen
        console.log('Testing Home screen...');
        await evaluate('window.app.goToScreen("home")');
        await waitMs(1200);
        capture('01-home');

        // 2. Streak Calendar modal
        console.log('Testing Streak Calendar modal...');
        await evaluate('window.app.openStreakModal()');
        await waitMs(1200);
        const calHeaderBadge = await evaluate('document.getElementById("calHeaderStreakBadge") ? document.getElementById("calHeaderStreakBadge").textContent : "none"');
        const calStatsText = await evaluate('Array.from(document.querySelectorAll(".cal-stat-item")).map(el => el.innerText.trim()).join(" | ")');
        console.log('Calendar Header Badge:', calHeaderBadge);
        console.log('Calendar Stats Text:', calStatsText);
        capture('02-calendar');
        await evaluate('window.app.closeStreakModal()');
        await waitMs(800);

        // 3. Wardrobe screen
        console.log('Testing Wardrobe screen...');
        await evaluate('window.app.goToScreen("wardrobe")');
        await waitMs(1200);
        capture('03-wardrobe');

        // 4. Profile / Settings screen
        console.log('Testing Profile screen...');
        await evaluate('window.app.goToScreen("profile")');
        await waitMs(1200);
        capture('04-profile');

        // 5. Premium screen
        console.log('Testing Premium screen...');
        await evaluate('window.app.goToScreen("premium")');
        await waitMs(1200);
        capture('05-premium');

        // 6. Weekly Planner screen
        console.log('Testing Weekly Planner screen...');
        await evaluate('window.app.goToScreen("weekly-planner")');
        await waitMs(1200);
        capture('06-weekly-planner');

        // 7. Return home & test Exit Phone Call Slider Modal
        console.log('Testing Exit Phone Call Slider Modal...');
        await evaluate('window.app.goToScreen("home")');
        await waitMs(800);
        await evaluate('window.app.showExitConfirmModal()');
        await waitMs(800);
        capture('07-exit-slider');
        await evaluate('window.app.closeExitConfirmModal()');

        console.log('=== All visual views verified and captured on physical device! ===');
        ws.close();
      };
    });
  });
}

main().catch(console.error);
