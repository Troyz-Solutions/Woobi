import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  aggregateImagenet, dominantColours, detectPattern, productMask, nameColour, rgbToLab8, lab8ToRgb,
  keepLargest, looksLikePerson, clothesMask, IMAGENET_TO_WOOBI, WOOBI_TO_SLOT
} from './GarmentAttributes.js';
import { resolveLocal, ON_DEVICE_AI_ASSETS } from './OnDeviceGarmentAI.js';

// Synthetic RGB test images (no files): a garment rectangle on a light background
function makeImage(w, h, paint) {
  const data = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b] = paint(x, y);
    const o = (y * w + x) * 3;
    data[o] = r; data[o + 1] = g; data[o + 2] = b;
  }
  return { data, width: w, height: h, channels: 3 };
}
const BG = [236, 236, 232];
const inGarment = (x, y) => x >= 60 && x < 260 && y >= 50 && y < 270;
const solidRed = makeImage(320, 320, (x, y) => (inGarment(x, y) ? [200, 30, 35] : BG));
const WOOD = [168, 132, 96]; // stripes with a white colour need a background they differ from (see productMask)
const navyStripes = makeImage(320, 320, (x, y) => (inGarment(x, y) ? (Math.floor(y / 10) % 2 ? [25, 35, 80] : [245, 245, 245]) : WOOD));
const greenChecks = makeImage(320, 320, (x, y) => (inGarment(x, y)
  ? ((Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? [40, 140, 60] : [64, 64, 64]) : BG));

describe('On-device garment attributes (port of the Woobi AI Python service)', () => {
  it('maps ImageNet labels to Woobi categories and app slots like classifier.py', () => {
    const r = aggregateImagenet([
      { label: 'jersey', score: 0.4 }, { label: 'sweatshirt', score: 0.2 }, { label: 'jean', score: 0.1 },
      { label: 'tabby', score: 0.2 }, { label: 'running shoe', score: 0.05 }
    ]);
    assert.strictEqual(r.predictions[0].category, 'top');
    assert.strictEqual(r.predictions[0].slot, 'shirt');
    assert.strictEqual(r.predictions[0].confidence, +(0.6 / 0.75).toFixed(3));
    assert.strictEqual(r.predictions[1].category, 'trousers');
    assert.strictEqual(r.predictions[1].slot, 'pant');
    assert.strictEqual(r.apparel_probability, 0.75);
    assert.strictEqual(r.is_fashion_image, true);
    assert.strictEqual(Object.keys(IMAGENET_TO_WOOBI).length, 57); // same 57 labels as classifier.py
    assert.strictEqual(WOOBI_TO_SLOT.footwear, 'shoe');
  });

  it('reports non-fashion images (no apparel classes) without predictions', () => {
    const r = aggregateImagenet([{ label: 'tabby', score: 0.9 }]);
    assert.deepStrictEqual(r.predictions, []);
    assert.strictEqual(r.is_fashion_image, false);
  });

  it('converts sRGB <-> OpenCV 8-bit Lab', () => {
    const [L, a, b] = rgbToLab8(255, 255, 255);
    assert.ok(Math.abs(L - 255) < 0.6 && Math.abs(a - 128) < 0.6 && Math.abs(b - 128) < 0.6);
    for (const c of [[200, 30, 35], [25, 35, 80], [40, 140, 60]]) {
      const back = lab8ToRgb(...rgbToLab8(...c));
      back.forEach((v, i) => assert.ok(Math.abs(v - c[i]) <= 1, `${c} -> ${back}`));
    }
  });

  it('names colours with the fashion palette', () => {
    assert.strictEqual(nameColour(200, 30, 35), 'red');
    assert.strictEqual(nameColour(25, 35, 80), 'navy');
    assert.strictEqual(nameColour(246, 246, 246), 'white');
    assert.strictEqual(nameColour(78, 101, 138), 'denim');
  });

  it('finds the flat-lay garment mask and extracts its dominant colour', () => {
    const mask = productMask(solidRed);
    assert.ok(mask);
    let area = 0;
    for (const v of mask) if (v) area++;
    assert.ok(Math.abs(area - 200 * 220) / (200 * 220) < 0.02, `area ${area}`);
    const colours = dominantColours(solidRed, mask);
    assert.strictEqual(colours[0].name, 'red');
    assert.ok(colours[0].share > 0.95);
  });

  it('detects solid, striped and checked patterns like pattern.py', () => {
    assert.strictEqual(detectPattern(solidRed, productMask(solidRed)).label, 'solid');
    assert.strictEqual(detectPattern(navyStripes, productMask(navyStripes)).label, 'striped');
    assert.strictEqual(detectPattern(greenChecks, productMask(greenChecks)).label, 'checked');
  });

  it('returns null for a blank photo and unknown pattern for a tiny garment', () => {
    const blank = makeImage(64, 64, () => BG);
    assert.strictEqual(productMask(blank), null);
    const tiny = makeImage(64, 64, (x, y) => (x > 30 && x < 34 && y > 30 && y < 34 ? [0, 0, 0] : BG));
    assert.strictEqual(detectPattern(tiny, productMask(tiny) || new Uint8Array(64 * 64)).label, 'unknown');
  });

  it('keeps the largest component and fills its holes', () => {
    const w = 40, h = 40, m = new Uint8Array(w * h);
    for (let y = 5; y < 30; y++) for (let x = 5; x < 30; x++) m[y * w + x] = 255; // big square
    for (let y = 14; y < 18; y++) for (let x = 14; x < 18; x++) m[y * w + x] = 0;   // hole
    for (let y = 33; y < 37; y++) for (let x = 33; x < 37; x++) m[y * w + x] = 255; // small blob
    const out = keepLargest(m, w, h);
    assert.strictEqual(out[15 * w + 15], 255, 'hole filled');
    assert.strictEqual(out[35 * w + 35], 0, 'small blob removed');
  });

  it('uses the selfie_multiclass clothes class for person photos', () => {
    const cat = new Uint8Array(100).fill(0);
    cat.fill(3, 0, 5); cat.fill(4, 10, 40);
    assert.strictEqual(looksLikePerson(cat), true);
    const mask = clothesMask(cat);
    assert.strictEqual(mask[20], 255);
    assert.strictEqual(mask[2], 0);
  });

  it('only ever resolves local, same-origin asset URLs', () => {
    const base = 'https://appassets.androidplatform.net/assets/index.html';
    assert.strictEqual(resolveLocal(ON_DEVICE_AI_ASSETS.classifier, base),
      'https://appassets.androidplatform.net/assets/assets/models/ai/efficientnet_lite0.tflite');
    assert.throws(() => resolveLocal('https://cdn.jsdelivr.net/npm/x.wasm', base), /non-local/);
    assert.throws(() => resolveLocal('//storage.googleapis.com/m.tflite', base), /non-local/);
  });
});
