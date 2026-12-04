import json
import struct

def dump_gltf_json(path):
    print(f"\n====================\n=== {path} ===")
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        data = json.loads(f.read(chunk_len).decode("utf-8"))
        
        print("Scenes:", data.get("scenes"))
        print("Nodes:", data.get("nodes"))
        print("Meshes:", data.get("meshes"))
        print("Materials:", data.get("materials"))
        print("Animations count:", len(data.get("animations", [])))
        print("Skins count:", len(data.get("skins", [])))

dump_gltf_json(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb")
dump_gltf_json(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb")
