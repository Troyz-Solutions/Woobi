const fs = require('fs');

const buf = fs.readFileSync('assets/models/avatar_female.glb');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
const binChunkOffset = 20 + jsonLen + 8;

function analyzeMeshIslands(meshName) {
  const mesh = gltf.meshes.find(m => m.name === meshName);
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

  // Build 32x32 occupancy grid in UV space (0 to 1)
  const grid = new Uint32Array(32 * 32);
  for (let i = 0; i < idxAcc.count; i++) {
    const vIdx = is16Bit ? idxView.getUint16(i * 2, true) : idxView.getUint32(i * 4, true);
    const u = Math.max(0, Math.min(0.999, uvView.getFloat32(vIdx * 8, true)));
    const v = Math.max(0, Math.min(0.999, uvView.getFloat32(vIdx * 8 + 4, true)));
    const gx = Math.floor(u * 32);
    const gy = Math.floor(v * 32);
    grid[gy * 32 + gx]++;
  }

  // Print occupied bounding boxes
  let minGx = 32, maxGx = 0, minGy = 32, maxGy = 0;
  for (let gy = 0; gy < 32; gy++) {
    for (let gx = 0; gx < 32; gx++) {
      if (grid[gy * 32 + gx] > 0) {
        if (gx < minGx) minGx = gx;
        if (gx > maxGx) maxGx = gx;
        if (gy < minGy) minGy = gy;
        if (gy > maxGy) maxGy = gy;
      }
    }
  }
  console.log(meshName, 'Occupancy UV Grid:');
  console.log(`  U: [${(minGx / 32).toFixed(3)}, ${((maxGx + 1) / 32).toFixed(3)}] (pixels ${Math.round(minGx/32*2048)} to ${Math.round((maxGx+1)/32*2048)})`);
  console.log(`  V: [${(minGy / 32).toFixed(3)}, ${((maxGy + 1) / 32).toFixed(3)}] (pixels ${Math.round(minGy/32*2048)} to ${Math.round((maxGy+1)/32*2048)})`);
}

analyzeMeshIslands('Wolf3D_Outfit_Top');
analyzeMeshIslands('Wolf3D_Outfit_Bottom');
analyzeMeshIslands('Wolf3D_Outfit_Footwear');
analyzeMeshIslands('Wolf3D_Head');
