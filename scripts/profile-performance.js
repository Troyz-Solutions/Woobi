const http = require('http');

http.get('http://127.0.0.1:9223/json', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const targets = JSON.parse(data);
    const page = targets.find(t => t.type === 'page' || t.url.includes('index.html')) || targets[0];
    const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);
    ws.onopen = () => {
      const code = `(async () => {
        const s = window.Studio3D;
        if (!s || !s.renderer) return { error: 'No Studio3D renderer found' };

        // 1. Measure real FPS over 60 frames
        let frames = 0;
        const start = performance.now();
        await new Promise(resolve => {
          function count() {
            frames++;
            if (frames < 60 && (performance.now() - start < 2000)) {
              requestAnimationFrame(count);
            } else {
              resolve();
            }
          }
          requestAnimationFrame(count);
        });
        const elapsed = performance.now() - start;
        const fps = Math.round((frames / elapsed) * 1000);

        // 2. Count lights in scene
        let lightCount = 0;
        const lights = [];
        let meshCount = 0;
        s.scene.traverse(node => {
          if (node.isLight) {
            lightCount++;
            lights.push({ type: node.type, color: node.color.getHexString(), intensity: node.intensity, castShadow: node.castShadow });
          }
          if (node.isMesh) {
            meshCount++;
          }
        });

        // 3. Inspect renderer info
        const info = {
          calls: s.renderer.info.render.calls,
          triangles: s.renderer.info.render.triangles,
          points: s.renderer.info.render.points,
          lines: s.renderer.info.render.lines,
          geometries: s.renderer.info.memory.geometries,
          textures: s.renderer.info.memory.textures
        };

        // 4. Renderer config & device metrics
        const config = {
          pixelRatio: s.renderer.getPixelRatio ? s.renderer.getPixelRatio() : null,
          devicePixelRatio: window.devicePixelRatio,
          canvasWidth: s.canvas ? s.canvas.width : null,
          canvasHeight: s.canvas ? s.canvas.height : null,
          clientWidth: s.canvas ? s.canvas.clientWidth : null,
          clientHeight: s.canvas ? s.canvas.clientHeight : null,
          shadowMapEnabled: s.renderer.shadowMap ? s.renderer.shadowMap.enabled : false,
          shadowMapAutoUpdate: s.renderer.shadowMap ? s.renderer.shadowMap.autoUpdate : false,
          toneMapping: s.renderer.toneMapping,
          toneMappingExposure: s.renderer.toneMappingExposure,
          isPaused: s.isPaused
        };

        // 5. CSS backdrop-filter checks
        const blurs = [];
        document.querySelectorAll('*').forEach(el => {
          const style = window.getComputedStyle(el);
          if (style.backdropFilter && style.backdropFilter !== 'none') {
            blurs.push({ tag: el.tagName, id: el.id, class: el.className, filter: style.backdropFilter });
          }
        });

        return {
          fps,
          elapsedMs: elapsed,
          frameCount: frames,
          info,
          meshCount,
          lightCount,
          lights,
          config,
          blurs
        };
      })()`;

      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: {
          expression: code,
          awaitPromise: true,
          returnByValue: true
        }
      }));
    };

    ws.onmessage = (msg) => {
      const res = JSON.parse(msg.data);
      if (res.id === 1) {
        console.log('PERFORMANCE METRICS:\n', JSON.stringify(res, null, 2));
        ws.close();
      }
    };
  });
});
