const http = require('http');

http.get('http://127.0.0.1:9223/json', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const targets = JSON.parse(data);
    const page = targets.find(t => t.type === 'page' || t.url.includes('index.html')) || targets[0];
    const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);
    ws.onopen = () => {
      const code = `(() => {
        const modal = document.getElementById('woobiStreakCalendarModal');
        const badge = document.getElementById('calHeaderStreakBadge');
        const statsBar = document.querySelector('.streak-cal-stats-bar');
        const statItems = Array.from(document.querySelectorAll('.cal-stat-item')).map(el => ({
          text: el.innerText.trim(),
          rect: el.getBoundingClientRect()
        }));

        const backButtons = Array.from(document.querySelectorAll('.btn-back, .nav-back-arrow, .clothing-review-back-btn, .streak-modal-close, .daily-drawer-close')).map(b => ({
          tag: b.tagName,
          class: b.className,
          rect: b.getBoundingClientRect(),
          visible: b.offsetParent !== null
        }));

        return {
          badgeText: badge ? badge.innerText : null,
          badgeRect: badge ? badge.getBoundingClientRect() : null,
          statsBarRect: statsBar ? statsBar.getBoundingClientRect() : null,
          statItems,
          backButtons: backButtons.filter(b => b.visible)
        };
      })()`;
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression: code, returnByValue: true }
      }));
    };
    ws.onmessage = (msg) => {
      const resp = JSON.parse(msg.data);
      if (resp.id === 1) {
        console.log('CALENDAR & UI DOM AUDIT:\n', JSON.stringify(resp.result.value, null, 2));
        ws.close();
      }
    };
  });
});
