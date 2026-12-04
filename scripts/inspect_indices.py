import json
import struct
import numpy as np

with open(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb", "rb") as f:
    magic, version, length = struct.unpack("<4sII", f.read(12))
    chunk_len, chunk_type = struct.unpack("<II", f.read(8))
    json_data = json.loads(f.read(chunk_len).decode("utf-8"))
    
    bin_len, bin_type = struct.unpack("<II", f.read(8))
    bin_data = f.read(bin_len)
    
    accessors = json_data.get("accessors", [])
    bufferViews = json_data.get("bufferViews", [])
    meshes = json_data.get("meshes", [])
    
    prim = meshes[0]["primitives"][0]
    indices_idx = prim.get("indices")
    idx_acc = accessors[indices_idx]
    idx_bv = bufferViews[idx_acc["bufferView"]]
    idx_offset = idx_bv.get("byteOffset", 0) + idx_acc.get("byteOffset", 0)
    idx_count = idx_acc["count"]
    comp_type = idx_acc["componentType"] # 5123 = unsigned short (uint16), 5125 = unsigned int (uint32)
    print(f"Indices count: {idx_count:,}, componentType: {comp_type}")
    
    if comp_type == 5125: # uint32
        indices = np.frombuffer(bin_data[idx_offset:idx_offset + idx_count * 4], dtype=np.uint32)
    elif comp_type == 5123: # uint16
        indices = np.frombuffer(bin_data[idx_offset:idx_offset + idx_count * 2], dtype=np.uint16)
        
    print(f"Triangles: {len(indices)//3:,}")
    print(f"Min index: {indices.min()}, Max index: {indices.max()}")
