/**
 * Woobi AI - reference browser client for the local Python AI service.
 *
 * NOT wired into the Woobi app. It is a drop-in candidate for
 * modules/3d-studio-features once each model is approved for production
 * (see services/woobi-ai/integration/WOOBI_INTEGRATION.md).
 *
 * Responses use the same envelope as modules/backend/api/ApiContract.js:
 *   { success: true, data } | { success: false, error, message, details }
 */

export const AI_ROUTES = {
  HEALTH: '/api/ai/health',
  SYSTEM: '/api/ai/system',
  FASHION_CLASSIFY: '/api/ai/fashion/classify',
  FASHION_SEGMENT: '/api/ai/fashion/segment',
  FASHION_ANALYZE_OUTFIT: '/api/ai/fashion/analyze-outfit',
  POSE_ESTIMATE: '/api/ai/pose/estimate',
  TRYON_FEASIBILITY: '/api/ai/tryon/feasibility',
  TRYON_GENERATE: '/api/ai/tryon/generate',
  INSPECT_3D: '/api/ai/3d/inspect',
};

export class WoobiAiClient {
  /** @param {string} baseUrl local service only, e.g. http://127.0.0.1:8765 */
  constructor(baseUrl = 'http://127.0.0.1:8765', { timeoutMs = 60000 } = {}) {
    const host = new URL(baseUrl).hostname;
    if (!['127.0.0.1', 'localhost'].includes(host)) {
      // Personal photos must never be sent to a remote host by this client.
      throw new Error('WoobiAiClient only talks to a local AI service (127.0.0.1 / localhost).');
    }
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeoutMs = timeoutMs;
  }

  async #request(path, { method = 'GET', params, body } = {}) {
    const url = new URL(this.baseUrl + path);
    Object.entries(params || {}).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await fetch(url, { method, body, signal: ctrl.signal });
      const json = await res.json();
      if (!json.success) {
        const err = new Error(json.message || json.error);
        err.code = json.error;
        err.status = res.status;
        err.details = json.details;
        throw err;
      }
      return json.data;
    } finally {
      clearTimeout(timer);
    }
  }

  #form(fields) {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    return fd;
  }

  health() { return this.#request(AI_ROUTES.HEALTH); }

  /** @param {Blob|File} image */
  classify(image, { backend = 'mediapipe', attributes = true } = {}) {
    return this.#request(AI_ROUTES.FASHION_CLASSIFY, {
      method: 'POST', params: { backend, attributes }, body: this.#form({ file: image }),
    });
  }

  /** mode: 'auto' | 'person' | 'product'. Returns mask/cutout as base64 PNG. */
  segment(image, { mode = 'auto', images = true, splitByPose = false } = {}) {
    return this.#request(AI_ROUTES.FASHION_SEGMENT, {
      method: 'POST', params: { mode, images, split_by_pose: splitByPose }, body: this.#form({ file: image }),
    });
  }

  analyzeOutfit(image) {
    return this.#request(AI_ROUTES.FASHION_ANALYZE_OUTFIT, { method: 'POST', body: this.#form({ file: image }) });
  }

  /** mannequin=true adds per-bone unit vectors for woobi_*_mannequin.glb (Three.js frame). */
  estimatePose(image, { visualization = false, mannequin = true } = {}) {
    return this.#request(AI_ROUTES.POSE_ESTIMATE, {
      method: 'POST', params: { visualization, mannequin }, body: this.#form({ file: image }),
    });
  }

  tryOnFeasibility() { return this.#request(AI_ROUTES.TRYON_FEASIBILITY); }

  inspectGlb(name) { return this.#request(AI_ROUTES.INSPECT_3D, { params: { name } }); }
}

/** Helper: turn a base64 PNG from the API into an object URL / Three.js texture source. */
export function pngB64ToObjectUrl(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
}

/**
 * Example (Three.js r128, as used by studio3d.js) - aim mannequin bones from a pose result:
 *
 *   const rest = new THREE.Vector3(0, -1, 0);           // bone rest direction in the rig
 *   for (const [boneName, b] of Object.entries(pose.mannequin.bones)) {
 *     if (!b.reliable) continue;
 *     const bone = mannequin.getObjectByName(boneName);
 *     const dir = new THREE.Vector3(...b.direction);
 *     bone.quaternion.setFromUnitVectors(rest, dir);   // parent-space correction needed per rig
 *   }
 */
export default WoobiAiClient;
