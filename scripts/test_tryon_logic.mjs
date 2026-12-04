import { VirtualTryOn } from '../modules/3d-studio-features/virtual-try-on/VirtualTryOn.js';

class MockMaterial {
  constructor(name = '') {
    this.name = name;
    this.color = {
      hex: 0xFFFFFF,
      setHex(h) { this.hex = h; },
      getHexString() { return this.hex.toString(16).padStart(6, '0'); }
    };
    this.map = { isTexture: true };
    this.roughness = 0.5;
    this.metalness = 0.0;
    this._isClonedGarment = false;
  }
  clone() {
    const m = new MockMaterial(this.name + '_clone');
    m.color.hex = this.color.hex;
    m.map = this.map;
    m.roughness = this.roughness;
    m.metalness = this.metalness;
    return m;
  }
}

class MockMesh {
  constructor(name) {
    this.name = name;
    this.isMesh = true;
    this.material = new MockMaterial(name + '_mat');
    this.visible = true;
  }
}

class MockGroup {
  constructor() {
    this.children = [];
  }
  traverse(cb) {
    this.children.forEach(c => cb(c));
  }
}

const gltfAvatarGroup = new MockGroup();
gltfAvatarGroup.children.push(new MockMesh('Wolf3D_Outfit_Top'));
gltfAvatarGroup.children.push(new MockMesh('Wolf3D_Outfit_Bottom'));
gltfAvatarGroup.children.push(new MockMesh('Wolf3D_Outfit_Footwear'));
gltfAvatarGroup.children.push(new MockMesh('Wolf3D_Head'));

const avatarModel = {
  gltfAvatarGroup,
  materials: {},
  rig: {}
};

const vto = new VirtualTryOn(avatarModel, {}, { Color: function(h) { return { hex: h }; } });

console.log('--- Initial Outfit (from DEFAULT_OUTFIT) ---');
gltfAvatarGroup.traverse(c => {
  console.log(c.name, 'Color:', c.material.color.getHexString(), 'Map:', !!c.material.map);
});

console.log('\n--- Equipping Navy Shirt ---');
const r = vto.equipGarment('top', 'navy_shirt');
console.log('Equip returned:', r.success, r.garmentId);

gltfAvatarGroup.traverse(c => {
  console.log(c.name, 'Color:', c.material.color.getHexString(), 'Map:', !!c.material.map);
});
