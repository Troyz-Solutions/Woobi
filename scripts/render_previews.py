import bpy
import mathutils
import sys
import os

def render_model(glb_path, out_png):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    
    # Import GLB
    bpy.ops.import_scene.gltf(filepath=glb_path)
    
    # Add camera
    cam_data = bpy.data.cameras.new("Cam")
    cam_obj = bpy.data.objects.new("Cam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    # Add light
    light_data = bpy.data.lights.new(name="Light", type='SUN')
    light_data.energy = 3.0
    light_obj = bpy.data.objects.new(name="Light", object_data=light_data)
    bpy.context.scene.collection.objects.link(light_obj)
    light_obj.location = (2, -3, 3)
    
    # Calculate bounding box of all mesh objects
    min_co = [float('inf')]*3
    max_co = [float('-inf')]*3
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            for corner in obj.bound_box:
                world_corner = obj.matrix_world @ mathutils.Vector(corner)
                for i in range(3):
                    min_co[i] = min(min_co[i], world_corner[i])
                    max_co[i] = max(max_co[i], world_corner[i])
                    
    center = [(min_co[i] + max_co[i])/2 for i in range(3)]
    size = [max_co[i] - min_co[i] for i in range(3)]
    max_dim = max(size)
    print(f"Path: {glb_path}")
    print(f"BBox: min={min_co}, max={max_co}, size={size}, center={center}")
    
    cam_obj.location = (center[0], center[1] - max_dim * 2.2, center[2])
    cam_obj.rotation_euler = (1.5708, 0, 0) # look along +Y
    
    bpy.context.scene.render.resolution_x = 512
    bpy.context.scene.render.resolution_y = 512
    bpy.context.scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {out_png}")

render_model(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Femal_Mannique.glb", r"S:\Fashion_App\preview_female_output.png")
render_model(r"S:\Fashion_App\3D - Mannequin By Astra\Final Male and Female mannique Outputs\Male_Mannique.glb", r"S:\Fashion_App\preview_male_output.png")
