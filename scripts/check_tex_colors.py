import json
import struct
import numpy as np
from PIL import Image

# Read original texture from Femal_Mannique_opt.glb or Femal_Mannique.glb
with open('3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb', 'rb') as f:
    f.read(12)
    chunk_len, _ = struct.unpack('<II', f.read(8))
    gltf = json.loads(f.read(chunk_len).decode('utf-8'))
    bin_len, _ = struct.unpack('<II', f.read(8))
    bin_data = f.read(bin_len)

# Extract images
for i, img in enumerate(gltf.get('images', [])):
    bv = gltf['bufferViews'][img['bufferView']]
    data = bin_data[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]
    with open(f'scripts/temp_tex_{i}.png', 'wb') as out:
        out.write(data)
    print(f"Extracted image {i}, len {len(data)}")

# Now for each submesh, check what color its UVs map to in image 0
pos_acc = gltf['accessors'][0]
bv_pos = gltf['bufferViews'][pos_acc['bufferView']]
positions = np.frombuffer(bin_data, dtype=np.float32, count=pos_acc['count']*3, offset=bv_pos.get('byteOffset', 0)).reshape(-1, 3)

uv_acc = gltf['accessors'][2] # check UV acc
bv_uv = gltf['bufferViews'][uv_acc['bufferView']]
uvs = np.frombuffer(bin_data, dtype=np.float32, count=uv_acc['count']*2, offset=bv_uv.get('byteOffset', 0)).reshape(-1, 2)

tex_img = Image.open('scripts/temp_tex_0.png').convert('RGB')
tex_arr = np.array(tex_img)
H, W, _ = tex_arr.shape

for mesh in gltf['meshes']:
    prim = mesh['primitives'][0]
    idx_acc = gltf['accessors'][prim['indices']]
    idx_bv = gltf['bufferViews'][idx_acc['bufferView']]
    indices = np.frombuffer(bin_data, dtype=np.uint32, count=idx_acc['count'], offset=idx_bv.get('byteOffset', 0))
    sub_uv = uvs[indices]
    
    # Sample texture pixels at these UVs
    px = np.clip((sub_uv[:, 0] * W).astype(int), 0, W - 1)
    py = np.clip(((1.0 - sub_uv[:, 1]) * H).astype(int), 0, H - 1)
    sampled = tex_arr[py, px]
    mean_color = sampled.mean(axis=0).round(1)
    print(f"Mesh {mesh['name']}: sampled mean RGB = {mean_color}")
