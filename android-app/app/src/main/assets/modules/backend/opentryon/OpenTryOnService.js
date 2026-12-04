/**
 * Woobi - Backend Module
 * OpenTryOnService.js - Unified Fashion AI Registry & Resilient Situation Router
 *
 * Inspired by tryonlabs/opentryon (https://github.com/tryonlabs/opentryon):
 *   - Unified `invokeModel({ service, model, payload, dryRun, fallback })` interface
 *   - Multi-provider VTON, 3D Generation, Preprocessing, and Multimodal Understanding registry
 *   - Situation-aware preprocessing & automatic fallback chains so Woobi handles every real-world
 *     input condition (flat-lay, worn-by-person, mannequin, multi-garment, low-light, offline GPU,
 *     missing API keys, or invalid payloads) gracefully without crashing.
 */

import crypto from 'node:crypto';

export const OPENTRYON_REGISTRY = Object.freeze({
  vton: [
    { id: 'fashn-v1.5', label: 'FASHN VTON v1.5 (Pixel-Space MMDiT)', priority: 1, requiresKeys: [] },
    { id: 'opentryon-leffa', label: 'OpenTryOn Leffa (HF Space)', priority: 2, requiresKeys: [] },
    { id: 'opentryon-flux-vto', label: 'OpenTryOn FLUX VTO (Cloud)', priority: 3, requiresKeys: ['OPENTRYON_API_KEY'] },
    { id: 'woobi-3d-mannequin', label: 'Woobi 3D Studio Mannequin Fallback', priority: 4, requiresKeys: [] }
  ],
  '3d-gen': [
    { id: 'hunyuan3d-2.1', label: 'Tencent Hunyuan3D-2.1 (Shape + PBR Paint)', priority: 1, requiresKeys: [] },
    { id: 'woobi-procedural-3d', label: 'Woobi Procedural 3D PBR Fallback', priority: 2, requiresKeys: [] }
  ],
  preprocess: [
    { id: 'situation-analyzer', label: 'OpenTryOn Situation & Edge-Case Analyzer', priority: 1, requiresKeys: [] }
  ],
  understand: [
    { id: 'garment-attribute-parser', label: 'OpenTryOn Garment Attribute Parser', priority: 1, requiresKeys: [] }
  ]
});

export class OpenTryOnService {
  constructor(options = {}) {
    this.options = options;
    this.fashnVton = options.fashnVton || null;
    this.hunyuan3D = options.hunyuan3D || null;
    this.openTryOnApiKey = options.openTryOnApiKey || process.env.OPENTRYON_API_KEY || null;
    this.openTryOnUrl = (options.openTryOnUrl || process.env.OPENTRYON_URL || '').replace(/\/+$/, '');
    this.fetchFn = options.fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    this.invocations = new Map();
  }

  getRegistry() {
    return OPENTRYON_REGISTRY;
  }

  async getStatus() {
    const fashnStatus = this.fashnVton && typeof this.fashnVton.getStatus === 'function'
      ? await this.fashnVton.getStatus()
      : null;
    const hunyuanStatus = this.hunyuan3D && typeof this.hunyuan3D.getStatus === 'function'
      ? await this.hunyuan3D.getStatus()
      : null;

    return {
      engine: 'tryonlabs/opentryon',
      repo: 'https://github.com/tryonlabs/opentryon',
      services: Object.keys(OPENTRYON_REGISTRY),
      registry: OPENTRYON_REGISTRY,
      hasOpenTryOnKey: Boolean(this.openTryOnApiKey),
      customEndpoint: this.openTryOnUrl || null,
      connectedEngines: {
        fashnVton: fashnStatus ? fashnStatus.recommendedProvider : 'unlinked',
        hunyuan3D: hunyuanStatus ? hunyuanStatus.recommendedProvider : 'unlinked'
      }
    };
  }

  /**
   * Validates and adapts any real-world input situation before VTON / 3D generation.
   */
  analyzeAndPreprocessSituation(payload = {}) {
    const situations = [];
    const warnings = [];
    const adjustments = {};

    const personImage = payload.personImage || null;
    const garmentImage = payload.garmentImage || null;
    const imageContext = payload.imageContext || {};
    const photoMode = String(
      payload.garmentPhotoType ||
      imageContext.photo_mode ||
      'auto'
    ).toLowerCase();

    // 1. Validate image data shape
    const isValidImgRef = (val) =>
      typeof val === 'string' &&
      (val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('assets/'));

    if (garmentImage && !isValidImgRef(garmentImage)) {
      return {
        valid: false,
        error: 'Unsupported garmentImage format. Expected data URL, HTTP(S) URL, or asset path.',
        situations: ['invalid_garment_image']
      };
    }
    if (personImage && !isValidImgRef(personImage)) {
      return {
        valid: false,
        error: 'Unsupported personImage format. Expected data URL, HTTP(S) URL, or asset path.',
        situations: ['invalid_person_image']
      };
    }

    // 2. Detect photo mode / occlusion / lighting situations
    if (photoMode.includes('worn') || photoMode === 'model') {
      situations.push('worn_by_person');
      adjustments.garmentPhotoType = 'model';
      adjustments.needsPersonIsolation = true;
      adjustments.segmentationFree = false;
    } else if (photoMode.includes('mannequin')) {
      situations.push('mannequin_photo');
      adjustments.garmentPhotoType = 'model';
      adjustments.removeBackground = true;
    } else {
      situations.push('flat_lay_or_product');
      adjustments.garmentPhotoType = 'flat-lay';
      adjustments.removeBackground = true;
    }

    if (imageContext.multiple_garments || payload.multiGarment) {
      situations.push('multi_garment_scene');
      warnings.push('Multiple garments detected; isolating target category region.');
      adjustments.segmentationFree = false;
    }

    if (imageContext.low_light || imageContext.blur || payload.lowQuality) {
      situations.push('challenging_lighting_or_blur');
      warnings.push('Low-light or soft-focus image detected; boosting diffusion guidance & steps.');
      adjustments.numTimesteps = Math.max(Number(payload.numTimesteps) || 30, 36);
      adjustments.guidanceScale = Math.max(Number(payload.guidanceScale) || 1.5, 2.0);
    }

    if (imageContext.occluded || payload.occluded) {
      situations.push('partial_occlusion');
      warnings.push('Partial occlusion detected; enabling structure-preserving fallback.');
    }

    // 3. Category normalization across Tops / Bottoms / One-Pieces / Footwear / Accessories
    const rawCat = String(payload.category || 'tops').toLowerCase();
    const rawSub = String(payload.subcategory || '').toLowerCase();
    const combined = `${rawCat} ${rawSub}`;
    if (combined.includes('dress') || combined.includes('gown') || combined.includes('jumpsuit') || combined.includes('one-piece')) {
      adjustments.normalizedCategory = 'one-pieces';
    } else if (combined.includes('skirt') || combined.includes('pant') || combined.includes('jean') || combined.includes('trouser') || combined.includes('short')) {
      adjustments.normalizedCategory = 'bottoms';
    } else if (combined.includes('shoe') || combined.includes('sneaker') || combined.includes('boot') || combined.includes('heel')) {
      situations.push('footwear_3d_preferred');
      adjustments.normalizedCategory = 'footwear';
      adjustments.prefer3DMannequin = true;
      warnings.push('Footwear works best via 3D Studio Mannequin & Hunyuan3D PBR reconstruction.');
    } else {
      adjustments.normalizedCategory = 'tops';
    }

    return {
      valid: true,
      situations,
      warnings,
      adjustments
    };
  }

  /**
   * Extracts normalized garment understanding metadata (OpenTryOn `understand` pillar).
   */
  understandGarment(payload = {}) {
    const prep = this.analyzeAndPreprocessSituation(payload);
    if (!prep.valid) {
      return { success: false, error: prep.error, situations: prep.situations };
    }

    const material = payload.material || payload.fabric || 'cotton';
    const category = prep.adjustments.normalizedCategory || 'tops';

    return {
      success: true,
      engine: 'opentryon-understand',
      category,
      subcategory: payload.subcategory || category,
      material,
      photoType: prep.adjustments.garmentPhotoType,
      situations: prep.situations,
      warnings: prep.warnings,
      recommendedPipelines: category === 'footwear'
        ? ['3d-gen:hunyuan3d-2.1', 'vton:woobi-3d-mannequin']
        : ['vton:fashn-v1.5', '3d-gen:hunyuan3d-2.1']
    };
  }

  /**
   * Unified OpenTryOn invocation entrypoint with automatic fallback chains & --dry-run support.
   */
  async invokeModel({ service = 'vton', model = 'auto', payload = {}, dryRun = false, fallback = true } = {}) {
    const invocationId = `oto_${crypto.randomBytes(6).toString('hex')}`;
    const serviceList = OPENTRYON_REGISTRY[service];

    if (!serviceList) {
      return {
        success: false,
        invocationId,
        error: `Unknown OpenTryOn service "${service}". Supported: ${Object.keys(OPENTRYON_REGISTRY).join(', ')}`
      };
    }

    const prep = this.analyzeAndPreprocessSituation(payload);
    if (!prep.valid) {
      return {
        success: false,
        invocationId,
        service,
        error: prep.error,
        situations: prep.situations
      };
    }

    const orderedModels = model && model !== 'auto'
      ? [
          ...serviceList.filter((m) => m.id === model),
          ...(fallback ? serviceList.filter((m) => m.id !== model) : [])
        ]
      : [...serviceList];

    if (orderedModels.length === 0) {
      return {
        success: false,
        invocationId,
        service,
        error: `Model "${model}" is not registered under service "${service}".`
      };
    }

    if (dryRun) {
      const dryRecord = {
        success: true,
        dryRun: true,
        invocationId,
        service,
        selectedModel: orderedModels[0].id,
        fallbackChain: orderedModels.map((m) => m.id),
        situations: prep.situations,
        warnings: prep.warnings,
        adjustments: prep.adjustments
      };
      this.invocations.set(invocationId, dryRecord);
      return dryRecord;
    }

    if (service === 'preprocess') {
      const result = {
        success: true,
        invocationId,
        service,
        model: 'situation-analyzer',
        ...prep
      };
      this.invocations.set(invocationId, result);
      return result;
    }

    if (service === 'understand') {
      const result = {
        invocationId,
        service,
        model: 'garment-attribute-parser',
        ...this.understandGarment(payload)
      };
      this.invocations.set(invocationId, result);
      return result;
    }

    const attemptedModels = [];
    let lastError = null;

    for (const candidate of orderedModels) {
      attemptedModels.push(candidate.id);

      if (service === '3d-gen') {
        if (!this.hunyuan3D) {
          lastError = 'Hunyuan3DService not linked';
          continue;
        }
        const provider = candidate.id === 'woobi-procedural-3d' ? 'procedural-pbr-fallback' : 'auto';
        const res3d = await this.hunyuan3D.generate3DGarment({
          ...payload,
          category: prep.adjustments.normalizedCategory,
          provider
        });
        if (res3d && res3d.success) {
          const out = {
            ...res3d,
            invocationId,
            service,
            modelUsed: candidate.id,
            attemptedModels,
            fallbackUsed: attemptedModels.length > 1,
            situations: prep.situations,
            warnings: prep.warnings
          };
          this.invocations.set(invocationId, out);
          return out;
        }
        lastError = res3d?.error || `${candidate.id} failed`;
      } else if (service === 'vton') {
        if (candidate.id === 'fashn-v1.5' && this.fashnVton) {
          if (!payload.personImage || !payload.garmentImage) {
            lastError = 'personImage and garmentImage are required for pixel-space VTON';
            continue;
          }
          if (prep.adjustments.prefer3DMannequin && fallback) {
            lastError = 'Footwear routed to 3D Mannequin fallback';
            continue;
          }
          const vtonRes = await this.fashnVton.runTryOn({
            ...payload,
            category: prep.adjustments.normalizedCategory,
            garmentPhotoType: prep.adjustments.garmentPhotoType,
            numTimesteps: prep.adjustments.numTimesteps || payload.numTimesteps || 30,
            guidanceScale: prep.adjustments.guidanceScale || payload.guidanceScale || 1.5,
            segmentationFree: prep.adjustments.segmentationFree ?? payload.segmentationFree ?? true
          });
          if (vtonRes && vtonRes.success) {
            const out = {
              ...vtonRes,
              invocationId,
              service,
              modelUsed: candidate.id,
              attemptedModels,
              fallbackUsed: attemptedModels.length > 1,
              situations: prep.situations,
              warnings: prep.warnings
            };
            this.invocations.set(invocationId, out);
            return out;
          }
          lastError = vtonRes?.error || 'fashn-v1.5 failed';
        } else if (candidate.id === 'opentryon-flux-vto') {
          if (!this.openTryOnApiKey || !this.openTryOnUrl || !this.fetchFn) {
            lastError = 'OPENTRYON_API_KEY / OPENTRYON_URL not configured';
            continue;
          }
          try {
            const res = await this.fetchFn(`${this.openTryOnUrl}/vton`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.openTryOnApiKey}`
              },
              body: JSON.stringify({
                model: 'flux-vto',
                person_image: payload.personImage,
                garment_image: payload.garmentImage,
                category: prep.adjustments.normalizedCategory
              })
            });
            if (!res.ok) {
              lastError = `opentryon-flux-vto HTTP ${res.status}`;
              continue;
            }
            const data = await res.json();
            const out = {
              success: true,
              invocationId,
              service,
              modelUsed: candidate.id,
              attemptedModels,
              fallbackUsed: attemptedModels.length > 1,
              resultImage: data.image || data.resultImage || null,
              situations: prep.situations,
              warnings: prep.warnings
            };
            this.invocations.set(invocationId, out);
            return out;
          } catch (err) {
            lastError = err?.message || 'opentryon-flux-vto request failed';
          }
        } else if (candidate.id === 'woobi-3d-mannequin') {
          const out = {
            success: true,
            invocationId,
            service,
            modelUsed: 'woobi-3d-mannequin',
            attemptedModels,
            fallbackUsed: attemptedModels.length > 1,
            fallbackReason: lastError,
            renderMode: '3d-mannequin',
            category: prep.adjustments.normalizedCategory,
            situations: prep.situations,
            warnings: [
              ...prep.warnings,
              'Using Woobi 3D Studio Mannequin real-time try-on fallback.'
            ]
          };
          this.invocations.set(invocationId, out);
          return out;
        } else {
          lastError = `${candidate.id} not available in current runtime`;
        }
      }
    }

    const failed = {
      success: false,
      invocationId,
      service,
      attemptedModels,
      error: lastError || 'All OpenTryOn providers failed',
      situations: prep.situations,
      warnings: prep.warnings
    };
    this.invocations.set(invocationId, failed);
    return failed;
  }
}

export function createOpenTryOnService(options = {}) {
  return new OpenTryOnService(options);
}
