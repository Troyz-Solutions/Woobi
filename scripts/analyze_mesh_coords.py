import json
import struct
import numpy as np

def analyze_mesh_coordinates(path, name):
    print(f"\n====================\n=== {name}: {path} ===")
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        json_data = json.loads(f.read(chunk_len).decode("utf-8"))
        
        bin_len, bin_type = struct.unpack("<II", f.read(8))
        bin_data = f.read(bin_len)
        
        accessors = json_data.get("accessors", [])
        bufferViews = json_data.get("bufferViews", [])
        meshes = json_data.get("meshes", [])
        
        for m in meshes:
            for p in m.get("primitives", []):
                pos_idx = p["attributes"]["POSITION"]
                acc = accessors[pos_idx]
                bv = bufferViews[acc["bufferView"]]
                offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
                count = acc["count"]
                
                # POSITION is 3 x float32 (12 bytes per vertex)
                stride = bv.get("byteStride", 12)
                raw = bin_data[offset:offset + count * (stride or 12)]
                
                if stride and stride != 12:
                    # strided
                    arr = np.zeros((count, 3), dtype=np.float32)
                    for i in range(count):
                        arr[i] = struct.unpack_from("<3f", raw, i * stride)
                else:
                    arr = np.frombuffer(raw, dtype=np.float32, count=count*3).reshape((count, 3))
                    
                xs, ys, zs = arr[:, 0], arr[:, 1], arr[:, 2]
                print(f"Vertex count: {count:,}")
                print(f"X range: [{xs.min():.4f}, {xs.max():.4f}], width: {xs.max()-xs.min():.4f}, center: {(xs.min()+xs.max())/2:.4f}")
                print(f"Y range: [{ys.min():.4f}, {ys.max():.4f}], height: {ys.max()-ys.min():.4f}, center: {(ys.min()+ys.max())/2:.4f}")
                print(f"Z range: [{zs.min():.4f}, {zs.max():.4f}], depth: {zs.max()-zs.min():.4f}, center: {(zs.min()+zs.max())/2:.4f}")
                
                # Check vertex density by height intervals
                percentiles = np.percentile(ys, [0, 1, 5, 25, 50, 75, 95, 99, 100])
                print(f"Y percentiles (0, 1, 5, 25, 50, 75, 95, 99, 100):")
                print([f"{p:.3f}" for p in percentiles])

analyze_mesh_coordinates(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb", "Female Final")
analyze_mesh_coordinates(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb", "Male Final")
