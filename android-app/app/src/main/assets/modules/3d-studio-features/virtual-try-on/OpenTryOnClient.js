/**
 * Woobi - 3D Studio Features (Virtual Try-On)
 * OpenTryOnClient.js - Browser-Safe Client for OpenTryOn Unified Registry & Situation Handling
 *
 * Strictly communicates over HTTP fetch() with Woobi Backend (/api/opentryon/*)
 * and provides resilient local fallback when running offline or in standalone Capacitor mode.
 */

export class OpenTryOnClient {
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
    if (!this.fetchFn) return { engine: 'tryonlabs/opentryon', offline: true };
    try {
      const res = await this.fetchFn(`${this.resolveBaseUrl()}/api/opentryon/status`);
      const json = await res.json();
      return json?.data || json;
    } catch (err) {
      return {
        engine: 'tryonlabs/opentryon',
        offline: true,
        error: err?.message || 'Status unavailable'
      };
    }
  }

  async preprocessSituation(payload = {}) {
    if (!this.fetchFn) return { valid: true, situations: ['offline_client'], warnings: [], adjustments: {} };
    try {
      const res = await this.fetchFn(`${this.resolveBaseUrl()}/api/opentryon/preprocess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      return json?.data || json;
    } catch (err) {
      return {
        valid: true,
        situations: ['offline_client_fallback'],
        warnings: [err?.message || 'Backend unreachable; using local 3D mannequin defaults.'],
        adjustments: { garmentPhotoType: 'flat-lay' }
      };
    }
  }

  async invokeModel({ service = 'vton', model = 'auto', payload = {}, dryRun = false, fallback = true } = {}) {
    if (!this.fetchFn) {
      return { success: true, modelUsed: 'woobi-3d-mannequin', renderMode: '3d-mannequin', fallbackUsed: true };
    }
    try {
      const res = await this.fetchFn(`${this.resolveBaseUrl()}/api/opentryon/invoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service, model, payload, dryRun, fallback })
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json?.error || `HTTP ${res.status}`, ...(json?.data || {}) };
      }
      return json?.data || json;
    } catch (err) {
      return {
        success: true,
        service,
        modelUsed: 'woobi-3d-mannequin',
        renderMode: '3d-mannequin',
        fallbackUsed: true,
        warnings: [`Backend unreachable (${err?.message || 'network'}); falling back to 3D Studio Mannequin.`]
      };
    }
  }
}

export function createOpenTryOnClient(options = {}) {
  return new OpenTryOnClient(options);
}
