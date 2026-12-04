import json
import struct
import os

def extract_and_inspect(path, prefix):
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        json_data = json.loads(f.read(chunk_len).decode("utf-8"))
        
        # Next chunk is binary buffer
        bin_len, bin_type = struct.unpack("<II", f.read(8))
        bin_data = f.read(bin_len)
        
        bufferViews = json_data.get("bufferViews", [])
        images = json_data.get("images", [])
        
        print(f"=== {prefix} Images: ===")
        for i, img in enumerate(images):
            bv_idx = img.get("bufferView")
            bv = bufferViews[bv_idx]
            offset = bv.get("byteOffset", 0)
            length = bv.get("byteLength")
            mime = img.get("mimeType", "image/png")
            ext = "jpg" if "jpeg" in mime else "png"
            out_img_path = f"S:\\Fashion_App\\{prefix}_img_{i}.{ext}"
            with open(out_img_path, "wb") as out_f:
                out_f.write(bin_data[offset:offset+length])
            print(f"Saved image {i} to {out_img_path} ({length:,} bytes)")

extract_and_inspect(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb", "female_final")
extract_and_inspect(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb", "male_final")

from PIL import Image
for p in ['female_final_img_0.jpg', 'female_final_img_1.jpg', 'male_final_img_0.jpg', 'male_final_img_1.png', 'male_final_img_2.png']:
    im = Image.open(p)
    print(p, im.size, im.format, im.mode)
