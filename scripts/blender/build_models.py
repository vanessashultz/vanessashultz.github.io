"""
Builds every 3D model the voyage uses and exports them as one GLB.

Run from the project root (Blender 4.x):
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --python scripts/blender/build_models.py -- public/models/voyage.glb

Conventions:
- Each model is a single joined mesh named after what the game asks for
  (`Ship`, `Outpost`, `Landmark_truck`, ...).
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


def ico(material, radius, subdivisions=1, **transform):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=radius)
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


def rounded_rect(width, height, radius, steps=3):
    """Outline of a rounded rectangle centred on the origin."""
    w, h, r = width / 2 - radius, height / 2 - radius, radius
    points = []
    for cx, cy, start in ((w, h, 0), (-w, h, 90), (-w, -h, 180), (w, -h, 270)):
        for s in range(steps + 1):
            a = math.radians(start + 90 * s / steps)
            points.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return points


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


def on_post(parts, height=0.45, material="Metal"):
    """Mounts a sign-like landmark on a short post with a footing."""
    return parts + [
        cylinder(material, 0.05, height, vertices=8, location=(0, 0, height / 2)),
        cylinder("Dark", 0.22, 0.06, vertices=8, location=(0, 0, 0.03)),
    ]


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
# The outpost every chapter shares: a hex pad with a holo projector
# --------------------------------------------------------------------------- #


def build_outpost():
    parts = [
        cylinder("Dark", 0.95, 0.14, vertices=6, location=(0, 0, 0.07)),
        cylinder("Teal", 0.98, 0.03, vertices=6, location=(0, 0, 0.11)),
        cylinder("Metal", 0.78, 0.06, vertices=6, location=(0, 0, 0.16)),
        cylinder("Metal", 0.16, 0.34, vertices=8, location=(0, 0, 0.35)),
        cylinder("Light", 0.2, 0.04, vertices=8, location=(0, 0, 0.53)),
        sphere("Hull", 0.3, location=(-0.5, 0.35, 0.19), scale=(1, 1, 0.7)),
        cube("Glass", (0.16, 0.04, 0.08), location=(-0.5, 0.07, 0.3)),
        cylinder("Metal", 0.025, 0.9, vertices=6, location=(0.55, -0.4, 0.6)),
        sphere("Pink", 0.06, location=(0.55, -0.4, 1.07)),
        cylinder("Metal", 0.17, 0.05, vertices=8, location=(0.55, -0.4, 0.82), rotation=(35, 0, 0)),
    ]
    return join("Outpost", parts)


# --------------------------------------------------------------------------- #
# Landmarks: one recognisable object per chapter
# --------------------------------------------------------------------------- #


def bubble():
    outline = rounded_rect(1.1, 0.7, 0.2)
    tail = [(-0.2, -0.3), (-0.42, -0.62), (0.02, -0.3)]
    parts = [
        prism("Teal", outline, 0.16, location=(0, 0, 1.0)),
        prism("Teal", tail, 0.16, location=(0, 0, 1.0)),
    ]
    parts += [sphere("Light", 0.07, location=(x, -0.1, 1.0)) for x in (-0.25, 0, 0.25)]
    return on_post(parts, height=0.45)


def controller():
    body = [
        (-0.55, 0.18), (-0.3, 0.26), (0.3, 0.26), (0.55, 0.18), (0.62, -0.1),
        (0.5, -0.3), (0.32, -0.26), (0.18, -0.1), (-0.18, -0.1), (-0.32, -0.26),
        (-0.5, -0.3), (-0.62, -0.1),
    ]
    parts = [prism("Violet", body, 0.2, location=(0, 0, 0.95))]
    parts += [
        cube("Light", (0.2, 0.06, 0.06), location=(-0.32, -0.1, 0.98)),
        cube("Light", (0.06, 0.06, 0.2), location=(-0.32, -0.1, 0.98)),
    ]
    parts += [
        sphere("Pink" if i % 2 else "Teal", 0.045, location=(0.3 + dx, -0.1, 0.98 + dz))
        for i, (dx, dz) in enumerate(((0.08, 0), (-0.08, 0), (0, 0.08), (0, -0.08)))
    ]
    return on_post(parts, height=0.7)


def house():
    roof = [(-0.52, 0), (0.52, 0), (0, 0.42)]
    return [
        cube("Rose", (0.84, 0.66, 0.6), location=(0, 0, 0.3)),
        prism("Dark", roof, 0.76, location=(0, 0, 0.6)),
        cube("Dark", (0.12, 0.14, 0.32), location=(0.22, 0.22, 0.95)),
        cube("Dark", (0.2, 0.04, 0.34), location=(0, -0.33, 0.17)),
        cube("Light", (0.16, 0.04, 0.14), location=(-0.26, -0.33, 0.38)),
        cube("Light", (0.16, 0.04, 0.14), location=(0.26, -0.33, 0.38)),
        cube("Light", (0.16, 0.04, 0.12), location=(0, -0.34, 0.72)),
    ]


def paw():
    parts = [sphere("Violet", 0.28, location=(0, 0, 0.82), scale=(1.15, 0.35, 0.9))]
    for x, z in ((-0.33, 1.12), (-0.12, 1.24), (0.12, 1.24), (0.33, 1.12)):
        parts.append(sphere("Violet", 0.11, location=(x, 0, z), scale=(1, 0.4, 1.2)))
    return on_post(parts, height=0.55)


def mountain():
    return [
        cylinder("Stone", 0.62, 1.3, vertices=6, radius_top=0, location=(0, 0, 0.65)),
        cylinder("Snow", 0.2, 0.42, vertices=6, radius_top=0, location=(0, 0, 1.09)),
        cylinder("Stone", 0.44, 0.84, vertices=5, radius_top=0, location=(0.55, 0.15, 0.42)),
        cylinder("Snow", 0.13, 0.26, vertices=5, radius_top=0, location=(0.55, 0.15, 0.71)),
        cylinder("Stone", 0.38, 0.7, vertices=5, radius_top=0, location=(-0.5, -0.12, 0.35)),
    ]


def cap():
    parts = [
        cylinder("Dark", 0.3, 0.26, vertices=10, location=(0, 0, 0.82)),
        cube("Dark", (0.95, 0.95, 0.06), location=(0, 0, 0.98), rotation=(0, 0, 45)),
        sphere("Gold", 0.05, location=(0, 0, 1.03)),
        cylinder("Gold", 0.015, 0.5, vertices=6, location=(0.44, 0, 0.77), rotation=(0, 10, 0)),
        cylinder("Gold", 0.05, 0.14, vertices=6, location=(0.48, 0, 0.5)),
    ]
    return on_post(parts, height=0.7)


def note():
    parts = []
    for x in (-0.25, 0.25):
        parts += [
            sphere("Violet", 0.16, location=(x, 0, 0.55), rotation=(0, -25, 0), scale=(1.3, 0.6, 0.9)),
            cube("Violet", (0.05, 0.05, 0.75), location=(x + 0.17, 0, 0.92)),
        ]
    parts.append(cube("Violet", (0.56, 0.07, 0.12), location=(0.17, 0, 1.28), rotation=(0, -8, 0)))
    return on_post(parts, height=0.4)


def laptop():
    hinge = (0, 0.22, 0.4)
    return [
        cube("Stone", (1.0, 0.7, 0.34), location=(0, 0, 0.17)),
        cube("Metal", (0.8, 0.5, 0.04), location=(0, -0.02, 0.36)),
        cube("Dark", (0.6, 0.26, 0.012), location=(0, -0.06, 0.385)),
        cube("Metal", (0.8, 0.04, 0.52), location=(hinge[0], hinge[1] + 0.06, hinge[2] + 0.25), rotation=(-14, 0, 0)),
        cube("Teal", (0.7, 0.02, 0.42), location=(hinge[0], hinge[1] + 0.03, hinge[2] + 0.26), rotation=(-14, 0, 0)),
    ]


def flower():
    parts = [cylinder("Leaf", 0.04, 0.9, vertices=6, location=(0, 0, 0.45))]
    for i in range(5):
        a = math.radians(i * 72 + 90)
        parts.append(
            sphere(
                "Pink",
                0.2,
                location=(math.cos(a) * 0.24, 0, 1.05 + math.sin(a) * 0.24),
                rotation=(0, -math.degrees(a), 0),
                scale=(1.4, 0.35, 0.8),
            )
        )
    parts += [
        sphere("Gold", 0.11, location=(0, -0.03, 1.05), scale=(1, 0.6, 1)),
        sphere("Leaf", 0.14, location=(0.14, 0, 0.4), rotation=(0, -35, 0), scale=(1.4, 0.3, 0.6)),
        sphere("Leaf", 0.14, location=(-0.14, 0, 0.55), rotation=(0, 35, 0), scale=(1.4, 0.3, 0.6)),
    ]
    return parts


def heart():
    outline = []
    for i in range(28):
        t = i / 28 * math.tau
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        outline.append((x / 34, y / 34))
    ecg = [(-0.42, 0.02), (-0.15, 0.02), (-0.08, 0.2), (0.0, -0.18), (0.07, 0.02), (0.42, 0.02)]
    parts = [prism("Pink", outline, 0.22, location=(0, 0, 1.0))]
    for (x0, y0), (x1, y1) in zip(ecg, ecg[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        angle = math.degrees(math.atan2(y1 - y0, x1 - x0))
        parts.append(
            cube(
                "Light",
                (length, 0.03, 0.035),
                location=((x0 + x1) / 2, -0.12, 1.0 + (y0 + y1) / 2),
                rotation=(0, -angle, 0),
            )
        )
    return on_post(parts, height=0.5)


def card():
    parts = [
        prism("Violet", rounded_rect(1.1, 0.7, 0.08), 0.06, location=(0, 0, 0.95)),
        cube("Gold", (0.2, 0.03, 0.15), location=(-0.3, -0.04, 1.0)),
        cube("Dark", (1.1, 0.03, 0.1), location=(0, -0.035, 1.18)),
        cube("Light", (0.5, 0.03, 0.04), location=(0.1, -0.04, 0.78)),
    ]
    return on_post(parts, height=0.6)


def truck():
    parts = [
        cube("Hull", (0.5, 1.2, 0.5), location=(0, -0.25, 0.42)),
        cube("Pink", (0.48, 0.42, 0.44), location=(0, 0.6, 0.39)),
        cube("Glass", (0.4, 0.04, 0.18), location=(0, 0.82, 0.5)),
        cube("Dark", (0.5, 1.7, 0.08), location=(0, 0.05, 0.13)),
        cube("Light", (0.08, 0.03, 0.06), location=(0.15, 0.82, 0.26)),
        cube("Light", (0.08, 0.03, 0.06), location=(-0.15, 0.82, 0.26)),
    ]
    for y in (0.55, -0.35, -0.7):
        for x in (0.27, -0.27):
            parts.append(cylinder("Dark", 0.13, 0.08, vertices=10, location=(x, y, 0.13), rotation=(0, 90, 0)))
    return parts


def kiosk():
    return [
        cube("Dark", (0.6, 0.45, 1.3), location=(0, 0, 0.65)),
        cube("Teal", (0.48, 0.04, 0.42), location=(0, -0.21, 0.86), rotation=(-10, 0, 0)),
        cube("Pink", (0.6, 0.5, 0.16), location=(0, 0, 1.38)),
        cube("Metal", (0.62, 0.3, 0.06), location=(0, -0.3, 0.6), rotation=(20, 0, 0)),
        sphere("Pink", 0.05, location=(-0.12, -0.33, 0.66)),
        sphere("Teal", 0.05, location=(0.1, -0.33, 0.66)),
    ]


def martini():
    return [
        cylinder("Dark", 0.3, 0.04, vertices=12, location=(0, 0, 0.02)),
        cylinder("Glass", 0.03, 0.62, vertices=6, location=(0, 0, 0.33)),
        cylinder("Glass", 0.02, 0.5, vertices=12, radius_top=0.48, location=(0, 0, 0.88)),
        cylinder("Violet", 0.015, 0.4, vertices=12, radius_top=0.38, location=(0, 0, 0.88)),
        cylinder("Metal", 0.012, 0.6, vertices=4, location=(0.12, 0, 1.0), rotation=(0, 35, 0)),
        sphere("Leaf", 0.08, location=(0.04, 0, 0.88)),
    ]


def mic():
    return [
        cylinder("Dark", 0.3, 0.05, vertices=10, location=(0, 0, 0.025)),
        cylinder("Metal", 0.03, 0.95, vertices=6, location=(0, 0, 0.5)),
        cylinder("Metal", 0.06, 0.32, vertices=8, location=(0, 0.06, 1.06), rotation=(-25, 0, 0)),
        sphere("Light", 0.13, segments=8, rings=6, location=(0, 0.14, 1.26)),
        cylinder("Pink", 0.135, 0.04, vertices=8, location=(0, 0.12, 1.2), rotation=(-25, 0, 0)),
    ]


def crystal():
    parts = []
    shards = ((0, 0, 1.3, 0.2, 0), (0.25, 0.1, 0.8, 0.13, 22), (-0.22, 0.12, 0.95, 0.14, -18),
              (0.05, -0.26, 0.7, 0.12, 15), (-0.1, 0.25, 0.6, 0.1, -10))
    for x, y, height, radius, tilt in shards:
        parts.append(
            cylinder("Crystal", radius, height, vertices=6, radius_top=0.0,
                     location=(x, y, height / 2), rotation=(tilt * 0.4, tilt, 0))
        )
    parts.append(ico("Stone", 0.32, location=(0, 0, 0.05), scale=(1.3, 1.3, 0.35)))
    return parts


LANDMARKS = {
    "bubble": bubble, "controller": controller, "house": house, "paw": paw,
    "mountain": mountain, "cap": cap, "note": note, "laptop": laptop,
    "flower": flower, "heart": heart, "card": card, "truck": truck,
    "kiosk": kiosk, "martini": martini, "mic": mic, "crystal": crystal,
}

# --------------------------------------------------------------------------- #
# Build and export
# --------------------------------------------------------------------------- #

build_ship()
build_outpost()
for key, build in LANDMARKS.items():
    join(f"Landmark_{key}", build())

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
