import json
import struct
import numpy as np

def clean_female_mannequin(src_path, dst_path):
    print(f"Reading {src_path}...")
    with open(src_path, 'rb') as f:
        magic, version, total_length = struct.unpack('<4sII', f.read(12))
        assert magic == b'glTF'
        assert version == 2
        chunk_len, chunk_type = struct.unpack('<II', f.read(8))
        assert chunk_type == 0x4E4F534A  # 'JSON'
        gltf = json.loads(f.read(chunk_len).decode('utf-8'))
        bin_len, bin_type = struct.unpack('<II', f.read(8))
        assert bin_type == 0x004E4942  # 'BIN\x00'
        bin_data = f.read(bin_len)

    # Accessors and BufferViews
    # In original:
    # Acc 0: SCALAR indices, count 6000000, bv 2
    # Acc 1: VEC3 position, count 1018348, bv 3 (offset 0, stride 20)
    # Acc 2: VEC2 texcoord, count 1018348, bv 3 (offset 12, stride 20)
    # Images:
    # Image 0: bv 0
    # Image 1: bv 1

    idx_bv_idx = gltf['accessors'][0]['bufferView']
    idx_bv = gltf['bufferViews'][idx_bv_idx]
    idx_offset = idx_bv.get('byteOffset', 0)
    idx_count = gltf['accessors'][0]['count']
    indices = np.frombuffer(bin_data, dtype=np.uint32, count=idx_count, offset=idx_offset)

    vert_bv_idx = gltf['accessors'][1]['bufferView']
    vert_bv = gltf['bufferViews'][vert_bv_idx]
    vert_offset = vert_bv.get('byteOffset', 0)
    vert_count = gltf['accessors'][1]['count']
    raw_verts = np.frombuffer(bin_data, dtype=np.float32, count=vert_count * 5, offset=vert_offset).reshape(-1, 5)

    positions = np.ascontiguousarray(raw_verts[:, :3], dtype=np.float32)
    uvs = np.ascontiguousarray(raw_verts[:, 3:5], dtype=np.float32)

    # Compute area-weighted vertex normals
    tris = indices.reshape(-1, 3)
    v0 = positions[tris[:, 0]]
    v1 = positions[tris[:, 1]]
    v2 = positions[tris[:, 2]]
    face_normals = np.cross(v1 - v0, v2 - v0)

    normals = np.zeros_like(positions, dtype=np.float32)
    np.add.at(normals, tris[:, 0], face_normals)
    np.add.at(normals, tris[:, 1], face_normals)
    np.add.at(normals, tris[:, 2], face_normals)

    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    lengths[lengths == 0] = 1.0
    normals /= lengths
    normals = np.ascontiguousarray(normals, dtype=np.float32)

    # Extract images from original bin_data
    img0_bv = gltf['bufferViews'][0]
    img0_bytes = bin_data[img0_bv.get('byteOffset', 0):img0_bv.get('byteOffset', 0) + img0_bv['byteLength']]

    img1_bv = gltf['bufferViews'][1]
    img1_bytes = bin_data[img1_bv.get('byteOffset', 0):img1_bv.get('byteOffset', 0) + img1_bv['byteLength']]

    # Prepare new binary chunks (4-byte aligned)
    idx_bytes = indices.tobytes()
    pos_bytes = positions.tobytes()
    norm_bytes = normals.tobytes()
    uv_bytes = uvs.tobytes()

    new_bin_parts = []
    new_bvs = []
    current_offset = 0

    def add_bv(data, target=None):
        nonlocal current_offset
        # 4-byte alignment
        pad = (4 - (current_offset % 4)) % 4
        if pad > 0:
            new_bin_parts.append(b'\x00' * pad)
            current_offset += pad

        bv = {
            'buffer': 0,
            'byteOffset': current_offset,
            'byteLength': len(data)
        }
        if target is not None:
            bv['target'] = target
        new_bvs.append(bv)
        new_bin_parts.append(data)
        current_offset += len(data)
        return len(new_bvs) - 1

    # BV 0: Indices (target 34963: ELEMENT_ARRAY_BUFFER)
    bv_idx = add_bv(idx_bytes, target=34963)
    # BV 1: Positions (target 34962: ARRAY_BUFFER)
    bv_pos = add_bv(pos_bytes, target=34962)
    # BV 2: Normals (target 34962: ARRAY_BUFFER)
    bv_norm = add_bv(norm_bytes, target=34962)
    # BV 3: UVs (target 34962: ARRAY_BUFFER)
    bv_uv = add_bv(uv_bytes, target=34962)
    # BV 4: Image 0
    bv_img0 = add_bv(img0_bytes)
    # BV 5: Image 1
    bv_img1 = add_bv(img1_bytes)

    # Pad final binary chunk to multiple of 4
    final_pad = (4 - (current_offset % 4)) % 4
    if final_pad > 0:
        new_bin_parts.append(b'\x00' * final_pad)
        current_offset += final_pad

    new_bin = b''.join(new_bin_parts)

    # Build new accessors
    new_accessors = [
        # Acc 0: Indices
        {
            'bufferView': bv_idx,
            'byteOffset': 0,
            'componentType': 5125,  # UNSIGNED_INT
            'count': int(idx_count),
            'type': 'SCALAR'
        },
        # Acc 1: Positions
        {
            'bufferView': bv_pos,
            'byteOffset': 0,
            'componentType': 5126,  # FLOAT
            'count': int(vert_count),
            'type': 'VEC3',
            'min': positions.min(axis=0).tolist(),
            'max': positions.max(axis=0).tolist()
        },
        # Acc 2: UVs
        {
            'bufferView': bv_uv,
            'byteOffset': 0,
            'componentType': 5126,  # FLOAT
            'count': int(vert_count),
            'type': 'VEC2',
            'min': uvs.min(axis=0).tolist(),
            'max': uvs.max(axis=0).tolist()
        },
        # Acc 3: Normals
        {
            'bufferView': bv_norm,
            'byteOffset': 0,
            'componentType': 5126,  # FLOAT
            'count': int(vert_count),
            'type': 'VEC3',
            'min': normals.min(axis=0).tolist(),
            'max': normals.max(axis=0).tolist()
        }
    ]

    # Update GLTF JSON structure
    new_gltf = dict(gltf)
    new_gltf['buffers'] = [{'byteLength': len(new_bin)}]
    new_gltf['bufferViews'] = new_bvs
    new_gltf['accessors'] = new_accessors
    new_gltf['images'] = [
        {'mimeType': 'image/jpeg', 'bufferView': bv_img0},
        {'mimeType': 'image/jpeg', 'bufferView': bv_img1}
    ]
    new_gltf['meshes'][0]['primitives'][0]['attributes'] = {
        'POSITION': 1,
        'NORMAL': 3,
        'TEXCOORD_0': 2
    }
    new_gltf['meshes'][0]['primitives'][0]['indices'] = 0

    new_json_str = json.dumps(new_gltf, separators=(',', ':'))
    new_json_bytes = new_json_str.encode('utf-8')
    # JSON chunk must be padded with spaces (0x20) to 4-byte boundary
    json_pad = (4 - (len(new_json_bytes) % 4)) % 4
    if json_pad > 0:
        new_json_bytes += b' ' * json_pad

    # Write GLB
    header = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(new_json_bytes) + 8 + len(new_bin))
    json_chunk_header = struct.pack('<II', len(new_json_bytes), 0x4E4F534A)
    bin_chunk_header = struct.pack('<II', len(new_bin), 0x004E4942)

    with open(dst_path, 'wb') as f:
        f.write(header)
        f.write(json_chunk_header)
        f.write(new_json_bytes)
        f.write(bin_chunk_header)
        f.write(new_bin)

    print(f"Successfully generated clean de-interleaved GLB: {dst_path} ({len(header) + len(json_chunk_header) + len(new_json_bytes) + len(bin_chunk_header) + len(new_bin)} bytes)")

if __name__ == '__main__':
    clean_female_mannequin(
        '3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb',
        '3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique_clean.glb'
    )
