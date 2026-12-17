"""
Builds the voyage's hand-made models (today, the player's ship) as one GLB.
The outposts come from `scripts/blender/outpost/`; their glyphs are drawn in
code (`src/features/game/world/glyphs.ts`).

Run from the project root (Blender 4.x):
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --python scripts/blender/build_models.py -- public/models/voyage.glb

Conventions:
- Each model is a single joined mesh named after what the game asks for
  (`Ship`).
- Models stand on the origin with Blender +Z up, sized to roughly one unit.
  The glTF exporter converts to three.js' +Y up, so Blender +Y becomes -Z:
  the ship's nose points along +Y here and "forward" (-Z) in the game.
- Low poly and flat shaded on purpose: stylised, tiny, and cheap to draw. No
  normals are exported; the game's materials use `flatShading`.
"""

import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

# --------------------------------------------------------------------------- #
# Scene and materials
# --------------------------------------------------------------------------- #

bpy.ops.wm.read_factory_settings(use_empty=True)

PALETTE = {
    # name: (base colour, emission colour or None, emission strength)
    "Hull": ((0.86, 0.84, 0.92), None, 0),
    "Dark": ((0.10, 0.08, 0.16), None, 0),
    "Metal": ((0.42, 0.40, 0.52), None, 0),
    "Pink": ((1.0, 0.18, 0.53), (1.0, 0.18, 0.53), 2.0),
    "Teal": ((0.18, 0.83, 0.82), (0.18, 0.83, 0.82), 2.0),
    "Violet": ((0.72, 0.30, 1.0), (0.72, 0.30, 1.0), 2.0),
    "Gold": ((0.95, 0.74, 0.30), (0.95, 0.66, 0.20), 0.6),
    "Glass": ((0.62, 0.90, 1.0), (0.45, 0.85, 1.0), 0.5),
    "Light": ((1.0, 0.95, 0.85), (1.0, 0.93, 0.78), 3.0),
    "Rose": ((0.95, 0.45, 0.62), None, 0),
    "Leaf": ((0.30, 0.72, 0.52), None, 0),
    "Snow": ((0.96, 0.97, 1.0), None, 0),
    "Stone": ((0.36, 0.33, 0.46), None, 0),
    "Crystal": ((0.55, 0.95, 0.95), (0.30, 0.90, 0.90), 1.4),
}


def make_material(name, base, emission, strength):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    bsdf = material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*base, 1)
    bsdf.inputs["Roughness"].default_value = 0.55
    bsdf.inputs["Metallic"].default_value = 0.1
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1)
        bsdf.inputs["Emission Strength"].default_value = strength
    return material


MATERIALS = {name: make_material(name, *spec) for name, spec in PALETTE.items()}

# --------------------------------------------------------------------------- #
# Building blocks: every helper returns the new object
# --------------------------------------------------------------------------- #


def finish(obj, material, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1)):
    obj.data.materials.append(MATERIALS[material])
    obj.location = location
    obj.rotation_euler = [math.radians(a) for a in rotation]
    obj.scale = scale
    return obj


def cube(material, size=(1, 1, 1), **transform):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.data.transform(Matrix.Diagonal((*size, 1)))
    return finish(obj, material, **transform)


def cylinder(material, radius, depth, vertices=12, radius_top=None, **transform):
    if radius_top is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth)
    else:
        bpy.ops.mesh.primitive_cone_add(
            vertices=vertices, radius1=radius, radius2=radius_top, depth=depth
        )
    return finish(bpy.context.object, material, **transform)


def sphere(material, radius, segments=10, rings=6, **transform):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius)
    return finish(bpy.context.object, material, **transform)


def prism(material, outline, depth, plane="XZ", **transform):
    """Extrudes a 2D outline. `plane` says which axes the outline's (u, v) map to;
    the extrusion runs along the remaining axis, centred on zero."""
    mesh = bpy.data.meshes.new("prism")
    bm = bmesh.new()
    axes = {"XZ": (0, 2, 1), "XY": (0, 1, 2), "YZ": (1, 2, 0)}[plane]

    def point(u, v, w):
        p = [0.0, 0.0, 0.0]
        p[axes[0]], p[axes[1]], p[axes[2]] = u, v, w
        return p

    front = [bm.verts.new(point(u, v, -depth / 2)) for u, v in outline]
    back = [bm.verts.new(point(u, v, depth / 2)) for u, v in outline]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([front[i], front[j], back[j], back[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("prism", mesh)
    bpy.context.collection.objects.link(obj)
    return finish(obj, material, **transform)


def join(name, parts):
    """Joins parts into one mesh, applies transforms and sets flat shading."""
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name
    # Smooth in Blender so the exporter can share vertices; three.js draws them
    # flat-shaded from screen-space derivatives, so no normals ship at all.
    bpy.ops.object.shade_smooth()
    # Weld coincident vertices from overlapping primitives.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


# --------------------------------------------------------------------------- #
# The player's ship: an original swept-wing skiff
# --------------------------------------------------------------------------- #


def build_ship():
    hull = cylinder("Hull", 0.32, 1.7, vertices=6, radius_top=0.02, rotation=(-90, 0, 0))
    hull.scale = (1, 1, 0.45)
    wing = [(0.12, 0.25), (1.05, -0.45), (1.0, -0.62), (0.12, -0.55)]
    parts = [
        hull,
        sphere("Glass", 0.18, location=(0, 0.18, 0.1), scale=(0.8, 1.8, 0.7)),
        prism("Hull", wing, 0.05, plane="XY"),
        prism("Hull", [(-x, y) for x, y in wing], 0.05, plane="XY"),
        cube("Pink", (0.06, 0.22, 0.06), location=(1.02, -0.52, 0)),
        cube("Pink", (0.06, 0.22, 0.06), location=(-1.02, -0.52, 0)),
        prism("Dark", [(-0.55, 0.0), (-0.25, 0.0), (-0.6, 0.42), (-0.75, 0.42)], 0.04, plane="YZ"),
    ]
    for x in (0.3, -0.3):
        parts += [
            cylinder("Metal", 0.13, 0.62, vertices=8, location=(x, -0.5, -0.02), rotation=(90, 0, 0)),
            cylinder("Pink", 0.1, 0.04, vertices=8, location=(x, -0.82, -0.02), rotation=(90, 0, 0)),
        ]
    return join("Ship", parts)


# --------------------------------------------------------------------------- #
# Build and export
# --------------------------------------------------------------------------- #

build_ship()

output = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "voyage.glb"
bpy.ops.export_scene.gltf(
    filepath=output,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_normals=False,
    export_texcoords=False,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
)
print(f"Exported {len(bpy.data.objects)} models to {output}")
