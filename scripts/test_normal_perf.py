import numpy as np
import time

# Test with 1M vertices and 2M triangles
count = 1018348
tri_count = 2000000

t0 = time.time()
verts = np.random.randn(count, 3).astype(np.float32)
indices = np.random.randint(0, count, tri_count * 3, dtype=np.uint32)

v0 = verts[indices[0::3]]
v1 = verts[indices[1::3]]
v2 = verts[indices[2::3]]
face_normals = np.cross(v1 - v0, v2 - v0)

vertex_normals = np.zeros((count, 3), dtype=np.float32)
np.add.at(vertex_normals, indices[0::3], face_normals)
np.add.at(vertex_normals, indices[1::3], face_normals)
np.add.at(vertex_normals, indices[2::3], face_normals)

norms = np.linalg.norm(vertex_normals, axis=1, keepdims=True)
vertex_normals /= np.maximum(norms, 1e-12)

t1 = time.time()
print(f"NumPy vertex normals computed in: {t1 - t0:.3f} seconds!")
