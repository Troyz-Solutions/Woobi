import json
import struct
import numpy as np
import os

def partition_glb(src_path, dst_path, is_male=False):
    print(f"Partitioning {src_path} (is_male={is_male})...")
    with open(src_path, 'rb') as f:
        magic, version, total_length = struct.unpack('<4sII', f.read(12))
        chunk_len, chunk_type = struct.unpack('<II', f.read(8))
        gltf = json.loads(f.read(chunk_len).decode('utf-8'))
        bin_len, bin_type = struct.unpack('<II', f.read(8))
        bin_data = f.read(bin_len)

    # In our clean glTF:
    # Accessor 0: Indices (SCALAR)
    # Accessor 1: Position (VEC3)
    # Accessor 2: Normal (VEC3)
    # Accessor 3: Texcoord_0 (VEC2)
    # BufferViews:
    # BV 0: Indices
    # BV 1: Positions
    # BV 2: Normals
    # BV 3: Texcoords
    # BV 4: Image 0
    # BV 5: Image 1
    # (plus Image 2 if male)

    pos_acc = gltf['accessors'][1]
    pos_bv = gltf['bufferViews'][pos_acc['bufferView']]
    vert_count = pos_acc['count']
    positions = np.frombuffer(bin_data, dtype=np.float32, count=vert_count * 3, offset=pos_bv.get('byteOffset', 0)).reshape(-1, 3)

    norm_acc = gltf['accessors'][2]
    norm_bv = gltf['bufferViews'][norm_acc['bufferView']]
    normals = np.frombuffer(bin_data, dtype=np.float32, count=vert_count * 3, offset=norm_bv.get('byteOffset', 0)).reshape(-1, 3)

    uv_acc = gltf['accessors'][3]
    uv_bv = gltf['bufferViews'][uv_acc['bufferView']]
    uvs = np.frombuffer(bin_data, dtype=np.float32, count=vert_count * 2, offset=uv_bv.get('byteOffset', 0)).reshape(-1, 2)

    idx_acc = gltf['accessors'][0]
    idx_bv = gltf['bufferViews'][idx_acc['bufferView']]
    idx_count = idx_acc['count']
    indices = np.frombuffer(bin_data, dtype=np.uint32, count=idx_count, offset=idx_bv.get('byteOffset', 0)).reshape(-1, 3)

    tri_centers = positions[indices].mean(axis=1)
    tx = np.abs(tri_centers[:, 0])
    ty = tri_centers[:, 1]

    if not is_male:
        shoes_mask = (ty < -0.42)
        bottoms_mask = (ty >= -0.42) & (ty < 0.04) & ~((tx > 0.15) & (ty > -0.05))
        tops_mask = (ty >= 0.04) & (ty < 0.34) & ~((tx > 0.13) & (ty < 0.22))
        body_mask = ~(shoes_mask | bottoms_mask | tops_mask)
    else:
        shoes_mask = (ty < -0.80)
        bottoms_mask = (ty >= -0.80) & (ty < 0.08) & ~((tx > 0.26) & (ty > -0.10))
        tops_mask = (ty >= 0.08) & (ty < 0.65) & ~((tx > 0.22) & (ty < 0.45))
        body_mask = ~(shoes_mask | bottoms_mask | tops_mask)

    submeshes = [
        ("Wolf3D_Outfit_Top", tops_mask),
        ("Wolf3D_Outfit_Bottom", bottoms_mask),
        ("Wolf3D_Outfit_Footwear", shoes_mask),
        ("Wolf3D_Head", body_mask)
    ]

    # Preserve all image bufferViews from original bin_data
    images_data = []
    for img in gltf.get('images', []):
        ibv = gltf['bufferViews'][img['bufferView']]
        ioff = ibv.get('byteOffset', 0)
        ilen = ibv['byteLength']
        images_data.append(bin_data[ioff:ioff+ilen])

    # Reconstruct clean GLB with 4 submeshes
    new_bin_parts = []
    new_bvs = []
    current_offset = 0

    def add_bv(data, target=None):
        nonlocal current_offset
        pad = (4 - (current_offset % 4)) % 4
        if pad > 0:
            new_bin_parts.append(b'\x00' * pad)
            current_offset += pad
        bv = {'buffer': 0, 'byteOffset': current_offset, 'byteLength': len(data)}
        if target is not None:
            bv['target'] = target
        new_bvs.append(bv)
        new_bin_parts.append(data)
        current_offset += len(data)
        return len(new_bvs) - 1

    # BV 0: Positions
    bv_pos = add_bv(positions.tobytes(), target=34962)
    # BV 1: Normals
    bv_norm = add_bv(normals.tobytes(), target=34962)
    # BV 2: UVs
    bv_uv = add_bv(uvs.tobytes(), target=34962)

    # Shared vertex accessors:
    # Acc 0: Position
    acc_pos = 0
    # Acc 1: Normal
    acc_norm = 1
    # Acc 2: UV
    acc_uv = 2

    new_accessors = [
        {
            'bufferView': bv_pos,
            'byteOffset': 0,
            'componentType': 5126,
            'count': int(vert_count),
            'type': 'VEC3',
            'min': positions.min(axis=0).tolist(),
            'max': positions.max(axis=0).tolist()
        },
        {
            'bufferView': bv_norm,
            'byteOffset': 0,
            'componentType': 5126,
            'count': int(vert_count),
            'type': 'VEC3',
            'min': normals.min(axis=0).tolist(),
            'max': normals.max(axis=0).tolist()
        },
        {
            'bufferView': bv_uv,
            'byteOffset': 0,
            'componentType': 5126,
            'count': int(vert_count),
            'type': 'VEC2',
            'min': uvs.min(axis=0).tolist(),
            'max': uvs.max(axis=0).tolist()
        }
    ]

    # Create 4 materials (cloned from original base material so textures match)
    base_mat = gltf['materials'][0]
    new_materials = []
    mat_names = ["Top_Material", "Bottom_Material", "Footwear_Material", "Body_Material"]
    for i in range(4):
        m = json.loads(json.dumps(base_mat))
        m['name'] = mat_names[i]
        new_materials.append(m)

    new_meshes = []
    new_nodes = []

    for i, (name, mask) in enumerate(submeshes):
        sub_indices = indices[mask].flatten()
        idx_bytes = sub_indices.tobytes()
        bv_idx = add_bv(idx_bytes, target=34963)
        acc_idx = len(new_accessors)
        new_accessors.append({
            'bufferView': bv_idx,
            'byteOffset': 0,
            'componentType': 5125,
            'count': int(len(sub_indices)),
            'type': 'SCALAR'
        })
        new_meshes.append({
            'name': name,
            'primitives': [{
                'attributes': {
                    'POSITION': acc_pos,
                    'NORMAL': acc_norm,
                    'TEXCOORD_0': acc_uv
                },
                'indices': acc_idx,
                'material': i,
                'mode': 4
            }]
        })
        new_nodes.append({
            'name': name,
            'mesh': i
        })

    # Add image bufferViews
    new_images = []
    for i, img_bytes in enumerate(images_data):
        bv_img = add_bv(img_bytes)
        orig_img = gltf['images'][i]
        new_images.append({
            'mimeType': orig_img['mimeType'],
            'bufferView': bv_img
        })

    # Final padding
    final_pad = (4 - (current_offset % 4)) % 4
    if final_pad > 0:
        new_bin_parts.append(b'\x00' * final_pad)
        current_offset += final_pad

    new_bin = b''.join(new_bin_parts)

    new_gltf = {
        'asset': gltf.get('asset', {'version': '2.0'}),
        'buffers': [{'byteLength': len(new_bin)}],
        'bufferViews': new_bvs,
        'accessors': new_accessors,
        'materials': new_materials,
        'textures': gltf.get('textures', []),
        'images': new_images,
        'samplers': gltf.get('samplers', [{'wrapS': 10497, 'wrapT': 10497}]),
        'meshes': new_meshes,
        'nodes': new_nodes,
        'scenes': [{'nodes': list(range(len(new_nodes)))}],
        'scene': 0
    }

    new_json_str = json.dumps(new_gltf, separators=(',', ':'))
    new_json_bytes = new_json_str.encode('utf-8')
    json_pad = (4 - (len(new_json_bytes) % 4)) % 4
    if json_pad > 0:
        new_json_bytes += b' ' * json_pad

    header = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(new_json_bytes) + 8 + len(new_bin))
    json_chunk_header = struct.pack('<II', len(new_json_bytes), 0x4E4F534A)
    bin_chunk_header = struct.pack('<II', len(new_bin), 0x004E4942)

    with open(dst_path, 'wb') as f:
        f.write(header)
        f.write(json_chunk_header)
        f.write(new_json_bytes)
        f.write(bin_chunk_header)
        f.write(new_bin)

    print(f"Generated {dst_path}: {os.path.getsize(dst_path):,} bytes with 4 submeshes:")
    for name, mask in submeshes:
        print(f"  - {name}: {mask.sum():,} triangles")

if __name__ == '__main__':
    partition_glb('avatar_female.glb', 'avatar_female_4sub.glb', is_male=False)
    partition_glb('avatar_male.glb', 'avatar_male_4sub.glb', is_male=True)
