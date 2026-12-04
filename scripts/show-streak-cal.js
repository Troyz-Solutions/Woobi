const http = require('http');

http.get('http://127.0.0.1:9223/json', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const targets = JSON.parse(data);
    const page = targets.find(t => t.type === 'page' || t.url.includes('index.html')) || targets[0];
    const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression: 'if (window.app && typeof window.app.openStreakModal === "function") { window.app.openStreakModal(); "opened"; } else { "no app"; }', returnByValue: true }
      }));
    };
    ws.onmessage = (msg) => {
      const resp = JSON.parse(msg.data);
      if (resp.id === 1) {
        console.log('Open streak modal result:', resp.result);
        ws.close();
      }
    };
  });
});
