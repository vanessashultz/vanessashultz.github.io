"""Bakes the Sketchfab planets' textures into the game's sphere layout.

Each source model wraps its textures its own way (square atlases, rotated
spheres, several cloud shells). This projects every layer onto one sphere
whose UVs match three.js' SphereGeometry, so the game samples them all alike
and animates gas by sliding along longitude. Outputs WebP:

  <name>-surface.webp  RGB colour
  <name>-clouds.webp   RGBA cloud/atmosphere layer (alpha = coverage), optional
  <name>-lights.webp   greyscale night lights, optional

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
      --python scripts/blender/planets/bake.py -- public/textures/planets

Sources (all CC BY 4.0, credited in the Contact footer) live in source/.
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)

# name: (file, size of surface map, {layer: [(material name, socket)]})
# A layer bakes from the named materials' meshes; "clouds" composites them in order.
PLANETS = {
    "alkmini": ("alkmini.glb", 2048, {
        "surface": [("Material.001", "color")],
        "clouds": [("Material.002", "rgba")],
    }),
    "purple": ("purple_planet.glb", 2048, {
        "surface": [("PurplePlanet", "color")],
        "clouds": [("Clouds_0", "rgba"), ("Clouds_1", "rgba")],
    }),
    "alien": ("alien_planet.glb", 2048, {
        "surface": [("Planet", "color")],
        "lights": [("Planet", "emission")],
        "clouds": [("Clouds", "rgba")],
    }),
    "gas-giant": ("gas_giant_blue.glb", 2048, {
        "surface": [("M_Blue_GasGiant", "color")],
        "clouds": [("M_Blue_GasGiantAtmosphere", "rgba")],
    }),
    "moon": ("moon.glb", 1024, {
        "surface": [("moon", "color")],
    }),
}
QUALITY = {"surface": 82, "clouds": 80, "lights": 75}


def image_feeding(material, socket_name):
    """The image node behind a Principled BSDF input, walking back through mix/normal nodes."""
    bsdf = material.node_tree.nodes["Principled BSDF"]
    if not bsdf.inputs[socket_name].is_linked:
        return None
    stack = [bsdf.inputs[socket_name].links[0].from_node]
    while stack:
        node = stack.pop()
        if node.type == "TEX_IMAGE":
            return node
        stack += [link.from_node for i in node.inputs for link in i.links]
    return None


def emit_from(material, kind):
    """Rewires the material to emit exactly the value to bake: colour, alpha or glow."""
    nt = material.node_tree
    if kind == "alpha":
        img = image_feeding(material, "Alpha")
        out = img.outputs["Alpha"] if img else None
    elif kind == "emission":
        img = image_feeding(material, "Emission Color")
        out = img.outputs["Color"]
    else:
        img = image_feeding(material, "Base Color")
        out = img.outputs["Color"]
    emission = nt.nodes.new("ShaderNodeEmission")
    if out is None:
        emission.inputs["Color"].default_value = (1, 1, 1, 1)
    else:
        nt.links.new(out, emission.inputs["Color"])
    output = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
    nt.links.new(emission.outputs["Emission"], output.inputs["Surface"])


def target_sphere(center, radius):
    """A UV sphere whose UVs follow three.js' SphereGeometry, in Blender's Z-up space.

    three.js (x, y, z) is Blender (x, z, -y) after the glTF importer's axis swap,
    so u = atan2(-y, -x) / 2pi and v = 0.5 + asin(z) / pi.
    """
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=192, v_segments=96, radius=radius)
    uv = bm.loops.layers.uv.new("UVMap")
    for face in bm.faces:
        coords = []
        for loop in face.loops:
            p = loop.vert.co.normalized()
            u = (math.atan2(-p.y, -p.x) / (2 * math.pi)) % 1.0
            v = 0.5 + math.asin(max(-1.0, min(1.0, p.z))) / math.pi
            coords.append([u, v, abs(p.z) > 0.9999])
        us = [c[0] for c in coords if not c[2]]
        if max(us) - min(us) > 0.5:  # the face straddles the seam
            for c in coords:
                if c[0] < 0.5:
                    c[0] += 1.0
            us = [c[0] for c in coords if not c[2]]
        for c in coords:
            if c[2]:  # poles: use the face's middle longitude
                c[0] = sum(us) / len(us)
        for loop, (u, v, _) in zip(face.loops, coords):
            loop[uv].uv = (u, v)
    me = bpy.data.meshes.new("Target")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("Target", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = center
    for p in me.polygons:
        p.use_smooth = True
    mat = bpy.data.materials.new("TargetMat")
    mat.use_nodes = True
    me.materials.append(mat)
    return obj, mat


# Some sources leave their pole caps black (their clouds hid it): near the
# poles, treat black as a hole too.
POLE_BAND = 0.08


def fill_holes(pixels, black_poles=False):
    """Fills pixels no ray reached (alpha 0) from their baked neighbours.

    Longitude wraps, so the left and right edges borrow from each other.
    """
    filled = pixels[..., 3] > 0.5
    if black_poles:
        rows = int(pixels.shape[0] * POLE_BAND)
        dark = pixels[..., :3].max(axis=2) < 0.03
        filled[:rows] &= ~dark[:rows]
        filled[-rows:] &= ~dark[-rows:]
    rgb = pixels[..., :3] * filled[..., None]
    for _ in range(64):
        if filled.all():
            break
        total = np.zeros_like(rgb)
        count = np.zeros(filled.shape, dtype=np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            shifted = np.roll(np.roll(filled, dx, axis=1), dy, axis=0)
            total += np.roll(np.roll(rgb, dx, axis=1), dy, axis=0) * shifted[..., None]
            count += shifted
        grow = ~filled & (count > 0)
        rgb[grow] = total[grow] / count[grow][:, None]
        filled |= grow
    out = pixels.copy()
    out[..., :3] = rgb
    out[..., 3] = 1
    return out


def bake(target, mat, sources, width, height, black_poles=False):
    img = bpy.data.images.new("bake", width, height, alpha=True, float_buffer=False)
    # Start fully transparent: whatever no ray reaches stays alpha 0 for fill_holes.
    img.pixels.foreach_set(np.zeros(width * height * 4, dtype=np.float32))
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = img
    mat.node_tree.nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    for s in sources:
        s.select_set(True)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, margin=0)
    pixels = np.empty(width * height * 4, dtype=np.float32)
    img.pixels.foreach_get(pixels)
    bpy.data.images.remove(img)
    mat.node_tree.nodes.remove(node)
    return fill_holes(pixels.reshape(height, width, 4), black_poles)


def save(rgba, path, alpha, quality):
    h, w, _ = rgba.shape
    img = bpy.data.images.new(path.stem, w, h, alpha=alpha)
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    scene.render.image_settings.quality = quality
    img.save_render(str(path), scene=scene)
    bpy.data.images.remove(img)
    print(f"  {path.name} {path.stat().st_size // 1024} KB")


def build(name, file, size, layers):
    print(name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(HERE / "source" / file))
    bpy.context.scene.frame_set(0)
    # Centre and size the target on the planet body (the surface layer's mesh).
    body = next(o for o in bpy.data.objects
                if o.type == "MESH" and o.data.materials[0].name == layers["surface"][0][0])
    corners = [body.matrix_world @ v.co for v in body.data.vertices]
    center = sum(corners, start=corners[0] * 0) / len(corners)
    radius = sum((c - center).length for c in corners) / len(corners)
    width, height = size, size // 2

    for layer, entries in layers.items():
        if layer == "clouds":
            w, h = width // 2, height // 2
            out = np.zeros((h, w, 4), dtype=np.float32)
            for material_name, _ in entries:
                color = bake_layer(name, file, material_name, "color", center, radius, w, h)
                alpha = bake_layer(name, file, material_name, "alpha", center, radius, w, h)[..., 0:1]
                out[..., :3] = color[..., :3] * alpha + out[..., :3] * (1 - alpha)
                out[..., 3:4] = alpha + out[..., 3:4] * (1 - alpha)
            # Un-premultiply so the shader can mix by alpha.
            out[..., :3] = np.where(out[..., 3:4] > 1e-3, out[..., :3] / np.maximum(out[..., 3:4], 1e-3), 0)
            save(out, OUT / f"{name}-clouds.webp", True, QUALITY["clouds"])
        else:
            material_name, kind = entries[0]
            pixels = bake_layer(name, file, material_name, kind, center, radius, width, height)
            if layer == "lights":
                pixels = pixels.copy()
                pixels[..., :3] = pixels[..., :3].max(axis=2, keepdims=True)
            pixels[..., 3] = 1
            save(pixels, OUT / f"{name}-{layer}.webp", False, QUALITY[layer])


def bake_layer(name, file, material_name, kind, center, radius, width, height):
    """Bakes one material's colour, alpha or glow onto the target sphere, from a fresh import."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    scene.cycles.device = "CPU"
    scene.view_settings.view_transform = "Standard"
    bpy.ops.import_scene.gltf(filepath=str(HERE / "source" / file))
    scene.frame_set(0)
    source = next(o for o in bpy.data.objects if o.type == "MESH" and o.data.materials[0].name == material_name)
    emit_from(source.data.materials[0], kind)
    target, mat = target_sphere(center, radius)
    # Rays start just outside the target and reach the source's shell, whatever its size.
    scene.render.bake.cage_extrusion = 0.15 * radius
    scene.render.bake.max_ray_distance = 0.5 * radius
    return bake(target, mat, [source], width, height, black_poles=kind == "color")


only = sys.argv[sys.argv.index("--") + 2:]
for name, (file, size, layers) in PLANETS.items():
    if not only or name in only:
        build(name, file, size, layers)
