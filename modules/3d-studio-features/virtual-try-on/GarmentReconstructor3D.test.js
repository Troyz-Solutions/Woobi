/**
 * Woobi - 3D Studio Features
 * GarmentReconstructor3D.test.js
 *
 * Verifies live anatomical sampling on female & male GLB topologies,
 * male hand overlap sanitization, garment-specific 3D reconstruction (T-shirt,
 * Formal Shirt, Oversized, Hoodie, Tank Top), split-seam anatomical UVs,
 * and trouser UV remapping.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GarmentReconstructor3D } from './GarmentReconstructor3D.js';

function loadMockGLTFGroupFromGLB(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const binChunkOffset = 20 + jsonLen + 8;

  const group = new THREE.Group();
  group.name = 'GLTFAvatarGroup';

  for (const meshDef of gltf.meshes) {
    const prim = meshDef.primitives[0];
    const posAcc = gltf.accessors[prim.attributes.POSITION];
    const uvAcc = gltf.accessors[prim.attributes.TEXCOORD_0];
    const idxAcc = gltf.accessors[prim.indices];

    const posBv = gltf.bufferViews[posAcc.bufferView];
    const uvBv = gltf.bufferViews[uvAcc.bufferView];
    const idxBv = gltf.bufferViews[idxAcc.bufferView];

    const posOff = binChunkOffset + (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
    const uvOff = binChunkOffset + (uvBv.byteOffset || 0) + (uvAcc.byteOffset || 0);
    const idxOff = binChunkOffset + (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);

    const posArr = new Float32Array(posAcc.count * 3);
    for (let i = 0; i < posAcc.count; i++) {
      posArr[i * 3] = buf.readFloatLE(posOff + i * 12);
      posArr[i * 3 + 1] = buf.readFloatLE(posOff + i * 12 + 4);
      posArr[i * 3 + 2] = buf.readFloatLE(posOff + i * 12 + 8);
    }

    const uvArr = new Float32Array(uvAcc.count * 2);
    for (let i = 0; i < uvAcc.count; i++) {
      uvArr[i * 2] = buf.readFloatLE(uvOff + i * 8);
      uvArr[i * 2 + 1] = buf.readFloatLE(uvOff + i * 8 + 4);
    }

    const is16 = idxAcc.componentType === 5123;
    const idxArr = new Uint32Array(idxAcc.count);
    for (let i = 0; i < idxAcc.count; i++) {
      idxArr[i] = is16 ? buf.readUInt16LE(idxOff + i * 2) : buf.readUInt32LE(idxOff + i * 4);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.setIndex(new THREE.BufferAttribute(idxArr, 1));

    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xCCCCCC }));
    mesh.name = meshDef.name;
    group.add(mesh);
  }

  return group;
}

describe('GarmentReconstructor3D - Live Mannequin Reconstruction Engine', () => {
  test('samples anatomical torso & arm splines from female and male GLB meshes', () => {
    const reconstructor = new GarmentReconstructor3D(THREE);

    const femaleModel = loadMockGLTFGroupFromGLB('assets/models/avatar_female.glb');
    const femaleAnatomy = reconstructor.sampleMannequinAnatomy(femaleModel);
    assert.ok(femaleAnatomy, 'Female anatomy profile must succeed');
    assert.strictEqual(femaleAnatomy.torsoSlices.length, 28);
    assert.ok(femaleAnatomy.leftArm.length >= 10, 'Female left arm spline sampled');
    assert.ok(femaleAnatomy.rightArm.length >= 10, 'Female right arm spline sampled');
    assert.ok(femaleAnatomy.torsoH > 0.25 && femaleAnatomy.torsoH < 0.45);

    const maleModel = loadMockGLTFGroupFromGLB('assets/models/avatar_male.glb');
    const maleAnatomy = reconstructor.sampleMannequinAnatomy(maleModel);
    assert.ok(maleAnatomy, 'Male anatomy profile must succeed');
    assert.ok(maleAnatomy.torsoH > 0.50, 'Male torso height reflects larger male GLB scale');
    assert.ok(maleAnatomy.leftArm.length >= 10, 'Male left arm spline sampled');
    assert.ok(maleAnatomy.rightArm.length >= 10, 'Male right arm spline sampled');
  });

  test('sanitizes stray hand vertices inside male Wolf3D_Outfit_Bottom', () => {
    const reconstructor = new GarmentReconstructor3D(THREE);
    const maleModel = loadMockGLTFGroupFromGLB('assets/models/avatar_male.glb');
    const bottomBefore = maleModel.getObjectByName('Wolf3D_Outfit_Bottom').geometry.index.count;

    reconstructor.sanitizeBottomHandOverlap(maleModel, THREE);

    const fixedHands = maleModel.getObjectByName('AvatarMaleHands_Fixed');
    const bottomAfter = maleModel.getObjectByName('Wolf3D_Outfit_Bottom').geometry.index.count;
    assert.ok(fixedHands, 'Must isolate stray hand vertices into AvatarMaleHands_Fixed');
    assert.ok(bottomAfter < bottomBefore, 'Bottom triangle count decreases after removing hands');
  });

  test('reconstructs garment-specific 3D geometries with clean anatomical UVs', () => {
    const reconstructor = new GarmentReconstructor3D(THREE);
    const femaleModel = loadMockGLTFGroupFromGLB('assets/models/avatar_female.glb');
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });

    // 1. Formal Long-Sleeve Button-Down Shirt (has collar + long sleeves)
    const shirtGroup = reconstructor.reconstructTopGarment(femaleModel, {
      name: 'Striped Button Shirt',
      structuredGarment: {
        subcategory: 'button_down_shirt',
        fit: 'regular',
        sleeve_type: 'long_sleeve',
        collar_type: 'button_down'
      }
    }, mat, THREE);

    assert.ok(shirtGroup.getObjectByName('ReconstructedTop_Torso'));
    assert.ok(shirtGroup.getObjectByName('ReconstructedTop_LeftSleeve'));
    assert.ok(shirtGroup.getObjectByName('ReconstructedTop_RightSleeve'));
    assert.ok(shirtGroup.getObjectByName('ReconstructedTop_CollarHood'));
    assert.strictEqual(femaleModel.getObjectByName('Wolf3D_Outfit_Top').visible, false);
    assert.strictEqual(femaleModel.getObjectByName('AvatarBodySkin_Bridge').visible, true);

    // Check split-seam UV bounds on reconstructed torso (no triangle spans both Q1 [0..0.48] and Q2 [0.52..0.98])
    const torsoGeo = shirtGroup.getObjectByName('ReconstructedTop_Torso').geometry;
    const uvAttr = torsoGeo.attributes.uv;
    const idxAttr = torsoGeo.index;
    for (let i = 0; i < idxAttr.count; i += 3) {
      const uA = uvAttr.getX(idxAttr.getX(i));
      const uB = uvAttr.getX(idxAttr.getX(i + 1));
      const uC = uvAttr.getX(idxAttr.getX(i + 2));
      const span = Math.max(uA, uB, uC) - Math.min(uA, uB, uC);
      assert.ok(span < 0.25, `UV triangle must stay inside one quadrant without stretching (got span ${span})`);
    }

    // 2. Oversized vs Slim waist comparison
    const slimGroup = reconstructor.reconstructTopGarment(femaleModel, {
      name: 'Slim Tee',
      structuredGarment: { subcategory: 't_shirt', fit: 'slim', sleeve_type: 'short_sleeve', collar_type: 'crew_neck' }
    }, mat, THREE);
    const slimBox = new THREE.Box3().setFromObject(slimGroup.getObjectByName('ReconstructedTop_Torso'));

    const overGroup = reconstructor.reconstructTopGarment(femaleModel, {
      name: 'Oversized Hoodie',
      structuredGarment: { subcategory: 'hoodie', fit: 'oversized', sleeve_type: 'long_sleeve', collar_type: 'hoodie' }
    }, mat, THREE);
    const overBox = new THREE.Box3().setFromObject(overGroup.getObjectByName('ReconstructedTop_Torso'));

    assert.ok(overGroup.getObjectByName('ReconstructedTop_CollarHood'), 'Hoodie must construct 3D hood mesh');
    assert.ok((overBox.max.x - overBox.min.x) > (slimBox.max.x - slimBox.min.x), 'Oversized hoodie must have wider volumetric silhouette than slim tee');

    // 3. Sleeveless Tank Top (must omit sleeve meshes)
    const tankGroup = reconstructor.reconstructTopGarment(femaleModel, {
      name: 'Summer Tank',
      structuredGarment: { subcategory: 'tank_top', fit: 'regular', sleeve_type: 'sleeveless', collar_type: 'crew_neck' }
    }, mat, THREE);
    assert.strictEqual(tankGroup.getObjectByName('ReconstructedTop_LeftSleeve'), undefined);
    assert.strictEqual(tankGroup.getObjectByName('ReconstructedTop_RightSleeve'), undefined);
  });

  test('remaps trouser geometry UVs cleanly without xatlas distortion', () => {
    const reconstructor = new GarmentReconstructor3D(THREE);
    const femaleModel = loadMockGLTFGroupFromGLB('assets/models/avatar_female.glb');
    const bottomMesh = femaleModel.getObjectByName('Wolf3D_Outfit_Bottom');

    reconstructor.applyCleanBottomUVs(bottomMesh);
    assert.strictEqual(bottomMesh.userData._cleanBottomUVApplied, true);

    const pos = bottomMesh.geometry.attributes.position;
    const uv = bottomMesh.geometry.attributes.uv;
    for (let i = 0; i < Math.min(pos.count, 3000); i += 3) {
      const uA = uv.getX(i), uB = uv.getX(i + 1), uC = uv.getX(i + 2);
      const span = Math.max(uA, uB, uC) - Math.min(uA, uB, uC);
      assert.ok(span < 0.35, `Trouser triangle UV must not stretch across Front/Back seam (got ${span})`);
    }
  });
});
