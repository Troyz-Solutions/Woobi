import json
import struct

def inspect_metadata(path):
    print(f"\n====================\n=== {path} ===")
    with open(path, "rb") as f:
        f.read(12)
        chunk_len, _ = struct.unpack("<II", f.read(8))
        data = json.loads(f.read(chunk_len).decode("utf-8"))
        print("Asset:", data.get("asset"))
        print("Extensions used:", data.get("extensionsUsed"))
        print("Extensions required:", data.get("extensionsRequired"))
        meshes = data.get("meshes", [])
        print("Meshes count:", len(meshes))
        for i, m in enumerate(meshes):
            print(f"Mesh {i}: {m.get('name')}")
            for p in m.get("primitives", []):
                print("  Primitive mode:", p.get("mode"))
                print("  Attributes:", p.get("attributes"))
                print("  Material:", p.get("material"))
                print("  Indices:", p.get("indices"))

inspect_metadata(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb")
inspect_metadata(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb")
