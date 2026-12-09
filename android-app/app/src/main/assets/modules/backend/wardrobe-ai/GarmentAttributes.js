/**
 * Woobi - Garment attributes (pure JS, no DOM, no network).
 *
 * Port of the Woobi AI Python service (services/woobi-ai/src/woobi_ai/fashion_intelligence):
 *   - IMAGENET_TO_WOOBI + aggregateImagenet()  <- classifier.py classify_mediapipe()
 *   - dominantColours() (k-means in CIELAB)     <- color.py
 *   - detectPattern() (edge-orientation heuristic) <- pattern.py
 *   - productMask() (flat-lay garment mask)     <- segmenter.py product_mask(), WITHOUT GrabCut:
 *       the border-colour seed + largest component + hole fill are ported; GrabCut's graph-cut
 *       refinement has no browser equivalent, so edges can differ (see MODEL_CATALOG.md).
 *
 * Images are { data: Uint8ClampedArray|Uint8Array RGBA or RGB, width, height, channels } and masks
 * are Uint8Array(width*height) with 0/255, matching the Python uint8 conventions.
 * Lab values use OpenCV's 8-bit encoding (L*2.55, a+128, b+128) as in cv2.COLOR_RGB2LAB.
 */

// ImageNet label -> Woobi category (identical to classifier.py)
export const IMAGENET_TO_WOOBI = Object.freeze({
  'jersey': 'top', 'sweatshirt': 'top', 'cardigan': 'knitwear', 'pajama': 'sleepwear',
  'jean': 'trousers', 'miniskirt': 'skirt', 'overskirt': 'skirt', 'hoopskirt': 'skirt', 'sarong': 'skirt',
  'trench coat': 'outerwear', 'fur coat': 'outerwear', 'lab coat': 'outerwear', 'poncho': 'outerwear',
  'cloak': 'outerwear', 'bulletproof vest': 'outerwear',
  'suit': 'suit', 'military uniform': 'suit', 'academic gown': 'dress', 'gown': 'dress',
  'kimono': 'dress', 'abaya': 'dress', 'vestment': 'dress', 'apron': 'apron',
  'bikini': 'swimwear', 'maillot': 'swimwear', 'swimming trunks': 'swimwear',
  'brassiere': 'underwear',
  'running shoe': 'footwear', 'loafer': 'footwear', 'clog': 'footwear', 'cowboy boot': 'footwear',
  'sandal': 'footwear', 'Christmas stocking': 'hosiery', 'sock': 'hosiery',
  'sombrero': 'headwear', 'cowboy hat': 'headwear', 'bonnet': 'headwear', 'mortarboard': 'headwear',
  'shower cap': 'headwear', 'swimming cap': 'headwear', 'crash helmet': 'headwear',
  'bow tie': 'accessory', 'Windsor tie': 'accessory', 'stole': 'accessory', 'feather boa': 'accessory',
  'bib': 'accessory', 'mitten': 'accessory', 'sunglass': 'accessory', 'sunglasses': 'accessory',
  'necklace': 'jewellery', 'purse': 'bag', 'backpack': 'bag', 'mailbag': 'bag', 'wallet': 'bag',
  'wool': 'textile', 'velvet': 'textile', 'chain mail': 'textile'
});

// Woobi category -> the app's wardrobe capture slot (shirt / pant / shoe). null = no slot in the app.
export const WOOBI_TO_SLOT = Object.freeze({
  top: 'shirt', knitwear: 'shirt', outerwear: 'shirt', suit: 'shirt', sleepwear: 'shirt',
  dress: 'shirt', apron: 'shirt', swimwear: 'shirt', underwear: 'shirt', textile: 'shirt',
  trousers: 'pant', skirt: 'pant',
  footwear: 'shoe', hosiery: 'shoe'
});

const round = (v, d) => { const f = 10 ** d; return Math.round(v * f) / f; };

/** Aggregate ImageNet scores into Woobi categories (classifier.py classify_mediapipe). */
export function aggregateImagenet(categories, topK = 3) {
  const agg = new Map();
  const evidence = new Map();
  for (const { label, score } of categories) {
    const cat = IMAGENET_TO_WOOBI[label];
    if (!cat) continue;
    agg.set(cat, (agg.get(cat) || 0) + score);
    if (!evidence.has(cat)) evidence.set(cat, []);
    evidence.get(cat).push({ imagenet_label: label, score: round(score, 4) });
  }
  let mass = 0;
  for (const v of agg.values()) mass += v;
  const ranked = [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, topK);
  const predictions = ranked.map(([category, score]) => ({
    category,
    confidence: mass ? round(score / mass, 3) : 0,
    raw_probability: round(score, 4),
    evidence: evidence.get(category).slice(0, 3),
    slot: WOOBI_TO_SLOT[category] || null
  }));
  return {
    backend: 'mediapipe_efficientnet_lite0',
    predictions,
    apparel_probability: round(mass, 4),
    is_fashion_image: mass >= 0.15,
    imagenet_top5: categories.slice(0, 5).map(c => ({ label: c.label, score: round(c.score, 4) }))
  };
}

// ---------------------------------------------------------------------------------------------
// Colour (OpenCV-compatible 8-bit Lab, D65, sRGB gamma)

const XN = 0.950456, ZN = 1.088754;
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const fLab = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const fLabInv = (t) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);
const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));

/** sRGB 0..255 -> OpenCV 8-bit Lab (float, not rounded). */
export function rgbToLab8(r, g, b) {
  const R = srgbToLinear(r / 255), G = srgbToLinear(g / 255), B = srgbToLinear(b / 255);
  const X = (0.412453 * R + 0.357580 * G + 0.180423 * B) / XN;
  const Y = 0.212671 * R + 0.715160 * G + 0.072169 * B;
  const Z = (0.019334 * R + 0.119193 * G + 0.950227 * B) / ZN;
  const fy = fLab(Y);
  const L = Y > 0.008856 ? 116 * fy - 16 : 903.3 * Y;
  return [L * 255 / 100, 500 * (fLab(X) - fy) + 128, 200 * (fy - fLab(Z)) + 128];
}

/** OpenCV 8-bit Lab -> sRGB 0..255 ints. */
export function lab8ToRgb(L8, a8, b8) {
  const L = L8 * 100 / 255, a = a8 - 128, b = b8 - 128;
  const fy = (L + 16) / 116;
  const Y = L > 7.9996 ? fy ** 3 : L / 903.3;
  const X = fLabInv(fy + a / 500) * XN;
  const Z = fLabInv(fy - b / 200) * ZN;
  const R = 3.240479 * X - 1.537150 * Y - 0.498535 * Z;
  const G = -0.969256 * X + 1.875992 * Y + 0.041556 * Z;
  const B = 0.055648 * X - 0.204043 * Y + 1.057311 * Z;
  return [R, G, B].map(c => clamp255(linearToSrgb(Math.max(0, Math.min(1, c))) * 255));
}

// Fashion-oriented colour names, sRGB (identical to color.py)
export const NAMED_COLOURS = Object.freeze({
  black: [20, 20, 20], charcoal: [64, 64, 64], grey: [128, 128, 128], silver: [192, 192, 192],
  white: [245, 245, 245], cream: [245, 235, 210], beige: [215, 195, 160], khaki: [185, 170, 120],
  brown: [110, 70, 40], tan: [200, 150, 100], camel: [190, 140, 80],
  red: [200, 30, 35], burgundy: [115, 20, 40], maroon: [90, 20, 25], coral: [250, 120, 95],
  pink: [240, 150, 180], 'hot pink': [230, 50, 140], orange: [240, 130, 30], mustard: [210, 165, 30],
  yellow: [245, 215, 40], olive: [110, 115, 40], green: [40, 140, 60], mint: [160, 225, 190],
  teal: [20, 120, 125], turquoise: [50, 200, 200], 'sky blue': [135, 195, 235], blue: [35, 80, 190],
  navy: [25, 35, 80], denim: [75, 100, 140], purple: [110, 50, 150], lavender: [190, 170, 225]
});
// cv2 rounds 8-bit Lab to integers for the named-colour table
const LAB_TABLE = Object.entries(NAMED_COLOURS).map(([name, c]) => [name, rgbToLab8(...c).map(Math.round)]);

export function nameColour(r, g, b) {
  const lab = rgbToLab8(r, g, b).map(Math.round);
  let best = null, bestD = Infinity;
  for (const [name, t] of LAB_TABLE) {
    const d = (t[0] - lab[0]) ** 2 + (t[1] - lab[1]) ** 2 + (t[2] - lab[2]) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

/** Deterministic PRNG (mulberry32) so results are reproducible like cv2.setRNGSeed(0). */
export function makeRng(seed = 0) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** k-means (k-means++ init, `attempts` restarts, best compactness), like cv2.kmeans. */
export function kmeans(points, k, { maxIter = 20, eps = 1.0, attempts = 3, rng = makeRng(0) } = {}) {
  const n = points.length / 3;
  let best = null;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const centres = new Float64Array(k * 3);
    // k-means++ seeding
    let idx = Math.floor(rng() * n);
    centres.set(points.subarray(idx * 3, idx * 3 + 3), 0);
    const d2 = new Float64Array(n).fill(Infinity);
    for (let c = 1; c < k; c++) {
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const dx = points[i * 3] - centres[(c - 1) * 3], dy = points[i * 3 + 1] - centres[(c - 1) * 3 + 1],
          dz = points[i * 3 + 2] - centres[(c - 1) * 3 + 2];
        const d = dx * dx + dy * dy + dz * dz;
        if (d < d2[i]) d2[i] = d;
        sum += d2[i];
      }
      let target = rng() * sum;
      idx = n - 1;
      for (let i = 0; i < n; i++) { target -= d2[i]; if (target <= 0) { idx = i; break; } }
      centres.set(points.subarray(idx * 3, idx * 3 + 3), c * 3);
    }
    const labels = new Int32Array(n);
    let compactness = 0;
    for (let iter = 0; iter < maxIter; iter++) {
      compactness = 0;
      for (let i = 0; i < n; i++) {
        let bl = 0, bd = Infinity;
        for (let c = 0; c < k; c++) {
          const dx = points[i * 3] - centres[c * 3], dy = points[i * 3 + 1] - centres[c * 3 + 1],
            dz = points[i * 3 + 2] - centres[c * 3 + 2];
          const d = dx * dx + dy * dy + dz * dz;
          if (d < bd) { bd = d; bl = c; }
        }
        labels[i] = bl;
        compactness += bd;
      }
      const sums = new Float64Array(k * 3), counts = new Float64Array(k);
      for (let i = 0; i < n; i++) {
        const c = labels[i];
        sums[c * 3] += points[i * 3]; sums[c * 3 + 1] += points[i * 3 + 1]; sums[c * 3 + 2] += points[i * 3 + 2];
        counts[c]++;
      }
      let shift = 0;
      for (let c = 0; c < k; c++) {
        if (!counts[c]) continue; // keep an empty cluster's centre
        for (let j = 0; j < 3; j++) {
          const v = sums[c * 3 + j] / counts[c];
          shift = Math.max(shift, Math.abs(v - centres[c * 3 + j]));
          centres[c * 3 + j] = v;
        }
      }
      if (shift < eps) break;
    }
    if (!best || compactness < best.compactness) best = { centres, labels, compactness };
  }
  return best;
}

function pixelsOf(img, mask) {
  const { data, width, height } = img;
  const ch = img.channels || (data.length === width * height * 4 ? 4 : 3);
  const out = [];
  for (let i = 0, n = width * height; i < n; i++) {
    if (mask && !(mask[i] > 0)) continue;
    out.push(i * ch);
  }
  return { offsets: out, data };
}

/** Up to k colour clusters sorted by share of the (masked) garment area (color.py dominant_colours). */
export function dominantColours(img, mask = null, { k = 4, sample = 20000, seed = 0 } = {}) {
  const { offsets, data } = pixelsOf(img, mask);
  if (offsets.length < k) return [];
  const rng = makeRng(seed);
  let chosen = offsets;
  if (offsets.length > sample) { // partial Fisher-Yates: sample without replacement
    chosen = offsets.slice();
    for (let i = 0; i < sample; i++) {
      const j = i + Math.floor(rng() * (chosen.length - i));
      [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
    }
    chosen = chosen.slice(0, sample);
  }
  const lab = new Float64Array(chosen.length * 3);
  chosen.forEach((o, i) => {
    const v = rgbToLab8(data[o], data[o + 1], data[o + 2]).map(Math.round); // cv2 uint8 Lab
    lab[i * 3] = v[0]; lab[i * 3 + 1] = v[1]; lab[i * 3 + 2] = v[2];
  });
  const { centres, labels } = kmeans(lab, k, { rng });
  const counts = new Array(k).fill(0);
  for (const l of labels) counts[l]++;
  const total = counts.reduce((a, b) => a + b, 0);
  const order = [...counts.keys()].sort((a, b) => counts[b] - counts[a]);
  const merged = new Map();
  for (const i of order) {
    // cv2 casts float centres to uint8 (truncation) before LAB2RGB
    const [r, g, b] = lab8ToRgb(Math.trunc(centres[i * 3]), Math.trunc(centres[i * 3 + 1]), Math.trunc(centres[i * 3 + 2]));
    const name = nameColour(r, g, b);
    const share = round(counts[i] / total, 3);
    if (merged.has(name)) merged.get(name).share = round(merged.get(name).share + share, 3);
    else merged.set(name, { name, hex: '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''), rgb: [r, g, b], share });
  }
  return [...merged.values()].sort((a, b) => b.share - a.share);
}

// ---------------------------------------------------------------------------------------------
// Pattern heuristic (pattern.py)

const reflect101 = (i, n) => (n === 1 ? 0 : i < 0 ? -i : i >= n ? 2 * n - 2 - i : i);

export function toGray(img) {
  const { data, width, height } = img;
  const ch = img.channels || (data.length === width * height * 4 ? 4 : 3);
  const g = new Uint8Array(width * height);
  for (let i = 0; i < g.length; i++) {
    const o = i * ch;
    g[i] = Math.round(0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]);
  }
  return g;
}

/** 3x3 Gaussian blur with OpenCV's fixed ksize-3 kernel [1/4, 1/2, 1/4], BORDER_REFLECT_101. */
export function gaussian3(gray, w, h) {
  const tmp = new Float32Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = 0.25 * gray[y * w + reflect101(x - 1, w)] + 0.5 * gray[y * w + x] + 0.25 * gray[y * w + reflect101(x + 1, w)];
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[y * w + x] = Math.round(0.25 * tmp[reflect101(y - 1, h) * w + x] + 0.5 * tmp[y * w + x] + 0.25 * tmp[reflect101(y + 1, h) * w + x]);
    }
  }
  return out;
}

/** Binary erosion with a k x k square; pixels outside the image do not erode (cv2 default). */
export function erode(mask, w, h, k) {
  const r = k >> 1;
  const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { // horizontal pass via running count of zeros
    let zeros = 0;
    for (let x = -r; x < w + r; x++) {
      const xin = x + r;
      if (xin < w && !mask[y * w + xin]) zeros++;
      const xout = x - r - 1;
      if (xout >= 0 && !mask[y * w + xout]) zeros--;
      if (x >= 0 && x < w) tmp[y * w + x] = zeros === 0 ? 1 : 0;
    }
  }
  for (let x = 0; x < w; x++) {
    let zeros = 0;
    for (let y = -r; y < h + r; y++) {
      const yin = y + r;
      if (yin < h && !tmp[yin * w + x]) zeros++;
      const yout = y - r - 1;
      if (yout >= 0 && !tmp[yout * w + x]) zeros--;
      if (y >= 0 && y < h) out[y * w + x] = zeros === 0 ? 1 : 0;
    }
  }
  return out;
}

export function detectPattern(img, mask = null) {
  const { width: w, height: h } = img;
  const rgbData = img.data;
  const ch = img.channels || (rgbData.length === w * h * 4 ? 4 : 3);
  const gray = gaussian3(toGray(img), w, h);
  let region;
  if (mask) {
    const k = Math.max(7, Math.trunc(Math.min(w, h) * 0.03) | 1);
    const bin = new Uint8Array(w * h);
    for (let i = 0; i < bin.length; i++) bin[i] = mask[i] > 0 ? 1 : 0;
    region = erode(bin, w, h, k);
  } else {
    region = new Uint8Array(w * h).fill(1);
  }
  let regionSum = 0;
  for (const v of region) regionSum += v;
  if (regionSum < 500) return { label: 'unknown', confidence: 0, method: 'heuristic', reason: 'garment area too small' };

  const hist = new Float64Array(18);
  let strongCount = 0;
  const sum = [0, 0, 0], sumSq = [0, 0, 0];
  const px = (x, y) => gray[reflect101(y, h) * w + reflect101(x, w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!region[i]) continue;
      const gx = (px(x + 1, y - 1) + 2 * px(x + 1, y) + px(x + 1, y + 1)) - (px(x - 1, y - 1) + 2 * px(x - 1, y) + px(x - 1, y + 1));
      const gy = (px(x - 1, y + 1) + 2 * px(x, y + 1) + px(x + 1, y + 1)) - (px(x - 1, y - 1) + 2 * px(x, y - 1) + px(x + 1, y - 1));
      if (Math.hypot(gx, gy) > 40) {
        strongCount++;
        let ang = (Math.atan2(gy, gx) * 180) / Math.PI;
        ang = ((ang % 180) + 180) % 180;
        hist[Math.min(17, Math.floor(ang / 10))]++;
      }
      const o = i * ch;
      for (let c = 0; c < 3; c++) { sum[c] += rgbData[o + c]; sumSq[c] += rgbData[o + c] ** 2; }
    }
  }
  const edgeDensity = strongCount / regionSum;
  let colourStd = 0;
  for (let c = 0; c < 3; c++) {
    const mean = sum[c] / regionSum;
    colourStd += Math.sqrt(Math.max(0, sumSq[c] / regionSum - mean * mean));
  }
  colourStd /= 3;
  const extra = { method: 'heuristic', edge_density: round(edgeDensity, 4), colour_std: round(colourStd, 1) };
  if (edgeDensity < 0.04 || strongCount < 50 || (colourStd < 12 && edgeDensity < 0.12)) {
    return { label: 'solid', confidence: round(Math.min(0.95, 0.6 + (0.04 - edgeDensity) * 8), 2), ...extra };
  }
  for (let i = 0; i < 18; i++) hist[i] /= strongCount;
  const order = [...hist.keys()].sort((a, b) => hist[a] - hist[b] || a - b).reverse(); // np.argsort(hist)[::-1]
  const top2 = hist[order[0]] + hist[order[1]];
  let sep = Math.abs(order[0] - order[1]) * 10;
  sep = Math.min(sep, 180 - sep);
  // a second orientation only counts if it holds >= 10% of strong edges (same fix as pattern.py)
  const single = hist[order[1]] < 0.1;
  let label, conf;
  if (top2 > 0.55 && (sep < 30 || single)) [label, conf] = ['striped', top2];
  else if (top2 > 0.5 && sep >= 70 && sep <= 110) [label, conf] = ['checked', top2];
  else [label, conf] = ['patterned', 1 - top2];
  return { label, confidence: round(Math.min(conf, 0.9), 2), ...extra };
}

// ---------------------------------------------------------------------------------------------
// Masks

/** Binary dilation with a k x k square (via erosion of the complement). */
export function dilate(mask, w, h, k) {
  const inv = new Uint8Array(w * h);
  for (let i = 0; i < inv.length; i++) inv[i] = mask[i] > 0 ? 0 : 1;
  const e = erode(inv, w, h, k);
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = e[i] ? 0 : 1;
  return out;
}

/** Largest 8-connected component, 3x3 opening first, holes filled (segmenter.py _keep_largest). */
export function keepLargest(mask, w, h) {
  const bin = new Uint8Array(w * h);
  for (let i = 0; i < bin.length; i++) bin[i] = mask[i] > 0 ? 1 : 0;
  // opening = erode then dilate (3x3); dilate = NOT erode(NOT)
  const er = erode(bin, w, h, 3);
  const inv = new Uint8Array(w * h);
  for (let i = 0; i < inv.length; i++) inv[i] = er[i] ? 0 : 1;
  const invEr = erode(inv, w, h, 3);
  const opened = new Uint8Array(w * h);
  for (let i = 0; i < opened.length; i++) opened[i] = invEr[i] ? 0 : 1;

  const labels = new Int32Array(w * h);
  const stack = new Int32Array(w * h);
  let next = 0, bestLabel = 0, bestArea = 0;
  for (let s = 0; s < opened.length; s++) {
    if (!opened[s] || labels[s]) continue;
    next++;
    let sp = 0, area = 0;
    stack[sp++] = s; labels[s] = next;
    while (sp) {
      const p = stack[--sp]; area++;
      const px = p % w, py = (p - px) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (opened[q] && !labels[q]) { labels[q] = next; stack[sp++] = q; }
        }
      }
    }
    if (area > bestArea) { bestArea = area; bestLabel = next; }
  }
  const out = new Uint8Array(w * h);
  if (!bestLabel) return out;
  // fill holes: background not 4-connected to the border becomes foreground
  const outside = new Uint8Array(w * h);
  let sp = 0;
  const pushIf = (q) => { if (labels[q] !== bestLabel && !outside[q]) { outside[q] = 1; stack[sp++] = q; } };
  for (let x = 0; x < w; x++) { pushIf(x); pushIf((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { pushIf(y * w); pushIf(y * w + w - 1); }
  while (sp) {
    const p = stack[--sp];
    const px = p % w, py = (p - px) / w;
    if (px > 0) pushIf(p - 1);
    if (px < w - 1) pushIf(p + 1);
    if (py > 0) pushIf(p - w);
    if (py < h - 1) pushIf(p + w);
  }
  for (let i = 0; i < out.length; i++) out[i] = outside[i] ? 0 : 255;
  return out;
}

function median(values) {
  const s = Float64Array.from(values).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Foreground mask for a single garment on a plain background (segmenter.py product_mask without
 * GrabCut): pixels far from the median border colour, border margin forced to background, largest
 * component with holes filled. Returns null when nothing differs from the background.
 * Known limit: garment parts within ~35 RGB units of the background (e.g. white stripes on a white
 * floor) drop out of the mask; a morphological closing was tried and lowered IoU vs GrabCut on real
 * photos (0.82 -> 0.58 on a white tee), so it is not used.
 */
export function productMask(img, { threshold = 35 } = {}) {
  const { data, width: w, height: h } = img;
  const ch = img.channels || (data.length === w * h * 4 ? 4 : 3);
  const border = [[], [], []];
  const addBorder = (i) => { for (let c = 0; c < 3; c++) border[c].push(data[i * ch + c]); };
  for (let x = 0; x < w; x++) { addBorder(x); addBorder((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { addBorder(y * w); addBorder(y * w + w - 1); }
  const bg = border.map(median);
  const m = Math.max(2, Math.trunc(Math.min(w, h) / 50));
  const mask = new Uint8Array(w * h);
  let any = false;
  for (let y = m; y < h - m; y++) {
    for (let x = m; x < w - m; x++) {
      const o = (y * w + x) * ch;
      const d = Math.hypot(data[o] - bg[0], data[o + 1] - bg[1], data[o + 2] - bg[2]);
      if (d > threshold) { mask[y * w + x] = 255; any = true; }
    }
  }
  return any ? keepLargest(mask, w, h) : null;
}

/** Person-photo clothes mask from a selfie_multiclass category map (class 4 = clothes). */
export const PERSON_CLASSES = Object.freeze(['background', 'hair', 'body_skin', 'face_skin', 'clothes', 'others']);
export function looksLikePerson(categoryMask) {
  let n = 0;
  for (const v of categoryMask) if (v === 1 || v === 2 || v === 3) n++;
  return n / categoryMask.length > 0.01;
}
export function clothesMask(categoryMask) {
  const out = new Uint8Array(categoryMask.length);
  for (let i = 0; i < out.length; i++) out[i] = categoryMask[i] === 4 ? 255 : 0;
  return out;
}

export function maskStats(mask, w, h) {
  let area = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!(mask[y * w + x] > 0)) continue;
      area++;
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
  }
  return area ? { bbox: { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }, area_px: area, area_ratio: round(area / (w * h), 4) } : null;
}
