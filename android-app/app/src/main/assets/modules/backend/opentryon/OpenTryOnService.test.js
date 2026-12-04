import test from 'node:test';
import assert from 'node:assert/strict';
import { OpenTryOnService } from './OpenTryOnService.js';
import { Hunyuan3DService } from '../hunyuan3d/Hunyuan3DService.js';

test('OpenTryOnService reports registry and connected engines', async () => {
  const hunyuan3D = new Hunyuan3DService({ fetchFn: async () => ({ ok: false }) });
  const svc = new OpenTryOnService({ hunyuan3D });
  const status = await svc.getStatus();
  assert.equal(status.engine, 'tryonlabs/opentryon');
  assert.ok(status.services.includes('vton'));
  assert.ok(status.services.includes('3d-gen'));
  assert.ok(status.services.includes('preprocess'));
  assert.ok(status.services.includes('understand'));
});

test('OpenTryOnService handles challenging real-world situations gracefully', () => {
  const svc = new OpenTryOnService();

  const wornLowLight = svc.analyzeAndPreprocessSituation({
    personImage: 'data:image/jpeg;base64,BBB=',
    garmentImage: 'data:image/png;base64,AAA=',
    imageContext: { photo_mode: 'worn_by_person', low_light: true, multiple_garments: true }
  });
  assert.equal(wornLowLight.valid, true);
  assert.ok(wornLowLight.situations.includes('worn_by_person'));
  assert.ok(wornLowLight.situations.includes('multi_garment_scene'));
  assert.ok(wornLowLight.situations.includes('challenging_lighting_or_blur'));
  assert.equal(wornLowLight.adjustments.garmentPhotoType, 'model');
  assert.equal(wornLowLight.adjustments.segmentationFree, false);
  assert.ok(wornLowLight.adjustments.numTimesteps >= 36);

  const invalid = svc.analyzeAndPreprocessSituation({
    garmentImage: 'not-a-valid-image-uri'
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.situations.includes('invalid_garment_image'));
});

test('OpenTryOnService supports dryRun and multi-provider fallback chains', async () => {
  const hunyuan3D = new Hunyuan3DService({ fetchFn: async () => { throw new Error('offline'); } });
  const svc = new OpenTryOnService({
    hunyuan3D,
    fashnVton: {
      runTryOn: async () => ({ success: false, error: 'GPU busy' })
    }
  });

  const dry = await svc.invokeModel({
    service: 'vton',
    model: 'auto',
    dryRun: true,
    payload: {
      personImage: 'data:image/jpeg;base64,BBB=',
      garmentImage: 'data:image/png;base64,AAA='
    }
  });
  assert.equal(dry.success, true);
  assert.equal(dry.dryRun, true);
  assert.equal(dry.selectedModel, 'fashn-v1.5');

  // When fashn-v1.5 fails, OpenTryOn automatically falls back to woobi-3d-mannequin
  const vtonFallback = await svc.invokeModel({
    service: 'vton',
    model: 'fashn-v1.5',
    payload: {
      personImage: 'data:image/jpeg;base64,BBB=',
      garmentImage: 'data:image/png;base64,AAA='
    }
  });
  assert.equal(vtonFallback.success, true);
  assert.equal(vtonFallback.modelUsed, 'woobi-3d-mannequin');
  assert.equal(vtonFallback.fallbackUsed, true);

  // 3d-gen falls back cleanly through Hunyuan3DService procedural PBR fallback
  const gen3d = await svc.invokeModel({
    service: '3d-gen',
    model: 'hunyuan3d-2.1',
    payload: {
      garmentImage: 'data:image/png;base64,AAA=',
      material: 'denim'
    }
  });
  assert.equal(gen3d.success, true);
  assert.equal(gen3d.pbrMaterials.material, 'denim');
});
