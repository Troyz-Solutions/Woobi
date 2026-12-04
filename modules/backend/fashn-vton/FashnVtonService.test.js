import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createFashnVtonService } from './FashnVtonService.js';

describe('FASHN VTON v1.5 Backend Orchestrator', () => {
  it('maps Woobi garment categories to FASHN VTON v1.5 canonical categories', () => {
    const svc = createFashnVtonService();
    assert.equal(svc.normalizeCategory('tops', 'oversized_oxford_shirt'), 'tops');
    assert.equal(svc.normalizeCategory('shirt', 'polo_shirt'), 'tops');
    assert.equal(svc.normalizeCategory('bottoms', 'pleated_skirt'), 'bottoms');
    assert.equal(svc.normalizeCategory('pants', 'dark_denim'), 'bottoms');
    assert.equal(svc.normalizeCategory('dresses', 'midi_dress'), 'one-pieces');
    assert.equal(svc.normalizeCategory('tops', 'maxi_dress'), 'one-pieces');
  });

  it('normalizes garment photo type from Woobi imageContext', () => {
    const svc = createFashnVtonService();
    assert.equal(svc.normalizePhotoType('auto', { photo_mode: 'worn_by_person' }), 'model');
    assert.equal(svc.normalizePhotoType('auto', { photo_mode: 'flat_lay' }), 'flat-lay');
    assert.equal(svc.normalizePhotoType('model'), 'model');
    assert.equal(svc.normalizePhotoType('flat-lay'), 'flat-lay');
  });

  it('reports backend capabilities and presets in getStatus()', async () => {
    const mockFetch = async () => ({ ok: false });
    const svc = createFashnVtonService({ fetchFn: mockFetch, fashnApiKey: 'test-key' });
    const status = await svc.getStatus();
    assert.equal(status.engine, 'fashn-vton-1.5');
    assert.equal(status.activeProvider, 'fashn-api');
    assert.deepEqual(status.categories, ['tops', 'bottoms', 'one-pieces']);
    assert.equal(status.presets.length, 3);
  });

  it('executes local-python provider and tracks job status via getJob()', async () => {
    const sampleOut = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const mockFetch = async (url, opts) => {
      if (url.endsWith('/health')) {
        return {
          ok: true,
          json: async () => ({ status: 'UP', weights_ready: true, device: 'cuda' })
        };
      }
      if (url.endsWith('/v1/tryon')) {
        const body = JSON.parse(opts.body);
        assert.equal(body.category, 'tops');
        assert.equal(body.garment_photo_type, 'flat-lay');
        assert.equal(body.segmentation_free, true);
        return {
          ok: true,
          json: async () => ({
            success: true,
            device: 'cuda',
            primary_image: sampleOut,
            images: [sampleOut]
          })
        };
      }
      return { ok: false, status: 404 };
    };

    const svc = createFashnVtonService({ fetchFn: mockFetch });
    const res = await svc.runTryOn({
      personImage: sampleOut,
      garmentImage: sampleOut,
      category: 'shirt',
      imageContext: { photo_mode: 'flat_lay' },
      numTimesteps: 20
    });

    assert.equal(res.success, true);
    assert.equal(res.provider, 'local-python');
    assert.equal(res.image, sampleOut);
    const saved = svc.getJob(res.jobId);
    assert.equal(saved.status, 'completed');
    assert.equal(saved.params.numTimesteps, 20);
  });

  it('executes HF Space SSE flow cleanly via mock Gradio endpoints', async () => {
    const samplePng = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    const mockFetch = async (url) => {
      if (url.endsWith('/health')) return { ok: false };
      if (url.endsWith('/gradio_api/upload')) {
        return { ok: true, json: async () => ['/tmp/gradio/file.png'] };
      }
      if (url.endsWith('/gradio_api/call/try_on')) {
        return { ok: true, json: async () => ({ event_id: 'evt_123' }) };
      }
      if (url.endsWith('/gradio_api/call/try_on/evt_123')) {
        return {
          ok: true,
          text: async () =>
            'event: generating\ndata: null\n\nevent: complete\ndata: [{"url":"https://fashn-ai-fashn-vton-1-5.hf.space/gradio_api/file=/tmp/out.png"}]\n\n'
        };
      }
      if (url.includes('/gradio_api/file=/tmp/out.png')) {
        return {
          ok: true,
          headers: { get: () => 'image/png' },
          arrayBuffer: async () => samplePng
        };
      }
      return { ok: false, status: 404 };
    };

    const svc = createFashnVtonService({ fetchFn: mockFetch, fashnApiKey: null });
    const res = await svc.runTryOn({
      personImage: 'data:image/png;base64,AA==',
      garmentImage: 'data:image/png;base64,AA==',
      category: 'dress',
      provider: 'hf-space'
    });

    assert.equal(res.success, true);
    assert.equal(res.provider, 'hf-space');
    assert.equal(res.params.category, 'one-pieces');
    assert.ok(res.image.startsWith('data:image/png;base64,'));
  });
});
