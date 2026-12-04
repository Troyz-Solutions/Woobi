import json
import struct

def inspect_details(path):
    print(f"\n====================\n=== {path} ===")
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        json_data = json.loads(f.read(chunk_len).decode("utf-8"))
        
        accessors = json_data.get("accessors", [])
        bufferViews = json_data.get("bufferViews", [])
        images = json_data.get("images", [])
        textures = json_data.get("textures", [])
        materials = json_data.get("materials", [])
        meshes = json_data.get("meshes", [])
        nodes = json_data.get("nodes", [])

        print(f"Total size in header: {length:,} bytes")
        print(f"Images ({len(images)}):")
        for i, img in enumerate(images):
            print(f"  [{i}] name: {img.get('name')}, mimeType: {img.get('mimeType')}, uri: {img.get('uri', '<bufferView>')}")
        
        for m_idx, mesh in enumerate(meshes):
            print(f"Mesh [{m_idx}] {mesh.get('name')}:")
            for p_idx, prim in enumerate(mesh.get("primitives", [])):
                attrs = prim.get("attributes", {})
                pos_acc_idx = attrs.get("POSITION")
                if pos_acc_idx is not None and pos_acc_idx < len(accessors):
                    acc = accessors[pos_acc_idx]
                    count = acc.get("count", 0)
                    min_val = acc.get("min", [])
                    max_val = acc.get("max", [])
                    print(f"  Prim [{p_idx}] vertex count: {count:,}")
                    print(f"    Bounding Box MIN: {min_val}")
                    print(f"    Bounding Box MAX: {max_val}")
                    dx = max_val[0] - min_val[0] if max_val and min_val else 0
                    dy = max_val[1] - min_val[1] if max_val and min_val else 0
                    dz = max_val[2] - min_val[2] if max_val and min_val else 0
                    print(f"    Dimensions (W x H x D): {dx:.3f} x {dy:.3f} x {dz:.3f}")
                print(f"    Attributes: {list(attrs.keys())}")
                print(f"    Material idx: {prim.get('material')}")

inspect_details(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb")
inspect_details(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb")
inspect_details(r"S:\Fashion_App\avatar_female.glb")
inspect_details(r"S:\Fashion_App\avatar_male.glb")
inspect_details(r"S:\Fashion_App\3D - Mannequin By Astra\Woobi_Female_Mannequin.glb")
inspect_details(r"S:\Fashion_App\3D - Mannequin By Astra\Woobi_Male_Mannequin.glb")
