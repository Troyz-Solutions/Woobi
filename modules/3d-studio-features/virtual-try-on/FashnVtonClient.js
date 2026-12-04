/**
 * Woobi - 3D Studio Features (Virtual Try-On)
 * FashnVtonClient.js - Browser-Safe Client for FASHN VTON v1.5 Photorealistic Try-On
 *
 * Strictly communicates over HTTP fetch() with Woobi Backend (/api/tryon/v15/*)
 * without importing server internals (enforces monorepo REST API boundary).
 */

export class FashnVtonClient {
  constructor(options = {}) {
    this.baseUrl = options.baseUrl || null;
    this.fetchFn = options.fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
  }

  resolveBaseUrl() {
    if (this.baseUrl) return this.baseUrl.replace(/\/+$/, '');
    if (typeof window !== 'undefined') {
      if (window.WOOBI_API_BASE_URL) return String(window.WOOBI_API_BASE_URL).replace(/\/+$/, '');
      try {
        const stored = localStorage.getItem('woobi_api_base_url');
        if (stored) return stored.replace(/\/+$/, '');
      } catch (_) {}
      if (window.location && /^https?:$/i.test(window.location.protocol)) {
        return window.location.origin.replace(/\/+$/, '');
      }
    }
    return 'http://127.0.0.1:8080';
  }

  /**
   * Captures a high-resolution snapshot from the live 3D Studio Mannequin WebGL canvas.
   * Ensures a fresh frame is rendered even if preserveDrawingBuffer is false.
   */
  captureStudioMannequinSnapshot() {
    if (typeof document === 'undefined') return null;
    const s3d = typeof window !== 'undefined' ? window.Studio3D : null;
    if (s3d && s3d.renderer && s3d.scene && s3d.camera && typeof s3d.renderer.render === 'function') {
      try {
        s3d.renderer.render(s3d.scene, s3d.camera);
        return s3d.renderer.domElement.toDataURL('image/jpeg', 0.92);
      } catch (_) {}
    }
    const canvas = document.querySelector('#studio3d-canvas, canvas');
    if (canvas && typeof canvas.toDataURL === 'function') {
      try {
        return canvas.toDataURL('image/jpeg', 0.92);
      } catch (_) {}
    }
    return null;
  }

  /**
   * Resizes an image file / ImageElement / URL to <= maxDim JPEG Data URL so uploads are compact and crisp.
   */
  async prepareImageDataUrl(source, maxDim = 896) {
    if (!source) return null;
    if (typeof source === 'string' && source.startsWith('data:image/') && source.length < 320000) {
      return source;
    }
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      return typeof source === 'string' ? source : null;
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const nw = img.naturalWidth || img.width || 576;
          const nh = img.naturalHeight || img.height || 864;
          const scale = Math.min(1, maxDim / Math.max(nw, nh));
          const c = document.createElement('canvas');
          c.width = Math.max(64, Math.round(nw * scale));
          c.height = Math.max(64, Math.round(nh * scale));
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.90));
        } catch (_) {
          resolve(typeof source === 'string' ? source : null);
        }
      };
      img.onerror = () => resolve(typeof source === 'string' ? source : null);
      img.src = source;
    });
  }

  mapCategory(category = 'tops', subcategory = '') {
    const combined = `${category || ''} ${subcategory || ''}`.toLowerCase();
    if (
      combined.includes('one-piece') ||
      combined.includes('dress') ||
      combined.includes('jumpsuit') ||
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
      combined.includes('skirt') ||
      combined.includes('short') ||
      combined.includes('palazzo')
    ) {
      return 'bottoms';
    }
    return 'tops';
  }

  async getStatus() {
    if (!this.fetchFn) return { success: false, error: 'Fetch unavailable' };
    try {
      const resp = await this.fetchFn(`${this.resolveBaseUrl()}/api/tryon/v15/status`, {
        headers: { Accept: 'application/json' }
      });
      return await resp.json();
    } catch (err) {
      return { success: false, offline: true, error: err.message };
    }
  }

  async runTryOn(params = {}) {
    if (!this.fetchFn) return { success: false, error: 'Fetch unavailable' };
    try {
      const personImage = await this.prepareImageDataUrl(params.personImage, 896);
      const garmentImage = await this.prepareImageDataUrl(params.garmentImage, 896);
      if (!personImage || !garmentImage) {
        return { success: false, error: 'Both Person photo and Garment photo are required.' };
      }

      const resp = await this.fetchFn(`${this.resolveBaseUrl()}/api/tryon/v15/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          personImage,
          garmentImage,
          category: this.mapCategory(params.category, params.subcategory),
          subcategory: params.subcategory || '',
          garmentPhotoType: params.garmentPhotoType || 'auto',
          imageContext: params.imageContext || null,
          numSamples: params.numSamples || 1,
          numTimesteps: params.numTimesteps || 30,
          guidanceScale: params.guidanceScale || 1.5,
          seed: params.seed ?? 42,
          segmentationFree: params.segmentationFree !== false,
          provider: params.provider || 'auto'
        })
      });
      return await resp.json();
    } catch (err) {
      return { success: false, offline: true, error: err.message };
    }
  }
}

export function createFashnVtonClient(options = {}) {
  return new FashnVtonClient(options);
}

export default FashnVtonClient;
