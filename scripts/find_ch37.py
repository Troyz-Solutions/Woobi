import os

for root, dirs, files in os.walk(r"S:\Fashion_App"):
    for f in files:
        if f.endswith(".glb"):
            p = os.path.join(root, f)
            try:
                with open(p, "rb") as fp:
                    header = fp.read(15000)
                    if b"Ch37" in header:
                        print(f"Found Ch37 in: {p} (size: {os.path.getsize(p):,} bytes)")
            except Exception as e:
                pass
