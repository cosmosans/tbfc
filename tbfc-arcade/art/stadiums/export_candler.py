"""Export Candler Park without modifying the authored Blender file.
Run Blender --background --factory-startup --python export_candler.py.
"""
from pathlib import Path
import bpy, hashlib, json, runpy
ROOT = Path(__file__).resolve().parent
source = ROOT / 'Candler Park.blend'
source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source))
baker = runpy.run_path(str(ROOT / 'bake_venue_materials.py'))
# Bake connected procedural/mapping/bump networks, preserving source coordinates.
unsupported = set()
for material in bpy.data.materials:
    if not material.use_nodes:
        continue
    nodes = list(baker['all_nodes'](material.node_tree))
    if any(n.type in {'GROUP', 'TEX_NOISE', 'TEX_VORONOI', 'BUMP', 'MIX', 'MIX_RGB',
                      'VALTORGB', 'AMBIENT_OCCLUSION', 'BEVEL', 'MATH', 'COMBXYZ'} for n in nodes):
        unsupported.add(material)
objects = [o for o in bpy.context.scene.objects if o.type == 'MESH'
           and any(s.material in unsupported for s in o.material_slots)]
# Reuse a bark bake across linked copies of the same tree geometry.
# Generated coordinates are local to each copy, so their UV texture is identical.
bark_sources = {}
bark_instances = []
for obj in list(objects):
    if len(obj.material_slots) == 1 and obj.material_slots[0].name == 'Tree bark':
        key = obj.data.as_pointer()
        if key in bark_sources:
            bark_instances.append((obj, bark_sources[key]))
            objects.remove(obj)
        else:
            bark_sources[key] = obj
bpy.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.hide_set(False)
    obj.select_set(True)
if objects:
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.make_single_user(type='SELECTED_OBJECTS', object=True, obdata=True, material=False)
    bpy.ops.object.convert(target='MESH')
    # The atlas baker requires one material per mesh; splitting retains transforms.
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='MATERIAL')
    bpy.ops.object.mode_set(mode='OBJECT')
material_objects = {}
for obj in bpy.context.scene.objects:
    if any(obj == instance for instance, _ in bark_instances):
        continue
    if obj.type != 'MESH' or not obj.data.polygons:
        continue
    for material in {s.material for s in obj.material_slots} & unsupported:
        material_objects.setdefault(material, []).append(obj)
report = baker['bake_materials'](material_objects, ROOT / 'candler-baked', source_hash,
    hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), {})
for instance, original in bark_instances:
    instance.data = original.data
stadium_output = ROOT / 'candler-park.glb'
# Keep render UVs aligned when grouping the exported geometry.
exporter = (ROOT / 'export_school.py').read_text().replace(
    "source.stem in {", "source.stem in {'Candler Park', ")
exec(exporter)
compression = runpy.run_path(str(ROOT / 'compress_gulch_textures.py'))['compress_file'](
    stadium_output, color_quality=95, data_quality=100)
assert hashlib.sha256(source.read_bytes()).hexdigest() == source_hash
(ROOT / 'candler-bake-report.json').write_text(json.dumps({
    'source_sha256': source_hash, 'materials': report, 'texture_compression': compression,
}, indent=2) + '\n')
print('CANDLER_EXPORT_DONE', flush=True)
