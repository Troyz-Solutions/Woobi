/**
 * Woobi 3D Studio - Vanity Materials
 * Material definitions for the Calacatta Gold marble tabletop, champagne-brass framing,
 * mirror glass surface, 360° LED halo ring, perfume glass, and bouclé upholstery.
 */

export class VanityMaterials {
  static createMarbleMaterial(THREE, marbleTexture = null, bumpTexture = null) {
    return new THREE.MeshStandardMaterial({
      map: marbleTexture || null,
      bumpMap: bumpTexture || null,
      bumpScale: 0.003,
      roughness: 0.18,
      metalness: 0.04,
      color: 0xFAF7F2 // Luminous Italian Calacatta Gold polished marble
    });
  }

  static createLegsMaterial(THREE) {
    return new THREE.MeshStandardMaterial({
      color: 0xD8BD8A, // Architectural champagne satin brushed brass
      metalness: 0.88,
      roughness: 0.22
    });
  }

  static createBrassMaterial(THREE) {
    return new THREE.MeshStandardMaterial({
      color: 0xD8BE8C, // Luxurious French champagne satin brass
      metalness: 0.90,
      roughness: 0.18
    });
  }

  static createPolishedGoldMaterial(THREE) {
    return new THREE.MeshStandardMaterial({
      color: 0xE2C48E, // High-specular Parisian brushed gold
      metalness: 0.92,
      roughness: 0.14
    });
  }

  static createLedGlowMaterial(THREE) {
    return new THREE.MeshBasicMaterial({
      color: 0xFFECD4 // 3000K warm diffused continuous LED radiance
    });
  }

  static createMirrorMaterial(THREE, reflectionTexture = null) {
    if (reflectionTexture) {
      if (typeof THREE.MeshBasicMaterial !== 'undefined') {
        return new THREE.MeshBasicMaterial({
          map: reflectionTexture,
          toneMapped: false
        });
      }
      return new THREE.MeshStandardMaterial({
        map: reflectionTexture,
        color: 0xFFFFFF,
        roughness: 0.02,
        metalness: 0.05
      });
    }

    let fallbackMap = null;
    try {
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, 512, 1024);
          grad.addColorStop(0.0, '#FFFFFF');
          grad.addColorStop(0.12, '#FBF7F0');
          grad.addColorStop(0.35, '#EFE6D9');
          grad.addColorStop(0.65, '#E5D8C6');
          grad.addColorStop(1.0, '#D9C8B2');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 512, 1024);

          const spotGrad = ctx.createRadialGradient(256, 360, 15, 256, 360, 240);
          spotGrad.addColorStop(0.0, 'rgba(255, 252, 242, 0.75)');
          spotGrad.addColorStop(0.45, 'rgba(250, 240, 222, 0.40)');
          spotGrad.addColorStop(1.0, 'rgba(240, 230, 210, 0.0)');
          ctx.fillStyle = spotGrad;
          ctx.fillRect(0, 0, 512, 1024);

          const edgeGrad = ctx.createLinearGradient(0, 0, 512, 0);
          edgeGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.55)');
          edgeGrad.addColorStop(0.06, 'rgba(255, 255, 255, 0.0)');
          edgeGrad.addColorStop(0.94, 'rgba(255, 255, 255, 0.0)');
          edgeGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.35)');
          ctx.fillStyle = edgeGrad;
          ctx.fillRect(0, 0, 512, 1024);

          fallbackMap = new THREE.CanvasTexture(canvas);
          fallbackMap.generateMipmaps = true;
          fallbackMap.minFilter = THREE.LinearMipmapLinearFilter;
        }
      }
    } catch (e) {}

    if (fallbackMap && typeof THREE.MeshBasicMaterial !== 'undefined') {
      return new THREE.MeshBasicMaterial({
        map: fallbackMap,
        toneMapped: false
      });
    }

    return new THREE.MeshStandardMaterial({
      color: 0xFAF4EB,
      emissive: 0xEDE2D2,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.08
    });
  }

  static createMirrorBackMaterial(THREE) {
    return new THREE.MeshStandardMaterial({
      color: 0x2A241E,
      roughness: 0.60
    });
  }

  static createGlassMaterial(THREE, isAmber = false) {
    if (isAmber) {
      return new THREE.MeshStandardMaterial({
        color: 0xC88546,
        roughness: 0.12,
        metalness: 0.20,
        transparent: true,
        opacity: 0.85
      });
    }
    return new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.75
    });
  }

  static createBoucleMaterial(THREE, wovenTexture = null) {
    return new THREE.MeshStandardMaterial({
      map: wovenTexture || null,
      color: 0xF5EFEB, // Luxurious cream bouclé upholstery
      roughness: 0.85,
      metalness: 0.02
    });
  }
}

export default VanityMaterials;
