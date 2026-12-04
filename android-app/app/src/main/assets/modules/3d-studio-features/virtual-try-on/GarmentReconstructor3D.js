/**
 * Woobi - 3D Studio Features
 * GarmentReconstructor3D.js
 *
 * Image-Driven 3D Garment Geometry Reconstruction & Mannequin Surface Adapter.
 * Implements Sections 4, 5, 7, 8, 9, 10, 11 of the Reconstruction Specification:
 * - Dynamically samples the live mannequin's exact 3D body & arm anatomy (female & male compatible)
 * - Fixes Wolf3D_Outfit_Bottom stray hand vertices on male GLB so trousers never tint hands
 * - Builds inner Skin Bridge (collarbone/neck + upper arms) for realistic body occlusion
 * - Reconstructs garment-specific 3D geometry (T-shirt, Formal Shirt, Polo, Oversized, Hoodie, Jacket)
 * - Generates clean, split-seam anatomical UVs matching the 1024x1024 4-quadrant Photo UV Atlas
 * - Remaps trouser & skirt UVs cleanly so xatlas triangle-soup never scrambles uploaded fabric prints
 */

export class GarmentReconstructor3D {
  constructor(THREE = (typeof window !== 'undefined' ? window.THREE : null)) {
    this.THREE = THREE;
  }

  /**
   * Resolves active Three.js instance.
   */
  _T(THREE) {
    return THREE || this.THREE || (typeof window !== 'undefined' ? window.THREE : null);
  }

  /**
   * Reads unique vertex coordinates belonging specifically to this mesh's primitives/index buffer
   * (critical because split submeshes in GLBs share a single vertex buffer via separate index accessors).
   */
  _readVertices(mesh) {
    if (!mesh || !mesh.geometry || !mesh.geometry.attributes?.position) return [];
    const pos = mesh.geometry.attributes.position;
    const idx = mesh.geometry.index;
    const verts = [];
    if (idx && idx.count > 0) {
      const seen = new Uint8Array(pos.count);
      for (let i = 0; i < idx.count; i++) {
        const vi = idx.getX(i);
        if (!seen[vi]) {
          seen[vi] = 1;
          verts.push([pos.getX(vi), pos.getY(vi), pos.getZ(vi)]);
        }
      }
      return verts;
    }
    for (let i = 0; i < pos.count; i++) {
      verts.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
    }
    return verts;
  }

  /**
   * Dynamically samples live 3D anatomy contours (torso polar radius grid + left/right arm centerlines)
   * directly from the active GLTF mannequin so garments conform with millimeter precision on BOTH
   * female and male mannequins regardless of scale.
   */
  sampleMannequinAnatomy(gltfModel) {
    if (!gltfModel) return null;
    if (gltfModel.userData && gltfModel.userData._anatomyProfile) {
      return gltfModel.userData._anatomyProfile;
    }

    let topMesh = null;
    let headMesh = null;
    let bottomMesh = null;

    gltfModel.traverse((c) => {
      if (!c.isMesh) return;
      const n = c.name || '';
      if (n.includes('Outfit_Top') || n === 'Wolf3D_Outfit_Top') topMesh = c;
      else if (n.includes('Head') || n === 'Wolf3D_Head') headMesh = c;
      else if (n.includes('Outfit_Bottom') || n === 'Wolf3D_Outfit_Bottom') bottomMesh = c;
    });

    if (!topMesh) return null;

    const topVerts = this._readVertices(topMesh);
    const headVerts = this._readVertices(headMesh);
    const bottomVerts = this._readVertices(bottomMesh);

    if (topVerts.length === 0) return null;

    let topYMin = Infinity, topYMax = -Infinity;
    for (const v of topVerts) {
      if (v[1] < topYMin) topYMin = v[1];
      if (v[1] > topYMax) topYMax = v[1];
    }
    const torsoH = Math.max(0.05, topYMax - topYMin);

    // Measure waist core width at lower 25% of torso (free of upper arms)
    const waistSampleY = topYMin + torsoH * 0.24;
    let waistHalfX = 0;
    let waistCenterZ = 0, waistZCount = 0;
    for (const v of topVerts) {
      if (Math.abs(v[1] - waistSampleY) < torsoH * 0.05) {
        if (Math.abs(v[0]) > waistHalfX) waistHalfX = Math.abs(v[0]);
        waistCenterZ += v[2];
        waistZCount++;
      }
    }
    if (waistHalfX < torsoH * 0.15) waistHalfX = torsoH * 0.28;
    waistCenterZ = waistZCount > 0 ? (waistCenterZ / waistZCount) : 0;

    // Armhole separation X limit stays tightly anchored to ribcage/torso core so upper arms don't create shoulder spikes
    const armSplitXAtY = (yNorm) => {
      if (yNorm < 0.40) return waistHalfX * 1.12;
      if (yNorm < 0.72) return waistHalfX * 1.18;
      if (yNorm < 0.88) return waistHalfX * 1.06;
      return waistHalfX * 0.75;
    };

    // Build 28 vertical slices x 56 angular bins polar contour map R_torso(y, theta)
    const numY = 28;
    const numTheta = 56;
    const torsoSlices = [];

    for (let iy = 0; iy < numY; iy++) {
      const yNorm = iy / (numY - 1);
      const yTarget = topYMin + yNorm * torsoH;
      const bandHalf = torsoH * 0.036;
      const splitX = armSplitXAtY(yNorm);

      const band = [];
      let sumX = 0, sumZ = 0;
      for (const v of topVerts) {
        if (Math.abs(v[1] - yTarget) <= bandHalf && Math.abs(v[0]) <= splitX) {
          band.push(v);
          sumX += v[0];
          sumZ += v[2];
        }
      }

      const cx = band.length > 0 ? sumX / band.length : 0;
      const cz = band.length > 0 ? sumZ / band.length : waistCenterZ;
      const radii = new Float32Array(numTheta).fill(waistHalfX * 0.45);

      if (band.length > 0) {
        const binVals = Array.from({ length: numTheta }, () => []);
        for (const v of band) {
          const dx = v[0] - cx;
          const dz = v[2] - cz;
          const r = Math.hypot(dx, dz);
          let ang = Math.atan2(dz, dx);
          if (ang < 0) ang += Math.PI * 2;
          const bin = Math.min(numTheta - 1, Math.floor((ang / (Math.PI * 2)) * numTheta));
          binVals[bin].push(r);
        }

        // Use 90th-percentile radius per angular bin to reject outlier shoulder/armpit spikes while enveloping chest smoothly
        const binMax = new Float32Array(numTheta).fill(0);
        for (let b = 0; b < numTheta; b++) {
          if (binVals[b].length > 0) {
            binVals[b].sort((a, b) => a - b);
            const pIdx = Math.min(binVals[b].length - 1, Math.floor(binVals[b].length * 0.90));
            binMax[b] = binVals[b][pIdx];
          }
        }

        // Fill empty angular bins smoothly by circular neighbor interpolation
        for (let b = 0; b < numTheta; b++) {
          if (binMax[b] > 0.001) {
            radii[b] = binMax[b];
          } else {
            let pv = 0, nv = 0;
            for (let step = 1; step < numTheta / 2; step++) {
              const pIdx = (b - step + numTheta) % numTheta;
              const nIdx = (b + step) % numTheta;
              if (!pv && binMax[pIdx] > 0.001) pv = binMax[pIdx];
              if (!nv && binMax[nIdx] > 0.001) nv = binMax[nIdx];
              if (pv && nv) break;
            }
            radii[b] = (pv && nv) ? (pv + nv) * 0.5 : (pv || nv || waistHalfX * 0.65);
          }
        }

        // Two passes of circular smoothing to eliminate jagged ledges
        for (let pass = 0; pass < 2; pass++) {
          const smoothed = new Float32Array(numTheta);
          for (let b = 0; b < numTheta; b++) {
            const b1 = (b - 1 + numTheta) % numTheta;
            const b2 = (b + 1) % numTheta;
            smoothed[b] = radii[b1] * 0.25 + radii[b] * 0.5 + radii[b2] * 0.25;
          }
          radii.set(smoothed);
        }
      }

      torsoSlices.push({ yNorm, y: yTarget, cx, cz, radii });
    }

    // Four passes of vertical Gaussian smoothing across slices for seamless collarbone/shoulder/rib drape
    for (let vPass = 0; vPass < 4; vPass++) {
      const nextRadii = torsoSlices.map((s) => new Float32Array(s.radii));
      for (let iy = 1; iy < numY - 1; iy++) {
        for (let b = 0; b < numTheta; b++) {
          nextRadii[iy][b] = torsoSlices[iy - 1].radii[b] * 0.25 + torsoSlices[iy].radii[b] * 0.5 + torsoSlices[iy + 1].radii[b] * 0.25;
        }
      }
      for (let iy = 1; iy < numY - 1; iy++) torsoSlices[iy].radii.set(nextRadii[iy]);
    }

    // Blend upper neck slices (yNorm >= 0.86) cleanly toward true head/neck center & radius
    // so built-in GLB jacket lapels/collars never deform neck/shoulder vertices
    const neckSampleVerts = (headVerts.length > 0 ? headVerts : topVerts).filter(
      (v) => Math.abs(v[0]) <= waistHalfX * 0.62 && v[1] >= topYMin + torsoH * 0.86 && v[1] <= topYMin + torsoH * 0.96
    );
    if (neckSampleVerts.length >= 6) {
      let ncx = 0, ncz = 0;
      for (const v of neckSampleVerts) { ncx += v[0]; ncz += v[2]; }
      ncx /= neckSampleVerts.length;
      ncz /= neckSampleVerts.length;
      const neckDists = neckSampleVerts.map((v) => Math.hypot(v[0] - ncx, v[2] - ncz)).sort((a, b) => a - b);
      const neckR = Math.max(torsoH * 0.11, Math.min(torsoH * 0.17, neckDists[Math.floor(neckDists.length * 0.75)] || torsoH * 0.135));
      for (const slice of torsoSlices) {
        if (slice.yNorm >= 0.86) {
          const w = Math.min(1, (slice.yNorm - 0.86) / 0.12);
          slice.cx = slice.cx * (1 - w * 0.65) + ncx * (w * 0.65);
          slice.cz = slice.cz * (1 - w * 0.65) + ncz * (w * 0.65);
          for (let b = 0; b < numTheta; b++) {
            slice.radii[b] = slice.radii[b] * (1 - w * 0.70) + neckR * (w * 0.70);
          }
        }
      }
    }

    const neckSlice = torsoSlices[torsoSlices.length - 1];
    const chestSlice = torsoSlices[Math.floor(numY * 0.68)];

    // Extract Left (+X) and Right (-X) Arm Centerlines from pure outer arm vertices (no ribcage contamination!)
    const buildArmSpline = (sign) => {
      const pureArmVerts = [];
      const minPureArmX = waistHalfX * 1.18;
      const innerGuardX = waistHalfX * 1.48;
      const shoulderYFloor = topYMin + torsoH * 0.56;
      const headArmMaxY = topYMin + torsoH * 0.88;

      const collectArm = (v) => {
        const ax = v[0] * sign;
        if (ax < minPureArmX || v[1] > headArmMaxY) return;
        if (ax < innerGuardX && v[1] < shoulderYFloor) return;
        pureArmVerts.push(v);
      };
      for (const v of topVerts) collectArm(v);
      for (const v of headVerts) collectArm(v);

      if (pureArmVerts.length === 0) return [];

      let maxAbsX = 0;
      for (const v of pureArmVerts) {
        if (Math.abs(v[0]) > maxAbsX) maxAbsX = Math.abs(v[0]);
      }

      // Anchor shoulder inside torso seam (0.72 * waistHalfX) out to wrist (80% span, stopping cleanly before hands)
      const shoulderAnchorX = waistHalfX * 0.72;
      const wristAnchorX = shoulderAnchorX + (maxAbsX - shoulderAnchorX) * 0.80;
      const numStations = 14;
      const rawStations = new Array(numStations).fill(null);

      for (let i = 0; i < numStations; i++) {
        const s = i / (numStations - 1);
        const targetAbsX = shoulderAnchorX + s * (wristAnchorX - shoulderAnchorX);
        if (targetAbsX < minPureArmX) continue; // Inner shoulder socket reconstructed cleanly from outer arm slope!

        const win = Math.max(waistHalfX * 0.14, (wristAnchorX - shoulderAnchorX) * 0.11);
        const band = pureArmVerts.filter((v) => Math.abs(Math.abs(v[0]) - targetAbsX) <= win);

        if (band.length > 0) {
          const ysSorted = band.map((v) => v[1]).sort((a, b) => a - b);
          const zsSorted = band.map((v) => v[2]).sort((a, b) => a - b);
          const cy = ysSorted[Math.floor(ysSorted.length * 0.5)];
          const cz = zsSorted[Math.floor(zsSorted.length * 0.5)];

          const dists = [];
          for (const v of band) {
            const d = Math.hypot(v[1] - cy, v[2] - cz);
            if (d <= torsoH * 0.14) dists.push(d);
          }
          dists.sort((a, b) => a - b);
          const r80 = dists.length > 0 ? dists[Math.floor(dists.length * 0.80)] : torsoH * 0.092;
          const anatCap = torsoH * (0.112 * (1 - s) + 0.080 * s);
          const anatFloor = torsoH * (0.090 * (1 - s) + 0.072 * s);
          const rClean = Math.min(anatCap, Math.max(anatFloor, r80));
          rawStations[i] = { s, absX: targetAbsX, x: sign * targetAbsX, y: cy, z: cz, ry: rClean, rz: rClean };
        }
      }

      // Compute true anatomical shoulder joint pivot from innermost pure arm stations (deltoid -> upper bicep slope)
      const measured = rawStations.filter(Boolean);
      if (measured.length === 0) return [];
      const firstM = measured[0];
      const nextM = measured[Math.min(2, measured.length - 1)];
      const dxSpan = Math.max(0.01, nextM.absX - firstM.absX);
      const slopeY = Math.min(0, Math.max(-1.6, (nextM.y - firstM.y) / dxSpan));
      const slopeZ = (nextM.z - firstM.z) / dxSpan;

      const rawShoulderY = firstM.y - slopeY * (firstM.absX - shoulderAnchorX);
      const shoulderY = Math.max(topYMin + torsoH * 0.72, Math.min(topYMin + torsoH * 0.81, rawShoulderY));
      const shoulderZ = chestSlice ? (firstM.z * 0.65 + chestSlice.cz * 0.35) : (firstM.z - slopeZ * 0.5 * (firstM.absX - shoulderAnchorX));
      const shoulderR = Math.max(torsoH * 0.092, Math.min(torsoH * 0.112, firstM.ry * 1.06));

      const stations = [];
      for (let i = 0; i < numStations; i++) {
        const s = i / (numStations - 1);
        const targetAbsX = shoulderAnchorX + s * (wristAnchorX - shoulderAnchorX);
        if (rawStations[i]) {
          stations.push(rawStations[i]);
        } else if (targetAbsX < firstM.absX) {
          const tIn = Math.max(0, Math.min(1, (targetAbsX - shoulderAnchorX) / Math.max(0.01, firstM.absX - shoulderAnchorX)));
          stations.push({
            s,
            x: sign * targetAbsX,
            y: shoulderY * (1 - tIn) + firstM.y * tIn,
            z: shoulderZ * (1 - tIn) + firstM.z * tIn,
            ry: shoulderR * (1 - tIn) + firstM.ry * tIn,
            rz: shoulderR * (1 - tIn) + firstM.ry * tIn
          });
        } else {
          const prev = stations[stations.length - 1] || firstM;
          stations.push({ ...prev, s, x: sign * targetAbsX });
        }
      }

      for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < stations.length - 1; i++) {
          stations[i].y = stations[i - 1].y * 0.25 + stations[i].y * 0.5 + stations[i + 1].y * 0.25;
          stations[i].z = stations[i - 1].z * 0.25 + stations[i].z * 0.5 + stations[i + 1].z * 0.25;
          stations[i].ry = stations[i - 1].ry * 0.25 + stations[i].ry * 0.5 + stations[i + 1].ry * 0.25;
          stations[i].rz = stations[i].ry;
        }
      }
      return stations;
    };

    const leftArm = buildArmSpline(+1);
    const rightArm = buildArmSpline(-1);

    // Measure Bottoms Y range cleanly
    let botYMin = -torsoH * 1.3, botYMax = topYMin;
    if (bottomVerts.length > 0) {
      botYMin = Infinity; botYMax = -Infinity;
      for (const v of bottomVerts) {
        if (Math.abs(v[0]) <= waistHalfX * 1.5) {
          if (v[1] < botYMin) botYMin = v[1];
          if (v[1] > botYMax) botYMax = v[1];
        }
      }
    }

    const profile = {
      topYMin,
      topYMax,
      torsoH,
      waistHalfX,
      waistCenterZ,
      numY,
      numTheta,
      torsoSlices,
      neckCenter: { x: neckSlice.cx, y: neckSlice.y, z: neckSlice.z },
      chestMaxR: Math.max(...chestSlice.radii),
      leftArm,
      rightArm,
      botYMin,
      botYMax
    };

    gltfModel.userData = gltfModel.userData || {};
    gltfModel.userData._anatomyProfile = profile;
    return profile;
  }

  /**
   * Queries interpolated torso polar radius R(y, theta) from the sampled anatomy profile.
   */
  _queryTorso(anatomy, y, theta) {
    const tNorm = Math.max(0, Math.min(1, (y - anatomy.topYMin) / anatomy.torsoH));
    const fIdx = tNorm * (anatomy.numY - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(anatomy.numY - 1, i0 + 1);
    const fracY = fIdx - i0;

    let ang = theta % (Math.PI * 2);
    if (ang < 0) ang += Math.PI * 2;
    const fBin = (ang / (Math.PI * 2)) * anatomy.numTheta;
    const b0 = Math.floor(fBin) % anatomy.numTheta;
    const b1 = (b0 + 1) % anatomy.numTheta;
    const fracT = fBin - Math.floor(fBin);

    const s0 = anatomy.torsoSlices[i0];
    const s1 = anatomy.torsoSlices[i1];

    const r0 = s0.radii[b0] * (1 - fracT) + s0.radii[b1] * fracT;
    const r1 = s1.radii[b0] * (1 - fracT) + s1.radii[b1] * fracT;

    return {
      r: r0 * (1 - fracY) + r1 * fracY,
      cx: s0.cx * (1 - fracY) + s1.cx * fracY,
      cz: s0.cz * (1 - fracY) + s1.cz * fracY
    };
  }

  /**
   * Fixes male GLB defect where 3,028 hand vertices were packaged inside Wolf3D_Outfit_Bottom.
   * Moves any out-of-bounds arm/hand triangles into a skin-shaded mesh so changing pants never colors hands!
   */
  sanitizeBottomHandOverlap(gltfModel, THREE) {
    const T = this._T(THREE);
    if (!T || !gltfModel) return;
    const anatomy = this.sampleMannequinAnatomy(gltfModel);
    if (!anatomy) return;

    let bottomMesh = null;
    gltfModel.traverse((c) => {
      if (c.isMesh && (c.name.includes('Outfit_Bottom') || c.name === 'Wolf3D_Outfit_Bottom')) {
        bottomMesh = c;
      }
    });
    if (!bottomMesh || !bottomMesh.geometry || bottomMesh.userData?._handsSanitized) return;

    const geo = bottomMesh.geometry;
    const pos = geo.attributes.position;
    const idxAttr = geo.index;
    if (!pos || !idxAttr) return;

    const hipXLimit = anatomy.waistHalfX * 1.48;
    const cleanIndices = [];
    const handIndices = [];

    for (let i = 0; i < idxAttr.count; i += 3) {
      const a = idxAttr.getX(i);
      const b = idxAttr.getX(i + 1);
      const c = idxAttr.getX(i + 2);
      const maxAbsX = Math.max(Math.abs(pos.getX(a)), Math.abs(pos.getX(b)), Math.abs(pos.getX(c)));
      const minY = Math.min(pos.getY(a), pos.getY(b), pos.getY(c));
      if (maxAbsX > hipXLimit && minY > anatomy.botYMin * 0.45) {
        handIndices.push(a, b, c);
      } else {
        cleanIndices.push(a, b, c);
      }
    }

    bottomMesh.userData = bottomMesh.userData || {};
    bottomMesh.userData._handsSanitized = true;

    if (handIndices.length > 0 && cleanIndices.length > 0) {
      const cleanGeo = geo.clone();
      cleanGeo.setIndex(cleanIndices);
      bottomMesh.geometry = cleanGeo;

      let handMesh = gltfModel.getObjectByName('AvatarMaleHands_Fixed');
      if (!handMesh) {
        const handGeo = geo.clone();
        handGeo.setIndex(handIndices);
        const skinMat = new T.MeshStandardMaterial({
          color: this._detectSkinColorHex(gltfModel),
          roughness: 0.78,
          metalness: 0.0
        });
        handMesh = new T.Mesh(handGeo, skinMat);
        handMesh.name = 'AvatarMaleHands_Fixed';
        handMesh.castShadow = true;
        handMesh.receiveShadow = true;
        gltfModel.add(handMesh);
      }
    }
  }

  /**
   * Detects active skin tone hex from mannequin materials or defaults to natural warm skin.
   */
  _detectSkinColorHex(gltfModel) {
    let skinHex = 0xA8745C;
    if (typeof window !== 'undefined' && window.Studio3D?.avatarModel?.materials?.skinToneHex) {
      return window.Studio3D.avatarModel.materials.skinToneHex;
    }
    if (gltfModel) {
      gltfModel.traverse((c) => {
        if (c.isMesh && (c.name.includes('Head') || c.name.includes('Skin')) && c.material && !c.material.map && c.material.color) {
          skinHex = c.material.color.getHex();
        }
      });
    }
    return skinHex;
  }

  /**
   * Builds inner Anatomical Skin Bridge (upper collarbone/neck + upper arms) tucked slightly inside
   * clothing radius so V-necks, open collars, sleeveless tank tops, and short sleeves NEVER expose hollow voids.
   */
  ensureBodySkinBridge(gltfModel, THREE) {
    const T = this._T(THREE);
    if (!T || !gltfModel) return null;

    let bridge = gltfModel.getObjectByName('AvatarBodySkin_Bridge');
    const skinHex = this._detectSkinColorHex(gltfModel);

    if (bridge) {
      bridge.visible = true;
      bridge.traverse((c) => {
        if (c.isMesh && c.material) {
          c.material.color.setHex(skinHex);
          c.material.needsUpdate = true;
        }
      });
      return bridge;
    }

    const anatomy = this.sampleMannequinAnatomy(gltfModel);
    if (!anatomy) return null;

    bridge = new T.Group();
    bridge.name = 'AvatarBodySkin_Bridge';

    const skinMat = new T.MeshStandardMaterial({
      color: skinHex,
      roughness: 0.88,
      metalness: 0.0,
      side: T.DoubleSide
    });

    // 1. Torso/Neck Collarbone Bridge (from 42% up to top + 4% into neck base, recessed 5mm inside cloth)
    const ringsY = 16;
    const segTheta = 32;
    const positions = [];
    const indices = [];

    for (let iy = 0; iy < ringsY; iy++) {
      const fy = iy / (ringsY - 1);
      const y = anatomy.topYMin + (0.30 + fy * 0.74) * anatomy.torsoH;
      const qY = Math.min(anatomy.topYMax, y);
      for (let it = 0; it <= segTheta; it++) {
        const theta = (it / segTheta) * Math.PI * 2;
        const sample = this._queryTorso(anatomy, qY, theta);
        const rSafe = Math.max(0.015, sample.r * 0.94 - anatomy.torsoH * 0.005);
        positions.push(
          sample.cx + Math.cos(theta) * rSafe,
          y,
          sample.cz + Math.sin(theta) * rSafe
        );
      }
    }

    for (let iy = 0; iy < ringsY - 1; iy++) {
      for (let it = 0; it < segTheta; it++) {
        const a = iy * (segTheta + 1) + it;
        const b = a + 1;
        const c = (iy + 1) * (segTheta + 1) + it;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const chestGeo = new T.BufferGeometry();
    chestGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    chestGeo.setIndex(indices);
    chestGeo.computeVertexNormals();
    const chestBridge = new T.Mesh(chestGeo, skinMat);
    chestBridge.name = 'AvatarSkin_ChestNeckBridge';
    bridge.add(chestBridge);

    // 2. Smooth Upper Arm Skin Bridges for Left & Right arms (s = 0.0 to 0.44 inside shoulder/bicep only)
    const buildSkinArm = (stations, name) => {
      if (!stations || stations.length < 3) return;
      const armGeo = this._buildArmTubeGeometry(T, stations, 0.0, 0.44, 0, -0.005 * anatomy.torsoH, anatomy.torsoH, false);
      if (armGeo) {
        const m = new T.Mesh(armGeo, skinMat);
        m.name = name;
        m.castShadow = true;
        m.receiveShadow = true;
        bridge.add(m);
      }
    };
    buildSkinArm(anatomy.leftArm, 'AvatarSkin_LeftUpperArm');
    buildSkinArm(anatomy.rightArm, 'AvatarSkin_RightUpperArm');

    gltfModel.add(bridge);
    return bridge;
  }

  /**
   * Builds a sculpted, smooth-curved anatomical tube BufferGeometry following an arm spline.
   */
  _buildArmTubeGeometry(THREE, stations, sStart = 0, sEnd = 0.94, ease = 0.01, insetOffset = 0, torsoH = 0.32, isOversized = false, uvQuadrant = null, isRibbedCuff = false) {
    if (!stations || stations.length < 2) return null;

    const numRings = 16;
    const segTheta = 24;
    const positions = [];
    const uvs = [];
    const indices = [];

    const sampleStation = (sQuery) => {
      const f = Math.max(0, Math.min(1, sQuery)) * (stations.length - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(stations.length - 1, i0 + 1);
      const t = f - i0;
      const a = stations[i0], b = stations[i1];
      return {
        x: a.x * (1 - t) + b.x * t,
        y: a.y * (1 - t) + b.y * t,
        z: a.z * (1 - t) + b.z * t,
        ry: a.ry * (1 - t) + b.ry * t,
        rz: a.rz * (1 - t) + b.rz * t
      };
    };

    const centers = [];
    for (let ir = 0; ir < numRings; ir++) {
      const f = ir / (numRings - 1);
      const s = sStart + f * (sEnd - sStart);
      const pt = sampleStation(s);
      // Drop shoulder slightly for oversized/relaxed silhouettes
      if (isOversized && f < 0.4) {
        pt.y -= torsoH * 0.025 * (1 - f / 0.4);
      }
      centers.push({ ...pt, f });
    }

    for (let ir = 0; ir < numRings; ir++) {
      const c = centers[ir];
      const prev = centers[Math.max(0, ir - 1)];
      const next = centers[Math.min(numRings - 1, ir + 1)];

      // Arm tangent vector (shoulder -> wrist)
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      let tz = next.z - prev.z;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;

      // Orthogonal frame: binormal B ~ forward (+Z) crossed with T, normal N = T x B
      let bx = 0, by = 0, bz = 1;
      // N = T x B
      let nx = ty * bz - tz * by;
      let ny = tz * bx - tx * bz;
      let nz = tx * by - ty * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      // Recompute B = N x T for true orthonormal cross-section plane
      bx = ny * tz - nz * ty;
      by = nz * tx - nx * tz;
      bz = nx * ty - ny * tx;

      // Radial ease & deltoid shoulder cap flare so sleeves overlap sloped shoulder seam with zero gap
      let rScaleY = c.ry + ease + insetOffset;
      let rScaleZ = c.rz + ease + insetOffset;
      if (isOversized) {
        rScaleY += torsoH * 0.008;
        rScaleZ += torsoH * 0.008;
      }
      if (c.f < 0.22 && insetOffset === 0) {
        // Gentle anatomical deltoid fullness over shoulder cap
        const capWeight = 1 - c.f / 0.22;
        rScaleY += torsoH * 0.007 * capWeight;
        rScaleZ += torsoH * 0.007 * capWeight;
      } else if (isRibbedCuff && c.f > 0.88) {
        const cuffT = (c.f - 0.88) / 0.12;
        const tighten = 1 - cuffT * 0.14;
        rScaleY *= tighten;
        rScaleZ *= tighten;
      }

      // UV mapping along sleeve (v goes top=shoulder -> bottom=cuff)
      const uMin = uvQuadrant ? uvQuadrant.u0 : 0.02;
      const uMax = uvQuadrant ? uvQuadrant.u1 : 0.23;
      const vMax = uvQuadrant ? uvQuadrant.v1 : 0.48;
      const vMin = uvQuadrant ? uvQuadrant.v0 : 0.02;
      const vCoord = vMax - c.f * (vMax - vMin);

      for (let it = 0; it <= segTheta; it++) {
        const theta = (it / segTheta) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Soft elbow drape wave along lower half of sleeve
        const creaseWave = Math.sin(c.f * Math.PI * 4) * torsoH * 0.002 * (isOversized ? 1.5 : 0.8);

        const vx = c.x + (nx * cosT * (rScaleY + creaseWave)) + (bx * sinT * (rScaleZ + creaseWave));
        const vy = c.y + (ny * cosT * (rScaleY + creaseWave)) + (by * sinT * (rScaleZ + creaseWave));
        const vz = c.z + (nz * cosT * (rScaleY + creaseWave)) + (bz * sinT * (rScaleZ + creaseWave));

        positions.push(vx, vy, vz);
        uvs.push(uMin + (it / segTheta) * (uMax - uMin), vCoord);
      }
    }

    for (let ir = 0; ir < numRings - 1; ir++) {
      for (let it = 0; it < segTheta; it++) {
        const a = ir * (segTheta + 1) + it;
        const b = a + 1;
        const c = (ir + 1) * (segTheta + 1) + it;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds the primary Sculpted Volumetric Torso Shell with split Front/Back seams so the
   * user's real photo in Q1 (Front) and Q2 (Back) projects 1:1 with ZERO distortion!
   */
  _buildTorsoShellGeometry(THREE, anatomy, spec) {
    const numY = 30;
    const segHalf = 28; // 28 segments Front [0..PI], 28 segments Back [PI..2PI] (clean split seam!)

    const fit = (spec.fit || 'regular').toLowerCase();
    const length = (spec.length || 'regular').toLowerCase();
    const collar = (spec.collarType || 'crew_neck').toLowerCase();
    const subcat = (spec.subcategory || 'shirt').toLowerCase();
    const hemShape = (spec.hemShape || 'straight').toLowerCase();

    const isOversized = fit === 'oversized' || fit === 'relaxed' || subcat.includes('oversized');
    const isHoodie = subcat.includes('hoodie') || collar === 'hoodie';
    const isJacket = subcat.includes('jacket') || subcat.includes('blazer');
    const isSlim = fit === 'slim';

    const torsoH = anatomy.torsoH;
    // Lower hem position driven by extracted length & fit
    let hemY = anatomy.topYMin - torsoH * 0.04;
    if (length === 'cropped') hemY = anatomy.topYMin + torsoH * 0.16;
    else if (length === 'long' || subcat.includes('kurta')) hemY = anatomy.topYMin - torsoH * 0.25;
    else if (isOversized || isHoodie) hemY = anatomy.topYMin - torsoH * 0.12;

    // True anatomical collarbone/neck-base height (0.97 covers full collarbones flush to base of neck!)
    const topY = anatomy.topYMin + torsoH * (collar === 'turtleneck' ? 1.02 : (isHoodie ? 0.98 : 0.97));

    // Fit radial ease profiles (balanced chest & straight drape without lower belly ballooning)
    const chestEase = isSlim ? torsoH * 0.008 : (isHoodie || isJacket ? torsoH * 0.022 : (isOversized ? torsoH * 0.020 : torsoH * 0.012));
    const waistEase = isSlim ? torsoH * 0.005 : (isOversized || isHoodie || isJacket ? torsoH * 0.010 : torsoH * 0.010);

    // Neckline front cutout depth (tightly focused at central throat pit so collarbones never expose an off-shoulder window)
    let neckScoopDepth = torsoH * 0.060;
    if (collar === 'v_neck') neckScoopDepth = torsoH * 0.165;
    else if (collar === 'button_down' || collar === 'spread_collar' || collar === 'polo_collar' || isJacket) neckScoopDepth = torsoH * 0.115;
    else if (collar === 'turtleneck' || isHoodie) neckScoopDepth = torsoH * 0.035;

    const positions = [];
    const uvs = [];
    const indices = [];

    const buildSurfaceHalf = (isFront) => {
      const baseVertexOffset = positions.length / 3;
      const thetaStart = isFront ? 0 : Math.PI;
      const thetaEnd = isFront ? Math.PI : Math.PI * 2;
      const u0 = isFront ? 0.02 : 0.52;
      const u1 = isFront ? 0.48 : 0.98;

      for (let iy = 0; iy < numY; iy++) {
        const fy = iy / (numY - 1); // 0 = hem (bottom), 1 = neck/shoulders (top)

        for (let it = 0; it <= segHalf; it++) {
          const ft = it / segHalf; // 0 -> 1 across side-to-side
          const theta = thetaStart + ft * (thetaEnd - thetaStart);

          // Center front factor (1 at front center PI/2, 0 at sides)
          const frontCenterFactor = isFront ? Math.pow(Math.max(0, Math.sin(theta)), 1.6) : 0;
          const backCenterFactor = !isFront ? Math.pow(Math.max(0, -Math.sin(theta)), 1.6) : 0;

          // Natural downward trapezius/shoulder slope from 0.97*torsoH at neck base down to 0.80*torsoH at deltoids
          const shoulderSlopeDrop = torsoH * 0.170 * Math.pow(Math.abs(Math.cos(theta)), 2.2);

          // Compute exact target vertex Y with focused throat opening at top and shirttail/hem curve at bottom
          let ringBottomY = hemY;
          if (hemShape === 'curved_shirttail') {
            const sideRaise = torsoH * 0.045 * (1 - Math.max(frontCenterFactor, backCenterFactor));
            ringBottomY += sideRaise;
          }
          let ringTopY = topY - shoulderSlopeDrop;
          if (isFront) {
            ringTopY -= neckScoopDepth * Math.pow(frontCenterFactor, 3.8);
          } else {
            ringTopY -= torsoH * 0.025 * Math.pow(backCenterFactor, 2.5);
          }

          const vy = ringBottomY + fy * (ringTopY - ringBottomY);
          const qY = Math.max(anatomy.topYMin, Math.min(anatomy.topYMax, vy));
          const sample = this._queryTorso(anatomy, qY, theta);

          // Apply garment fit & drape ease (boxy side drape along X without jutting a bust shelf forward over the stomach)
          const waistWeight = Math.max(0, 1 - Math.abs(fy - 0.25) / 0.45);
          let ease = chestEase + waistEase * waistWeight;
          if (isHoodie && fy < 0.12) {
            // Slight inward tuck at ribbed hoodie hem band
            ease *= 0.65;
          }

          const drapeFactor = (isOversized || isHoodie || isJacket)
            ? Math.max(0, 1 - Math.max(0, (fy - 0.62) / 0.25))
            : 0;
          const chestSample = drapeFactor > 0
            ? this._queryTorso(anatomy, anatomy.topYMin + torsoH * 0.68, theta)
            : null;
          const sideDrapeWeight = 0.65 * Math.abs(Math.cos(theta)) + 0.18;
          const chestBlendR = chestSample
            ? sample.r + Math.max(0, chestSample.r - sample.r) * sideDrapeWeight
            : sample.r;
          const minAngleDrapeR = chestSample
            ? (chestBlendR + chestEase * 0.88) * drapeFactor
            : 0;

          let targetR = Math.max(sample.r + ease, minAngleDrapeR);

          // Extra protection below waistMin (hip drape)
          if (vy < anatomy.topYMin) {
            const dropFrac = (anatomy.topYMin - vy) / torsoH;
            targetR += dropFrac * torsoH * 0.14;
          }

          // Subtle natural drape micro-fold
          const foldAmp = torsoH * (isOversized || isHoodie ? 0.0032 : 0.0018) * Math.max(0, 1 - fy * 1.1);
          targetR += Math.sin(theta * 7 + fy * 2.0) * foldAmp;

          // Slight inward bevel at very top neck seam & hem edge for cloth thickness illusion
          if (fy > 0.985 || fy < 0.015) {
            targetR -= torsoH * 0.0025;
          }

          const vx = sample.cx + Math.cos(theta) * targetR;
          const vz = sample.cz + Math.sin(theta) * targetR;
          positions.push(vx, vy, vz);

          // Clean 1:1 linear horizontal & vertical UVs in Q1 (Front) or Q2 (Back)
          // Note: looking at +Z front, -X (theta=PI) is Screen-Left (u=u0), +X (theta=0) is Screen-Right (u=u1).
          // Cos(theta): +1 at +X, -1 at -X -> map x_norm = 0.5 + 0.5*cos(theta) for front, 0.5 - 0.5*cos(theta) for back!
          const uLinear = isFront
            ? (0.5 + 0.5 * Math.cos(theta))
            : (0.5 - 0.5 * Math.cos(theta));
          const uCoord = u0 + uLinear * (u1 - u0);
          const vCoord = 0.52 + fy * 0.46; // FlipY=true -> v=0.98 is top (collar), v=0.52 is bottom (hem)!
          uvs.push(uCoord, vCoord);
        }
      }

      for (let iy = 0; iy < numY - 1; iy++) {
        for (let it = 0; it < segHalf; it++) {
          const a = baseVertexOffset + iy * (segHalf + 1) + it;
          const b = a + 1;
          const c = baseVertexOffset + (iy + 1) * (segHalf + 1) + it;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    };

    buildSurfaceHalf(true);
    buildSurfaceHalf(false);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds 3D garment collar geometry (Button-Down Spread Collar / Polo Collar / Blazer Lapels / Hoodie Hood)
   * UV-mapped cleanly onto Q4 (Collar & Trim Quadrant [0.52..0.98, 0.02..0.48]).
   */
  _buildCollarOrHoodGeometry(THREE, anatomy, spec) {
    const collar = (spec.collarType || 'crew_neck').toLowerCase();
    const subcat = (spec.subcategory || 'shirt').toLowerCase();
    const isHoodie = subcat.includes('hoodie') || collar === 'hoodie';
    const isCollar = collar === 'button_down' || collar === 'spread_collar' || collar === 'polo_collar' || subcat.includes('jacket') || subcat.includes('blazer');

    if (!isHoodie && !isCollar) return null;

    const torsoH = anatomy.torsoH;
    const neckSample = this._queryTorso(anatomy, anatomy.topYMax - torsoH * 0.02, 0);
    const nc = anatomy.neckCenter;
    const rNeck = Math.max(neckSample.r, torsoH * 0.14);

    const positions = [];
    const uvs = [];
    const indices = [];

    if (isCollar) {
      // Sculpted folded spread collar flush along sloped neck/trapezius line and folding cleanly outward
      const segs = 32;
      const standH = torsoH * 0.046;
      const foldOut = torsoH * 0.030;
      const topYRef = anatomy.topYMin + torsoH * 0.97;
      const scoopDepth = torsoH * 0.115;
      const torsoEase = (spec.fit || '').toLowerCase() === 'slim' ? torsoH * 0.008 : torsoH * 0.012;

      for (let ring = 0; ring < 3; ring++) {
        for (let it = 0; it <= segs; it++) {
          const ft = it / segs;
          // Open at front throat V-placket (theta wraps from left throat around back to right throat)
          const theta = (Math.PI * 0.62) + ft * (Math.PI * 1.76);
          const sinT = Math.sin(theta);
          const slopeDrop = torsoH * 0.170 * Math.pow(Math.abs(Math.cos(theta)), 2.2);
          const neckY = (sinT >= 0
            ? topYRef - scoopDepth * Math.pow(Math.pow(sinT, 1.6), 3.8)
            : topYRef - torsoH * 0.025 * Math.pow(-sinT, 2.5)) - slopeDrop;

          const base = this._queryTorso(anatomy, Math.max(anatomy.topYMin, neckY), theta);
          const rBase = base.r + torsoEase + torsoH * 0.003;
          const endProximity = Math.max(0, 1 - Math.min(ft, 1 - ft) / 0.16);

          // Seat collar base 0.8% torsoH inside torso neckline edge so zero floating gap can appear
          let y = neckY - torsoH * 0.008;
          let r = rBase;
          if (ring === 1) {
            y += standH * (1 - endProximity * 0.35);
            r += torsoH * 0.005;
          } else if (ring === 2) {
            // Folded collar leaf points dip gracefully down along front placket
            y += standH * 0.32 - endProximity * torsoH * 0.032;
            r += foldOut;
          }

          positions.push(base.cx + Math.cos(theta) * r, y, base.cz + Math.sin(theta) * r);
          uvs.push(0.54 + ft * 0.42, 0.05 + (ring / 2) * 0.40);
        }
      }

      for (let ring = 0; ring < 2; ring++) {
        for (let it = 0; it < segs; it++) {
          const a = ring * (segs + 1) + it;
          const b = a + 1;
          const c = (ring + 1) * (segs + 1) + it;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    } else if (isHoodie) {
      // Sculpted volumetric 3D folded hoodie resting around back of neck & upper back
      const segU = 20;
      const segV = 12;
      const hoodieNeckY = anatomy.topYMin + torsoH * 0.98;
      for (let iv = 0; iv <= segV; iv++) {
        const fv = iv / segV; // 0 = neck collar base, 1 = back draped hood fold edge
        for (let iu = 0; iu <= segU; iu++) {
          const fu = iu / segU;
          // Wraps around back half [-0.15*PI .. -0.85*PI] -> theta from PI*1.05 to PI*1.95
          const theta = Math.PI * 0.92 + fu * (Math.PI * 1.16);
          const bulge = Math.sin(fv * Math.PI) * torsoH * 0.13;
          const r = rNeck + torsoH * 0.032 + bulge * 0.65;
          const backDrop = Math.sin(fv * Math.PI * 0.85) * torsoH * 0.21;
          const y = hoodieNeckY + torsoH * 0.025 - fv * torsoH * 0.16;
          const vx = nc.x + Math.cos(theta) * r;
          const vz = nc.z + Math.sin(theta) * r - backDrop * 0.45;
          positions.push(vx, y, vz);
          uvs.push(0.54 + fu * 0.42, 0.05 + fv * 0.40);
        }
      }
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * (segU + 1) + iu;
          const b = a + 1;
          const c = (iv + 1) * (segU + 1) + iu;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Reconstructs & equips the full 3D garment onto the mannequin for Tops.
   * Replaces generic Wolf3D_Outfit_Top with sculpted garment geometry + clean anatomical photo UVs.
   */
  reconstructTopGarment(gltfModel, garmentRecord, material, THREE) {
    const T = this._T(THREE);
    if (!T || !gltfModel) return null;

    const anatomy = this.sampleMannequinAnatomy(gltfModel);
    if (!anatomy) return null;

    // Ensure skin bridge sits cleanly underneath so V-necks / sleeveless arms show natural skin
    this.ensureBodySkinBridge(gltfModel, T);

    // Hide generic built-in Wolf3D_Outfit_Top mesh
    gltfModel.traverse((c) => {
      if (c.isMesh && (c.name.includes('Outfit_Top') || c.name === 'Wolf3D_Outfit_Top' || c.name === 'AvatarSleeves_Procedural')) {
        c.visible = false;
      }
    });

    // Clear previous reconstructed top to avoid duplicate meshes or geometry memory leaks
    const oldGroup = gltfModel.getObjectByName('AvatarGarment_Reconstructed_Top');
    if (oldGroup) {
      oldGroup.traverse((c) => {
        if (c.geometry) c.geometry.dispose();
      });
      gltfModel.remove(oldGroup);
    }

    const sg = garmentRecord?.structuredGarment || {};
    const nameLower = (garmentRecord?.name || '').toLowerCase();

    const fit = sg.fit || garmentRecord?.fit || (nameLower.includes('oversized') ? 'oversized' : 'regular');
    const length = sg.length || (nameLower.includes('crop') ? 'cropped' : (nameLower.includes('kurta') || nameLower.includes('tunic') ? 'long' : 'regular'));
    const sleeveType = sg.sleeve_type || garmentRecord?.sleeveType || (
      nameLower.includes('tank') || nameLower.includes('sleeveless') ? 'sleeveless'
        : ((nameLower.includes('tee') || nameLower.includes('t-shirt') || nameLower.includes('polo') || nameLower.includes('short')) && !nameLower.includes('long') ? 'short_sleeve' : 'long_sleeve')
    );
    const collarType = sg.collar_type || garmentRecord?.collarType || (
      nameLower.includes('hoodie') ? 'hoodie'
        : (nameLower.includes('polo') ? 'polo_collar'
          : (nameLower.includes('shirt') || nameLower.includes('blazer') || nameLower.includes('jacket') ? 'button_down' : 'crew_neck'))
    );
    const subcategory = sg.subcategory || garmentRecord?.subcategory || (
      nameLower.includes('hoodie') ? 'hoodie'
        : (nameLower.includes('polo') ? 'polo_shirt'
          : (nameLower.includes('blazer') || nameLower.includes('jacket') ? 'jacket'
            : (nameLower.includes('tee') || nameLower.includes('t-shirt') ? 't_shirt' : 'button_down_shirt')))
    );

    const spec = {
      fit,
      length,
      sleeveType,
      collarType,
      subcategory,
      hemShape: sg.landmarks?.hemShape || 'straight'
    };

    const group = new T.Group();
    group.name = 'AvatarGarment_Reconstructed_Top';

    const doubleMat = material;
    if (doubleMat) {
      doubleMat.side = T.DoubleSide;
      doubleMat.needsUpdate = true;
    }

    // 1. Torso Shell
    const torsoGeo = this._buildTorsoShellGeometry(T, anatomy, spec);
    const torsoMesh = new T.Mesh(torsoGeo, doubleMat);
    torsoMesh.name = 'ReconstructedTop_Torso';
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    group.add(torsoMesh);

    // 2. Articulated Curved Sleeves (unless sleeveless!)
    if (sleeveType !== 'sleeveless') {
      const sEnd = sleeveType === 'short_sleeve' ? 0.36 : (sleeveType === 'three_quarter' ? 0.65 : 0.94);
      const isOversized = fit === 'oversized' || fit === 'relaxed' || subcategory.includes('hoodie');
      const slvEase = isOversized ? anatomy.torsoH * 0.015 : anatomy.torsoH * 0.008;
      const isRibbed = subcategory.includes('hoodie') || subcategory.includes('sweater');

      const leftGeo = this._buildArmTubeGeometry(
        T, anatomy.leftArm, 0.0, sEnd, slvEase, 0, anatomy.torsoH, isOversized,
        { u0: 0.27, u1: 0.48, v0: 0.02, v1: 0.48 }, isRibbed
      );
      if (leftGeo) {
        const leftMesh = new T.Mesh(leftGeo, doubleMat);
        leftMesh.name = 'ReconstructedTop_LeftSleeve';
        leftMesh.castShadow = true;
        leftMesh.receiveShadow = true;
        group.add(leftMesh);
      }

      const rightGeo = this._buildArmTubeGeometry(
        T, anatomy.rightArm, 0.0, sEnd, slvEase, 0, anatomy.torsoH, isOversized,
        { u0: 0.02, u1: 0.23, v0: 0.02, v1: 0.48 }, isRibbed
      );
      if (rightGeo) {
        const rightMesh = new T.Mesh(rightGeo, doubleMat);
        rightMesh.name = 'ReconstructedTop_RightSleeve';
        rightMesh.castShadow = true;
        rightMesh.receiveShadow = true;
        group.add(rightMesh);
      }
    }

    // 3. Collar / Lapels / 3D Hood
    const collarGeo = this._buildCollarOrHoodGeometry(T, anatomy, spec);
    if (collarGeo) {
      const collarMesh = new T.Mesh(collarGeo, doubleMat);
      collarMesh.name = 'ReconstructedTop_CollarHood';
      collarMesh.castShadow = true;
      collarMesh.receiveShadow = true;
      group.add(collarMesh);
    }

    gltfModel.add(group);
    return group;
  }

  /**
   * Computes clean anatomical Front/Back UV projection onto cloned trouser geometry
   * so uploaded denim washes, cargo pockets, plaid, and stripes project cleanly with zero xatlas distortion!
   */
  applyCleanBottomUVs(bottomMesh) {
    if (!bottomMesh || !bottomMesh.geometry || bottomMesh.userData?._cleanBottomUVApplied) return;

    // First convert indexed -> non-indexed so Front & Back triangle seams never stretch across UV quadrants!
    const rawGeo = bottomMesh.geometry;
    const nonIdxGeo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
    const pos = nonIdxGeo.attributes.position;
    if (!pos) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const spanX = Math.max(0.01, maxX - minX);
    const spanY = Math.max(0.01, maxY - minY);

    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i += 3) {
      // Determine triangle face center Z to assign Front Q1 or Back Q2 consistently across all 3 vertices
      const zAvg = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const isFront = zAvg >= 0;
      const u0 = isFront ? 0.02 : 0.52;
      const u1 = isFront ? 0.48 : 0.98;

      for (let k = 0; k < 3; k++) {
        const vi = i + k;
        const nx = (pos.getX(vi) - minX) / spanX;
        const ny = (pos.getY(vi) - minY) / spanY;
        const uLinear = isFront ? nx : (1 - nx);
        uvs[vi * 2] = u0 + uLinear * (u1 - u0);
        uvs[vi * 2 + 1] = 0.52 + ny * 0.46;
      }
    }

    if (nonIdxGeo.attributes.uv) nonIdxGeo.deleteAttribute('uv');
    const THREE = this._T();
    if (THREE && THREE.Float32BufferAttribute) {
      nonIdxGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    }
    nonIdxGeo.computeVertexNormals();
    bottomMesh.geometry = nonIdxGeo;
    bottomMesh.userData = bottomMesh.userData || {};
    bottomMesh.userData._cleanBottomUVApplied = true;
  }
}

export default GarmentReconstructor3D;
