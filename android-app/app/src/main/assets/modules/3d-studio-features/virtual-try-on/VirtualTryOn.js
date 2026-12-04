/**
 * Woobi - 3D Studio Features
 * VirtualTryOn.js - Core Virtual Try-On Engine & Garment Swapping Manager
 */

import {
  GARMENT_CATEGORIES,
  GARMENT_CATALOG,
  DEFAULT_OUTFIT,
  getGarmentRecord,
  registerDynamicGarment
} from './GarmentCatalog.js';
import { TRY_ON_EVENTS } from './TryOnContract.js';
import { GarmentTextureSynthesizer } from './GarmentTextureSynthesizer.js';
import { GarmentReconstructor3D } from './GarmentReconstructor3D.js';

export class VirtualTryOn {
  constructor(avatarModel = null, options = {}, THREE = (typeof window !== 'undefined' ? window.THREE : null)) {
    this.avatarModel = avatarModel;
    this.options = Object.assign({
      autoApplyToAvatar: true,
      initialOutfit: { ...DEFAULT_OUTFIT }
    }, options);
    this.THREE = THREE;
    this.textureSynthesizer = new GarmentTextureSynthesizer(this.THREE);
    this.reconstructor3D = new GarmentReconstructor3D(this.THREE);

    // Equipped state: category -> garmentId
    this.equippedOutfit = {
      [GARMENT_CATEGORIES.TOP]: null,
      [GARMENT_CATEGORIES.BOTTOM]: null,
      [GARMENT_CATEGORIES.SHOES]: null,
      [GARMENT_CATEGORIES.ACCESSORY]: null
    };

    // Event listeners: eventName -> Set<Function>
    this.listeners = new Map();

    // Initialize with default outfit
    this.initializeOutfit(this.options.initialOutfit);
  }

  setAvatarModel(avatarModel) {
    // Guard: skip if same model reference to prevent re-equip loop inside equipGarment
    const isSameModel = this.avatarModel === avatarModel;
    this.avatarModel = avatarModel;
    if (this.options.autoApplyToAvatar && !isSameModel) {
      this.applyCurrentOutfitToAvatar();
    }
  }

  initializeOutfit(outfit) {
    if (!outfit) return;
    Object.entries(outfit).forEach(([cat, id]) => {
      if (id) {
        this.equipGarment(cat, id, { silent: true });
      }
    });
  }

  on(event, callback) {
    if (typeof callback !== 'function') return () => {};
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((cb) => {
        try {
          cb(data);
        } catch (e) {
          console.error(`VirtualTryOn listener error [${event}]:`, e);
        }
      });
    }
  }

  getGarmentDetails(garmentId) {
    return getGarmentRecord(garmentId);
  }

  getEquippedOutfit() {
    return { ...this.equippedOutfit };
  }

  getEquippedGarment(category) {
    const id = this.equippedOutfit[category];
    return id ? getGarmentRecord(id) : null;
  }

  isEquipped(garmentId) {
    const record = getGarmentRecord(garmentId);
    if (!record) return false;
    return this.equippedOutfit[record.category] === record.id;
  }

  equipGarment(categoryOrId, explicitId = null, options = {}) {
    let category, garmentId;

    if (explicitId !== null) {
      category = categoryOrId;
      garmentId = explicitId;
    } else {
      // Single argument passed as garmentId
      const rec = getGarmentRecord(categoryOrId);
      if (!rec && !options.item && !options.garment && !options.photo) {
        const error = new Error(`Unknown garment ID: ${categoryOrId}`);
        this.emit(TRY_ON_EVENTS.ERROR, { error, input: categoryOrId });
        return { success: false, error: error.message };
      }
      category = rec ? rec.category : (options.category || GARMENT_CATEGORIES.TOP);
      garmentId = rec ? rec.id : categoryOrId;
    }

    let record = getGarmentRecord(garmentId);
    const hasRichOptions = !!(options && (
      options.item || options.garment || options.photo || options.photoFront || options.structuredGarment
    ));
    if (!record || (!GARMENT_CATALOG[garmentId] && hasRichOptions)) {
      if (hasRichOptions || options.name || options.color) {
        const mergedItemData = Object.assign(
          {},
          options,
          options.item || options.garment || {},
          {
            id: garmentId,
            category: (options.item || options.garment || {}).category || category || options.category
          }
        );
        if (!mergedItemData.name) mergedItemData.name = garmentId;
        record = registerDynamicGarment(mergedItemData);
      } else {
        const error = new Error(`Garment not found in catalog: [${garmentId}]`);
        this.emit(TRY_ON_EVENTS.ERROR, { error, category, garmentId });
        return { success: false, error: error.message };
      }
    }

    const previousId = this.equippedOutfit[category];
    this.equippedOutfit[category] = record.id;

    if (this.options.autoApplyToAvatar) {
      this.applyGarmentToAvatar(record);
    }

    const payload = {
      category,
      garmentId: record.id,
      garment: record,
      previousId,
      outfit: this.getEquippedOutfit()
    };

    if (!options.silent) {
      if (previousId && previousId !== record.id) {
        this.emit(TRY_ON_EVENTS.REPLACE, payload);
      }
      this.emit(TRY_ON_EVENTS.EQUIP, payload);
    }

    return { success: true, ...payload };
  }

  replaceGarment(category, newGarmentId) {
    return this.equipGarment(category, newGarmentId);
  }

  removeGarment(category, options = {}) {
    if (!this.equippedOutfit[category]) {
      return { success: false, message: `No garment equipped in slot: ${category}` };
    }

    const previousId = this.equippedOutfit[category];
    const previousRecord = getGarmentRecord(previousId);
    this.equippedOutfit[category] = null;

    if (this.options.autoApplyToAvatar) {
      this.resetCategoryOnAvatar(category);
    }

    const payload = {
      category,
      removedId: previousId,
      removedGarment: previousRecord,
      outfit: this.getEquippedOutfit()
    };

    if (!options.silent) {
      this.emit(TRY_ON_EVENTS.REMOVE, payload);
    }

    return { success: true, ...payload };
  }

  resetTryOn(options = {}) {
    this.equippedOutfit = {
      [GARMENT_CATEGORIES.TOP]: null,
      [GARMENT_CATEGORIES.BOTTOM]: null,
      [GARMENT_CATEGORIES.SHOES]: null,
      [GARMENT_CATEGORIES.ACCESSORY]: null
    };

    this.initializeOutfit(this.options.initialOutfit);

    if (!options.silent) {
      this.emit(TRY_ON_EVENTS.RESET, { outfit: this.getEquippedOutfit() });
    }

    return { success: true, outfit: this.getEquippedOutfit() };
  }

  applyCurrentOutfitToAvatar() {
    Object.values(this.equippedOutfit).forEach((garmentId) => {
      if (garmentId) {
        const record = getGarmentRecord(garmentId);
        if (record) {
          this.applyGarmentToAvatar(record);
        }
      }
    });
  }

  applyGarmentToAvatar(garmentRecord) {
    if (!this.avatarModel) {
      if (typeof window !== 'undefined' && window.Studio3D && window.Studio3D.avatarModel) {
        this.avatarModel = window.Studio3D.avatarModel;
      }
    }
    if (!this.avatarModel && typeof window !== 'undefined' && window.Studio3D && window.Studio3D.gltfAvatarGroup) {
      this.avatarModel = { gltfAvatarGroup: window.Studio3D.gltfAvatarGroup };
    }
    if (!this.avatarModel) return;

    const materials = this.avatarModel.materials;
    const rig = this.avatarModel.rig;

    switch (garmentRecord.category) {
      case GARMENT_CATEGORIES.TOP: {
        if (materials && materials.tankMat) {
          if (garmentRecord.color !== undefined) {
            if (typeof materials.tankMat.color?.setHex === 'function') {
              materials.tankMat.color.setHex(garmentRecord.color);
            } else if (materials.tankMat.color) {
              materials.tankMat.color = garmentRecord.color;
            }
          }
          if (garmentRecord.roughness !== undefined) {
            materials.tankMat.roughness = garmentRecord.roughness;
          }
          if (garmentRecord.metalness !== undefined) {
            materials.tankMat.metalness = garmentRecord.metalness;
          }
          materials.tankMat.needsUpdate = true;
        }

        // Apply scale multiplier if specified and meshTarget exists
        if (rig && rig.chestGroup && garmentRecord.scaleMultiplier) {
          const targetMesh = rig.chestGroup.getObjectByName('AvatarTop');
          if (targetMesh && targetMesh.scale) {
            targetMesh.scale.set(
              garmentRecord.scaleMultiplier.x || 1,
              garmentRecord.scaleMultiplier.y || 1,
              garmentRecord.scaleMultiplier.z || 1
            );
          }
        }
        break;
      }

      case GARMENT_CATEGORIES.BOTTOM: {
        if (materials && materials.trouserMat) {
          if (garmentRecord.color !== undefined) {
            if (typeof materials.trouserMat.color?.setHex === 'function') {
              materials.trouserMat.color.setHex(garmentRecord.color);
            } else if (materials.trouserMat.color) {
              materials.trouserMat.color = garmentRecord.color;
            }
          }
          if (garmentRecord.roughness !== undefined) {
            materials.trouserMat.roughness = garmentRecord.roughness;
          }
          if (garmentRecord.metalness !== undefined) {
            materials.trouserMat.metalness = garmentRecord.metalness;
          }
          materials.trouserMat.needsUpdate = true;
        }
        break;
      }

      case GARMENT_CATEGORIES.SHOES: {
        if (materials && materials.sneakerMat) {
          if (garmentRecord.color !== undefined) {
            if (typeof materials.sneakerMat.color?.setHex === 'function') {
              materials.sneakerMat.color.setHex(garmentRecord.color);
            } else if (materials.sneakerMat.color) {
              materials.sneakerMat.color = garmentRecord.color;
            }
          }
          if (garmentRecord.roughness !== undefined) {
            materials.sneakerMat.roughness = garmentRecord.roughness;
          }
          if (garmentRecord.metalness !== undefined) {
            materials.sneakerMat.metalness = garmentRecord.metalness;
          }
          materials.sneakerMat.needsUpdate = true;
        }
        break;
      }

      default:
        break;
    }

    // 2. Direct Image-Driven 3D Reconstruction onto Rigged Mannequin GLB (avatar_female.glb / avatar_male.glb)
    const gltfModel = this.avatarModel.gltfAvatarGroup ||
                      (this.avatarModel.assets && this.avatarModel.assets.activeModel) ||
                      (typeof window !== 'undefined' && window.Studio3D && window.Studio3D.avatarModel && window.Studio3D.avatarModel.gltfAvatarGroup) ||
                      (typeof window !== 'undefined' && window.Studio3D && window.Studio3D.gltfAvatarGroup);

    if (gltfModel && typeof gltfModel.traverse === 'function') {
      const T = (typeof window !== 'undefined' ? window.THREE : null) || this.THREE;
      if (!this.textureSynthesizer && T) this.textureSynthesizer = new GarmentTextureSynthesizer(T);
      if (!this.reconstructor3D && T) this.reconstructor3D = new GarmentReconstructor3D(T);

      // Clean male GLB stray hand vertices inside Wolf3D_Outfit_Bottom so trousers never color hands
      if (T && this.reconstructor3D && typeof this.reconstructor3D.sanitizeBottomHandOverlap === 'function') {
        this.reconstructor3D.sanitizeBottomHandOverlap(gltfModel, T);
      }

      const photoFront = garmentRecord.photoFront || garmentRecord.photo || null;
      const catalogRec = getGarmentRecord(garmentRecord.id) || garmentRecord;
      const targetColor = (catalogRec && catalogRec.color !== undefined) ? catalogRec.color : (
        (garmentRecord && garmentRecord.color !== undefined) ? garmentRecord.color : (
          garmentRecord.hdColor?.hex ? parseInt(garmentRecord.hdColor.hex.replace('#', ''), 16) : null
        )
      );
      const isUserCutout = !!(garmentRecord.isUserUploaded || (typeof photoFront === 'string' && (photoFront.startsWith('data:') || photoFront.includes('blob:'))));

      const sg = garmentRecord.structuredGarment || {};
      const materialType = sg.material_appearance || garmentRecord.material || 'cotton';
      const pbrHints = sg.pbrHints || {};
      const baseRoughness = pbrHints.roughness !== undefined ? pbrHints.roughness : ((catalogRec && catalogRec.roughness !== undefined) ? catalogRec.roughness : 0.68);
      const baseMetalness = pbrHints.metalness !== undefined ? pbrHints.metalness : ((catalogRec && catalogRec.metalness !== undefined) ? catalogRec.metalness : 0.02);
      const bumpScale = pbrHints.bumpScale !== undefined ? pbrHints.bumpScale : 0.0028;

      const isTop = (garmentRecord.category === GARMENT_CATEGORIES.TOP);
      const isBottom = (garmentRecord.category === GARMENT_CATEGORIES.BOTTOM);
      const isShoes = (garmentRecord.category === GARMENT_CATEGORIES.SHOES);

      const isSkirt = isBottom && (
        (garmentRecord.id && garmentRecord.id.toLowerCase().includes('skirt')) ||
        (garmentRecord.name && garmentRecord.name.toLowerCase().includes('skirt')) ||
        garmentRecord.silhouette === 'skirt' ||
        sg.silhouette === 'skirt' ||
        sg.subcategory === 'pleated_skirt' ||
        (catalogRec && catalogRec.id && catalogRec.id.toLowerCase().includes('skirt')) ||
        (catalogRec && catalogRec.name && catalogRec.name.toLowerCase().includes('skirt'))
      );

      // Collect target meshes once before mutating scene graph
      const matchedMeshes = [];
      gltfModel.traverse((child) => {
        if (!child.isMesh) return;
        child.frustumCulled = false;
        const name = child.name || '';
        if (isTop && (name.includes('Shirt') || name.includes('Sweater') || name.includes('Outfit_Top') || name === 'Wolf3D_Outfit_Top' || name.includes('Zipper') || name.includes('Collar'))) {
          matchedMeshes.push(child);
        } else if (isBottom && (name.includes('Pants') || name.includes('Outfit_Bottom') || name === 'Wolf3D_Outfit_Bottom' || name.includes('Trousers'))) {
          matchedMeshes.push(child);
        } else if (isShoes && (name.includes('Sneakers') || name.includes('Shoes') || name.includes('Footwear') || name.includes('Sole'))) {
          matchedMeshes.push(child);
        }
      });

      if (isTop && T) {
        const bumpMap = this.textureSynthesizer ? this.textureSynthesizer.getFabricBumpTexture(materialType, T) : null;
        let activeTopMat = null;

        if (isUserCutout && T.CanvasTexture && this.textureSynthesizer) {
          const synthesizedTex = this.textureSynthesizer.createTexture(garmentRecord, T);
          if (synthesizedTex) {
            activeTopMat = new T.MeshStandardMaterial({
              color: 0xFFFFFF,
              map: synthesizedTex,
              bumpMap: bumpMap || null,
              bumpScale: bumpMap ? bumpScale : 0,
              roughness: baseRoughness,
              metalness: baseMetalness,
              side: T.DoubleSide
            });
          }
        } else if (typeof photoFront === 'string' && photoFront.length > 0 && T.CanvasTexture && this.textureSynthesizer && garmentRecord.usePhotoProjection) {
          const synthesizedTex = this.textureSynthesizer.createTexture(garmentRecord, T);
          if (synthesizedTex) {
            activeTopMat = new T.MeshStandardMaterial({
              color: 0xFFFFFF,
              map: synthesizedTex,
              bumpMap: bumpMap || null,
              bumpScale: bumpMap ? bumpScale : 0,
              roughness: baseRoughness,
              metalness: baseMetalness,
              side: T.DoubleSide
            });
          }
        }

        if (!activeTopMat) {
          const topColor = targetColor !== null ? targetColor : 0xF5F2EB;
          activeTopMat = new T.MeshStandardMaterial({
            color: topColor,
            bumpMap: bumpMap || null,
            bumpScale: bumpMap ? bumpScale : 0,
            roughness: baseRoughness,
            metalness: baseMetalness,
            side: T.DoubleSide
          });
        }
        activeTopMat._isClonedGarment = true;

        // Reconstruct true 3D garment mesh adapted to live mannequin anatomy & extracted attributes
        const reconstructed = (this.reconstructor3D && T.BufferGeometry && typeof gltfModel.add === 'function')
          ? this.reconstructor3D.reconstructTopGarment(gltfModel, garmentRecord, activeTopMat, T)
          : null;

        matchedMeshes.forEach((child) => {
          child.material = activeTopMat;
          child.material.needsUpdate = true;
          if (reconstructed) {
            // Reconstructed 3D garment replaces skin-tight generic Wolf3D_Outfit_Top cleanly
            child.visible = false;
          }
        });
        return;
      }

      if (isBottom && T) {
        const skirtColor = targetColor !== null ? targetColor : 0x1E1E22;
        const bumpMap = this.textureSynthesizer ? this.textureSynthesizer.getFabricBumpTexture(materialType, T) : null;
        let skirtMesh = gltfModel.getObjectByName('AvatarSkirt_Procedural');
        let legsMesh = gltfModel.getObjectByName('AvatarLegs_Procedural');

        if (isSkirt) {
          if (!skirtMesh) {
            skirtMesh = this.createProceduralSkirt(T, gltfModel);
          }
          if (skirtMesh) {
            skirtMesh.visible = true;
            if (isUserCutout && T.CanvasTexture && this.textureSynthesizer) {
              const skirtTex = this.textureSynthesizer.createTexture(garmentRecord, T);
              skirtMesh.material = new T.MeshStandardMaterial({
                color: 0xFFFFFF,
                map: skirtTex,
                bumpMap: bumpMap || null,
                bumpScale: bumpMap ? bumpScale : 0,
                roughness: 0.62,
                metalness: 0.02,
                side: T.DoubleSide
              });
            } else if (skirtMesh.material) {
              skirtMesh.material.map = null;
              skirtMesh.material.color.setHex(skirtColor);
              skirtMesh.material.roughness = (catalogRec && catalogRec.roughness !== undefined) ? catalogRec.roughness : 0.62;
              skirtMesh.material.metalness = (catalogRec && catalogRec.metalness !== undefined) ? catalogRec.metalness : 0.02;
              skirtMesh.material.needsUpdate = true;
            }
          }

          if (!legsMesh) {
            legsMesh = this.createProceduralLegs(T, gltfModel);
          }
          if (legsMesh) legsMesh.visible = true;

          matchedMeshes.forEach((child) => { child.visible = false; });
          return;
        } else {
          if (skirtMesh) skirtMesh.visible = false;
          if (legsMesh) legsMesh.visible = false;

          matchedMeshes.forEach((child) => {
            child.visible = true;
            if (isUserCutout && T.CanvasTexture && this.textureSynthesizer && this.reconstructor3D) {
              this.reconstructor3D.applyCleanBottomUVs(child);
              const pantTex = this.textureSynthesizer.createTexture(garmentRecord, T);
              const pantMat = new T.MeshStandardMaterial({
                color: 0xFFFFFF,
                map: pantTex,
                bumpMap: bumpMap || null,
                bumpScale: bumpMap ? bumpScale : 0,
                roughness: (catalogRec && catalogRec.roughness !== undefined) ? catalogRec.roughness : 0.72,
                metalness: 0.02
              });
              pantMat._isClonedGarment = true;
              child.material = pantMat;
              child.material.needsUpdate = true;
            } else {
              const pantsColor = targetColor !== null ? targetColor : 0xC2B299;
              const pantsMat = new T.MeshStandardMaterial({
                color: pantsColor,
                bumpMap: bumpMap || null,
                bumpScale: bumpMap ? bumpScale : 0,
                roughness: (catalogRec && catalogRec.roughness !== undefined) ? catalogRec.roughness : 0.72,
                metalness: (catalogRec && catalogRec.metalness !== undefined) ? catalogRec.metalness : 0.02
              });
              pantsMat._isClonedGarment = true;
              child.material = pantsMat;
              child.material.needsUpdate = true;
            }
          });
          return;
        }
      }

      if (isShoes && T) {
        const shoeColor = targetColor !== null ? targetColor : 0xF8F8F8;
        matchedMeshes.forEach((child) => {
          const shoeMat = new T.MeshStandardMaterial({
            color: shoeColor,
            roughness: (catalogRec && catalogRec.roughness !== undefined) ? catalogRec.roughness : 0.40,
            metalness: (catalogRec && catalogRec.metalness !== undefined) ? catalogRec.metalness : 0.05
          });
          shoeMat._isClonedGarment = true;
          child.material = shoeMat;
          child.material.needsUpdate = true;
        });
      }
    }
  }

  createProceduralSkirt(THREE, gltfModel) {
    if (!THREE || !gltfModel) return null;
    let skirt = gltfModel.getObjectByName('AvatarSkirt_Procedural');
    if (skirt) return skirt;

    // Sample anatomy so skirt adapts seamlessly to BOTH female (h~1.0) and male (h~1.9) scale!
    const anatomy = this.reconstructor3D ? this.reconstructor3D.sampleMannequinAnatomy(gltfModel) : null;
    const scaleFactor = anatomy ? (anatomy.torsoH / 0.319) : 1.0;
    const waistTopY = anatomy ? anatomy.topYMin : 0.04;

    const height = 0.28 * scaleFactor;
    const radialSegments = 48;
    const heightSegments = 16;
    const topR = 0.108 * scaleFactor;
    const botR = 0.195 * scaleFactor;
    const geom = new THREE.CylinderGeometry(topR, botR, height, radialSegments, heightSegments, true);
    const pos = geom.attributes.position;
    const uvs = geom.attributes.uv;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const v = (height / 2 - y) / height;
      const angle = Math.atan2(z, x);
      const ellipseX = 1.08 + v * 0.22;
      const ellipseZ = 0.76 + v * 0.20;
      const pleats = 1.0 + Math.sin(angle * 32) * 0.035 * Math.pow(v, 1.2);
      const radius = (0.106 * scaleFactor * (1 - v) + 0.192 * scaleFactor * v) * pleats;
      pos.setX(i, Math.cos(angle) * radius * ellipseX);
      pos.setZ(i, Math.sin(angle) * radius * ellipseZ + 0.003 * scaleFactor);

      // Clean Front/Back quadrant UVs so uploaded skirt images map cleanly!
      if (uvs) {
        const isFront = Math.sin(angle) >= 0;
        const uLinear = isFront ? (0.5 + 0.5 * Math.cos(angle)) : (0.5 - 0.5 * Math.cos(angle));
        const u0 = isFront ? 0.02 : 0.52;
        uvs.setXY(i, u0 + uLinear * 0.46, 0.52 + (1 - v) * 0.46);
      }
    }
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x1E1E22,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    skirt = new THREE.Mesh(geom, mat);
    skirt.name = 'AvatarSkirt_Procedural';
    skirt.position.set(0, waistTopY - height * 0.42, 0);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    gltfModel.add(skirt);
    return skirt;
  }

  createProceduralLegs(THREE, gltfModel) {
    if (!THREE || !gltfModel) return null;
    let legsGroup = gltfModel.getObjectByName('AvatarLegs_Procedural');
    if (legsGroup) return legsGroup;

    const anatomy = this.reconstructor3D ? this.reconstructor3D.sampleMannequinAnatomy(gltfModel) : null;
    const scaleFactor = anatomy ? (anatomy.torsoH / 0.319) : 1.0;
    const legCenterY = anatomy ? (anatomy.botYMin + (anatomy.topYMin - anatomy.botYMin) * 0.28) : -0.280;

    legsGroup = new THREE.Group();
    legsGroup.name = 'AvatarLegs_Procedural';

    const legHeight = 0.24 * scaleFactor;
    const legGeo = new THREE.CylinderGeometry(0.027 * scaleFactor, 0.019 * scaleFactor, legHeight, 24, 1, false);
    const tightsMat = new THREE.MeshStandardMaterial({
      color: 0x222226,
      roughness: 0.55,
      metalness: 0.02
    });

    const leftLeg = new THREE.Mesh(legGeo, tightsMat);
    leftLeg.name = 'AvatarLeg_Left';
    leftLeg.position.set(-0.046 * scaleFactor, legCenterY, 0.005 * scaleFactor);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    legsGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo.clone(), tightsMat);
    rightLeg.name = 'AvatarLeg_Right';
    rightLeg.position.set(0.046 * scaleFactor, legCenterY, 0.005 * scaleFactor);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;
    legsGroup.add(rightLeg);

    gltfModel.add(legsGroup);
    return legsGroup;
  }

  createProceduralSleeves(THREE, gltfModel, material) {
    if (!THREE || !gltfModel) return null;
    let sleevesGroup = gltfModel.getObjectByName('AvatarSleeves_Procedural');
    if (sleevesGroup) return sleevesGroup;

    sleevesGroup = new THREE.Group();
    sleevesGroup.name = 'AvatarSleeves_Procedural';

    const sleeveHeight = 0.23;
    const sleeveGeo = new THREE.CylinderGeometry(0.038, 0.027, sleeveHeight, 24, 1, true);
    const defaultMat = material || new THREE.MeshStandardMaterial({
      color: 0xF5F2EB,
      roughness: 0.65,
      metalness: 0.02
    });

    // Left Sleeve (runs along left arm angled ~24 deg)
    const leftSleeve = new THREE.Mesh(sleeveGeo, defaultMat);
    leftSleeve.name = 'AvatarSleeve_Left';
    leftSleeve.position.set(-0.198, 0.125, -0.005);
    leftSleeve.rotation.z = 0.42;
    leftSleeve.castShadow = true;
    leftSleeve.receiveShadow = true;
    sleevesGroup.add(leftSleeve);

    // Right Sleeve (runs along right arm angled ~ -24 deg)
    const rightSleeve = new THREE.Mesh(sleeveGeo.clone(), defaultMat);
    rightSleeve.name = 'AvatarSleeve_Right';
    rightSleeve.position.set(0.198, 0.125, -0.005);
    rightSleeve.rotation.z = -0.42;
    rightSleeve.castShadow = true;
    rightSleeve.receiveShadow = true;
    sleevesGroup.add(rightSleeve);

    gltfModel.add(sleevesGroup);
    return sleevesGroup;
  }

  resetCategoryOnAvatar(category) {
    if (!this.avatarModel) return;
    const gltfModel = this.avatarModel.gltfAvatarGroup ||
                      (this.avatarModel.assets && this.avatarModel.assets.activeModel) ||
                      (typeof window !== 'undefined' && window.Studio3D && window.Studio3D.gltfAvatarGroup);

    if (gltfModel && typeof gltfModel.getObjectByName === 'function') {
      if (category === GARMENT_CATEGORIES.BOTTOM || !category) {
        const skirtMesh = gltfModel.getObjectByName('AvatarSkirt_Procedural');
        if (skirtMesh) skirtMesh.visible = false;
        const legsMesh = gltfModel.getObjectByName('AvatarLegs_Procedural');
        if (legsMesh) legsMesh.visible = false;
        gltfModel.traverse((c) => {
          if (c.isMesh && (c.name.includes('Bottom') || c.name.includes('Pants') || c.name.includes('Trousers'))) {
            c.visible = true;
          }
        });
      }
      if (category === GARMENT_CATEGORIES.TOP || !category) {
        const sleevesMesh = gltfModel.getObjectByName('AvatarSleeves_Procedural');
        if (sleevesMesh) sleevesMesh.visible = false;
        const reconGroup = gltfModel.getObjectByName('AvatarGarment_Reconstructed_Top');
        if (reconGroup) {
          reconGroup.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
          gltfModel.remove(reconGroup);
        }
        const skinBridge = gltfModel.getObjectByName('AvatarBodySkin_Bridge');
        if (skinBridge) skinBridge.visible = false;
        gltfModel.traverse((c) => {
          if (c.isMesh && (c.name.includes('Shirt') || c.name.includes('Sweater') || c.name.includes('Outfit_Top') || c.name === 'Wolf3D_Outfit_Top')) {
            c.visible = true;
          }
        });
      }
    }
    const defaultId = DEFAULT_OUTFIT[category];
    if (defaultId) {
      const record = getGarmentRecord(defaultId);
      if (record) {
        this.applyGarmentToAvatar(record);
      }
    }
  }

  dispose() {
    this.listeners.clear();
    this.avatarModel = null;
    this.equippedOutfit = {
      [GARMENT_CATEGORIES.TOP]: null,
      [GARMENT_CATEGORIES.BOTTOM]: null,
      [GARMENT_CATEGORIES.SHOES]: null,
      [GARMENT_CATEGORIES.ACCESSORY]: null
    };
  }
}

export function createVirtualTryOn(avatarModel, options, THREE) {
  return new VirtualTryOn(avatarModel, options, THREE);
}
