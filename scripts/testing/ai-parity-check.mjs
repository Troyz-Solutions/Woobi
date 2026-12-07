/**
 * Parity check: JS on-device garment attributes vs the Woobi AI Python service.
 *
 *   node scripts/testing/ai-parity-check.mjs C:\Woobi-AI\reports\parity [--json out.json]
 *
 * Fixtures come from services/woobi-ai/scripts/export_parity_fixtures.py (kept outside the repo).
 * Compares, per image:
 *   1. category aggregation from the same ImageNet scores (exact port check),
 *   2. colours + pattern computed by JS on the SAME mask as Python (port check),
 *   3. the JS flat-lay mask vs Python's GrabCut mask (IoU), and colours/pattern on the JS mask
 *      (what the app will actually show).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  aggregateImagenet, dominantColours, detectPattern, productMask
} from '../../modules/backend/wardrobe-ai/GarmentAttributes.js';

const dir = process.argv[2];
if (!dir) { console.error('usage: ai-parity-check.mjs <fixtures dir> [--json out.json]'); process.exit(2); }
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
const index = JSON.parse(readFileSync(path.join(dir, 'index.json'), 'utf8'));

const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { const x = a[k] > 0, y = b[k] > 0; if (x && y) i++; if (x || y) u++; } return u ? i / u : 1; };
const names = (cs, n = 2) => cs.slice(0, n).map(c => c.name);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

const rows = [];
let catOk = 0, patOk = 0, colOk = 0, n = 0;
for (const [stem, ref] of Object.entries(index)) {
  const { width: w, height: h } = ref;
  const rgb = new Uint8Array(readFileSync(path.join(dir, `${stem}.rgb`)));
  const pyMask = new Uint8Array(readFileSync(path.join(dir, `${stem}.mask`)));
  const img = { data: rgb, width: w, height: h, channels: 3 };

  const agg = aggregateImagenet(ref.imagenet);
  const jsTop = agg.predictions[0]?.category ?? null, pyTop = ref.predictions[0]?.category ?? null;
  const confDiff = Math.abs((agg.predictions[0]?.confidence ?? 0) - (ref.predictions[0]?.confidence ?? 0));

  const t0 = performance.now();
  const colSame = dominantColours(img, pyMask);
  const patSame = detectPattern(img, pyMask);
  const tAttr = performance.now() - t0;

  const row = {
    image: stem, mode: ref.mode,
    category: { python: pyTop, js: jsTop, match: jsTop === pyTop, confidence_diff: +confDiff.toFixed(3) },
    pattern_same_mask: { python: ref.pattern.label, js: patSame.label, match: patSame.label === ref.pattern.label,
      edge_density: { python: ref.pattern.edge_density ?? null, js: patSame.edge_density ?? null } },
    colours_same_mask: { python: names(ref.colours), js: names(colSame), top1_match: names(colSame, 1)[0] === names(ref.colours, 1)[0],
      top2_same_set: sameSet(names(colSame), names(ref.colours)) },
    attr_ms: Math.round(tAttr)
  };
  if (ref.mode === 'product') {
    const t1 = performance.now();
    const jsMask = productMask(img);
    row.js_mask_ms = Math.round(performance.now() - t1);
    row.mask_iou_vs_grabcut = jsMask ? +iou(jsMask, pyMask).toFixed(3) : 0;
    if (jsMask) {
      row.pattern_js_mask = detectPattern(img, jsMask).label;
      row.colours_js_mask = names(dominantColours(img, jsMask));
    }
  }
  n++; catOk += row.category.match; patOk += row.pattern_same_mask.match; colOk += row.colours_same_mask.top1_match;
  rows.push(row);
  console.log(`${stem.padEnd(32)} ${ref.mode.padEnd(7)} cat ${row.category.match ? 'OK ' : 'XX '}${String(pyTop).padEnd(10)} ` +
    `pattern ${row.pattern_same_mask.match ? 'OK ' : 'XX '}${ref.pattern.label}/${patSame.label}`.padEnd(30) +
    ` colours ${row.colours_same_mask.top1_match ? 'OK' : 'XX'} ${names(ref.colours).join('+')} | ${names(colSame).join('+')}` +
    (row.mask_iou_vs_grabcut !== undefined ? `  maskIoU ${row.mask_iou_vs_grabcut}` : ''));
}
const summary = { images: n, category_match: catOk, pattern_match_same_mask: patOk, colour_top1_match_same_mask: colOk };
console.log(JSON.stringify(summary));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ summary, rows }, null, 1));
