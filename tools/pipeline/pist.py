import bpy
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='raw/ph/service_pistol/service_pistol.gltf'); ms=[o for o in bpy.data.objects if o.type=='MESH']; bpy.ops.object.select_all(action='DESELECT'); k=[o for o in ms if o.name.endswith('_a')]
for o in ms:
    if o not in k: bpy.data.objects.remove(o)
for o in k: mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw; o.select_set(True)
bpy.context.view_layer.objects.active=k[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,2200/sum(len(p.vertices)-2 for p in o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); o.data.materials.clear(); [setattr(p,'material_index',0) for p in o.data.polygons]; o.data.materials.append(bpy.data.materials.new('m')); xs=[v.co for v in o.data.vertices]; print('PIS',[round(min(c[i] for c in xs),3) for i in range(3)],[round(max(c[i] for c in xs),3) for i in range(3)]); bpy.ops.export_scene.gltf(filepath='out/prop/service_pistol.glb',export_animations=False,export_materials='PLACEHOLDER')
