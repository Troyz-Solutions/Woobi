const fs = require('fs');

const buf = fs.readFileSync('assets/models/avatar_female.glb');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
const binChunkOffset = 20 + jsonLen + 8;

const mesh = gltf.meshes.find(m => m.name === 'Wolf3D_Outfit_Top');
const prim = mesh.primitives[0];
const idxAcc = gltf.accessors[prim.indices];
const idxBv = gltf.bufferViews[idxAcc.bufferView];
const idxOffset = binChunkOffset + (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);

const uvAcc = gltf.accessors[prim.attributes['TEXCOORD_0']];
const uvBv = gltf.bufferViews[uvAcc.bufferView];
const uvOffset = binChunkOffset + (uvBv.byteOffset || 0) + (uvAcc.byteOffset || 0);
const uvView = new DataView(buf.buffer, buf.byteOffset + uvOffset, uvAcc.count * 8);

const posAcc = gltf.accessors[prim.attributes['POSITION']];
const posBv = gltf.bufferViews[posAcc.bufferView];
const posOffset = binChunkOffset + (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
const posView = new DataView(buf.buffer, buf.byteOffset + posOffset, posAcc.count * 12);

const is16Bit = idxAcc.componentType === 5123;
const idxView = new DataView(buf.buffer, buf.byteOffset + idxOffset, idxAcc.count * (is16Bit ? 2 : 4));

let frontUV = { minU: 1, maxU: 0, minV: 1, maxV: 0, count: 0 };
let backUV = { minU: 1, maxU: 0, minV: 1, maxV: 0, count: 0 };
let leftArmUV = { minU: 1, maxU: 0, minV: 1, maxV: 0, count: 0 };
let rightArmUV = { minU: 1, maxU: 0, minV: 1, maxV: 0, count: 0 };

for (let i = 0; i < idxAcc.count; i++) {
  const vIdx = is16Bit ? idxView.getUint16(i * 2, true) : idxView.getUint32(i * 4, true);
  const u = uvView.getFloat32(vIdx * 8, true);
  const v = uvView.getFloat32(vIdx * 8 + 4, true);
  const x = posView.getFloat32(vIdx * 12, true);
  const y = posView.getFloat32(vIdx * 12 + 4, true);
  const z = posView.getFloat32(vIdx * 12 + 8, true);

  if (z > 0.03 && Math.abs(x) < 0.12) {
    if (u < frontUV.minU) frontUV.minU = u;
    if (u > frontUV.maxU) frontUV.maxU = u;
    if (v < frontUV.minV) frontUV.minV = v;
    if (v > frontUV.maxV) frontUV.maxV = v;
    frontUV.count++;
  } else if (z < -0.03 && Math.abs(x) < 0.12) {
    if (u < backUV.minU) backUV.minU = u;
    if (u > backUV.maxU) backUV.maxU = u;
    if (v < backUV.minV) backUV.minV = v;
    if (v > backUV.maxV) backUV.maxV = v;
    backUV.count++;
  } else if (x < -0.15) {
    if (u < leftArmUV.minU) leftArmUV.minU = u;
    if (u > leftArmUV.maxU) leftArmUV.maxU = u;
    if (v < leftArmUV.minV) leftArmUV.minV = v;
    if (v > leftArmUV.maxV) leftArmUV.maxV = v;
    leftArmUV.count++;
  } else if (x > 0.15) {
    if (u < rightArmUV.minU) rightArmUV.minU = u;
    if (u > rightArmUV.maxU) rightArmUV.maxU = u;
    if (v < rightArmUV.minV) rightArmUV.minV = v;
    if (v > rightArmUV.maxV) rightArmUV.maxV = v;
    rightArmUV.count++;
  }
}

console.log('Front Torso UV bounds:', frontUV);
console.log('Back Torso UV bounds:', backUV);
console.log('Left Sleeve UV bounds:', leftArmUV);
console.log('Right Sleeve UV bounds:', rightArmUV);
