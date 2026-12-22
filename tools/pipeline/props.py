import bpy,os,glob
bud=dict(rock_07=500,rock_09=400,dead_tree_trunk=700,shrub_03=420,portable_generator=2600,concrete_road_barrier_02=420,covered_car=2600,old_bed_frame=1500,wheelchair_01=2300,tool_cart=1500,vintage_radio_transceiver=2600,power_box_01=700,bolt_action_rifle_7_62=1500,drawer_cabinet=700,industrial_storage_cart=1100,wooden_military_crate=900,old_military_crate=900,wooden_crate_01=700,wooden_crate_02=700,Barrel_01=560,Barrel_02=560,barrel_03=560,classic_laptop=1300,ClassicConsole_01=1500,SchoolChair_01=1200,television_02=1100,trashbag=700,cement_bag=350,propane_tank=600,metal_jerrycan_green=800,metal_office_desk=700,worn_metal_rack=800,plastic_crate_02=700,security_camera_01=900,utility_box_01=600,ammo_box=500,medical_box=500)
import sys
for d in (sys.argv[sys.argv.index('--')+1:] or sorted(os.listdir('raw/ph'))):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'raw/ph/{d}/{d}.gltf')
    ms=[o for o in bpy.data.objects if o.type=='MESH']
    # keep only the first variant if parts are laid out side by side as variants
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw; o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]; names=[(o.name,[round(x,2) for x in o.dimensions],[round(x,2) for x in o.location]) for o in ms]
    if len(ms)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    t=sum(len(p.vertices)-2 for p in o.data.polygons); b=bud.get(d,2500)
    if t>b*1.15:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=b/t; bpy.ops.object.modifier_apply(modifier='d')
    for x in list(bpy.data.objects):
        if x!=o: bpy.data.objects.remove(x)
    o.data.materials.clear(); [setattr(p,'material_index',0) for p in o.data.polygons]; o.data.materials.append(bpy.data.materials.new('m')); o.name=d; xs=[v.co for v in o.data.vertices]; mn=[min(c[i] for c in xs) for i in range(3)]; mx=[max(c[i] for c in xs) for i in range(3)]
    im=[(i.name,i.size[0]) for i in bpy.data.images if i.size[0]]
    print('PROP',d,t,'->',len(o.data.polygons),'mats',len(o.data.materials),'min',[round(x,2) for x in mn],'max',[round(x,2) for x in mx],len(im),names[:5] if len(names)>1 else '')
    bpy.ops.export_scene.gltf(filepath=f'out/prop/{d}.glb',export_animations=False,export_materials='PLACEHOLDER',use_selection=False)
