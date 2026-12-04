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

const is16Bit = idxAcc.componentType === 5123;
const idxView = new DataView(buf.buffer, buf.byteOffset + idxOffset, idxAcc.count * (is16Bit ? 2 : 4));

let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">\n';
svg += '<rect width="1024" height="1024" fill="#111" />\n';

for (let i = 0; i < Math.min(idxAcc.count, 12000); i += 3) {
  const i1 = is16Bit ? idxView.getUint16(i * 2, true) : idxView.getUint32(i * 4, true);
  const i2 = is16Bit ? idxView.getUint16((i+1) * 2, true) : idxView.getUint32((i+1) * 4, true);
  const i3 = is16Bit ? idxView.getUint16((i+2) * 2, true) : idxView.getUint32((i+2) * 4, true);
  
  const u1 = (uvView.getFloat32(i1 * 8, true) * 1024).toFixed(1);
  const v1 = ((1 - uvView.getFloat32(i1 * 8 + 4, true)) * 1024).toFixed(1);
  const u2 = (uvView.getFloat32(i2 * 8, true) * 1024).toFixed(1);
  const v2 = ((1 - uvView.getFloat32(i2 * 8 + 4, true)) * 1024).toFixed(1);
  const u3 = (uvView.getFloat32(i3 * 8, true) * 1024).toFixed(1);
  const v3 = ((1 - uvView.getFloat32(i3 * 8 + 4, true)) * 1024).toFixed(1);
  
  svg += `<polygon points="${u1},${v1} ${u2},${v2} ${u3},${v3}" fill="none" stroke="rgba(0,255,180,0.3)" stroke-width="0.5" />\n`;
}
svg += '</svg>';
fs.writeFileSync('top_uv_sample.svg', svg);
console.log('Saved top_uv_sample.svg');
