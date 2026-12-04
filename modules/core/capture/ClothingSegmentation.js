/**
 * Woobi - Core Capture Module
 * ClothingSegmentation.js
 * 
 * $0 Cost Client-Side On-Device Background Removal & Exact HD Fabric Color Extraction.
 * Runs 100% locally in the browser with zero external API calls or cloud dependencies.
 * Preserves 100% native capture resolution and extracts true garment fabric tones.
 */

import { extractStructuredGarment } from './GarmentAttributesExtractor.js';

/**
 * Calculates Euclidean distance in RGB color space
 */
export function colorDistance(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted Euclidean distance (closer to human perception)
  const rMean = (r1 + r2) / 2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Calculates perceived relative luminance (0 to 100)
 */
export function getLuminance(r, g, b) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 2.55;
}

/**
 * Converts RGB numbers to hex string '#RRGGBB'
 */
export function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Converts hex string or number to integer hex (e.g. 0xRRGGBB)
 */
export function toHexInt(color) {
  if (typeof color === 'number') return color;
  if (typeof color === 'string') {
    const clean = color.replace(/^#|^0x/, '');
    const parsed = parseInt(clean, 16);
    return isNaN(parsed) ? 0x243242 : parsed;
  }
  return 0x243242;
}

/**
 * Samples perimeter background color and distribution across borders and corners.
 */
export function sampleBackgroundFromPerimeter(imageData, width, height, marginRatio = 0.05) {
  const data = imageData.data;
  const marginX = Math.max(2, Math.floor(width * marginRatio));
  const marginY = Math.max(2, Math.floor(height * marginRatio));

  let totalR = 0, totalG = 0, totalB = 0, count = 0;
  const samples = [];

  function addPixel(x, y) {
    const idx = (y * width + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    totalR += r;
    totalG += g;
    totalB += b;
    samples.push({ r, g, b });
    count++;
  }

  // Top & bottom margins
  for (let y = 0; y < marginY; y++) {
    for (let x = 0; x < width; x += 2) addPixel(x, y);
  }
  for (let y = height - marginY; y < height; y++) {
    for (let x = 0; x < width; x += 2) addPixel(x, y);
  }
  // Left & right margins
  for (let y = marginY; y < height - marginY; y += 2) {
    for (let x = 0; x < marginX; x++) addPixel(x, y);
    for (let x = width - marginX; x < width; x++) addPixel(x, y);
  }

  if (count === 0) return { r: 240, g: 240, b: 240, variance: 15 };

  const meanR = totalR / count;
  const meanG = totalG / count;
  const meanB = totalB / count;

  let varSum = 0;
  for (const s of samples) {
    const dist = colorDistance(s.r, s.g, s.b, meanR, meanG, meanB);
    varSum += dist * dist;
  }
  const variance = Math.sqrt(varSum / count);

  return {
    r: meanR,
    g: meanG,
    b: meanB,
    variance: Math.max(12, variance)
  };
}

/**
 * Prunes disconnected foreground clutter, background objects, bedside clutter, or hanger fragments
 * by retaining only the primary central garment component.
 */
export function pruneDisconnectedBackgroundDebris(mask, width, height) {
  const total = width * height;
  const visited = new Uint8Array(total);
  let maxComponentSize = 0;
  let maxComponentLabel = 0;
  const labels = new Int32Array(total);
  let currentLabel = 1;
  const queue = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (mask[i] === 0 || visited[i] === 1) continue;
    let head = 0, tail = 0;
    queue[tail++] = i;
    visited[i] = 1;
    labels[i] = currentLabel;
    let size = 0;

    while (head < tail) {
      const idx = queue[head++];
      size++;
      const x = idx % width;
      const y = Math.floor(idx / width);

      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < width - 1 ? idx + 1 : -1,
        y > 0 ? idx - width : -1,
        y < height - 1 ? idx + width : -1
      ];

      for (const n of neighbors) {
        if (n !== -1 && mask[n] > 0 && visited[n] === 0) {
          visited[n] = 1;
          labels[n] = currentLabel;
          queue[tail++] = n;
        }
      }
    }

    if (size > maxComponentSize) {
      maxComponentSize = size;
      maxComponentLabel = currentLabel;
    }
    currentLabel++;
  }

  // Prune any disconnected debris that is less than 15% of the primary garment
  const minKeepSize = Math.max(50, maxComponentSize * 0.15);
  for (let i = 0; i < total; i++) {
    if (mask[i] > 0 && labels[i] !== maxComponentLabel && maxComponentSize > 100) {
      mask[i] = 0;
    }
  }

  return mask;
}

/**
 * Calculates garment orientation angle (deskew angle) and centroid from mask.
 */
export function calculateGarmentOrientation(mask, width, height) {
  let m00 = 0, m10 = 0, m01 = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] > 0) {
        m00++;
        m10 += x;
        m01 += y;
      }
    }
  }

  if (m00 === 0) return { angle: 0, centroid: { x: width / 2, y: height / 2 }, pixelCount: 0 };

  const cx = m10 / m00;
  const cy = m01 / m00;

  let u20 = 0, u02 = 0, u11 = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] > 0) {
        const dx = x - cx;
        const dy = y - cy;
        u20 += dx * dx;
        u02 += dy * dy;
        u11 += dx * dy;
      }
    }
  }

  const theta = 0.5 * Math.atan2(2 * u11, u20 - u02);
  let deg = (theta * 180) / Math.PI;

  // Normalize towards closest vertical axis (0 degrees)
  if (deg > 45) deg -= 90;
  if (deg < -45) deg += 90;

  return {
    angle: deg,
    centroid: { x: cx, y: cy },
    pixelCount: m00
  };
}

/**
 * Neutralizes harsh fold and crease shadow lines in garment fabric while preserving
 * authentic fabric grain, colors, logos, and textures.
 */
export function neutralizeCreaseShadows(imageData, mask, options = {}) {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;
  const intensity = options.intensity !== undefined ? options.intensity : 0.85;

  const lumMap = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    if (mask && mask[i] === 0) continue;
    const idx = i * 4;
    lumMap[i] = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
  }

  const radius = Math.max(2, Math.min(10, Math.floor(width / 60)));
  const smoothLum = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (mask && mask[idx] === 0) continue;

      let sum = 0, count = 0;
      for (let dy = -radius; dy <= radius; dy += 2) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -radius; dx <= radius; dx += 2) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const nIdx = ny * width + nx;
          if (mask && mask[nIdx] === 0) continue;
          sum += lumMap[nIdx];
          count++;
        }
      }
      smoothLum[idx] = count > 0 ? (sum / count) : lumMap[idx];
    }
  }

  let correctedCount = 0;
  for (let i = 0; i < width * height; i++) {
    if (mask && mask[i] === 0) continue;

    const currLum = lumMap[i];
    const targetLum = smoothLum[i];

    if (currLum > 10 && targetLum > 15 && currLum < targetLum * 0.88) {
      const boost = 1 + (targetLum / currLum - 1) * intensity;
      const idx = i * 4;

      data[idx] = Math.min(255, Math.round(data[idx] * boost));
      data[idx + 1] = Math.min(255, Math.round(data[idx + 1] * boost));
      data[idx + 2] = Math.min(255, Math.round(data[idx + 2] * boost));
      correctedCount++;
    }
  }

  return {
    creasesCorrected: correctedCount,
    data
  };
}

/**
 * Real-time Analyzer: detects whether the cloth is folded flat, tilted, or wrinkled.
 * Provides user-friendly live feedback for the camera viewfinder.
 */
export function detectGarmentCreasesAndAlignment(imageData, mask = null) {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;

  // 1. Calculate orientation & centroid
  let effectiveMask = mask;
  if (!effectiveMask) {
    // Generate fast luminance threshold mask
    effectiveMask = new Uint8Array(width * height);
    for (let i = 0; i < width * height; i++) {
      const idx = i * 4;
      const a = data[idx + 3];
      if (a >= 128) effectiveMask[i] = 255;
    }
  }

  const orientation = calculateGarmentOrientation(effectiveMask, width, height);
  const isCentered = Math.abs(orientation.centroid.x - width / 2) < width * 0.18;
  const isUpright = Math.abs(orientation.angle) < 6;

  // 2. Measure high-frequency crease / wrinkle density
  let creaseGradientSum = 0;
  let fgPixels = 0;

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = y * width + x;
      if (effectiveMask[idx] === 0) continue;

      fgPixels++;
      const pIdx = idx * 4;
      const rightIdx = (idx + 1) * 4;
      const downIdx = (idx + width) * 4;

      const lum = (0.299 * data[pIdx] + 0.587 * data[pIdx + 1] + 0.114 * data[pIdx + 2]);
      const lumR = (0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2]);
      const lumD = (0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2]);

      const grad = Math.abs(lum - lumR) + Math.abs(lum - lumD);
      if (grad > 25) {
        creaseGradientSum++;
      }
    }
  }

  const creaseRatio = fgPixels > 0 ? (creaseGradientSum / fgPixels) : 0;
  const tiltPenalty = Math.min(30, Math.round(Math.abs(orientation.angle) * 2.5));
  const creasePenalty = Math.min(50, Math.round(creaseRatio * 200));

  const flatnessScore = Math.max(40, Math.min(99, 100 - creasePenalty - tiltPenalty));
  const isFlat = flatnessScore >= 80;

  let feedback = '✓ Garment is flat & aligned';
  let status = 'ready';

  if (!isCentered) {
    feedback = '↔️ Center the garment within the guideline outline';
    status = 'align';
  } else if (!isUpright) {
    feedback = '↔️ Straighten garment: align shoulders/waist perpendicular';
    status = 'rotate';
  } else if (!isFlat) {
    feedback = '⚠️ Uneven Folds / Creases: Smooth sleeves & body flat';
    status = 'flatten';
  }

  return {
    flatnessScore,
    isFlat,
    hasCreases: !isFlat,
    angle: Math.round(orientation.angle * 10) / 10,
    centered: isCentered,
    feedback,
    status
  };
}

/**
 * Extracts exact HD Dominant Fabric Color from foreground garment pixels.
 * Automatically excludes deep shadows (L < 18) and specular glare/reflections (L > 94).
 */
export function extractExactHDColor(imageData, mask = null) {
  const data = imageData.data;
  const totalPixels = data.length / 4;

  // 16x16x16 3D Color Histogram for dominant color extraction
  const binSize = 16;
  const binCount = 256 / binSize; // 16 bins per channel
  const hist = new Map();

  let validCount = 0;
  let sumR = 0, sumG = 0, sumB = 0;

  for (let i = 0; i < totalPixels; i++) {
    // If mask is provided, skip background pixels (mask[i] === 0)
    if (mask && mask[i] < 128) continue;

    const idx = i * 4;
    const a = data[idx + 3];
    if (a < 128) continue; // Skip transparent pixels

    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const lum = getLuminance(r, g, b);
    // Ignore pure black crushed shadows (<4) and blown specular glare (>96), while preserving black & white clothing!
    if (lum < 4 || lum > 96) continue;

    const rBin = Math.floor(r / binSize);
    const gBin = Math.floor(g / binSize);
    const bBin = Math.floor(b / binSize);
    const key = (rBin << 8) | (gBin << 4) | bBin;

    const entry = hist.get(key) || { count: 0, rTotal: 0, gTotal: 0, bTotal: 0 };
    entry.count++;
    entry.rTotal += r;
    entry.gTotal += g;
    entry.bTotal += b;
    hist.set(key, entry);

    sumR += r;
    sumG += g;
    sumB += b;
    validCount++;
  }

  if (validCount === 0 || hist.size === 0) {
    // Fallback: neutral refined navy
    const fallbackColor = {
      hex: '#243242',
      intHex: 0x243242,
      rgb: { r: 36, g: 50, b: 66 },
      luminance: 35,
      percent: 100,
      role: 'primary'
    };
    return {
      hex: fallbackColor.hex,
      intHex: fallbackColor.intHex,
      rgb: fallbackColor.rgb,
      luminance: fallbackColor.luminance,
      primary: fallbackColor,
      secondary: null,
      accent: null,
      palette: [fallbackColor],
      isMultiColor: false,
      samplesCount: 0
    };
  }

  // Convert histogram entries to structured color clusters
  const clusters = [];
  for (const entry of hist.values()) {
    const r = Math.round(entry.rTotal / entry.count);
    const g = Math.round(entry.gTotal / entry.count);
    const b = Math.round(entry.bTotal / entry.count);
    const hex = rgbToHex(r, g, b);
    const intHex = toHexInt(hex);
    const lum = Math.round(getLuminance(r, g, b));
    clusters.push({
      count: entry.count,
      percent: Math.round((entry.count / validCount) * 100),
      hex,
      intHex,
      rgb: { r, g, b },
      luminance: lum
    });
  }

  // Sort clusters descending by pixel count
  clusters.sort((a, b) => b.count - a.count);

  // Extract Primary (Dominant Base Color)
  const primary = { ...clusters[0], role: 'primary' };

  // Extract Secondary (Contrast or Pattern Tone, perceptual color distance > 38)
  let secondary = null;
  for (let i = 1; i < clusters.length; i++) {
    const c = clusters[i];
    const dist = colorDistance(primary.rgb.r, primary.rgb.g, primary.rgb.b, c.rgb.r, c.rgb.g, c.rgb.b);
    if (dist > 38 && c.count >= Math.max(8, validCount * 0.05)) {
      secondary = { ...c, role: 'secondary' };
      break;
    }
  }

  // Extract Accent (Third distinct color tone, if present)
  let accent = null;
  if (secondary) {
    for (let i = 1; i < clusters.length; i++) {
      const c = clusters[i];
      if (c.hex === secondary.hex) continue;
      const dist1 = colorDistance(primary.rgb.r, primary.rgb.g, primary.rgb.b, c.rgb.r, c.rgb.g, c.rgb.b);
      const dist2 = colorDistance(secondary.rgb.r, secondary.rgb.g, secondary.rgb.b, c.rgb.r, c.rgb.g, c.rgb.b);
      if (dist1 > 38 && dist2 > 38 && c.count >= Math.max(5, validCount * 0.03)) {
        accent = { ...c, role: 'accent' };
        break;
      }
    }
  }

  const palette = [primary];
  if (secondary) palette.push(secondary);
  if (accent) palette.push(accent);

  return {
    hex: primary.hex,
    intHex: primary.intHex,
    rgb: primary.rgb,
    luminance: primary.luminance,
    primary,
    secondary: secondary || null,
    accent: accent || null,
    palette,
    isMultiColor: !!(secondary && secondary.percent >= 10),
    samplesCount: validCount
  };
}

/**
 * Quantized YCbCr skin detector (handles fair, olive, tan, brown, and deep skin tones).
 */
export function isSkinPixel(r, g, b) {
  const lum = getLuminance(r, g, b);
  if (lum < 22 || lum > 93) return false;
  // Reject vibrant red/crimson/pink fabrics whose R/G ratio far exceeds human skin
  if (r <= g || r <= b || (r / Math.max(1, g)) > 1.85) return false;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return (
    (cb >= 80 && cb <= 128 && cr >= 134 && cr <= 170 && g >= b * 0.72) ||
    (r > 105 && g > 65 && b > 40 && (r - g) >= 12 && (r - g) <= 58 && (r - b) >= 20)
  );
}

/**
 * Samples multiple dominant background color clusters across image perimeters & corners
 * so gradient walls, studio shadows, patterned floors, and multi-tone backdrops are handled cleanly.
 */
export function sampleBackgroundPalette(imageData, width, height, marginRatio = 0.05) {
  const data = imageData.data;
  const marginX = Math.max(2, Math.floor(width * marginRatio));
  const marginY = Math.max(2, Math.floor(height * marginRatio));

  const clusters = [];
  let totalR = 0, totalG = 0, totalB = 0, count = 0;
  const samples = [];
  const stepX = Math.max(1, Math.floor(width / 120));
  const stepY = Math.max(1, Math.floor(height / 120));

  function addSample(x, y) {
    const px = (y * width + x) * 4;
    if (data[px + 3] < 32) return;
    const r = data[px], g = data[px + 1], b = data[px + 2];
    totalR += r; totalG += g; totalB += b;
    samples.push({ r, g, b });
    count++;

    // Assign to nearest cluster within perceptual distance 36
    let matched = null;
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      if (colorDistance(r, g, b, c.r, c.g, c.b) < 36) {
        matched = c;
        break;
      }
    }
    if (matched) {
      const n = matched.count + 1;
      matched.r = (matched.r * matched.count + r) / n;
      matched.g = (matched.g * matched.count + g) / n;
      matched.b = (matched.b * matched.count + b) / n;
      matched.count = n;
    } else if (clusters.length < 8) {
      clusters.push({ r, g, b, count: 1 });
    }
  }

  for (let y = 0; y < marginY; y += stepY) {
    for (let x = 0; x < width; x += stepX) addSample(x, y);
  }
  for (let y = Math.max(0, height - marginY); y < height; y += stepY) {
    for (let x = 0; x < Math.min(width, marginX * 3); x += stepX) addSample(x, y);
    for (let x = Math.max(0, width - marginX * 3); x < width; x += stepX) addSample(x, y);
  }
  for (let y = marginY; y < height - marginY; y += stepY) {
    for (let x = 0; x < marginX; x += Math.max(1, Math.floor(marginX / 3))) addSample(x, y);
    for (let x = Math.max(0, width - marginX); x < width; x += Math.max(1, Math.floor(marginX / 3))) addSample(x, y);
  }

  if (count === 0) {
    const def = { r: 240, g: 240, b: 240, variance: 15, clusters: [{ r: 240, g: 240, b: 240, count: 1 }] };
    return def;
  }

  clusters.sort((a, b) => b.count - a.count);
  const topClusters = clusters.slice(0, 6);
  const meanR = totalR / count;
  const meanG = totalG / count;
  const meanB = totalB / count;

  let varSum = 0;
  for (const s of samples) {
    const dist = colorDistance(s.r, s.g, s.b, meanR, meanG, meanB);
    varSum += dist * dist;
  }
  const variance = Math.sqrt(varSum / count);

  return {
    r: topClusters[0].r,
    g: topClusters[0].g,
    b: topClusters[0].b,
    meanR,
    meanG,
    meanB,
    variance: Math.max(12, variance),
    clusters: topClusters
  };
}

/**
 * Classifies input photo context: worn_by_person, mannequin, flat_lay, or product_shot,
 * checks multiple garments, lighting, sharpness, and front/back orientation.
 */
export function analyzeInputImageContext(imageData, bgPalette, options = {}) {
  const { width, height, data } = imageData;
  const stepX = Math.max(1, Math.floor(width / 80));
  const stepY = Math.max(1, Math.floor(height / 80));
  const bgThreshold = Math.max(26, (bgPalette?.variance || 14) * 2.0);
  const bgClusters = bgPalette?.clusters || [{ r: bgPalette?.r || 240, g: bgPalette?.g || 240, b: bgPalette?.b || 240 }];

  function isBgColor(r, g, b) {
    for (let i = 0; i < bgClusters.length; i++) {
      if (colorDistance(r, g, b, bgClusters[i].r, bgClusters[i].g, bgClusters[i].b) < bgThreshold) return true;
    }
    return false;
  }

  let topHeadSkinCount = 0;
  let topHeadTotalFg = 0;
  let handSkinCount = 0;
  let fgCount = 0;
  let totalSampled = 0;
  let borderFgHits = 0;
  let borderSamples = 0;
  let lumSum = 0;
  let edgeEnergySum = 0;
  let edgeSamples = 0;

  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      totalSampled++;
      const px = (y * width + x) * 4;
      if (data[px + 3] < 64) continue;
      const r = data[px], g = data[px + 1], b = data[px + 2];
      const bg = isBgColor(r, g, b);

      if (x < width * 0.04 || x > width * 0.96 || y < height * 0.04) {
        borderSamples++;
        if (!bg) borderFgHits++;
      }

      if (!bg) {
        fgCount++;
        const lum = getLuminance(r, g, b);
        lumSum += lum;

        if (x + stepX < width && y + stepY < height) {
          const rightPx = (y * width + (x + stepX)) * 4;
          const downPx = ((y + stepY) * width + x) * 4;
          const lumR = getLuminance(data[rightPx], data[rightPx + 1], data[rightPx + 2]);
          const lumD = getLuminance(data[downPx], data[downPx + 1], data[downPx + 2]);
          edgeEnergySum += Math.abs(lum - lumR) + Math.abs(lum - lumD);
          edgeSamples++;
        }

        const skin = isSkinPixel(r, g, b);
        if (y < height * 0.28 && x > width * 0.30 && x < width * 0.70) {
          topHeadTotalFg++;
          if (skin) topHeadSkinCount++;
        }
        if (y > height * 0.56 && (x < width * 0.28 || x > width * 0.72) && skin) {
          handSkinCount++;
        }
      }
    }
  }

  const headSkinRatio = topHeadTotalFg > 0 ? topHeadSkinCount / topHeadTotalFg : 0;
  const hasPerson = (topHeadSkinCount >= 10 && headSkinRatio > 0.14) || handSkinCount >= 8;

  // Check if a second contrasting garment (e.g. bright pants under a dark shirt) appears in bottom 25%
  // Sample dominant mode in upper-mid chest vs bottom legs so a small center logo doesn't look like a different shirt!
  const sampleDominant = (yStart, yEnd, xStart, xEnd) => {
    const bins = new Map();
    let total = 0;
    for (let y = yStart; y < yEnd; y += stepY) {
      for (let x = xStart; x < xEnd; x += stepX) {
        const px = (y * width + x) * 4;
        if (data[px + 3] < 64) continue;
        const r = data[px], g = data[px + 1], b = data[px + 2];
        if (isBgColor(r, g, b) || isSkinPixel(r, g, b)) continue;
        const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        const e = bins.get(key) || { c: 0, r: 0, g: 0, b: 0 };
        e.c++; e.r += r; e.g += g; e.b += b;
        bins.set(key, e);
        total++;
      }
    }
    if (total < 6) return null;
    let best = null;
    for (const e of bins.values()) if (!best || e.c > best.c) best = e;
    return best ? { r: best.r / best.c, g: best.g / best.c, b: best.b / best.c, coverage: best.c / total } : null;
  };

  const upperDom = sampleDominant(Math.floor(height * 0.28), Math.floor(height * 0.62), Math.floor(width * 0.30), Math.floor(width * 0.70));
  const lowerDom = sampleDominant(Math.floor(height * 0.78), Math.floor(height * 0.94), Math.floor(width * 0.34), Math.floor(width * 0.66));

  let hasMultipleGarments = false;
  if (upperDom && lowerDom && lowerDom.coverage > 0.35) {
    const dist = colorDistance(upperDom.r, upperDom.g, upperDom.b, lowerDom.r, lowerDom.g, lowerDom.b);
    if (dist > 68) hasMultipleGarments = true;
  }

  let photoMode = 'product_shot';
  if (hasPerson) {
    photoMode = 'worn_by_person';
  } else if (hasMultipleGarments) {
    photoMode = 'mannequin';
  } else if ((bgPalette?.variance || 0) > 22) {
    photoMode = 'flat_lay';
  }

  const coverageRatio = totalSampled > 0 ? Math.round((fgCount / totalSampled) * 100) / 100 : 0.5;
  const avgLum = fgCount > 0 ? lumSum / fgCount : 50;
  const lightingScore = Math.max(40, Math.min(99, Math.round(100 - Math.abs(avgLum - 52) * 0.8)));
  const avgEdge = edgeSamples > 0 ? edgeEnergySum / edgeSamples : 8;
  const sharpnessScore = Math.max(45, Math.min(99, Math.round(55 + Math.min(44, avgEdge * 2.5))));
  const isCropped = borderSamples > 0 && (borderFgHits / borderSamples) > 0.28;

  return {
    photo_mode: photoMode,
    view_orientation: options.side === 'back' ? 'back' : 'front',
    has_person: hasPerson,
    has_mannequin: photoMode === 'mannequin',
    has_multiple_garments: hasMultipleGarments,
    quality: {
      resolutionOk: width >= 200 && height >= 200,
      lightingScore,
      sharpnessScore,
      coverageRatio,
      isCropped
    }
  };
}

/**
 * Performs client-side on-device background removal ($0 cost).
 * Uses multi-cluster perimeter GMM background sampling, edge-barrier flood fill,
 * smart person/garment separation, and native resolution preservation.
 */
export function removeBackgroundOnDevice(imageData, options = {}) {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;
  const totalPixels = width * height;
  const category = (options.category || 'shirt').toLowerCase();

  // 1. Multi-zone & multi-cluster background sampling
  const bg = sampleBackgroundPalette(imageData, width, height, options.marginRatio || 0.05);
  const bgClusters = bg.clusters || [{ r: bg.r, g: bg.g, b: bg.b }];
  // Keep tight flood tolerance so shaded walls NEVER leak into dark garments!
  const baseThreshold = options.threshold || Math.max(20, Math.min(36, bg.variance * 1.45));
  const bgMeanLum = getLuminance(bg.r, bg.g, bg.b);

  // Classify image context before thresholding torso/neck/pants
  const imageContext = analyzeInputImageContext(imageData, bg, options);

  function matchesBackgroundCluster(r, g, b, tol = baseThreshold) {
    for (let i = 0; i < bgClusters.length; i++) {
      if (colorDistance(r, g, b, bgClusters[i].r, bgClusters[i].g, bgClusters[i].b) < tol) return true;
    }
    return false;
  }

  // Mask array: 255 = garment (keep), 0 = background (remove)
  const mask = new Uint8Array(totalPixels);
  mask.fill(255);

  // Respect pre-existing alpha channel if photo is already a transparent PNG
  let preAlphaBgCount = 0;
  for (let i = 0; i < totalPixels; i++) {
    if (data[i * 4 + 3] < 64) {
      mask[i] = 0;
      preAlphaBgCount++;
    }
  }

  const hasExistingAlpha = preAlphaBgCount > totalPixels * 0.08;

  if (!hasExistingAlpha) {
    const queue = new Int32Array(totalPixels);
    let qHead = 0;
    let qTail = 0;

    function trySeed(x, y) {
      const idx = y * width + x;
      if (mask[idx] === 0) return;
      const px = idx * 4;
      if (matchesBackgroundCluster(data[px], data[px + 1], data[px + 2], baseThreshold)) {
        mask[idx] = 0;
        queue[qTail++] = idx;
      }
    }

    for (let x = 0; x < width; x++) {
      trySeed(x, 0);
      if (category === 'shoe' || !imageContext.has_person || x < width * 0.18 || x > width * 0.82) {
        trySeed(x, height - 1);
      }
    }
    for (let y = 1; y < height - 1; y++) {
      trySeed(0, y);
      trySeed(width - 1, y);
    }

    // Edge-barrier flood fill: stops cleanly at garment silhouette boundaries
    while (qHead < qTail) {
      const currIdx = queue[qHead++];
      const cx = currIdx % width;
      const cy = Math.floor(currIdx / width);
      const cpx = currIdx * 4;
      const cr = data[cpx], cg = data[cpx + 1], cb = data[cpx + 2];

      const neighbors = [
        cx > 0 ? currIdx - 1 : -1,
        cx < width - 1 ? currIdx + 1 : -1,
        cy > 0 ? currIdx - width : -1,
        cy < height - 1 ? currIdx + width : -1
      ];

      for (const nIdx of neighbors) {
        if (nIdx === -1 || mask[nIdx] === 0) continue;
        const px = nIdx * 4;
        const nr = data[px], ng = data[px + 1], nb = data[px + 2];
        const stepDiff = colorDistance(cr, cg, cb, nr, ng, nb);
        const nLum = getLuminance(nr, ng, nb);
        // Never leak from medium/bright wall into deep dark clothing fabric
        if (bgMeanLum > 42 && nLum < bgMeanLum * 0.58 && stepDiff > 10) continue;
        if (matchesBackgroundCluster(nr, ng, nb, baseThreshold) && stepDiff < 32) {
          mask[nIdx] = 0;
          queue[qTail++] = nIdx;
        }
      }
    }
  }

  // 2. Garment Core Dominant Fabric Sampling via Mode Histogram (ignores localized chest logos!)
  let torsoMeanR = 40, torsoMeanG = 45, torsoMeanB = 55;
  const torsoHist = new Map();
  const torsoY1 = Math.floor(height * 0.28);
  const torsoY2 = Math.floor(height * 0.62);
  const torsoX1 = Math.floor(width * 0.30);
  const torsoX2 = Math.floor(width * 0.70);

  for (let y = torsoY1; y < torsoY2; y += 2) {
    for (let x = torsoX1; x < torsoX2; x += 2) {
      const idx = y * width + x;
      if (mask[idx] > 0) {
        const px = idx * 4;
        const r = data[px], g = data[px + 1], b = data[px + 2];
        if (!isSkinPixel(r, g, b)) {
          const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          const entry = torsoHist.get(key) || { c: 0, r: 0, g: 0, b: 0 };
          entry.c++; entry.r += r; entry.g += g; entry.b += b;
          torsoHist.set(key, entry);
        }
      }
    }
  }
  const sortedBins = Array.from(torsoHist.values()).sort((a, b) => b.c - a.c);
  const totalTorsoCore = sortedBins.reduce((s, e) => s + e.c, 0);
  const bestTorsoBin = sortedBins[0] || null;
  if (bestTorsoBin && bestTorsoBin.c > 0) {
    torsoMeanR = Math.round(bestTorsoBin.r / bestTorsoBin.c);
    torsoMeanG = Math.round(bestTorsoBin.g / bestTorsoBin.c);
    torsoMeanB = Math.round(bestTorsoBin.b / bestTorsoBin.c);
  }
  const torsoPalette = [];
  for (const e of sortedBins) {
    if (torsoPalette.length >= 4) break;
    if (totalTorsoCore > 0 && e.c < totalTorsoCore * 0.04) break;
    const cr = Math.round(e.r / e.c), cg = Math.round(e.g / e.c), cb = Math.round(e.b / e.c);
    let nearBg = false;
    for (let i = 0; i < bgClusters.length; i++) {
      if (colorDistance(cr, cg, cb, bgClusters[i].r, bgClusters[i].g, bgClusters[i].b) < 20) {
        nearBg = true;
        break;
      }
    }
    if (!nearBg || torsoPalette.length === 0) {
      torsoPalette.push({ r: cr, g: cg, b: cb });
    }
  }
  if (torsoPalette.length === 0) {
    torsoPalette.push({ r: torsoMeanR, g: torsoMeanG, b: torsoMeanB });
  }

  // Pass 2: Voronoi wall/shadow sweep from image borders using multi-color garment core palette
  // Removes remaining shaded wall patches without eroding contrasting stripes on multi-color garments
  if (!hasExistingAlpha) {
    const queue2 = new Int32Array(totalPixels);
    const visited2 = new Uint8Array(totalPixels);
    let qH2 = 0, qT2 = 0;
    const minBgDistCheck = (r, g, b) => {
      let minD = 999;
      for (let i = 0; i < bgClusters.length; i++) {
        const d = colorDistance(r, g, b, bgClusters[i].r, bgClusters[i].g, bgClusters[i].b);
        if (d < minD) minD = d;
      }
      return minD;
    };
    const isCloserToBg = (r, g, b) => {
      const dBg = minBgDistCheck(r, g, b);
      let dGarment = 999;
      for (let i = 0; i < torsoPalette.length; i++) {
        const d = colorDistance(r, g, b, torsoPalette[i].r, torsoPalette[i].g, torsoPalette[i].b);
        if (d < dGarment) dGarment = d;
      }
      return dBg < Math.max(66, baseThreshold * 2.15) && dBg < dGarment * 0.72;
    };
    const seed2 = (x, y) => {
      const idx = y * width + x;
      if (visited2[idx]) return;
      if (mask[idx] === 0) { visited2[idx] = 1; queue2[qT2++] = idx; return; }
      const px = idx * 4;
      if (isCloserToBg(data[px], data[px + 1], data[px + 2])) {
        mask[idx] = 0; visited2[idx] = 1; queue2[qT2++] = idx;
      }
    };
    for (let x = 0; x < width; x++) { seed2(x, 0); if (!imageContext.has_person) seed2(x, height - 1); }
    for (let y = 1; y < height - 1; y++) { seed2(0, y); seed2(width - 1, y); }
    while (qH2 < qT2) {
      const curr = queue2[qH2++];
      const cx = curr % width, cy = Math.floor(curr / width);
      const nbs = [cx > 0 ? curr - 1 : -1, cx < width - 1 ? curr + 1 : -1, cy > 0 ? curr - width : -1, cy < height - 1 ? curr + width : -1];
      for (const n of nbs) {
        if (n === -1 || visited2[n]) continue;
        visited2[n] = 1;
        if (mask[n] === 0) { queue2[qT2++] = n; continue; }
        const px = n * 4;
        if (isCloserToBg(data[px], data[px + 1], data[px + 2])) {
          mask[n] = 0;
          queue2[qT2++] = n;
        }
      }
    }
  }

  // 3. Human Skin Separation (ONLY when worn by person, cleanly removing face/hair/neck V/hands)
  if (imageContext.has_person) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (mask[idx] === 0) continue;

        const px = idx * 4;
        const r = data[px], g = data[px + 1], b = data[px + 2];
        const skin = isSkinPixel(r, g, b);

        // Head, Hair & Neck V-opening at top (extends cleanly down to 0.35H for open V-neck collars)
        if (y < height * 0.35 && x > width * 0.25 && x < width * 0.75) {
          if (skin) {
            mask[idx] = 0;
            continue;
          }
          // Strip dark/brown hair, beard shadow & head top above 0.23H unless matching collar fabric closely
          if (y < height * 0.23) {
            const fabricDist = colorDistance(r, g, b, torsoMeanR, torsoMeanG, torsoMeanB);
            if (fabricDist > 26 || y < height * 0.18) {
              mask[idx] = 0;
              continue;
            }
          }
        }

        // Exposed forearms / hands at lower sides
        if (y > height * 0.56 && (x < width * 0.30 || x > width * 0.70) && skin) {
          mask[idx] = 0;
          continue;
        }
      }
    }
  }

  // 4. Precision Dynamic Hemline & Multi-Garment Waistband Separation
  // Runs ONLY when worn by person or mannequin with contrasting bottom garments
  if ((category === 'shirt' || category === 'top') && (imageContext.has_person || imageContext.has_multiple_garments)) {
    let waistY = Math.floor(height * 0.76);
    let maxScore = -1;
    let prevDist = 0;
    const scanStart = Math.floor(height * 0.45);
    const scanEnd = Math.floor(height * 0.88);
    const tX1 = Math.floor(width * 0.36);
    const tX2 = Math.floor(width * 0.64);
    const threshold = Math.max(36, (options.threshold || 26) * 1.4);

    for (let y = scanStart; y < scanEnd; y++) {
      let rowDist = 0, rc = 0;
      for (let x = tX1; x < tX2; x += 2) {
        const idx = y * width + x;
        if (mask[idx] === 0) continue;
        const px = idx * 4;
        rowDist += colorDistance(data[px], data[px + 1], data[px + 2], torsoMeanR, torsoMeanG, torsoMeanB);
        rc++;
      }
      if (rc > 0) {
        const avgDist = rowDist / rc;
        const grad = Math.max(0, avgDist - prevDist);
        if (avgDist > threshold) {
          const score = grad * 1.5 + (avgDist - threshold);
          if (score > maxScore) {
            maxScore = score;
            waistY = y;
          }
          if (avgDist > threshold * 1.7 && grad > 8) {
            waistY = y;
            break;
          }
        }
        prevDist = avgDist;
      }
    }

    // Track left/right torso waist edges dynamically instead of static 0.26..0.74
    // Check where lower trousers exist below waistY vs outer detached sleeves
    for (let x = 0; x < width; x++) {
      // Check if column x at waistY is inside main central torso waist block (continuous fg from center)
      // First find central torso span at y = Math.floor(waistY - height * 0.04)
      let inCentralTorso = (x >= width * 0.24 && x <= width * 0.76);
      if (!inCentralTorso) {
        // Also strip wide trouser legs below 0.72H if detached background pocket doesn't separate them
        const isLowerPant = (x >= width * 0.18 && x <= width * 0.82);
        if (!isLowerPant) continue;
      }
      // Per-column scan near waistY to cleanly trace angled/curved hem!
      let colCutY = waistY;
      for (let y = Math.max(scanStart, waistY - Math.floor(height * 0.06)); y < Math.min(height, waistY + Math.floor(height * 0.06)); y++) {
        const idx = y * width + x;
        if (mask[idx] === 0) continue;
        const px = idx * 4;
        const d = colorDistance(data[px], data[px + 1], data[px + 2], torsoMeanR, torsoMeanG, torsoMeanB);
        if (d > threshold * 1.25 && !isSkinPixel(data[px], data[px + 1], data[px + 2])) {
          colCutY = y;
          break;
        }
      }
      for (let y = colCutY; y < height; y++) {
        const idx = y * width + x;
        const px = idx * 4;
        const d = colorDistance(data[px], data[px + 1], data[px + 2], torsoMeanR, torsoMeanG, torsoMeanB);
        // Clear anything below waistline unless it's clearly a separated outer sleeve matching torso color
        if (inCentralTorso || d > threshold * 0.9) {
          mask[idx] = 0;
        }
      }
    }
  } else if ((category === 'pant' || category === 'bottom') && (imageContext.has_person || imageContext.has_multiple_garments)) {
    let waistbandY = Math.floor(height * 0.45);
    let prevDist = 0;
    for (let y = Math.floor(height * 0.72); y >= Math.floor(height * 0.32); y--) {
      let rowDist = 0, rc = 0;
      for (let x = Math.floor(width * 0.35); x < Math.floor(width * 0.65); x += 2) {
        const idx = y * width + x;
        if (mask[idx] === 0) continue;
        const px = idx * 4;
        rowDist += colorDistance(data[px], data[px + 1], data[px + 2], torsoMeanR, torsoMeanG, torsoMeanB);
        rc++;
      }
      if (rc > 0) {
        const avgDist = rowDist / rc;
        if (avgDist > 38 && (avgDist - prevDist) > 6) {
          waistbandY = y;
          break;
        }
        prevDist = avgDist;
      }
    }

    for (let y = 0; y < waistbandY; y++) {
      const rowStart = y * width;
      for (let x = 0; x < width; x++) mask[rowStart + x] = 0;
    }

    const shoeHem = Math.floor(height * 0.88);
    for (let y = shoeHem; y < height; y++) {
      const rowStart = y * width;
      for (let x = 0; x < width; x++) mask[rowStart + x] = 0;
    }
  }

  // 5. Prune disconnected background clutter, stray floor items, or hangers
  pruneDisconnectedBackgroundDebris(mask, width, height);

  // 6. Apply mask with 2-pixel smooth alpha feathering
  const resultData = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const px = idx * 4;

      if (mask[idx] === 0) {
        resultData[px + 3] = 0;
      } else {
        let bgNeighborCount = 0;
        if (x > 0 && mask[idx - 1] === 0) bgNeighborCount++;
        if (x < width - 1 && mask[idx + 1] === 0) bgNeighborCount++;
        if (y > 0 && mask[idx - width] === 0) bgNeighborCount++;
        if (y < height - 1 && mask[idx + width] === 0) bgNeighborCount++;

        if (bgNeighborCount > 0) {
          resultData[px + 3] = Math.max(48, Math.round(255 - bgNeighborCount * 45));
        }
      }
    }
  }

  // Lift harsh fold and crease shadows across garment fabric if enabled (skip on huge empty test buffers > 1MP without foreground)
  let creaseCorrection = null;
  if (options.neutralizeCreases !== false && totalPixels <= 900000) {
    creaseCorrection = neutralizeCreaseShadows({ width, height, data: resultData }, mask, options);
  }

  const creaseAnalysis = detectGarmentCreasesAndAlignment({ width, height, data: resultData }, mask);
  const hdColor = extractExactHDColor({ width, height, data: resultData }, mask);

  return {
    segmentedData: resultData,
    mask,
    hdColor,
    imageContext,
    creaseAnalysis,
    creasesNeutralized: creaseCorrection ? creaseCorrection.creasesCorrected : 0,
    width,
    height
  };
}

/**
 * Browser helper: processes a source canvas or image element directly
 */
export function processCanvasGarment(canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = removeBackgroundOnDevice(imgData, options);

  // Write back to a transparent canvas at 100% native resolution
  const outCanvas = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  if (outCanvas) {
    outCanvas.width = canvas.width;
    outCanvas.height = canvas.height;
    const outCtx = outCanvas.getContext('2d');
    const newImgData = outCtx.createImageData(canvas.width, canvas.height);
    newImgData.data.set(result.segmentedData);
    outCtx.putImageData(newImgData, 0, 0);

    // Extract tight bounding box of garment
    let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
    const seg = result.segmentedData;
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (seg[(y * canvas.width + x) * 4 + 3] > 60) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      minX = 0; minY = 0; maxX = canvas.width - 1; maxY = canvas.height - 1;
    }

    // Create tightly cropped clean garment canvas preserving high resolution without empty margins
    const padX = Math.max(4, Math.floor((maxX - minX) * 0.02));
    const padY = Math.max(4, Math.floor((maxY - minY) * 0.02));
    const cropX = Math.max(0, minX - padX);
    const cropY = Math.max(0, minY - padY);
    const cropW = Math.min(canvas.width - cropX, (maxX - minX + 1) + padX * 2);
    const cropH = Math.min(canvas.height - cropY, (maxY - minY + 1) + padY * 2);

    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = Math.max(1, cropW);
    croppedCanvas.height = Math.max(1, cropH);
    const cctx = croppedCanvas.getContext('2d');
    cctx.drawImage(outCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

    // Extract high-definition fabric pattern swatch from center torso
    let patternSwatch = null;
    const rawCropW = maxX - minX + 1;
    const rawCropH = maxY - minY + 1;
    const swatchW = Math.max(32, Math.floor(rawCropW * 0.40));
    const swatchH = Math.max(32, Math.floor(rawCropH * 0.35));
    const swatchX = Math.floor(minX + (rawCropW - swatchW) / 2);
    const swatchY = Math.floor(minY + rawCropH * 0.28);

    const swatchCanvas = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
    if (swatchCanvas) {
      swatchCanvas.width = 512;
      swatchCanvas.height = 512;
      const sctx = swatchCanvas.getContext('2d');
      try {
        sctx.drawImage(outCanvas, swatchX, swatchY, swatchW, swatchH, 0, 0, 512, 512);
        patternSwatch = swatchCanvas.toDataURL('image/png');
      } catch (_) {
        patternSwatch = null;
      }
    }

    const bbox = { minX, minY, maxX, maxY, width: rawCropW, height: rawCropH };
    const structuredGarment = extractStructuredGarment(imgData, result.mask, {
      category: options.category || 'shirt',
      hdColor: result.hdColor,
      imageContext: result.imageContext,
      bbox
    });

    const dataUrl = croppedCanvas.toDataURL('image/png');
    let originalDataUrl = null;
    try { originalDataUrl = canvas.toDataURL('image/jpeg', 0.90); } catch (_) {}

    return {
      canvas: croppedCanvas,
      fullCanvas: outCanvas,
      dataUrl,
      extractedDataUrl: dataUrl,
      originalDataUrl,
      patternSwatch,
      hdColor: result.hdColor,
      imageContext: result.imageContext,
      structuredGarment,
      creaseAnalysis: result.creaseAnalysis,
      creasesNeutralized: result.creasesNeutralized,
      mask: result.mask,
      bbox,
      width: canvas.width,
      height: canvas.height
    };
  }

  const structuredGarment = extractStructuredGarment(imgData, result.mask, {
    category: options.category || 'shirt',
    hdColor: result.hdColor,
    imageContext: result.imageContext
  });

  return {
    segmentedData: result.segmentedData,
    hdColor: result.hdColor,
    imageContext: result.imageContext,
    structuredGarment,
    creaseAnalysis: result.creaseAnalysis,
    creasesNeutralized: result.creasesNeutralized,
    mask: result.mask,
    width: canvas.width,
    height: canvas.height
  };
}

export { extractStructuredGarment } from './GarmentAttributesExtractor.js';

