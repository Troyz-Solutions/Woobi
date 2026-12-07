/**
 * Woobi - On-device garment AI (browser / Android WebView). No server, no network with user images.
 *
 * Runs the same pipeline as the Woobi AI Python service, fully in the page:
 *   - category: MediaPipe ImageClassifier, EfficientNet-Lite0 (ImageNet) -> Woobi categories
 *   - garment mask: MediaPipe ImageSegmenter, selfie_multiclass_256x256 (clothes class) when the photo
 *     shows a person, otherwise a flat-lay mask (border-colour seed + largest component)
 *   - colours (CIELAB k-means) and pattern heuristic on that mask (GarmentAttributes.js)
 *
 * Everything is loaded from the app's own files (libs/mediapipe/tasks-vision, assets/models/ai);
 * resolveLocal() refuses any URL that is not same-origin. MediaPipe's usage logger is disabled in the
 * vendored bundle (scripts/patch-mediapipe-telemetry.mjs). Licences: MediaPipe Tasks + models Apache-2.0.
 */
import {
  aggregateImagenet, dominantColours, detectPattern, productMask, looksLikePerson, clothesMask,
  maskStats, PERSON_CLASSES
} from './GarmentAttributes.js';

export const ON_DEVICE_AI_ASSETS = Object.freeze({
  bundle: 'libs/mediapipe/tasks-vision/vision_bundle.mjs',
  wasmDir: 'libs/mediapipe/tasks-vision/wasm',
  classifier: 'assets/models/ai/efficientnet_lite0.tflite',
  segmenter: 'assets/models/ai/selfie_multiclass_256x256.tflite'
});

const MAX_SIDE = 1024; // same as the Python service (WOOBI_AI_MAX_SIDE)

/** Resolve an app-relative path; throw for anything that would leave the device. */
export function resolveLocal(rel, base = (typeof document !== 'undefined' ? document.baseURI : 'http://localhost/')) {
  const url = new URL(rel, base);
  const origin = new URL(base).origin;
  if (url.origin !== origin) throw new Error(`On-device AI refuses non-local URL: ${url.href}`);
  return url.href;
}

function toCanvas(source, maxSide = MAX_SIDE) {
  const w0 = source.naturalWidth || source.videoWidth || source.width;
  const h0 = source.naturalHeight || source.videoHeight || source.height;
  if (!w0 || !h0) throw new Error('Image has no size');
  const s = Math.min(1, maxSide / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w0 * s));
  c.height = Math.max(1, Math.round(h0 * s));
  c.getContext('2d', { willReadFrequently: true }).drawImage(source, 0, 0, c.width, c.height);
  return c;
}

function resizeNearest(src, sw, sh, dw, dh) {
  if (sw === dw && sh === dh) return src;
  const out = new Uint8Array(dw * dh);
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(sh - 1, Math.floor((y * sh) / dh));
    for (let x = 0; x < dw; x++) out[y * dw + x] = src[sy * sw + Math.min(sw - 1, Math.floor((x * sw) / dw))];
  }
  return out;
}

export class OnDeviceGarmentAI {
  constructor(assets = ON_DEVICE_AI_ASSETS) {
    this.assets = assets;
    this._ready = null;
    this.classifier = null;
    this.segmenter = null;
    this.loadMs = null;
  }

  /** Lazily load the runtime + both models once (single-flight). */
  init() {
    if (!this._ready) {
      this._ready = (async () => {
        const t0 = performance.now();
        const vision = await import(/* webpackIgnore: true */ resolveLocal(this.assets.bundle));
        const fileset = await vision.FilesetResolver.forVisionTasks(resolveLocal(this.assets.wasmDir));
        const [classifier, segmenter] = await Promise.all([
          vision.ImageClassifier.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: resolveLocal(this.assets.classifier), delegate: 'CPU' },
            runningMode: 'IMAGE', maxResults: 50
          }),
          vision.ImageSegmenter.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: resolveLocal(this.assets.segmenter), delegate: 'CPU' },
            runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false
          })
        ]);
        this.classifier = classifier;
        this.segmenter = segmenter;
        this.loadMs = Math.round(performance.now() - t0);
        return this;
      })().catch((err) => { this._ready = null; throw err; });
    }
    return this._ready;
  }

  /**
   * Analyse a garment photo (HTMLImageElement / HTMLCanvasElement / ImageBitmap).
   * Returns category predictions (+ app slot), colours, pattern, the mask and a cutout data URL.
   */
  async analyze(source, { withCutout = true } = {}) {
    await this.init();
    const t0 = performance.now();
    const canvas = toCanvas(source);
    const { width: w, height: h } = canvas;
    const imageData = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
    const img = { data: imageData.data, width: w, height: h, channels: 4 };

    const cls = this.classifier.classify(canvas);
    const categories = (cls.classifications[0]?.categories || []).map(c => ({ label: c.categoryName, score: c.score }));
    const classification = aggregateImagenet(categories);
    const tCls = performance.now();

    const seg = this.segmenter.segment(canvas);
    const cm = seg.categoryMask;
    const catMap = resizeNearest(cm.getAsUint8Array().slice(), cm.width, cm.height, w, h);
    seg.close();
    const person = looksLikePerson(catMap);
    const mask = person ? clothesMask(catMap) : productMask(img);
    const tSeg = performance.now();

    const garment = mask ? maskStats(mask, w, h) : null;
    const colours = garment ? dominantColours(img, mask) : dominantColours(img, null);
    const pattern = detectPattern(img, garment ? mask : null);
    const top = classification.predictions[0] || null;
    const result = {
      ...classification,
      suggestion: top ? { category: top.category, slot: top.slot, confidence: top.confidence } : null,
      segmentation_mode: person ? 'person' : 'product',
      segmentation_backend: person ? 'mediapipe_selfie_multiclass' : 'flatlay_border_seed',
      garment,
      colours,
      pattern,
      image_size: { width: w, height: h },
      mask, // Uint8Array(w*h), 0/255
      timings_ms: {
        classify: Math.round(tCls - t0), segment: Math.round(tSeg - tCls),
        attributes: Math.round(performance.now() - tSeg), total: Math.round(performance.now() - t0)
      },
      on_device: true
    };
    if (person) result.class_share = Object.fromEntries(PERSON_CLASSES.map((n, i) => [n, +(catMap.filter(v => v === i).length / catMap.length).toFixed(4)]));
    if (withCutout && garment) result.cutoutDataUrl = OnDeviceGarmentAI.cutout(canvas, mask, garment.bbox);
    return result;
  }

  /** Transparent PNG of the masked garment, cropped to its bounding box (+4% padding). */
  static cutout(canvas, mask, bbox) {
    const { width: w, height: h } = canvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const id = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < mask.length; i++) if (!(mask[i] > 0)) id.data[i * 4 + 3] = 0;
    const pad = Math.round(0.04 * Math.max(bbox.width, bbox.height));
    const x = Math.max(0, bbox.x - pad), y = Math.max(0, bbox.y - pad);
    const cw = Math.min(w - x, bbox.width + 2 * pad), ch = Math.min(h - y, bbox.height + 2 * pad);
    const full = document.createElement('canvas');
    full.width = w; full.height = h;
    full.getContext('2d').putImageData(id, 0, 0);
    const out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    out.getContext('2d').drawImage(full, x, y, cw, ch, 0, 0, cw, ch);
    return out.toDataURL('image/png');
  }

  close() {
    this.classifier?.close();
    this.segmenter?.close();
    this.classifier = this.segmenter = null;
    this._ready = null;
  }
}

let shared = null;
export function getOnDeviceGarmentAI() {
  if (!shared) shared = new OnDeviceGarmentAI();
  return shared;
}

// Bridge for the classic (non-module) app.js
if (typeof window !== 'undefined') {
  window.WoobiOnDeviceAI = Object.freeze({
    analyze: (src, opts) => getOnDeviceGarmentAI().analyze(src, opts),
    warmUp: () => getOnDeviceGarmentAI().init().then(() => true),
    get loadMs() { return shared ? shared.loadMs : null; }
  });
}
