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
        const s = window.Studio3D;
        if (!s || !s.scene) return { error: 'No scene' };

        const meshes = [];
        s.scene.traverse(node => {
          if (node.isMesh && node.geometry) {
            let tris = 0;
            if (node.geometry.index) {
              tris = node.geometry.index.count / 3;
            } else if (node.geometry.attributes && node.geometry.attributes.position) {
              tris = node.geometry.attributes.position.count / 3;
            }
            meshes.push({
              name: node.name || 'unnamed',
              parent: node.parent ? (node.parent.name || node.parent.type) : 'root',
              triangles: Math.round(tris),
              visible: node.visible
            });
          }
        });

        meshes.sort((a, b) => b.triangles - a.triangles);

        const lights = [];
        s.scene.traverse(node => {
          if (node.isLight) {
            lights.push({
              type: node.type,
              name: node.name || 'unnamed',
              parent: node.parent ? (node.parent.name || node.parent.type) : 'root',
              intensity: node.intensity,
              color: node.color.getHexString()
            });
          }
        });

        return {
          topMeshes: meshes.slice(0, 20),
          totalMeshes: meshes.length,
          lights
        };
      })()`;

      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression: code, returnByValue: true }
      }));
    };

    ws.onmessage = (msg) => {
      const res = JSON.parse(msg.data);
      if (res.id === 1) {
        console.log('TRIANGLES & LIGHTS BREAKDOWN:\n', JSON.stringify(res, null, 2));
        ws.close();
      }
    };
  });
});
