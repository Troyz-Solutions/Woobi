global.self = global;
global.window = global;
const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

function testLoad(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  
  return new Promise((resolve, reject) => {
    loader.parse(arrayBuffer, '', (gltf) => {
      console.log(`Loaded ${path.basename(glbPath)} successfully!`);
      const scene = gltf.scene;
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      console.log('  BBox MIN:', box.min);
      console.log('  BBox MAX:', box.max);
      console.log('  BBox SIZE:', size);
      console.log('  BBox CENTER:', center);
      
      scene.traverse((child) => {
        if (child.isMesh) {
          console.log(`  Mesh: ${child.name}, geom attrs:`, Object.keys(child.geometry.attributes), `vert count: ${child.geometry.attributes.position.count}`);
          if (child.material) {
            console.log(`  Material: ${child.material.name}, map: ${!!child.material.map}`);
          }
        }
      });
      resolve(gltf);
    }, (err) => {
      console.error('Error parsing GLTF:', err);
      reject(err);
    });
  });
}

async function run() {
  await testLoad('S:/Fashion_App/3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb');
  await testLoad('S:/Fashion_App/3D - Mannequin By Astra/Final Male and Female mannique Outputs/Male_Mannique.glb');
}

run();
