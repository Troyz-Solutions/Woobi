/**
 * Woobi: disable MediaPipe Tasks usage logging in the vendored vision bundle (no network calls).
 *
 * @mediapipe/tasks-vision 1.3.0 creates a logger for every task that POSTs usage statistics
 * (task type, latency, call counts; no image data) to https://odml.pa.googleapis.com/v1/log every
 * 60 s. There is no option to turn it off, and Woobi's on-device AI must make no network calls.
 * This script replaces the logger class with an inert stub that is permanently in its "error" state,
 * so events are never queued (the queueing code checks `.error`) and flush() never sends anything.
 *
 *   node scripts/patch-mediapipe-telemetry.mjs            # patch in place (idempotent)
 *   node scripts/patch-mediapipe-telemetry.mjs --check    # exit 1 if the bundle is unpatched
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'libs', 'mediapipe', 'tasks-vision', 'vision_bundle.mjs');
const MARKER = 'Woobi: MediaPipe usage logging disabled';
const STUB = `Sh=class{constructor(t){this.i=[],this.error=Error("${MARKER}")}close(){}flush(t){t?.()}}`;

const src = readFileSync(file, 'utf8');
const patched = src.includes(MARKER);
if (process.argv.includes('--check')) {
  const urlLeft = src.includes('odml.pa.googleapis.com');
  console.log(`patched=${patched} telemetry_url_present=${urlLeft}`);
  process.exit(patched && !urlLeft ? 0 : 1);
}
if (patched) {
  console.log('already patched');
  process.exit(0);
}
const start = src.indexOf('Sh=class{constructor(t){this.i=[],this.o=new mh');
const close = src.indexOf('};class Lh{', start); // the class's own closing brace is the one before ';'
if (start < 0 || close < 0) throw new Error('logger class not found: bundle version changed, review the patch');
const end = close + 1;
const original = src.slice(start, end);
if (!original.includes('odml.pa.googleapis.com/v1/log')) throw new Error('unexpected logger body');
writeFileSync(file, src.slice(0, start) + STUB + src.slice(end), 'utf8');
console.log(`patched: replaced ${original.length} chars of logger class`);
