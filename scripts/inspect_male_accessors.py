import json
import struct

with open(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb", "rb") as f:
    f.read(12)
    chunk_len, _ = struct.unpack("<II", f.read(8))
    data = json.loads(f.read(chunk_len).decode("utf-8"))
    
    print("Male Accessors:")
    for i, a in enumerate(data.get("accessors", [])):
        print(f"  [{i}]: bufferView={a.get('bufferView')}, byteOffset={a.get('byteOffset', 0)}, compType={a.get('componentType')}, count={a.get('count')}, type={a.get('type')}, min={a.get('min')}, max={a.get('max')}")
        
    print("\nMale BufferViews:")
    for i, bv in enumerate(data.get("bufferViews", [])):
        print(f"  [{i}]: buffer={bv.get('buffer')}, byteOffset={bv.get('byteOffset', 0)}, byteLength={bv.get('byteLength')}, byteStride={bv.get('byteStride')}, target={bv.get('target')}")
