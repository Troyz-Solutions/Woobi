try:
    import trimesh
    print("trimesh is available")
except ImportError:
    print("trimesh not installed")

try:
    import pygltflib
    print("pygltflib is available")
except ImportError:
    print("pygltflib not installed")
