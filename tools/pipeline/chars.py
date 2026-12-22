# Rocketbox fbx -> clean single-mesh skinned glb with atlas UVs, reduced skeleton, LOD1
import bpy,sys,json
from mathutils import Matrix
name=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f'raw/char/{name}/{name}.fbx')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; me=[o for o in bpy.data.objects if o.type=='MESH'][0]
for o in list(bpy.data.objects):
    if o not in(arm,me): bpy.data.objects.remove(o)
    else: o.animation_data_clear()
for pb in arm.pose.bones: pb.matrix_basis=Matrix()
mw=me.matrix_world.copy(); me.parent=None; me.matrix_world=mw
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# collapse facial bones into head
keep=lambda n: not any(k in n for k in ('Mouth','Lip','Tongue','Masseter','Caninus','Blink','lip','Cheek','Eyebrow','Nose','Nub','Toe0Nub'))
drop=[b.name for b in arm.data.bones if not keep(b.name)]
head=me.vertex_groups['Bip01 Head']; di={me.vertex_groups[n].index for n in drop if n in me.vertex_groups}
for v in me.data.vertices:
    s=sum(g.weight for g in v.groups if g.group in di)
    if s>0:
        cur=next((g.weight for g in v.groups if g.group==head.index),0); head.add([v.index],cur+s,'REPLACE')
for n in drop:
    if n in me.vertex_groups: me.vertex_groups.remove(me.vertex_groups[n])
bpy.ops.object.mode_set(mode='EDIT')
for n in drop:
    if n in arm.data.edit_bones: arm.data.edit_bones.remove(arm.data.edit_bones[n])
bpy.ops.object.mode_set(mode='OBJECT')
# atlas
mats=[m.name for m in me.data.materials]
def cell(m):
    if 'body' in m: return (0,0,1,1)
    if 'head' in m: return (1,0,1,1)
    if 'opacity' in m or 'helmet' in m: return (0,1,1,1)
    if 'equipment' in m: return (1,1,1,.5)
    if 'knife' in m: return (1,1.5,.5,.5)
rows=2 if len(mats)>2 else 1
uv=me.data.uv_layers[0]; me.data.uv_layers.active=uv
for l in list(me.data.uv_layers)[1:]: me.data.uv_layers.remove(l)
for p in me.data.polygons:
    cx,cy,cw,ch=cell(mats[p.material_index])
    for li in p.loop_indices:
        u,v=uv.data[li].uv; vt=1-v
        uv.data[li].uv=((cx+u*cw)/2, 1-(cy+vt*ch)/rows)
    p.material_index=0
me.data.materials.clear(); mt=bpy.data.materials.new('char'); me.data.materials.append(mt)
arm.name='Rig'; me.name='LOD0'; me.data.name='LOD0'
me.modifiers.clear() if False else None
for m in list(me.modifiers): me.modifiers.remove(m)
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active=me
bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
lo=me.copy(); lo.data=me.data.copy(); lo.name='LOD1'; bpy.context.collection.objects.link(lo)
bpy.context.view_layer.objects.active=lo; d=lo.modifiers.new('d','DECIMATE'); d.ratio=3000/len(me.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
for o in(me,lo):
    o.parent=arm; m=o.modifiers.new('a','ARMATURE'); m.object=arm
b=arm.data.bones
print('INFO',name,'tris',len(me.data.polygons),len(lo.data.polygons),'bones',len(b),'rows',rows,'pelvis',[round(x,3) for x in b['Bip01 Pelvis'].head_local],'head',[round(x,3) for x in b['Bip01 Head'].head_local],'toe',[round(x,3) for x in b['Bip01 L Toe0'].head_local],'ankle',round(b['Bip01 L Foot'].head_local.z,3))
bpy.ops.export_scene.gltf(filepath=f'out/char/{name}.glb',export_animations=False,export_materials='PLACEHOLDER',export_tangents=False,export_yup=True,export_def_bones=False)
bpy.ops.wm.save_as_mainfile(filepath=f'work/out/char/{name}.blend')
