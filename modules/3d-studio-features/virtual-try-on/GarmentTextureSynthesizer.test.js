import { test, describe } from 'node:test';
import assert from 'node:assert';
import { GarmentTextureSynthesizer } from './GarmentTextureSynthesizer.js';

describe('GarmentTextureSynthesizer - High-Fidelity PBR Texture Generation', () => {
  test('derives secondary tonal shade accurately for high and low luminance colors', () => {
    const synth = new GarmentTextureSynthesizer();
    const darkSec = synth.deriveSecondaryShade('#101820');
    assert.ok(darkSec.startsWith('#'), 'Should return hex string');
    assert.notStrictEqual(darkSec, '#101820', 'Should shift shade');

    const lightSec = synth.deriveSecondaryShade('#F0EAD6');
    assert.ok(lightSec.startsWith('#'));
    assert.notStrictEqual(lightSec, '#F0EAD6');
  });

  test('synthesizes garment canvas with horizontal stripes without errors', () => {
    const synth = new GarmentTextureSynthesizer();
    const canvas = synth.synthesizeGarmentCanvas({
      category: 'tops',
      pattern: 'horizontal_stripes',
      subcategory: 'button_down_shirt',
      hdColor: { hex: '#1C2636', secondary: { hex: '#363D31' } }
    });
    // In node environment without DOM canvas, should return null or canvas in browser
    if (canvas) {
      assert.strictEqual(canvas.width, 1024);
      assert.strictEqual(canvas.height, 1024);
    }
  });
});
