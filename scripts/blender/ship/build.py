"""Legacy Aquaris build, retained for reference. The game now uses
`build_spaceship.py` and Darren McNerney 3D's Spaceship (CC BY 4.0).

The source glTF (in source/, with its license.txt) is ~36k triangles in five
plain materials. This joins it into one mesh, decimates its dense parts to a
few thousand triangles in all, turns the nose to +Y (the game's forward after export), sizes it
to the old ship's ~1.8 units, and retints it to the site palette. The hull is
mostly metal so it shows the game's environment map instead of washing out
to white under the sun and ambient light.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
      --python scripts/blender/ship/build.py -- \
      scripts/blender/ship/source/scene.gltf public/models/ship.glb

Prints the engine glow's centre in game units for `ENGINE_OFFSET` in
`src/features/game/world/ship.ts`.
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix

args = sys.argv[sys.argv.index("--") + 1:]
src, out_glb = args[0], args[1]
LENGTH = 1.8
# Parts denser than PART_BUDGET faces are decimated towards it, never below
# MIN_RATIO (the warp ring tears past that); small details stay intact.
PART_BUDGET = 700
MIN_RATIO = 0.12

# Source material name -> (base colour, emission colour or None, strength, metallic, roughness)
PALETTE = {
    "base_metal": ((0.55, 0.52, 0.68), None, 0, 0.85, 0.3),
    "second_color": ((0.10, 0.09, 0.16), None, 0, 0.6, 0.5),
    "darkness": ((0.05, 0.04, 0.08), None, 0, 0.0, 1.0),
    "engine_light": ((1.0, 0.18, 0.53), (1.0, 0.18, 0.53), 3.0, 0.0, 0.8),
    "windows_light": ((0.18, 0.83, 0.82), (0.18, 0.83, 0.82), 2.0, 0.0, 0.8),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
for o in meshes:
    faces = len(o.data.polygons)
    if faces > PART_BUDGET:
        mod = o.modifiers.new("Decimate", "DECIMATE")
        mod.ratio = max(PART_BUDGET / faces, MIN_RATIO)
        mod.use_collapse_triangulate = True
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.convert(target="MESH")  # applies the decimate modifiers
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
for o in list(bpy.data.objects):
    if o != obj:
        bpy.data.objects.remove(o)
obj.name = "Ship"

# Nose to +Y: the source points its nose down -Y with the engines at +Y.
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = obj.data
me.transform(Matrix.Rotation(math.pi, 4, "Z"))

# Merge coincident vertices left where the parts meet.
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
bm.to_mesh(me)
bm.free()

# Centre on the origin and scale to LENGTH along Y.
xs, ys, zs = zip(*(v.co for v in me.vertices))
centre = [(min(a) + max(a)) / 2 for a in (xs, ys, zs)]
s = LENGTH / (max(ys) - min(ys))
for v in me.vertices:
    v.co = [(v.co[i] - centre[i]) * s for i in range(3)]

for mat in me.materials:
    key = next(k for k in PALETTE if mat.name.startswith(k))
    base, emission, strength, metallic, roughness = PALETTE[key]
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*base, 1)
    bsdf.inputs["Emission Color"].default_value = (*(emission or (0, 0, 0)), 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))

engine = [i for i, m in enumerate(me.materials) if m.name.startswith("engine_light")][0]
rear = [v for p in me.polygons if p.material_index == engine for v in p.vertices
        if me.vertices[v].co.y < -LENGTH * 0.4]
ey = sum(me.vertices[v].co.y for v in rear) / len(rear)
ez = sum(me.vertices[v].co.z for v in rear) / len(rear)
# Blender (x, y, z) -> three.js (x, z, -y)
print(f"tris {sum(len(p.vertices) - 2 for p in me.polygons)}")
print(f"ENGINE_OFFSET (three.js) = (0, {ez:.3f}, {-ey:.3f})")

bpy.ops.export_scene.gltf(
    filepath=out_glb, export_format="GLB", export_yup=True, export_apply=True,
    export_normals=True, export_texcoords=False, export_materials="EXPORT",
)
print("exported", out_glb)
