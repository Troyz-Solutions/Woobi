/**
 * Woobi - Core Capture Module
 * GarmentAttributesExtractor.js
 * 
 * Deep Visual Attribute Extraction & Structured Schema Generator.
 * Implements Section 1 of the Woobi Development Execution Plan:
 * - Subcategory classification
 * - 2D Directional Gradient Pattern Analysis (horizontal/vertical stripes, plaid, solid, graphic)
 * - Structural analysis (sleeve length, collar structure, fit silhouette, neckline)
 * - Color extraction (primary, secondary, accent)
 * - Structured JSON Schema conforming to downstream Try-On & Recommendation engines.
 */

import { colorDistance, getLuminance, rgbToHex, toHexInt } from './ClothingSegmentation.js';

export const FASHION_CATEGORIES = {
  TOPS: 'tops',
  BOTTOMS: 'bottoms',
  ONE_PIECE: 'one_piece',
  SHOES: 'shoes',
  ACCESSORIES: 'accessories'
};

export const FASHION_SUBCATEGORIES = {
  // Tops
  SHIRT: 'button_down_shirt',
  T_SHIRT: 't_shirt',
  POLO: 'polo_shirt',
  HOODIE: 'hoodie',
  SWEATER: 'sweater',
  JACKET: 'jacket',
  BLAZER: 'blazer',
  TANK_TOP: 'tank_top',
  KURTA: 'kurta',

  // Bottoms
  JEANS: 'jeans',
  TROUSERS: 'trousers',
  CHINOS: 'chinos',
  CARGO_PANTS: 'cargo_pants',
  SHORTS: 'shorts',
  SKIRT: 'skirt',
  PLEATED_SKIRT: 'pleated_skirt',

  // One Piece
  DRESS: 'dress',
  CASUAL_DRESS: 'casual_dress',
  EVENING_DRESS: 'evening_dress',

  // Footwear
  SNEAKERS: 'sneakers',
  BOOTS: 'boots',
  LOAFERS: 'loafers',
  DRESS_SHOES: 'dress_shoes',
  SANDALS: 'sandals'
};

export const PATTERN_TYPES = {
  SOLID: 'solid',
  HORIZONTAL_STRIPES: 'horizontal_stripes',
  VERTICAL_STRIPES: 'vertical_stripes',
  PLAID: 'plaid',
  GRAPHIC_PRINT: 'graphic_print',
  FLORAL: 'floral',
  POLKA_DOT: 'polka_dot'
};

export const SLEEVE_TYPES = {
  SLEEVELESS: 'sleeveless',
  SHORT_SLEEVE: 'short_sleeve',
  THREE_QUARTER: 'three_quarter',
  LONG_SLEEVE: 'long_sleeve'
};

export const COLLAR_TYPES = {
  BUTTON_DOWN: 'button_down',
  SPREAD_COLLAR: 'spread_collar',
  CREW_NECK: 'crew_neck',
  V_NECK: 'v_neck',
  POLO_COLLAR: 'polo_collar',
  HOODIE: 'hoodie',
  TURTLENECK: 'turtleneck'
};

export const FIT_SILHOUETTES = {
  SLIM: 'slim',
  REGULAR: 'regular',
  RELAXED: 'relaxed',
  OVERSIZED: 'oversized',
  CROPPED: 'cropped',
  TAILORED: 'tailored'
};

export const MATERIAL_TYPES = {
  COTTON: 'cotton',
  LINEN: 'linen',
  DENIM: 'denim',
  KNIT: 'knit',
  FLEECE: 'fleece',
  WOOL: 'wool',
  POLYESTER: 'polyester',
  SATIN: 'satin',
  LEATHER: 'leather'
};

/**
 * Computes image-derived garment landmarks, width curves, neckline profile,
 * sleeve geometry, and hemline shape directly from the extracted mask.
 */
export function extractGarmentLandmarks(mask, width, height, bbox) {
  const minX = Math.max(0, bbox?.minX ?? 0);
  const maxX = Math.min(width - 1, bbox?.maxX ?? width - 1);
  const minY = Math.max(0, bbox?.minY ?? 0);
  const maxY = Math.min(height - 1, bbox?.maxY ?? height - 1);
  const gHeight = Math.max(1, maxY - minY + 1);
  const gWidth = Math.max(1, maxX - minX + 1);

  const rowWidths = [];
  const rowBounds = [];
  const stepY = Math.max(1, Math.floor(gHeight / 40));

  for (let y = minY; y <= maxY; y += stepY) {
    let rMin = maxX, rMax = minX, rCount = 0;
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * width + x] > 127) {
        if (x < rMin) rMin = x;
        if (x > rMax) rMax = x;
        rCount++;
      }
    }
    const span = rCount > 0 ? (rMax - rMin + 1) : 0;
    rowWidths.push({ y, normY: (y - minY) / gHeight, left: rMin, right: rMax, span, fgCount: rCount });
    rowBounds.push(span / gWidth);
  }

  function widthAt(normY) {
    let best = rowWidths[0] || { span: gWidth, fgCount: gWidth, left: minX, right: maxX };
    let bestDist = 999;
    for (const r of rowWidths) {
      const d = Math.abs(r.normY - normY);
      if (d < bestDist) { bestDist = d; best = r; }
    }
    return best;
  }

  const shoulderRow = widthAt(0.20);
  const chestRow = widthAt(0.36);
  const waistRow = widthAt(0.65);
  const hemRow = widthAt(0.92);

  // Detect torso core width (narrowest horizontal continuous body width near lower chest/waist, ignoring detached sleeves)
  let torsoHalfWidth = Math.min(gWidth * 0.42, waistRow.fgCount * 0.52);
  if (torsoHalfWidth < gWidth * 0.18) torsoHalfWidth = gWidth * 0.30;
  const centerX = minX + gWidth * 0.5;

  // Inspect upper neckline opening & hood contour along center column
  let topCenterY = maxY;
  const neckColStart = Math.floor(minX + gWidth * 0.44);
  const neckColEnd = Math.floor(minX + gWidth * 0.56);
  let topLeftShoulderY = maxY;
  const leftShoulderX1 = Math.floor(minX + gWidth * 0.28);
  const leftShoulderX2 = Math.floor(minX + gWidth * 0.38);

  for (let y = minY; y <= Math.min(maxY, minY + Math.floor(gHeight * 0.38)); y++) {
    for (let x = neckColStart; x <= neckColEnd; x++) {
      if (mask[y * width + x] > 127) {
        if (y < topCenterY) topCenterY = y;
      }
    }
    for (let x = leftShoulderX1; x <= leftShoulderX2; x++) {
      if (mask[y * width + x] > 127) {
        if (y < topLeftShoulderY) topLeftShoulderY = y;
      }
    }
  }

  const neckDepthRatio = Math.max(0, (topCenterY - topLeftShoulderY) / gHeight);
  // Check top apex for raised hood silhouette (center top is higher than mid-shoulders)
  const hasRaisedHood = (topCenterY < topLeftShoulderY - gHeight * 0.025) && (widthAt(0.08).fgCount > gWidth * 0.22);

  // Measure neck width near y = topLeftShoulderY + 0.05*gHeight
  const neckScanY = Math.min(maxY, Math.floor(minY + gHeight * 0.10));
  let neckGapWidth = 0;
  for (let x = Math.floor(minX + gWidth * 0.34); x <= Math.floor(minX + gWidth * 0.66); x++) {
    if (mask[neckScanY * width + x] === 0) neckGapWidth++;
  }
  const neckWidthRatio = neckGapWidth / gWidth;

  // Measure sleeve span outside central torso column
  const armScanStartY = Math.floor(minY + gHeight * 0.22);
  let maxArmSpanY = armScanStartY;
  let maxArmExtent = 0;
  let outerElbowCount = 0;
  let outerWristCount = 0;
  const torsoColThresh = Math.min(gWidth * 0.38, Math.max(torsoHalfWidth * 1.05, gWidth * 0.29));

  for (let y = armScanStartY; y <= maxY; y++) {
    const ny = (y - minY) / gHeight;
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * width + x] > 127) {
        const dist = Math.abs(x - centerX);
        if (dist > torsoColThresh + Math.max(2, gWidth * 0.015)) {
          if (y > maxArmSpanY) maxArmSpanY = y;
          if (dist > maxArmExtent) maxArmExtent = dist;
          if (ny >= 0.42 && ny <= 0.60) outerElbowCount++;
          if (ny >= 0.66) outerWristCount++;
        }
      }
    }
  }

  const sleeveLengthRatio = maxArmExtent > gWidth * 0.04
    ? Math.min(1.0, Math.max(0, (maxArmSpanY - minY) / gHeight))
    : 0;
  const aspectRatio = gWidth / gHeight;

  // Detect curved shirttail vs straight hem
  const hemCenterY = (() => {
    for (let y = maxY; y >= minY + gHeight * 0.65; y--) {
      if (mask[y * width + Math.floor(centerX)] > 127) return y;
    }
    return maxY;
  })();
  let hemSideY = minY;
  for (let y = maxY; y >= minY + gHeight * 0.65; y--) {
    if (mask[y * width + Math.floor(minX + gWidth * 0.30)] > 127 || mask[y * width + Math.floor(minX + gWidth * 0.70)] > 127) {
      hemSideY = y;
      break;
    }
  }
  const hemCurveDelta = (hemCenterY - hemSideY) / gHeight;
  const hemShape = hemCurveDelta > 0.04 ? 'curved_shirttail' : (hemRow.fgCount > chestRow.fgCount * 1.15 ? 'flared' : 'straight');

  return {
    aspectRatio: Number(aspectRatio.toFixed(3)),
    shoulderWidthRatio: Number((shoulderRow.span / gWidth).toFixed(3)),
    chestWidthRatio: Number((chestRow.fgCount / gWidth).toFixed(3)),
    waistWidthRatio: Number((waistRow.fgCount / gWidth).toFixed(3)),
    hemWidthRatio: Number((hemRow.fgCount / gWidth).toFixed(3)),
    torsoHalfWidthNorm: Number((torsoColThresh / gWidth).toFixed(3)),
    neckDepthRatio: Number(neckDepthRatio.toFixed(3)),
    neckWidthRatio: Number(neckWidthRatio.toFixed(3)),
    hasRaisedHood,
    sleeveLengthRatio: Number(sleeveLengthRatio.toFixed(3)),
    outerElbowCount,
    outerWristCount,
    hemShape,
    torsoWidthEstimateRatio: Number(((torsoColThresh * 2) / gWidth).toFixed(3))
  };
}

/**
 * Analyzes local graphic/print bounding boxes, central button plackets/zippers,
 * and micro-fabric material properties (roughness, weave, sheen).
 */
export function analyzeVisualDetailsAndMaterial(imageData, mask, bbox, pattern = PATTERN_TYPES.SOLID) {
  const { width, height, data } = imageData;
  const minX = Math.max(0, bbox?.minX ?? 0);
  const maxX = Math.min(width - 1, bbox?.maxX ?? width - 1);
  const minY = Math.max(0, bbox?.minY ?? 0);
  const maxY = Math.min(height - 1, bbox?.maxY ?? height - 1);
  const gW = Math.max(1, maxX - minX + 1);
  const gH = Math.max(1, maxY - minY + 1);

  // Measure high-frequency texture variance & central placket vertical energy
  let centerEdgeEnergy = 0, centerSamples = 0;
  let upperCenterEdge = 0, lowerCenterEdge = 0;
  let upperCount = 0, lowerCount = 0;
  let microVar = 0, specCount = 0, fgTotal = 0;

  // Also compute color dispersion in chest region (for front graphic/logo detection)
  let chestMeanR = 0, chestMeanG = 0, chestMeanB = 0, chestN = 0;
  for (let y = Math.floor(minY + gH * 0.20); y < Math.floor(minY + gH * 0.72); y += 2) {
    for (let x = Math.floor(minX + gW * 0.25); x < Math.floor(minX + gW * 0.75); x += 2) {
      const idx = y * width + x;
      if (mask && mask[idx] < 128) continue;
      const px = idx * 4;
      chestMeanR += data[px]; chestMeanG += data[px + 1]; chestMeanB += data[px + 2];
      chestN++;
    }
  }
  if (chestN > 0) {
    chestMeanR /= chestN; chestMeanG /= chestN; chestMeanB /= chestN;
  }

  let graphicMinX = maxX, graphicMaxX = minX, graphicMinY = maxY, graphicMaxY = minY, graphicHits = 0;

  for (let y = Math.floor(minY + gH * 0.14); y < Math.floor(minY + gH * 0.86); y += 2) {
    for (let x = Math.floor(minX + gW * 0.22); x < Math.floor(minX + gW * 0.78); x += 2) {
      const idx = y * width + x;
      if (mask && mask[idx] < 128) continue;
      const px = idx * 4;
      const r = data[px], g = data[px + 1], b = data[px + 2];
      const lum = getLuminance(r, g, b);
      fgTotal++;
      if (lum > 82) specCount++;

      if (x + 2 < width && y + 2 < height) {
        const rPx = (y * width + x + 2) * 4;
        const dPx = ((y + 2) * width + x) * 4;
        const lumR = getLuminance(data[rPx], data[rPx + 1], data[rPx + 2]);
        const lumD = getLuminance(data[dPx], data[dPx + 1], data[dPx + 2]);
        const gx = Math.abs(lum - lumR);
        const gy = Math.abs(lum - lumD);
        microVar += (gx + gy) * 0.5;

        // Check central placket/zipper strip (x in 0.47..0.53)
        const nx = (x - minX) / gW;
        const ny = (y - minY) / gH;
        if (nx >= 0.47 && nx <= 0.53) {
          centerEdgeEnergy += gx;
          centerSamples++;
          if (ny < 0.48) { upperCenterEdge += gx; upperCount++; }
          else { lowerCenterEdge += gx; lowerCount++; }
        }
      }

      // Check local color deviation in chest graphic zone (0.20H..0.68H, 0.28W..0.72W)
      const nx = (x - minX) / gW;
      const ny = (y - minY) / gH;
      if (chestN > 10 && ny >= 0.20 && ny <= 0.68 && nx >= 0.28 && nx <= 0.72) {
        const dist = colorDistance(r, g, b, chestMeanR, chestMeanG, chestMeanB);
        if (dist > 45) {
          graphicHits++;
          if (x < graphicMinX) graphicMinX = x;
          if (x > graphicMaxX) graphicMaxX = x;
          if (y < graphicMinY) graphicMinY = y;
          if (y > graphicMaxY) graphicMaxY = y;
        }
      }
    }
  }

  const avgMicro = fgTotal > 0 ? microVar / fgTotal : 5;
  const specRatio = fgTotal > 0 ? specCount / fgTotal : 0;
  const avgCenterEdge = centerSamples > 0 ? centerEdgeEnergy / centerSamples : 0;
  const avgUpperEdge = upperCount > 0 ? upperCenterEdge / upperCount : 0;
  const avgLowerEdge = lowerCount > 0 ? lowerCenterEdge / lowerCount : 0;

  const hasFullPlacketOrZip = avgCenterEdge > 5.0 && avgLowerEdge > 3.8;
  const hasPartialPoloPlacket = avgUpperEdge > 3.5 && avgLowerEdge < 3.2;

  // Detect localized chest graphic print vs full-shirt repeating pattern
  const graphicCoverage = chestN > 0 ? graphicHits / chestN : 0;
  const hasLocalizedGraphic = (
    pattern === PATTERN_TYPES.SOLID || pattern === PATTERN_TYPES.GRAPHIC_PRINT
  ) && graphicCoverage > 0.015 && graphicCoverage < 0.48 && graphicMaxX > graphicMinX;

  const graphicBounds = hasLocalizedGraphic ? {
    x: Number(((graphicMinX - minX) / gW).toFixed(3)),
    y: Number(((graphicMinY - minY) / gH).toFixed(3)),
    width: Number(((graphicMaxX - graphicMinX) / gW).toFixed(3)),
    height: Number(((graphicMaxY - graphicMinY) / gH).toFixed(3))
  } : null;

  // Material classification from surface micro-variance & specular cues
  let material = MATERIAL_TYPES.COTTON;
  let roughness = 0.68;
  let metalness = 0.02;
  let bumpScale = 0.0028;

  if (specRatio > 0.14 && avgMicro < 4.5) {
    material = MATERIAL_TYPES.SATIN;
    roughness = 0.34;
    metalness = 0.08;
    bumpScale = 0.0012;
  } else if (specRatio > 0.08 && avgMicro >= 4.5 && avgMicro < 9) {
    material = MATERIAL_TYPES.POLYESTER;
    roughness = 0.52;
    metalness = 0.04;
    bumpScale = 0.0020;
  } else if (avgMicro > 11.5) {
    material = MATERIAL_TYPES.KNIT;
    roughness = 0.82;
    metalness = 0.01;
    bumpScale = 0.0042;
  } else if (avgMicro > 7.5) {
    material = MATERIAL_TYPES.LINEN;
    roughness = 0.78;
    metalness = 0.01;
    bumpScale = 0.0036;
  }

  // Deep indigo/slate textured woven check -> Denim
  if (chestN > 0 && chestMeanB > chestMeanR * 1.15 && chestMeanB < 130 && avgMicro > 6.0) {
    material = MATERIAL_TYPES.DENIM;
    roughness = 0.76;
    bumpScale = 0.0040;
  }

  return {
    hasFullPlacketOrZip,
    hasPartialPoloPlacket,
    hasLocalizedGraphic,
    graphicBounds,
    material_appearance: material,
    pbrHints: { roughness, metalness, bumpScale }
  };
}

/**
 * Classifies garment fabric pattern using directional gradient variance & spatial autocorrelation.
 */
export function analyzeGarmentPattern(imageData, mask, bbox) {
  const { width, height, data } = imageData;
  const minX = Math.max(0, bbox?.minX || 0);
  const maxX = Math.min(width - 1, bbox?.maxX || width - 1);
  const minY = Math.max(0, bbox?.minY || 0);
  const maxY = Math.min(height - 1, bbox?.maxY || height - 1);

  // Focus analysis on the core body of the garment (avoid outer silhouette fringes)
  const coreX1 = Math.floor(minX + (maxX - minX) * 0.25);
  const coreX2 = Math.floor(minX + (maxX - minX) * 0.75);
  const coreY1 = Math.floor(minY + (maxY - minY) * 0.25);
  const coreY2 = Math.floor(minY + (maxY - minY) * 0.75);

  let gradXSum = 0;
  let gradYSum = 0;
  let sampleCount = 0;
  const rowLumProfiles = [];
  const colSums = new Float64Array(Math.max(1, coreX2 - coreX1));
  const colCounts = new Int32Array(Math.max(1, coreX2 - coreX1));

  for (let y = coreY1; y < coreY2; y += 2) {
    let rowLum = 0;
    let rowCount = 0;
    for (let x = coreX1; x < coreX2; x += 2) {
      const idx = y * width + x;
      if (mask && mask[idx] < 128) continue;

      const pIdx = idx * 4;
      const lum = getLuminance(data[pIdx], data[pIdx + 1], data[pIdx + 2]);
      rowLum += lum;
      rowCount++;
      colSums[x - coreX1] += lum;
      colCounts[x - coreX1]++;

      if (x < coreX2 - 2 && y < coreY2 - 2) {
        const rightIdx = (y * width + (x + 2)) * 4;
        const downIdx = ((y + 2) * width + x) * 4;
        const lumR = getLuminance(data[rightIdx], data[rightIdx + 1], data[rightIdx + 2]);
        const lumD = getLuminance(data[downIdx], data[downIdx + 1], data[downIdx + 2]);

        gradXSum += Math.abs(lum - lumR);
        gradYSum += Math.abs(lum - lumD);
        sampleCount++;
      }
    }
    if (rowCount > 0) {
      rowLumProfiles.push(rowLum / rowCount);
    }
  }

  if (sampleCount === 0) return PATTERN_TYPES.SOLID;

  const colLumProfiles = [];
  for (let i = 0; i < colSums.length; i += 2) {
    if (colCounts[i] > 0) colLumProfiles.push(colSums[i] / colCounts[i]);
  }

  const stdAndCrossings = (arr) => {
    if (arr.length < 3) return { std: 0, crossings: 0 };
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const v = arr.reduce((s, val) => s + (val - mean) * (val - mean), 0) / arr.length;
    let crossings = 0;
    let prevSign = arr[0] >= mean ? 1 : -1;
    for (let i = 1; i < arr.length; i++) {
      if (Math.abs(arr[i] - mean) < 2.2) continue;
      const curSign = arr[i] >= mean ? 1 : -1;
      if (curSign !== prevSign) {
        crossings++;
        prevSign = curSign;
      }
    }
    return { std: Math.sqrt(v), crossings };
  };

  const rowMetrics = stdAndCrossings(rowLumProfiles);
  const colMetrics = stdAndCrossings(colLumProfiles);
  const rowStd = rowMetrics.std;
  const colStd = colMetrics.std;

  const avgGradX = gradXSum / sampleCount;
  const avgGradY = gradYSum / sampleCount;
  const ratio = (avgGradY + 0.001) / (avgGradX + 0.001);

  // 1. Wide or crisp plaid / checkered (periodic repeating crossings in BOTH horizontal & vertical axes)
  if ((rowStd > 6.5 && colStd > 6.5 && rowMetrics.crossings >= 3 && colMetrics.crossings >= 3) || (avgGradX > 18 && avgGradY > 18)) {
    return PATTERN_TYPES.PLAID;
  }
  // 2. Horizontal stripes (periodic row variation or strong vertical gradient)
  if ((ratio > 1.35 && avgGradY > 12) || (rowStd > 5.5 && rowStd > colStd * 1.60 && rowMetrics.crossings >= 3)) {
    return PATTERN_TYPES.HORIZONTAL_STRIPES;
  }
  // 3. Vertical stripes (periodic column variation or strong horizontal gradient)
  if ((ratio < 0.74 && avgGradX > 12) || (colStd > 5.5 && colStd > rowStd * 1.60 && colMetrics.crossings >= 3)) {
    return PATTERN_TYPES.VERTICAL_STRIPES;
  }
  // 4. Low variation across garment = solid
  if (avgGradX < 9 && avgGradY < 9) {
    return PATTERN_TYPES.SOLID;
  }

  return PATTERN_TYPES.SOLID;
}

/**
 * Analyzes garment silhouette, sleeve length, collar, structural fit, and landmarks.
 */
export function analyzeGarmentStructure(mask, width, height, bbox, category = 'tops', details = null) {
  const minX = Math.max(0, bbox?.minX || 0);
  const maxX = Math.min(width - 1, bbox?.maxX || width - 1);
  const minY = Math.max(0, bbox?.minY || 0);
  const maxY = Math.min(height - 1, bbox?.maxY || height - 1);
  const gHeight = Math.max(1, maxY - minY);
  const gWidth = Math.max(1, maxX - minX);

  const landmarks = extractGarmentLandmarks(mask, width, height, { minX, maxX, minY, maxY });

  if (category === 'bottoms' || category === 'pant' || category === 'bottom') {
    const midY = Math.floor(minY + gHeight * 0.60);
    const lowY = Math.floor(minY + gHeight * 0.88);

    let midWidth = 0;
    let lowWidth = 0;
    for (let x = minX; x <= maxX; x++) {
      if (mask[midY * width + x] > 0) midWidth++;
      if (mask[lowY * width + x] > 0) lowWidth++;
    }

    const legCheckY = Math.floor(minY + gHeight * 0.75);
    const legCenterX = Math.floor(minX + gWidth * 0.50);
    const legGapHalf = Math.floor(gWidth * 0.08);
    let gapPixels = 0;
    for (let x = legCenterX - legGapHalf; x <= legCenterX + legGapHalf; x++) {
      if (mask[legCheckY * width + x] === 0) gapPixels++;
    }
    const lowCenterHasGap = (gapPixels > legGapHalf * 1.2);
    const isSkirt = (!lowCenterHasGap && lowWidth > midWidth * 1.15) || (lowWidth > gWidth * 0.75 && !lowCenterHasGap);
    const isShorts = !isSkirt && lowCenterHasGap && (gWidth / gHeight) > 0.78;

    return {
      subcategory: isSkirt
        ? FASHION_SUBCATEGORIES.PLEATED_SKIRT
        : (isShorts ? FASHION_SUBCATEGORIES.SHORTS : FASHION_SUBCATEGORIES.TROUSERS),
      silhouette: isSkirt ? 'skirt' : (lowCenterHasGap ? 'trousers' : 'relaxed'),
      fit: landmarks.hemWidthRatio > 0.72 ? FIT_SILHOUETTES.RELAXED : FIT_SILHOUETTES.REGULAR,
      length: isShorts ? 'cropped' : 'regular',
      landmarks
    };
  }

  // Tops structural analysis:
  const elbowY = Math.floor(minY + gHeight * 0.50);
  const wristY = Math.floor(minY + gHeight * 0.75);
  const centerX = minX + gWidth * 0.5;
  const torsoHalfWidth = Math.min(
    gWidth * 0.38,
    Math.max(
      Math.min(gWidth * 0.38, gHeight * 0.26),
      (landmarks.waistWidthRatio || 0) * gWidth * 0.55
    )
  );

  let hasOuterWristPixels = false;
  let hasOuterElbowPixels = false;

  for (let x = minX; x <= maxX; x++) {
    const distFromCenter = Math.abs(x - centerX);
    if (distFromCenter > torsoHalfWidth + Math.max(2, gWidth * 0.015)) {
      if (mask[wristY * width + x] > 0) hasOuterWristPixels = true;
      if (mask[elbowY * width + x] > 0) hasOuterElbowPixels = true;
    }
  }

  let sleeveType = SLEEVE_TYPES.LONG_SLEEVE;
  if ((hasOuterWristPixels || (landmarks.outerWristCount > 80 && landmarks.sleeveLengthRatio > 0.72)) && ((gWidth / gHeight) > 0.52 || landmarks.outerWristCount > 120)) {
    sleeveType = SLEEVE_TYPES.LONG_SLEEVE;
  } else if ((hasOuterElbowPixels || landmarks.outerElbowCount > 15 || landmarks.sleeveLengthRatio > 0.28) && (gWidth / gHeight) > 0.48) {
    sleeveType = SLEEVE_TYPES.SHORT_SLEEVE;
  } else {
    sleeveType = SLEEVE_TYPES.SLEEVELESS;
  }

  // Fit & Length classification from TORSO width vs torso height (not sleeve-tip-to-sleeve-tip!)
  const estTorsoW = Math.max(gWidth * 0.35, (landmarks.torsoWidthEstimateRatio || 0.65) * gWidth);
  const torsoAspect = estTorsoW / (gHeight + 0.001);
  let fit = FIT_SILHOUETTES.REGULAR;
  if (torsoAspect > 0.64 || (landmarks.waistWidthRatio > landmarks.chestWidthRatio * 0.94 && torsoAspect > 0.58)) {
    fit = FIT_SILHOUETTES.OVERSIZED;
  } else if (torsoAspect < 0.44 || (torsoAspect < 0.54 && landmarks.waistWidthRatio < landmarks.chestWidthRatio * 0.72)) {
    fit = FIT_SILHOUETTES.SLIM;
  }

  const lengthRatio = gHeight / estTorsoW;
  const length = lengthRatio < 1.05 ? 'cropped' : (lengthRatio > 1.72 ? 'long' : 'regular');

  // Collar & Subcategory classification using landmarks + visual details
  let collarType = COLLAR_TYPES.CREW_NECK;
  let subcategory = FASHION_SUBCATEGORIES.T_SHIRT;

  if (sleeveType === SLEEVE_TYPES.SLEEVELESS) {
    subcategory = FASHION_SUBCATEGORIES.TANK_TOP;
    collarType = landmarks.neckDepthRatio > 0.09 ? COLLAR_TYPES.V_NECK : COLLAR_TYPES.CREW_NECK;
  } else if (landmarks.hasRaisedHood) {
    subcategory = FASHION_SUBCATEGORIES.HOODIE;
    collarType = COLLAR_TYPES.HOODIE;
    if (fit === FIT_SILHOUETTES.REGULAR) fit = FIT_SILHOUETTES.RELAXED;
  } else if (details && details.hasFullPlacketOrZip && landmarks.neckDepthRatio > 0.07) {
    subcategory = (details.material_appearance === MATERIAL_TYPES.DENIM || details.material_appearance === MATERIAL_TYPES.LEATHER)
      ? FASHION_SUBCATEGORIES.JACKET
      : (sleeveType === SLEEVE_TYPES.LONG_SLEEVE ? FASHION_SUBCATEGORIES.SHIRT : FASHION_SUBCATEGORIES.POLO);
    collarType = COLLAR_TYPES.BUTTON_DOWN;
  } else if (details && details.hasPartialPoloPlacket) {
    subcategory = FASHION_SUBCATEGORIES.POLO;
    collarType = COLLAR_TYPES.POLO_COLLAR;
  } else if (sleeveType === SLEEVE_TYPES.LONG_SLEEVE) {
    subcategory = FASHION_SUBCATEGORIES.SHIRT;
    collarType = COLLAR_TYPES.BUTTON_DOWN;
  } else {
    subcategory = FASHION_SUBCATEGORIES.T_SHIRT;
    collarType = landmarks.neckDepthRatio > 0.11 ? COLLAR_TYPES.V_NECK : COLLAR_TYPES.CREW_NECK;
  }

  return {
    subcategory,
    sleeveType,
    collarType,
    fit,
    length,
    silhouette: fit === FIT_SILHOUETTES.OVERSIZED ? 'oversized' : landmarks.hemShape,
    landmarks
  };
}

/**
 * Extracts complete Structured Garment Output Schema for downstream reconstruction,
 * texture synthesis, fitting, and wardrobe recommendation engines.
 */
export function extractStructuredGarment(imageData, mask, options = {}) {
  const { width, height } = imageData;
  const category = (options.category || 'shirt').toLowerCase();
  const hdColor = options.hdColor || { hex: '#243242', intHex: 0x243242, palette: [] };
  const bbox = options.bbox || { minX: 0, maxX: width - 1, minY: 0, maxY: height - 1 };

  // 1. Analyze fabric pattern
  let pattern = analyzeGarmentPattern(imageData, mask, bbox);

  // 2. Analyze visual details (plackets, graphics/logos, fabric material)
  const visualDetailInfo = analyzeVisualDetailsAndMaterial(imageData, mask, bbox, pattern);
  if (visualDetailInfo.hasLocalizedGraphic && pattern === PATTERN_TYPES.SOLID) {
    pattern = PATTERN_TYPES.GRAPHIC_PRINT;
  }

  // 3. Analyze garment geometry, neckline, sleeves & landmarks
  const structure = analyzeGarmentStructure(mask, width, height, bbox, category, visualDetailInfo);

  // 4. Extract primary and secondary colors
  const primaryColorHex = hdColor.hex || '#243242';
  const secondaryColorHex = hdColor.secondary?.hex || (hdColor.palette && hdColor.palette[1]?.hex) || null;
  const primaryColors = [primaryColorHex];
  if (secondaryColorHex && secondaryColorHex !== primaryColorHex) {
    primaryColors.push(secondaryColorHex);
  }

  // 5. Style & aesthetic mapping
  const styleList = ['casual'];
  if (pattern === PATTERN_TYPES.HORIZONTAL_STRIPES || pattern === PATTERN_TYPES.VERTICAL_STRIPES || structure.subcategory === FASHION_SUBCATEGORIES.SHIRT) {
    styleList.push('smart_casual');
  }
  if (structure.fit === FIT_SILHOUETTES.OVERSIZED || structure.subcategory === FASHION_SUBCATEGORIES.HOODIE) {
    styleList.push('streetwear');
  }

  // 6. Visual details tags
  const visualDetails = [];
  if (structure.sleeveType === SLEEVE_TYPES.LONG_SLEEVE) visualDetails.push('cuffs');
  if (structure.collarType === COLLAR_TYPES.BUTTON_DOWN || structure.collarType === COLLAR_TYPES.POLO_COLLAR) {
    visualDetails.push('collar');
  }
  if (visualDetailInfo.hasFullPlacketOrZip || visualDetailInfo.hasPartialPoloPlacket) {
    visualDetails.push('buttons_placket');
  }
  if (visualDetailInfo.hasLocalizedGraphic) {
    visualDetails.push('graphic_print');
  }
  if (structure.subcategory === FASHION_SUBCATEGORIES.HOODIE) {
    visualDetails.push('hood');
  }

  const normCat = (category === 'pant' || category === 'bottom' || category === 'bottoms')
    ? 'bottoms'
    : (category === 'shoe' || category === 'shoes' ? 'shoes' : 'tops');

  return {
    category: normCat,
    subcategory: structure.subcategory,
    fit: structure.fit,
    length: structure.length || 'regular',
    silhouette: structure.silhouette || 'regular',
    sleeve_type: structure.sleeveType || null,
    collar_type: structure.collarType || null,
    primary_colors: primaryColors,
    pattern,
    material_appearance: normCat === 'bottoms' && visualDetailInfo.material_appearance === MATERIAL_TYPES.COTTON
      ? 'cotton_twill'
      : visualDetailInfo.material_appearance,
    pbrHints: visualDetailInfo.pbrHints,
    graphicBounds: visualDetailInfo.graphicBounds,
    hasFullPlacketOrZip: visualDetailInfo.hasFullPlacketOrZip,
    hasPartialPoloPlacket: visualDetailInfo.hasPartialPoloPlacket,
    landmarks: structure.landmarks,
    imageContext: options.imageContext || null,
    style: styleList,
    visual_details: visualDetails,
    confidence: 0.94,
    hdColor,
    isHumanVerified: false
  };
}
