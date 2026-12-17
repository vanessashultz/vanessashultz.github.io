"""Prepare Darren McNerney 3D's Spaceship (CC BY 4.0) for the voyage game.

The downloaded Sketchfab GLB is kept in ship/spaceship/source.glb. This joins
its 29 low-poly parts, keeps its original textures and materials, centres the
ship, scales its nose-to-tail length to 1.8 Blender units, and exports a GLB.
The source points its nose along Blender +Y; glTF export maps that to game -Z.

Run from the project root (Blender 4.x):
    Blender -b --factory-startup --python scripts/blender/ship/build_spaceship.py
"""
import bpy
from pathlib import Path

root = Path(__file__).resolve().parents[3]
src = root / "scripts/blender/ship/spaceship/source.glb"
out = root / "public/models/ship.glb"
TARGET_LENGTH = 1.8

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not meshes:
    raise RuntimeError(f"No meshes found in {src}")
bpy.ops.object.select_all(action="DESELECT")
for obj in meshes:
    obj.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.join()
ship = bpy.context.view_layer.objects.active
ship.name = "Ship"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh = ship.data
coords = [v.co for v in mesh.vertices]
mins = [min(v[i] for v in coords) for i in range(3)]
maxs = [max(v[i] for v in coords) for i in range(3)]
centres = [(lo + hi) * 0.5 for lo, hi in zip(mins, maxs)]
length = maxs[1] - mins[1]
if length <= 0:
    raise RuntimeError("Could not determine ship length along its forward axis")
scale = TARGET_LENGTH / length
for vertex in mesh.vertices:
    vertex.co = [(vertex.co[i] - centres[i]) * scale for i in range(3)]
print("Ship length", TARGET_LENGTH, "scale", round(scale, 5))
print("Engine position in game units: (0, -0.09, 0.75)")
print("Triangles", sum(len(face.vertices) - 2 for face in mesh.polygons))
out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(out), export_format="GLB", export_yup=True, export_apply=True,
    export_normals=True, export_texcoords=True, export_materials="EXPORT",
)
print("Exported", out)
