import json
import struct
import numpy as np

def check(glb_path):
    print("Checking", glb_path)
    with open(glb_path, 'rb') as f:
        f.read(12)
        chunk_len, _ = struct.unpack('<II', f.read(8))
        gltf = json.loads(f.read(chunk_len).decode('utf-8'))
        bin_len, _ = struct.unpack('<II', f.read(8))
        bin_data = f.read(bin_len)

    pos_acc = gltf['accessors'][0]
    bv = gltf['bufferViews'][pos_acc['bufferView']]
    positions = np.frombuffer(bin_data, dtype=np.float32, count=pos_acc['count']*3, offset=bv.get('byteOffset', 0)).reshape(-1, 3)

    for i, mesh in enumerate(gltf['meshes']):
        prim = mesh['primitives'][0]
        idx_acc = gltf['accessors'][prim['indices']]
        idx_bv = gltf['bufferViews'][idx_acc['bufferView']]
        indices = np.frombuffer(bin_data, dtype=np.uint32, count=idx_acc['count'], offset=idx_bv.get('byteOffset', 0))
        sub_pos = positions[indices]
        print(f"  {mesh['name']}: {len(indices)//3} tris, Y range [{sub_pos[:,1].min():.3f}, {sub_pos[:,1].max():.3f}], Z range [{sub_pos[:,2].min():.3f}, {sub_pos[:,2].max():.3f}]")

check('3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb')
check('3D - Mannequin By Astra/Final Male and Female mannique Outputs/Male_Mannique.glb')
