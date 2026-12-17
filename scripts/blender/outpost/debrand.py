"""Step 1 of 2 for the outpost model.

Source: "UNSC BASE" by Hakuru15 on Sketchfab (CC BY 4.0), the 1k GLB download.
Paints over every insignia, number and lettering (clone-stamping clean
neighbouring panel or filling with the plaque's own colour) in the colour and
shininess maps, then saves an unbranded GLB.

  Blender -b --factory-startup --python scripts/blender/outpost/debrand.py -- \
      <downloaded.glb> <clean.glb> <texture-dump-dir>
"""
import bpy, sys, numpy as np
args = sys.argv[sys.argv.index("--")+1:]
src, out_glb, out_dir = args
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)

# (image, x0, y0, x1, y1 in top-left image pixels, dx, dy source offset)
PATCHES = [
    ("Image_3", 528, 948, 698, 980, None, None),  # facility name lettering: fill
    ("Image_3", 936, 362, 974, 398, -60, 0),    # "5"
    ("Image_3", 938, 500, 968, 534, -50, 0),    # "1"
    ("Image_3", 872, 558, 972, 612, 0, -175),   # triangle emblem
    ("Image_52", 866, 420, 910, 502, -45, 0),   # triangle emblem
    ("Image_19", 236, 590, 280, 650, -55, 0),   # "H1"
    ("Image_19", 232, 774, 278, 846, -55, 0),   # "H5"
]
# The shininess (ORM) maps share each colour map's layout and carry the same marks.
PAIRED = {"Image_3": "Image_4", "Image_52": "Image_53", "Image_19": "Image_20"}
PATCHES += [(PAIRED[p[0]], *p[1:]) for p in PATCHES]
for name, x0, y0, x1, y1, dx, dy in PATCHES:
    img = bpy.data.images[name]
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    # Blender rows run bottom-up.
    r0, r1 = h - y1, h - y0
    if dx is None:
        # Fill with the median of the border around the region: a plain plaque.
        ring = np.concatenate([px[r0 - 3, x0:x1], px[r1 + 2, x0:x1], px[r0:r1, x0 - 3], px[r0:r1, x1 + 2]])
        px[r0:r1, x0:x1] = np.median(ring, axis=0)
    else:
        px[r0:r1, x0:x1] = px[r0 - dy:r1 - dy, x0 + dx:x1 + dx]
    img.pixels = px.ravel()
    img.update()
    print("patched", name, (x0, y0, x1, y1))
for name in sorted({p[0] for p in PATCHES}):
    img = bpy.data.images[name]
    path = f"{out_dir}/{name}_clean.png"
    img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    # Swap the packed original for the edited file so the export carries the edit.
    img.unpack(method='REMOVE') if img.packed_file else None
    img.filepath = path; img.source = 'FILE'; img.reload(); img.pack()
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB')
