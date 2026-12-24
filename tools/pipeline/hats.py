# headgear in model space around the head (bind pose), origin at the head bone
import bpy,sys,os,math; sys.path.insert(0,os.getcwd()); from lib_char import *; from mathutils import Vector as V
H=V((0,-.008,1.587))
def save(o,name):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; o.location=-H; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.data.materials.clear(); [setattr(p,'material_index',0) for p in o.data.polygons]; o.data.materials.append(bpy.data.materials.new('m')); o.name=name
    for x in list(bpy.data.objects):
        if x!=o: bpy.data.objects.remove(x)
    n=len(o.data.polygons); print('HAT',name,n); bpy.ops.export_scene.gltf(filepath=f'out/prop/{name}.glb',export_animations=False,export_materials='PLACEHOLDER')
for name,src in(('hat_fire','Fire_Male_01'),('hat_hard','Construction_Male_01'),('hat_cap','Military_Male_02'),('hat_helmet','Military_Male_01')):
    bpy.ops.wm.read_factory_settings(use_empty=True); arm,me=imp(src); print('MATS',src,[m.name for m in me.data.materials]); cut(me,lambda n:'helmet' in n); 
    if not me.data.polygons: print('EMPTY',name); continue
    xs=[v.co for v in me.data.vertices]; print('BOX',name,[round(min(c[i] for c in xs),3) for i in range(3)],[round(max(c[i] for c in xs),3) for i in range(3)]); me.vertex_groups.clear(); save(me,name)
bpy.ops.wm.read_factory_settings(use_empty=True); arm,me=imp('Military_Male_02'); cut(me,lambda n:'head' in n); xs=[v.co for v in me.data.vertices if v.co.z>1.55]; print('HEADBOX',[round(min(c[i] for c in xs),3) for i in range(3)],[round(max(c[i] for c in xs),3) for i in range(3)])
bpy.ops.wm.read_factory_settings(use_empty=True); arm,me=imp('Military_Male_02'); cut(me,lambda n:'head' in n); cap(me,True); me.vertex_groups.clear(); save(me,'hat_cap')
# free-standing pieces, fitted to the same head
def pre(n):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'raw/ph/{n}/{n}.gltf'); ms=[o for o in bpy.data.objects if o.type=='MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in ms: mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw; o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]; len(ms)>1 and bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
def dec(o,t):
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n>t: m=o.modifiers.new('d','DECIMATE'); m.ratio=t/n; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
def fit(n,out,s,loc,rot=(0,0,0),clip=None,t=1800):
    import bmesh; o=pre(n)
    if clip is not None:
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().z<clip],context='FACES'); bm.to_mesh(o.data); bm.free()
    dec(o,t); o.scale=(s,)*3; o.rotation_euler=[math.radians(a) for a in rot]; bpy.context.view_layer.update(); o.location=loc; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); xs=[v.co for v in o.data.vertices]; print('FIT',out,[round(min(c[i] for c in xs),3) for i in range(3)],[round(max(c[i] for c in xs),3) for i in range(3)]); save(o,out)
fit('old_gas_mask','hat_gas',1.0,(0,-.035,1.665),clip=-.16)
fit('fishermans_hat','hat_fish',.88,(0,-.034,1.738))
fit('round_spectacles','hat_spec',.92,(0,-.150,1.688))
