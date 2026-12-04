import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  analyzeGarmentPattern,
  analyzeGarmentStructure,
  extractStructuredGarment,
  PATTERN_TYPES,
  SLEEVE_TYPES,
  FASHION_SUBCATEGORIES,
  FIT_SILHOUETTES
} from './GarmentAttributesExtractor.js';

describe('GarmentAttributesExtractor - Deep Fashion AI Analysis', () => {
  test('Classifies solid fabric pattern correctly', () => {
    const width = 100, height = 100;
    const data = new Uint8ClampedArray(width * height * 4);
    // Fill with solid navy blue
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = 30;
      data[i * 4 + 1] = 40;
      data[i * 4 + 2] = 60;
      data[i * 4 + 3] = 255;
    }
    const mask = new Uint8Array(width * height).fill(255);
    const pattern = analyzeGarmentPattern({ width, height, data }, mask, { minX: 10, maxX: 90, minY: 10, maxY: 90 });
    assert.strictEqual(pattern, PATTERN_TYPES.SOLID);
  });

  test('Classifies horizontal stripes pattern correctly', () => {
    const width = 100, height = 100;
    const data = new Uint8ClampedArray(width * height * 4);
    // Draw horizontal alternating stripes (every 6 rows)
    for (let y = 0; y < height; y++) {
      const isStripe = (Math.floor(y / 6) % 2 === 0);
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const val = isStripe ? 220 : 30;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    const mask = new Uint8Array(width * height).fill(255);
    const pattern = analyzeGarmentPattern({ width, height, data }, mask, { minX: 10, maxX: 90, minY: 10, maxY: 90 });
    assert.strictEqual(pattern, PATTERN_TYPES.HORIZONTAL_STRIPES);
  });

  test('Classifies vertical stripes pattern correctly', () => {
    const width = 100, height = 100;
    const data = new Uint8ClampedArray(width * height * 4);
    // Draw vertical alternating stripes (every 6 columns)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const isStripe = (Math.floor(x / 6) % 2 === 0);
        const idx = (y * width + x) * 4;
        const val = isStripe ? 220 : 30;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    const mask = new Uint8Array(width * height).fill(255);
    const pattern = analyzeGarmentPattern({ width, height, data }, mask, { minX: 10, maxX: 90, minY: 10, maxY: 90 });
    assert.strictEqual(pattern, PATTERN_TYPES.VERTICAL_STRIPES);
  });

  test('Detects long sleeves vs sleeveless correctly from silhouette mask', () => {
    const width = 100, height = 100;
    const maskLong = new Uint8Array(width * height);
    // Fill central torso + wide sleeve span at wrist
    for (let y = 20; y <= 85; y++) {
      for (let x = 10; x <= 90; x++) {
        maskLong[y * width + x] = 255;
      }
    }
    const structLong = analyzeGarmentStructure(maskLong, width, height, { minX: 10, maxX: 90, minY: 20, maxY: 85 }, 'tops');
    assert.strictEqual(structLong.sleeveType, SLEEVE_TYPES.LONG_SLEEVE);

    // Sleeveless mask (narrow width, no arms)
    const maskTank = new Uint8Array(width * height);
    for (let y = 20; y <= 75; y++) {
      for (let x = 38; x <= 62; x++) {
        maskTank[y * width + x] = 255;
      }
    }
    const structTank = analyzeGarmentStructure(maskTank, width, height, { minX: 38, maxX: 62, minY: 20, maxY: 75 }, 'tops');
    assert.strictEqual(structTank.sleeveType, SLEEVE_TYPES.SLEEVELESS);
    assert.strictEqual(structTank.subcategory, FASHION_SUBCATEGORIES.TANK_TOP);
  });

  test('Detects pleated skirt silhouette with flared continuous hem', () => {
    const width = 100, height = 100;
    const maskSkirt = new Uint8Array(width * height);
    // A-line trapezoid (waist narrow at top, flared wide at bottom, continuous without crotch split)
    for (let y = 30; y <= 80; y++) {
      const v = (y - 30) / 50;
      const halfWidth = Math.floor(15 + v * 30);
      for (let x = 50 - halfWidth; x <= 50 + halfWidth; x++) {
        maskSkirt[y * width + x] = 255;
      }
    }
    const struct = analyzeGarmentStructure(maskSkirt, width, height, { minX: 5, maxX: 95, minY: 30, maxY: 80 }, 'bottoms');
    assert.strictEqual(struct.silhouette, 'skirt');
    assert.strictEqual(struct.subcategory, FASHION_SUBCATEGORIES.PLEATED_SKIRT);
  });

  test('Generates complete Structured Garment Output Schema matching specification', () => {
    const width = 100, height = 100;
    const data = new Uint8ClampedArray(width * height * 4);
    const mask = new Uint8Array(width * height).fill(255);
    const structured = extractStructuredGarment({ width, height, data }, mask, {
      category: 'shirt',
      hdColor: { hex: '#1C2833', secondary: { hex: '#4A5568' } }
    });

    assert.ok(structured.category, 'Must have category');
    assert.ok(structured.subcategory, 'Must have subcategory');
    assert.ok(structured.fit, 'Must have fit');
    assert.ok(structured.sleeve_type, 'Must have sleeve_type');
    assert.ok(structured.collar_type, 'Must have collar_type');
    assert.ok(Array.isArray(structured.primary_colors), 'primary_colors must be array');
    assert.strictEqual(structured.primary_colors[0], '#1C2833');
    assert.ok(structured.pattern, 'Must have pattern');
    assert.ok(Array.isArray(structured.style), 'style must be array');
    assert.ok(structured.confidence >= 0.9, 'Confidence should be >= 0.9');
  });
});
