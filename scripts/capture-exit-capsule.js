const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA = path.join(__dirname, '..', '.chrome-temp-profile');

async function main() {
  console.log('=== Starting Headless Chrome ===');
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${USER_DATA}`,
    '--window-size=412,915',
    'http://localhost:8080'
  ]);

  // Give Chrome 2 seconds to bind port
  await new Promise(r => setTimeout(r, 2000));

  console.log('=== Connecting to DevTools /json ===');
  http.get('http://127.0.0.1:9222/json', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', async () => {
      let targets;
      try {
        targets = JSON.parse(data);
      } catch (err) {
        console.error('Failed to parse json targets:', err);
        chrome.kill();
        return;
      }

      const page = targets.find(t => t.type === 'page' || (t.url && t.url.includes('8080'))) || targets[0];
      if (!page) {
        console.error('No page target found!');
        chrome.kill();
        return;
      }

      console.log('Target found:', page.title, page.webSocketDebuggerUrl);
      const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);

      function sendCommand(method, params = {}) {
        return new Promise((resolve) => {
          const id = Math.floor(Math.random() * 100000);
          const handler = (msg) => {
            const resp = JSON.parse(msg.data);
            if (resp.id === id) {
              ws.removeEventListener('message', handler);
              resolve(resp.result);
            }
          };
          ws.addEventListener('message', handler);
          ws.send(JSON.stringify({ id, method, params }));
        });
      }

      const waitMs = ms => new Promise(r => setTimeout(r, ms));

      ws.onopen = async () => {
        console.log('Connected to Chrome WebSocket!');
        await waitMs(3500); // Wait for app load

        console.log('Calling window.app.showExitCallModal()...');
        const evalRes = await sendCommand('Runtime.evaluate', {
          expression: 'window.app.showExitCallModal(); Boolean(document.getElementById("callSliderTrack"))',
          returnByValue: true
        });
        console.log('Eval result:', evalRes);

        await waitMs(800); // Wait for spring animation

        console.log('Capturing screenshot of Apple Exit Capsule...');
        const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
        if (shot && shot.data) {
          const buffer = Buffer.from(shot.data, 'base64');
          const dest = path.join(__dirname, '..', 'exit-capsule-apple.png');
          fs.writeFileSync(dest, buffer);
          console.log(`✓ Screenshot saved to ${dest} (${buffer.length} bytes)`);

          const artifactDir = 'C:\\Users\\suriy\\.gemini\\antigravity\\brain\\5f88950f-5720-4a88-a809-d2d285b36106';
          if (fs.existsSync(artifactDir)) {
            fs.writeFileSync(path.join(artifactDir, 'exit-capsule-apple.png'), buffer);
            console.log('✓ Copied to artifact directory!');
          }
        }

        ws.close();
        chrome.kill();
        console.log('Done!');
        process.exit(0);
      };
    });
  });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
