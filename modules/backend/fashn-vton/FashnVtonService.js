/**
 * Woobi - Backend Module
 * FashnVtonService.js - FASHN VTON v1.5 Pixel-Space MMDiT Virtual Try-On Orchestrator
 *
 * Supports three execution backends cleanly:
 *   1. 'local-python' : Self-hosted FastAPI/PyTorch microservice (services/fashn-vton/server.py)
 *   2. 'fashn-api'    : Official FASHN Cloud REST API (api.fashn.ai/v1/run when FASHN_API_KEY is set)
 *   3. 'hf-space'     : Official FASHN VTON v1.5 HuggingFace ZeroGPU Space (gradio_api)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const DEFAULT_WEIGHTS_DIR = path.join(REPO_ROOT, 'services', 'fashn-vton', 'weights');
const HF_SPACE_BASE = 'https://fashn-ai-fashn-vton-1-5.hf.space';
const FASHN_API_BASE = 'https://api.fashn.ai/v1';

export class FashnVtonService {
  constructor(options = {}) {
    this.options = options;
    this.localUrl = (options.localUrl || process.env.FASHN_VTON_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');
    this.weightsDir = options.weightsDir || process.env.FASHN_VTON_WEIGHTS_DIR || DEFAULT_WEIGHTS_DIR;
    this.fashnApiKey = options.fashnApiKey || process.env.FASHN_API_KEY || null;
    this.hfToken = options.hfToken || process.env.HF_TOKEN || null;
    this.hfSpaceBase = (options.hfSpaceBase || process.env.FASHN_HF_SPACE_URL || HF_SPACE_BASE).replace(/\/+$/, '');
    this.fetchFn = options.fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    this.jobs = new Map();
  }

  /**
   * Maps Woobi's rich subcategory/category names onto FASHN VTON v1.5's 3 canonical slots:
   * 'tops' | 'bottoms' | 'one-pieces'
   */
  normalizeCategory(rawCategory = 'tops', subcategory = '') {
    const combined = `${rawCategory || ''} ${subcategory || ''}`.toLowerCase();
    if (
      combined.includes('one-piece') ||
      combined.includes('one_piece') ||
      combined.includes('dress') ||
      combined.includes('jumpsuit') ||
      combined.includes('romper') ||
      combined.includes('gown')
    ) {
      return 'one-pieces';
    }
    if (
      combined.includes('bottom') ||
      combined.includes('pant') ||
      combined.includes('trouser') ||
      combined.includes('jean') ||
      combined.includes('denim') ||
      combined.includes('chino') ||
      combined.includes('cargo') ||
      combined.includes('short') ||
      combined.includes('skirt') ||
      combined.includes('palazzo')
    ) {
      return 'bottoms';
    }
    return 'tops';
  }

  /**
   * Maps Woobi's imageContext.photo_mode or garment photo type to 'model' | 'flat-lay'
   */
  normalizePhotoType(rawType = 'flat-lay', imageContext = null) {
    const typeLower = String(rawType || '').toLowerCase();
    if (typeLower === 'model' || typeLower === 'worn' || typeLower === 'worn_by_person') {
      return 'model';
    }
    if (typeLower === 'flat-lay' || typeLower === 'flat_lay' || typeLower === 'product_shot') {
      return 'flat-lay';
    }
    const ctxMode = String(imageContext?.photo_mode || '').toLowerCase();
    if (ctxMode === 'worn_by_person') return 'model';
    return 'flat-lay';
  }

  hasLocalWeights() {
    try {
      return (
        fs.existsSync(path.join(this.weightsDir, 'model.safetensors')) &&
        fs.existsSync(path.join(this.weightsDir, 'dwpose', 'yolox_l.onnx')) &&
        fs.existsSync(path.join(this.weightsDir, 'dwpose', 'dw-ll_ucoco_384.onnx'))
      );
    } catch (_) {
      return false;
    }
  }

  async checkLocalSidecar() {
    if (!this.fetchFn) return { running: false, weights_ready: this.hasLocalWeights() };
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 1500);
      const resp = await this.fetchFn(`${this.localUrl}/health`, { signal: controller.signal });
      clearTimeout(t);
      if (!resp.ok) return { running: false, weights_ready: this.hasLocalWeights() };
      const data = await resp.json();
      return { running: true, ...data };
    } catch (_) {
      return { running: false, weights_ready: this.hasLocalWeights() };
    }
  }

  async getStatus() {
    const localSidecar = await this.checkLocalSidecar();
    const localWeightsReady = Boolean(localSidecar.weights_ready || this.hasLocalWeights());
    const hasApiKey = Boolean(this.fashnApiKey);

    let activeProvider = 'hf-space';
    if (localSidecar.running && localWeightsReady) {
      activeProvider = 'local-python';
    } else if (hasApiKey) {
      activeProvider = 'fashn-api';
    }

    return {
      engine: 'fashn-vton-1.5',
      repo: 'https://github.com/fashn-AI/fashn-vton-1.5',
      activeProvider,
      providers: {
        'local-python': {
          available: Boolean(localSidecar.running && localWeightsReady),
          sidecarRunning: Boolean(localSidecar.running),
          weightsReady: localWeightsReady,
          device: localSidecar.device || 'unstarted',
          url: this.localUrl
        },
        'fashn-api': {
          available: hasApiKey,
          endpoint: FASHN_API_BASE
        },
        'hf-space': {
          available: Boolean(this.fetchFn),
          endpoint: this.hfSpaceBase
        }
      },
      categories: ['tops', 'bottoms', 'one-pieces'],
      presets: [
        { id: 'fast', label: 'Fast (20 steps)', numTimesteps: 20 },
        { id: 'balanced', label: 'Balanced (30 steps)', numTimesteps: 30 },
        { id: 'quality', label: 'Studio HD (50 steps)', numTimesteps: 50 }
      ]
    };
  }

  _saveJob(job) {
    if (this.jobs.size >= 100) {
      const oldestKey = this.jobs.keys().next().value;
      if (oldestKey) this.jobs.delete(oldestKey);
    }
    this.jobs.set(job.jobId, job);
    return job;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  _decodeDataUrlToBuffer(source) {
    if (typeof source !== 'string') {
      throw new Error('Image input must be a Data URL or HTTP(S) URL');
    }
    const trimmed = source.trim();
    const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
    if (match) {
      return {
        mimeType: match[1],
        ext: match[1].includes('png') ? 'png' : (match[1].includes('webp') ? 'webp' : 'jpg'),
        buffer: Buffer.from(match[2], 'base64')
      };
    }
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return { url: trimmed };
    }
    const absPath = path.isAbsolute(trimmed) ? trimmed : path.join(REPO_ROOT, trimmed.replace(/^\/+/, ''));
    if (absPath.startsWith(REPO_ROOT) && fs.existsSync(absPath)) {
      const ext = path.extname(absPath).toLowerCase().replace('.', '') || 'png';
      return {
        mimeType: ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`,
        ext,
        buffer: fs.readFileSync(absPath)
      };
    }
    throw new Error('Unsupported image source format');
  }

  async _fetchAsDataUrl(url, headers = {}) {
    const resp = await this.fetchFn(url, { headers });
    if (!resp.ok) {
      throw new Error(`Failed to fetch generated image (${resp.status})`);
    }
    const contentType = resp.headers.get('content-type') || 'image/png';
    const arr = await resp.arrayBuffer();
    return `data:${contentType.split(';')[0]};base64,${Buffer.from(arr).toString('base64')}`;
  }

  async _uploadToGradioSpace(source, roleLabel = 'image') {
    const parsed = this._decodeDataUrlToBuffer(source);
    if (parsed.url) {
      return { path: parsed.url, url: parsed.url, meta: { _type: 'gradio.FileData' } };
    }

    const form = new FormData();
    const blob = new Blob([parsed.buffer], { type: parsed.mimeType });
    form.append('files', blob, `${roleLabel}.${parsed.ext}`);

    const headers = {};
    if (this.hfToken) headers['Authorization'] = `Bearer ${this.hfToken}`;

    const uploadResp = await this.fetchFn(`${this.hfSpaceBase}/gradio_api/upload`, {
      method: 'POST',
      headers,
      body: form
    });
    if (!uploadResp.ok) {
      const txt = await uploadResp.text().catch(() => '');
      throw new Error(`HF Space upload failed (${uploadResp.status}): ${txt}`);
    }
    const uploadedPaths = await uploadResp.json();
    const filePath = Array.isArray(uploadedPaths) ? uploadedPaths[0] : null;
    if (!filePath) throw new Error('HF Space upload returned empty path');
    return {
      path: filePath,
      url: `${this.hfSpaceBase}/gradio_api/file=${filePath}`,
      orig_name: `${roleLabel}.${parsed.ext}`,
      mime_type: parsed.mimeType,
      is_stream: false,
      meta: { _type: 'gradio.FileData' }
    };
  }

  async _runViaLocalPython(payload) {
    const resp = await this.fetchFn(`${this.localUrl}/v1/tryon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        person_image: payload.personImage,
        garment_image: payload.garmentImage,
        category: payload.category,
        garment_photo_type: payload.garmentPhotoType,
        num_samples: payload.numSamples,
        num_timesteps: payload.numTimesteps,
        guidance_scale: payload.guidanceScale,
        seed: payload.seed,
        segmentation_free: payload.segmentationFree
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.primary_image) {
      throw new Error(data.detail || data.error || `Local sidecar HTTP ${resp.status}`);
    }
    return {
      provider: 'local-python',
      device: data.device || 'local',
      image: data.primary_image,
      images: data.images || [data.primary_image]
    };
  }

  async _runViaFashnApi(payload) {
    if (!this.fashnApiKey) throw new Error('FASHN_API_KEY is not configured');

    const toApiInput = (src) => {
      if (typeof src === 'string' && (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:'))) {
        return src;
      }
      const parsed = this._decodeDataUrlToBuffer(src);
      if (parsed.url) return parsed.url;
      return `data:${parsed.mimeType};base64,${parsed.buffer.toString('base64')}`;
    };

    const runResp = await this.fetchFn(`${FASHN_API_BASE}/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.fashnApiKey}`
      },
      body: JSON.stringify({
        model_name: payload.modelName || 'tryon-v1.5',
        inputs: {
          model_image: toApiInput(payload.personImage),
          garment_image: toApiInput(payload.garmentImage),
          category: payload.category,
          garment_photo_type: payload.garmentPhotoType,
          num_samples: payload.numSamples,
          guidance_scale: payload.guidanceScale,
          seed: payload.seed,
          segmentation_free: payload.segmentationFree,
          output_format: 'png'
        }
      })
    });

    const runData = await runResp.json().catch(() => ({}));
    if (!runResp.ok || !runData.id) {
      throw new Error(runData.error || `FASHN API error (${runResp.status})`);
    }

    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const statusResp = await this.fetchFn(`${FASHN_API_BASE}/status/${runData.id}`, {
        headers: { Authorization: `Bearer ${this.fashnApiKey}` }
      });
      const statusData = await statusResp.json().catch(() => ({}));
      if (statusData.status === 'completed' && Array.isArray(statusData.output) && statusData.output[0]) {
        const primary = await this._fetchAsDataUrl(statusData.output[0]);
        return {
          provider: 'fashn-api',
          device: 'fashn-cloud',
          image: primary,
          images: [primary]
        };
      }
      if (statusData.status === 'failed' || statusData.error) {
        throw new Error(statusData.error?.message || statusData.error || 'FASHN API job failed');
      }
    }
    throw new Error('FASHN API timed out after 90s');
  }

  async _runViaHfSpace(payload) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.hfToken) headers['Authorization'] = `Bearer ${this.hfToken}`;

    const [personFile, garmentFile] = await Promise.all([
      this._uploadToGradioSpace(payload.personImage, 'person'),
      this._uploadToGradioSpace(payload.garmentImage, 'garment')
    ]);

    let callResp = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      callResp = await this.fetchFn(`${this.hfSpaceBase}/gradio_api/call/try_on`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          data: [
            personFile,
            garmentFile,
            payload.category,
            payload.garmentPhotoType,
            Number(payload.numTimesteps || 30),
            Number(payload.guidanceScale || 1.5),
            Number(payload.seed ?? 42),
            Boolean(payload.segmentationFree !== false)
          ]
        })
      });
      if (callResp.ok || (callResp.status !== 503 && callResp.status !== 429) || attempt === 2) {
        break;
      }
      await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
    }

    if (!callResp.ok) {
      const errText = await callResp.text().catch(() => '');
      if (callResp.status === 503) {
        throw new Error(`HF ZeroGPU Space busy (503 queue full). Set FASHN_API_KEY or run local GPU sidecar for instant dedicated inference. (${errText})`);
      }
      throw new Error(`HF Space invocation failed (${callResp.status}): ${errText}`);
    }

    const { event_id: eventId } = await callResp.json();
    if (!eventId) throw new Error('HF Space returned no event_id');

    const streamResp = await this.fetchFn(`${this.hfSpaceBase}/gradio_api/call/try_on/${eventId}`, {
      headers: this.hfToken ? { Authorization: `Bearer ${this.hfToken}` } : {}
    });
    if (!streamResp.ok) {
      throw new Error(`HF Space stream failed (${streamResp.status})`);
    }
    const sseText = await streamResp.text();

    // Parse Gradio SSE events (`event: complete` / `event: error` + `data: ...`)
    const lines = sseText.split(/\r?\n/);
    let lastEvent = null;
    let outputData = null;
    let errorData = null;

    for (const line of lines) {
      if (line.startsWith('event:')) {
        lastEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const rawJson = line.slice(5).trim();
        if (!rawJson || rawJson === 'null') continue;
        try {
          const parsed = JSON.parse(rawJson);
          if (lastEvent === 'complete') outputData = parsed;
          else if (lastEvent === 'error') errorData = parsed;
        } catch (_) {}
      }
    }

    if (errorData) {
      throw new Error(typeof errorData === 'string' ? errorData : JSON.stringify(errorData));
    }

    const firstOut = Array.isArray(outputData) ? outputData[0] : outputData;
    const outUrl =
      firstOut?.url ||
      (firstOut?.path ? `${this.hfSpaceBase}/gradio_api/file=${firstOut.path}` : null);
    if (!outUrl) {
      throw new Error('HF Space completed without returning an output image');
    }

    const imageDataUrl = await this._fetchAsDataUrl(
      outUrl,
      this.hfToken ? { Authorization: `Bearer ${this.hfToken}` } : {}
    );
    return {
      provider: 'hf-space',
      device: 'zerogpu-hf-space',
      image: imageDataUrl,
      images: [imageDataUrl]
    };
  }

  /**
   * Executes FASHN VTON v1.5 virtual try-on end-to-end.
   */
  async runTryOn(params = {}) {
    if (!params.personImage || !params.garmentImage) {
      return { success: false, error: 'Both personImage and garmentImage are required.' };
    }

    const payload = {
      personImage: params.personImage,
      garmentImage: params.garmentImage,
      category: this.normalizeCategory(params.category, params.subcategory),
      garmentPhotoType: this.normalizePhotoType(params.garmentPhotoType, params.imageContext),
      numSamples: Math.max(1, Math.min(4, Number(params.numSamples || 1))),
      numTimesteps: Math.max(10, Math.min(50, Number(params.numTimesteps || 30))),
      guidanceScale: Math.max(1.0, Math.min(3.0, Number(params.guidanceScale || 1.5))),
      seed: Number.isFinite(Number(params.seed)) ? Number(params.seed) : 42,
      segmentationFree: params.segmentationFree !== false,
      modelName: params.modelName || 'tryon-v1.5'
    };

    const jobId = 'vton_' + crypto.randomUUID().replace(/-/g, '').slice(0, 14);
    const t0 = Date.now();
    const job = this._saveJob({
      jobId,
      status: 'running',
      provider: params.provider || 'auto',
      params: {
        category: payload.category,
        garmentPhotoType: payload.garmentPhotoType,
        numTimesteps: payload.numTimesteps,
        guidanceScale: payload.guidanceScale,
        seed: payload.seed,
        segmentationFree: payload.segmentationFree
      },
      createdAt: new Date().toISOString()
    });

    try {
      const requestedProvider = params.provider || 'auto';
      const attempts = [];
      let result = null;

      const tryOrder = [];
      if (requestedProvider !== 'auto') {
        tryOrder.push(requestedProvider);
      } else {
        const localHealth = await this.checkLocalSidecar();
        if (localHealth.running && localHealth.weights_ready) tryOrder.push('local-python');
        if (this.fashnApiKey) tryOrder.push('fashn-api');
        tryOrder.push('hf-space');
      }

      for (const prov of tryOrder) {
        try {
          if (prov === 'local-python') result = await this._runViaLocalPython(payload);
          else if (prov === 'fashn-api') result = await this._runViaFashnApi(payload);
          else if (prov === 'hf-space') result = await this._runViaHfSpace(payload);
          if (result && result.image) break;
        } catch (err) {
          attempts.push(`${prov}: ${err.message}`);
        }
      }

      if (!result || !result.image) {
        const errMsg = attempts.join(' | ') || 'No FASHN VTON v1.5 inference backend succeeded';
        job.status = 'failed';
        job.error = errMsg;
        job.elapsedMs = Date.now() - t0;
        return { success: false, jobId, error: errMsg, attempts };
      }

      job.status = 'completed';
      job.provider = result.provider;
      job.device = result.device;
      job.resultImage = result.image;
      job.images = result.images;
      job.elapsedMs = Date.now() - t0;

      return {
        success: true,
        jobId,
        status: 'completed',
        engine: 'fashn-vton-1.5',
        provider: result.provider,
        device: result.device,
        elapsedMs: job.elapsedMs,
        image: result.image,
        images: result.images,
        params: job.params
      };
    } catch (err) {
      job.status = 'failed';
      job.error = err.message;
      job.elapsedMs = Date.now() - t0;
      return { success: false, jobId, error: err.message };
    }
  }
}

export function createFashnVtonService(options = {}) {
  return new FashnVtonService(options);
}

export default FashnVtonService;
