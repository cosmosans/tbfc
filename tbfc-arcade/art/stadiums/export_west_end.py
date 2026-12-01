"""Import the authored West End and bake unsupported materials for the game.

Run: Blender --background --factory-startup --python export_west_end.py
The source is never saved or modified by this exporter.
"""
from pathlib import Path
import bpy
import hashlib
import json
import runpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
source = ROOT / 'StationSoccer West End.blend'
source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source))
sign = bpy.data.collections['west-end-sign']
label = next(obj for obj in sign.objects if obj.type == 'FONT')
panel = sign.objects['Cube']
stripes = [obj for obj in sign.objects if obj not in (panel, label)]

font = label.data.font
if font.filepath and not font.packed_file and not Path(bpy.path.abspath(font.filepath)).is_file():
    for path in ('/Applications/BuhoCleaner.app/Contents/Resources/Lato-Bol.otf',
                 '/System/Library/Fonts/Supplemental/Arial Bold.ttf'):
        if Path(path).is_file():
            label.data.font = bpy.data.fonts.load(path, check_existing=True)
            break

def corners(obj):
    return [obj.matrix_world @ Vector(point) for point in obj.bound_box]

# In Blender the sign faces -Y. Fit the wordmark in the space beside the stripes.
bpy.context.view_layer.update()
# The source stripes share venue materials, one of which match branding recolors.
# Preserve their authored colors under station-specific material names.
stripes.sort(key=lambda stripe: min(point.x for point in corners(stripe)))
for stripe, color in zip(stripes, ('orange', 'gold', 'blue'), strict=True):
    slot = stripe.material_slots[0]
    ink = slot.material.copy()
    ink.name = 'West End station stripe • ' + color
    slot.link = 'OBJECT'
    slot.material = ink

face = corners(panel)
stripe_points = [p for stripe in stripes for p in corners(stripe)]
outer_padding = min(p.x for p in stripe_points) - min(p.x for p in face)
left = max(p.x for p in stripe_points) + .13
right = max(p.x for p in face) - outer_padding
center_z = (min(p.z for p in face) + max(p.z for p in face)) / 2
label.data.extrude = 0
label.data.bevel_depth = 0
bpy.context.view_layer.update()
points = corners(label)
label.scale *= (right-left) / (max(p.x for p in points)-min(p.x for p in points))
bpy.context.view_layer.update()
points = corners(label)
label.location += Vector((left-min(p.x for p in points),
                          min(p.y for p in face)-.012-max(p.y for p in points),
                          center_z-(min(p.z for p in points)+max(p.z for p in points))/2))
ink = bpy.data.materials.new('West End station lettering • cream')
ink.use_nodes = True
shader = ink.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value = (.99, .92, .76, 1)
shader.inputs['Emission Color'].default_value = (.99, .92, .76, 1)
shader.inputs['Emission Strength'].default_value = .65
label.data.materials.clear()
label.data.materials.append(ink)
bpy.ops.object.select_all(action='DESELECT')
label.select_set(True)
bpy.context.view_layer.objects.active = label
bpy.ops.object.convert(target='MESH')
# Keep native image maps at their authored resolution. Only procedural graphs,
# shader groups and combined bump networks need a new atlas.
unsupported = {'Aluminum', 'Concrete used', 'Edge Wear Plastic (Worn Blue Plastic)',
               'Metal Panels', 'Painted White Brick Wall', 'White brick Wall'}
meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH'
          and any(slot.name in unsupported for slot in obj.material_slots)]
bpy.ops.object.select_all(action='DESELECT')
for obj in meshes:
    obj.hide_set(False)
    obj.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.make_single_user(type='SELECTED_OBJECTS', object=True, obdata=True, material=False)
bpy.ops.object.convert(target='MESH')
material_objects = {}
for obj in meshes:
    if not len(obj.data.polygons):
        continue
    for slot in obj.material_slots:
        if slot.name in unsupported:
            material_objects.setdefault(slot.material, []).append(obj)
baker = runpy.run_path(str(ROOT / 'bake_venue_materials.py'))['bake_materials']
report = baker(material_objects, ROOT / 'west-end-baked', source_hash,
               hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
               {name:4096 for name in unsupported if name != 'Edge Wear Plastic (Worn Blue Plastic)'})

stadium_output = source.with_name('stationsoccer-west-end.glb')
exec((source.parent / 'export_school.py').read_text())

compression = runpy.run_path(str(ROOT / 'compress_gulch_textures.py'))['compress_file'](stadium_output, color_quality=95, data_quality=100)
assert hashlib.sha256(source.read_bytes()).hexdigest() == source_hash, 'Source changed during export'
(ROOT / 'west-end-bake-report.json').write_text(json.dumps({
    'source_sha256': source_hash, 'materials': report, 'texture_compression': compression,
}, indent=2) + '\n')
print('WEST_END_EXPORT_DONE', flush=True)
