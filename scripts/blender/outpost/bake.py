"""Step 2 of 2 for the outpost model.

Joins the unbranded base into one mesh, sits it on the ground about two units
across, and bakes its 17 materials into one colour atlas and one glow atlas,
so every outpost is a single draw call.

  Blender -b --factory-startup --python scripts/blender/outpost/bake.py -- \
      <clean.glb> public/models/outpost.glb 1024
"""
import bpy, sys, bmesh
args = sys.argv[sys.argv.index("--")+1:]
src, out_glb, size = args[0], args[1], int(args[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4
scene.cycles.device = 'CPU'

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.data.objects):
    if o != obj: bpy.data.objects.remove(o)
obj.name = "Outpost"
me = obj.data
print("tris", sum(len(p.vertices) - 2 for p in me.polygons), "uv maps", [u.name for u in me.uv_layers])

# Sit it on the ground, centred, about 2 units across like the old pad.
bb = [v.co for v in me.vertices]
minx, maxx = min(v.x for v in bb), max(v.x for v in bb)
miny, maxy = min(v.y for v in bb), max(v.y for v in bb)
minz = min(v.z for v in bb)
cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
s = 2.1 / max(maxx - minx, maxy - miny)
for v in me.vertices:
    v.co.x = (v.co.x - cx) * s; v.co.y = (v.co.y - cy) * s; v.co.z = (v.co.z - minz) * s

source_uv = me.uv_layers[0].name
atlas_uv = me.uv_layers.new(name="Atlas")
me.uv_layers.active = atlas_uv
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, area_weight=1.0)
bpy.ops.uv.pack_islands(margin=0.004)
bpy.ops.object.mode_set(mode='OBJECT')

# Metal bakes to black in a diffuse pass: treat everything as dielectric for the bake.
for mat in me.materials:
    b = mat.node_tree.nodes.get("Principled BSDF")
    for l in list(b.inputs["Metallic"].links): mat.node_tree.links.remove(l)
    b.inputs["Metallic"].default_value = 0.0

def bake(kind, name):
    img = bpy.data.images.new(name, size, size, alpha=False)
    for mat in me.materials:
        nt = mat.node_tree
        # Make sure the source textures keep reading their original UVs.
        for n in nt.nodes:
            if n.type == 'TEX_IMAGE' and not n.inputs['Vector'].is_linked:
                uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = source_uv
                nt.links.new(uvn.outputs['UV'], n.inputs['Vector'])
        target = nt.nodes.get("BakeTarget") or nt.nodes.new('ShaderNodeTexImage')
        target.name = "BakeTarget"; target.image = img
        tuv = nt.nodes.get("BakeUV") or nt.nodes.new('ShaderNodeUVMap')
        tuv.name = "BakeUV"; tuv.uv_map = "Atlas"
        nt.links.new(tuv.outputs['UV'], target.inputs['Vector'])
        for n in nt.nodes: n.select = False
        target.select = True; nt.nodes.active = target
    if kind == 'DIFFUSE':
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=4, uv_layer="Atlas")
    else:
        bpy.ops.object.bake(type='EMIT', margin=4, uv_layer="Atlas")
    return img

obj.select_set(True); bpy.context.view_layer.objects.active = obj
color = bake('DIFFUSE', 'OutpostColor')
glow = bake('EMIT', 'OutpostGlow')
# How much glow is there at all?
px = glow.pixels[:]
print("glow max", max(px[i] for i in range(0, len(px), 4)))

# One material, one draw call.
mat = bpy.data.materials.new("OutpostAtlas"); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes["Principled BSDF"]
uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = "Atlas"
tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = color
te = nt.nodes.new('ShaderNodeTexImage'); te.image = glow
for t in (tc, te): nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(te.outputs['Color'], bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 1.0
bsdf.inputs['Roughness'].default_value = 0.7
bsdf.inputs['Metallic'].default_value = 0.2
me.materials.clear(); me.materials.append(mat)
for p in me.polygons: p.material_index = 0
# Keep only the atlas UVs.
me.uv_layers.remove(me.uv_layers[source_uv])
# Merge coincident verts left over from the joined parts; keep sharp edges via auto smooth.
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
bpy.ops.object.shade_smooth_by_angle(angle=0.6)
color.pack(); glow.pack()
for m in [m for m in bpy.data.materials if m != mat]: bpy.data.materials.remove(m)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', export_image_format='JPEG',
                          export_jpeg_quality=82, export_apply=True, use_selection=False,
                          export_texcoords=True, export_normals=True, export_materials='EXPORT')
print("exported", out_glb)
