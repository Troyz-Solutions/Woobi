import test from 'node:test';
import assert from 'node:assert/strict';
import { Hunyuan3DService, HUNYUAN_DEFAULT_PBR_PRESETS } from './Hunyuan3DService.js';

test('Hunyuan3DService reports engine metadata and active providers', async () => {
  const svc = new Hunyuan3DService({
    fetchFn: async () => ({ ok: false, status: 503 })
  });
  const status = await svc.getStatus();
  assert.equal(status.engine, 'Tencent-Hunyuan/Hunyuan3D-2.1');
  assert.ok(status.activeProviders.includes('procedural-pbr-fallback'));
  assert.ok(status.pipeline.some((p) => p.includes('Hunyuan3D-Shape-v2-1')));
  assert.ok(status.pipeline.some((p) => p.includes('Hunyuan3D-Paint-v2-1')));
});

test('Hunyuan3DService resolves PBR material presets accurately', () => {
  const svc = new Hunyuan3DService();
  assert.deepEqual(svc.resolvePbrPreset('Silk Satin'), { material: 'silk', ...HUNYUAN_DEFAULT_PBR_PRESETS.silk });
  assert.deepEqual(svc.resolvePbrPreset('Heavy Raw Denim'), { material: 'denim', ...HUNYUAN_DEFAULT_PBR_PRESETS.denim });
  assert.deepEqual(svc.resolvePbrPreset('unknown-fabric'), { material: 'cotton', ...HUNYUAN_DEFAULT_PBR_PRESETS.cotton });
});

test('Hunyuan3DService supports dryRun payload validation', async () => {
  const svc = new Hunyuan3DService();
  const res = await svc.generate3DGarment({
    garmentImage: 'data:image/png;base64,AAA=',
    category: 'tops',
    subcategory: 'jacket',
    material: 'leather',
    dryRun: true
  });
  assert.equal(res.success, true);
  assert.equal(res.dryRun, true);
  assert.equal(res.pbrMaterials.material, 'leather');
  assert.equal(res.payloadSpec.octree_resolution, 256);
});

test('Hunyuan3DService uses local-python when online and falls back to procedural PBR when offline', async () => {
  const onlineSvc = new Hunyuan3DService({
    fetchFn: async (url) => {
      if (url.endsWith('/health')) {
        return { ok: true, json: async () => ({ status: 'ok' }) };
      }
      return {
        ok: true,
        json: async () => ({
          meshFormat: 'glb',
          meshBase64: 'data:model/gltf-binary;base64,Z2xi',
          polyCount: 48000,
          pbrMaps: { albedo: 'a', roughness: 'r', metallic: 'm', normal: 'n' }
        })
      };
    }
  });
  const localRes = await onlineSvc.generate3DGarment({
    garmentImage: 'data:image/png;base64,AAA=',
    material: 'silk'
  });
  assert.equal(localRes.success, true);
  assert.equal(localRes.provider, 'local-python');
  assert.equal(localRes.polyCount, 48000);

  const offlineSvc = new Hunyuan3DService({
    fetchFn: async () => { throw new Error('ECONNREFUSED'); }
  });
  const fallbackRes = await offlineSvc.generate3DGarment({
    garmentImage: 'data:image/png;base64,AAA=',
    material: 'wool'
  });
  assert.equal(fallbackRes.success, true);
  assert.equal(fallbackRes.provider, 'procedural-pbr-fallback');
  assert.equal(fallbackRes.pbrMaterials.material, 'wool');
  assert.ok(svcJobExists(offlineSvc, fallbackRes.jobId));
});

function svcJobExists(svc, jobId) {
  return Boolean(svc.getJob(jobId));
}
