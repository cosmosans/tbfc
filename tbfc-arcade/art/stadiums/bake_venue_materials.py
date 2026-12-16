"""Portable PBR baking for venue materials that glTF cannot represent directly.

Derived from the validated Gulch bake. Source coordinates are retained during
baking; only disposable export meshes receive the packed atlas UVs.
"""
import bpy
import math
import hashlib
import json
from pathlib import Path

def constant(tree, value):
 n=tree.nodes.new('ShaderNodeRGB' if isinstance(value,(tuple,list)) else 'ShaderNodeValue')
 n.outputs[0].default_value=value
 return n.outputs[0]

def channel(tree, socket, name, parents=()):
 """Expose a portable channel through nested shader groups without flattening art.

 Shader-valued group inputs are bridged with additional numeric sockets. Original
 group inputs, mappings and generated coordinates keep their authored defaults.
 """
 shader=socket.node
 if shader.type=='REROUTE':return channel(tree,shader.inputs[0].links[0].from_socket,name,parents)
 if shader.type=='GROUP':
  identifier=socket.identifier
  if not shader.get('_game_bake_copy'):
   shader.node_tree=shader.node_tree.copy();shader['_game_bake_copy']=True
  child=shader.node_tree
  output=next(n for n in child.nodes if n.type=='GROUP_OUTPUT' and n.is_active_output)
  original=next(s for s in output.inputs if s.identifier==identifier)
  key='GameBake '+identifier+' '+name
  if key not in shader.outputs:
   result=channel(child,original.links[0].from_socket,name,parents+((tree,shader),))
   child.interface.new_socket(name=key,in_out='OUTPUT',socket_type='NodeSocketColor')
   child.links.new(result,output.inputs[key])
  return shader.outputs[key]
 if shader.type=='GROUP_INPUT':
  parent,group=parents[-1]
  original=next(s for s in group.inputs if s.identifier==socket.identifier)
  key='GameBake input '+socket.identifier+' '+name
  if key not in group.inputs:
   result=channel(parent,original.links[0].from_socket,name,parents[:-1])
   tree.interface.new_socket(name=key,in_out='INPUT',socket_type='NodeSocketColor')
   parent.links.new(result,group.inputs[key])
  return shader.outputs[key]
 if shader.type=='BSDF_PRINCIPLED':
  source=shader.inputs[name]
  if source.is_linked:return source.links[0].from_socket
  value=source.default_value
  return constant(tree,tuple(value) if hasattr(value,'__len__') else value)
 if shader.type=='BSDF_GLOSSY':
  if name in {'Base Color','Roughness'}:
   source=shader.inputs['Color' if name=='Base Color' else 'Roughness']
   if source.is_linked:return source.links[0].from_socket
   value=source.default_value
   return constant(tree,tuple(value) if hasattr(value,'__len__') else value)
  return constant(tree,1.0 if name in {'Metallic','Alpha'} else 0.0)
 if shader.type=='ADD_SHADER':
  # The foliage adds a translucent lobe to a complete Principled surface. glTF
  # retains its diffuse/normal appearance with the Principled lobe, double-sided.
  branches=[s.links[0].from_socket for s in shader.inputs if s.is_linked]
  principal=next((s for s in branches if s.node.type=='BSDF_PRINCIPLED'),None)
  if principal:return channel(tree,principal,name,parents)
 if shader.type=='MIX_SHADER':
  mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX'
  factor=shader.inputs[0]
  if factor.is_linked:tree.links.new(factor.links[0].from_socket,mix.inputs[0])
  else:mix.inputs[0].default_value=factor.default_value
  for i in [1,2]:tree.links.new(channel(tree,shader.inputs[i].links[0].from_socket,name,parents),mix.inputs[i])
  return mix.outputs[0]
 raise RuntimeError('Unsupported surface shader: '+shader.type)

def all_nodes(tree):
 for node in tree.nodes:
  yield node
  if node.type=='GROUP':yield from all_nodes(node.node_tree)

def uv_bake_batch(objects, tree, preserve_object_coordinates=False):
 """Combine UV-only copies for baking, keeping semantic source meshes separate.

 Generated/object coordinates and procedural shaders must retain individual
 object spaces. Only image-based UV materials take this faster path.
 """
 nodes=list(all_nodes(tree))
 unsafe={'TEX_NOISE','TEX_VORONOI','TEX_WAVE','TEX_GRADIENT','TEX_BRICK',
         'TEX_MUSGRAVE','NEW_GEOMETRY','OBJECT_INFO','ATTRIBUTE','UVMAP'}
 if preserve_object_coordinates:
  # Aluminum mixes UV-mapped noise with local object coordinates. Store those
  # coordinates on each vertex before joining; interpolation reproduces the
  # original Object socket even after the temporary mesh is transformed.
  unsafe.remove('TEX_NOISE')
  assert all(n.object is None for n in nodes if n.type=='TEX_COORD')
 if len(objects)<2 or any(n.type in unsafe for n in nodes):return None
 allowed={'UV','Object'} if preserve_object_coordinates else {'UV'}
 if any(n.type=='TEX_COORD' and any(s.is_linked and s.name not in allowed for s in n.outputs) for n in nodes):return None
 if preserve_object_coordinates:
  attribute=tree.nodes.new('ShaderNodeAttribute');attribute.attribute_name='GameSourceObject'
  for node in nodes:
   if node.type=='TEX_COORD':
    for link in list(node.outputs['Object'].links):tree.links.new(attribute.outputs['Vector'],link.to_socket)
 bpy.ops.object.select_all(action='DESELECT')
 hidden=[o.hide_render for o in objects]
 copies=[]
 for obj in objects:
  duplicate=obj.copy();duplicate.data=obj.data.copy()
  if preserve_object_coordinates:
   coordinates=duplicate.data.attributes.new(name='GameSourceObject',type='FLOAT_VECTOR',domain='POINT')
   coordinates.data.foreach_set('vector',[component for vertex in duplicate.data.vertices for component in vertex.co])
  render=next(layer for layer in duplicate.data.uv_layers if layer.active_render)
  source_uv=duplicate.data.uv_layers.new(name='BakeSourceUV')
  for source,target in zip(render.data,source_uv.data):target.uv=source.uv
  source_uv.active_render=True
  duplicate.data.uv_layers.active=duplicate.data.uv_layers['GameBakeUV']
  bpy.context.scene.collection.objects.link(duplicate)
  duplicate.hide_render=False;duplicate.select_set(True);copies.append(duplicate)
  obj.hide_render=True
 bpy.context.view_layer.objects.active=copies[0]
 bpy.ops.object.join()
 # A non-uniform scale on the active copy skews the joined tangent frame.
 # Apply it to the disposable target so baked normals retain the original finish.
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 target=bpy.context.object
 print('BAKE_BATCH',len(objects),flush=True)
 return target,hidden

def bake_materials(material_objects, cache, source_hash, revision, resolutions):
 """Bake selected unsupported graphs; leave directly exportable materials intact."""
 CACHE=Path(cache);CACHE.mkdir(exist_ok=True)
 exporter_hash=hashlib.sha256(Path(__file__).read_bytes()+revision.encode()).hexdigest()
 checkpoint_path=CACHE/'.bake-cache.json'
 checkpoint={'source_sha256':source_hash,'exporter_sha256':exporter_hash,'completed':[]}
 if checkpoint_path.exists():
  saved=json.loads(checkpoint_path.read_text())
  if saved.get('source_sha256')==source_hash and saved.get('exporter_sha256')==exporter_hash:checkpoint=saved
 scene=bpy.context.scene
 scene.render.engine='CYCLES';scene.cycles.samples=8
 preferences=bpy.context.preferences.addons['cycles'].preferences
 try:
  preferences.compute_device_type='METAL';preferences.get_devices()
  gpu=any(device.type=='METAL' for device in preferences.devices)
  for device in preferences.devices:device.use=device.type==('METAL' if gpu else 'CPU')
  scene.cycles.device='GPU' if gpu else 'CPU'
 except TypeError:scene.cycles.device='CPU'
 print('BAKE_DEVICE',scene.cycles.device,flush=True)
 scene.render.bake.margin=8;scene.render.bake.use_clear=False
 report=[]
 for material,objects in material_objects.items():
  if not material.use_nodes:continue
  tree=material.node_tree
  # Solid Principled colours already export losslessly; bake only textured graphs.
  if not any(n.type in {'TEX_IMAGE','TEX_NOISE','GROUP','MIX_SHADER','ADD_SHADER'} for n in tree.nodes):continue
  assert all(len({s.material for s in o.material_slots if s.material})==1 for o in objects),material.name
  print('BAKE_START',material.name,len(objects),flush=True)
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:
   o.select_set(True)
   original=next((uv for uv in o.data.uv_layers if uv.active_render),None)
   if original is None:original=o.data.uv_layers.new(name='SourceUV')
   original.active_render=True
   layer=o.data.uv_layers.new(name='GameBakeUV');o.data.uv_layers.active=layer
  bpy.context.view_layer.objects.active=objects[0]
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
  bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.008)
  bpy.ops.object.mode_set(mode='OBJECT')
  batch=uv_bake_batch(objects,tree,material.name=='Aluminum')
  output=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
  surface=output.inputs['Surface'].links[0].from_socket
  shader=surface.node
  # The gym tiles have a uniform authored tint. Keep it as a material factor,
  # not a blue bitmap, so the runtime palette changes only the tile colour.
  tile_tint=None
  if material.name=='rubber_tiles':
   socket=shader.inputs['Base Color']
   if socket.is_linked and socket.links[0].from_node.type=='RGB':
    tile_tint=tuple(socket.links[0].from_node.outputs[0].default_value)
  # Preserve full shader normal evaluation before substituting channel emissions.
  resolution=resolutions.get(material.name,2048)
  alpha=any(n.type=='BSDF_PRINCIPLED' and (n.inputs['Alpha'].is_linked or n.inputs['Alpha'].default_value<1) for n in all_nodes(tree))
  emission=any(n.type=='BSDF_PRINCIPLED' and n.inputs['Emission Strength'].default_value>0 and (n.inputs['Emission Color'].is_linked or max(n.inputs['Emission Color'].default_value[:3])>0) for n in all_nodes(tree))
  maps={}
  for name in ['Normal','Base Color','Roughness','Metallic']+(['Alpha'] if alpha else [])+(['Emission Color'] if emission else []):
   filename=CACHE/(material.name.replace(' ','_')+'_'+name.replace(' ','_')+'.png')
   key=material.name+'|'+name
   if key in checkpoint['completed'] and filename.exists():
    image=bpy.data.images.load(str(filename),check_existing=False)
    image.colorspace_settings.name='sRGB' if name in {'Base Color','Emission Color'} else 'Non-Color'
    image.pack();maps[name]=image
    continue
   image=bpy.data.images.new(material.name+' '+name,width=resolution,height=resolution,alpha=alpha and name=='Base Color')
   image.colorspace_settings.name='sRGB' if name in {'Base Color','Emission Color'} else 'Non-Color'
   target=tree.nodes.new('ShaderNodeTexImage');target.image=image
   for n in tree.nodes:n.select=False
   target.select=True;tree.nodes.active=target
   if name!='Normal':
    emit=tree.nodes.new('ShaderNodeEmission')
    tree.links.new(channel(tree,surface,name),emit.inputs['Color'])
    tree.links.new(emit.outputs[0],output.inputs['Surface'])
   bpy.ops.object.bake(type='NORMAL' if name=='Normal' else 'EMIT',uv_layer='GameBakeUV',use_clear=False)
   if name!='Normal':tree.links.new(surface,output.inputs['Surface']);tree.nodes.remove(emit)
   image.filepath_raw=str(filename)
   image.file_format='PNG';image.save();image.pack();maps[name]=image
   if key not in checkpoint['completed']:checkpoint['completed'].append(key)
   checkpoint_path.write_text(json.dumps(checkpoint,indent=2)+'\n')
  if batch:
   target,hidden=batch;mesh=target.data
   bpy.data.objects.remove(target,do_unlink=True);bpy.data.meshes.remove(mesh)
   for obj,hide in zip(objects,hidden):obj.hide_render=hide
  if alpha:
   import numpy as np
   rgba=np.empty(resolution*resolution*4,dtype=np.float32);mask=np.empty_like(rgba)
   maps['Base Color'].pixels.foreach_get(rgba);maps['Alpha'].pixels.foreach_get(mask)
   rgba[3::4]=mask[0::4]
   maps['Base Color'].alpha_mode='STRAIGHT';maps['Base Color'].pixels.foreach_set(rgba)
   maps['Base Color'].file_format='PNG';maps['Base Color'].save();maps['Base Color'].pack()
  # Replace only the in-memory export material with its portable PBR equivalent.
  tree.nodes.clear();p=tree.nodes.new('ShaderNodeBsdfPrincipled');out=tree.nodes.new('ShaderNodeOutputMaterial');tree.links.new(p.outputs[0],out.inputs['Surface'])
  if tile_tint:p.inputs['Base Color'].default_value=tile_tint
  for name,img in maps.items():
   if name=='Alpha' or (name=='Base Color' and tile_tint):continue
   tex=tree.nodes.new('ShaderNodeTexImage');tex.image=img
   if name=='Normal':
    normal=tree.nodes.new('ShaderNodeNormalMap');tree.links.new(tex.outputs['Color'],normal.inputs['Color']);tree.links.new(normal.outputs[0],p.inputs['Normal'])
   else:
    tree.links.new(tex.outputs['Color'],p.inputs[name])
    if name=='Base Color' and alpha:tree.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])
    if name=='Emission Color':p.inputs['Emission Strength'].default_value=1
  if alpha:material.surface_render_method='DITHERED'
  for o in objects:
   uv=o.data.uv_layers.get('GameBakeUV')
   for layer in list(o.data.uv_layers):
    if layer!=uv:o.data.uv_layers.remove(layer)
   uv.name='UVMap';uv.active_render=True
  report.append({'material':material.name,'objects':len(objects),'resolution':resolution,'channels':list(maps)})
  print('BAKE_DONE',material.name,flush=True)
 return report
