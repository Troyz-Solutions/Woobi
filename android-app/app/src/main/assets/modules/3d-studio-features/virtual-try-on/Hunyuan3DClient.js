/**
 * Woobi - 3D Studio Features (Virtual Try-On)
 * Hunyuan3DClient.js - Browser-Safe Client for Tencent Hunyuan3D-2.1 (Shape + PBR Paint)
 *
 * Strictly communicates over HTTP fetch() with Woobi Backend (/api/3d/hunyuan/*)
 * without importing server internals (enforces monorepo REST API boundary).
 */

export class Hunyuan3DClient {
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

  async getStatus() {
    if (!this.fetchFn) return { success: false, error: 'fetch unavailable' };
    try {
      const res = await this.fetchFn(`${this.resolveBaseUrl()}/api/3d/hunyuan/status`);
      const json = await res.json();
      return json?.data || json;
    } catch (err) {
      return {
        engine: 'Tencent-Hunyuan/Hunyuan3D-2.1',
        recommendedProvider: 'procedural-pbr-fallback',
        offline: true,
        error: err?.message || 'Status check failed'
      };
    }
  }

  async generate3DGarment(params = {}) {
    if (!this.fetchFn) return { success: false, error: 'fetch unavailable' };
    try {
      const res = await this.fetchFn(`${this.resolveBaseUrl()}/api/3d/hunyuan/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json?.error || `HTTP ${res.status}`, ...(json?.data || {}) };
      }
      return json?.data || json;
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Hunyuan3D-2.1 request failed'
      };
    }
  }
}

export function createHunyuan3DClient(options = {}) {
  return new Hunyuan3DClient(options);
}
