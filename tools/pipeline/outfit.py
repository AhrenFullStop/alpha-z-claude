# Jonah's head on another avatar's clothes; arguments: output=source ...
import bpy,sys,os; sys.path.insert(0,os.getcwd()); from lib_char import *
for a in sys.argv[sys.argv.index('--')+1:]:
    out,src=a.split('='); bpy.ops.wm.read_factory_settings(use_empty=True)
    arm,me=imp(src); mats=[m.name for m in me.data.materials]; print('MATS',src,mats)
    cut(me,lambda n:not any(k in n for k in('head','opacity','helmet')))
    # caps drawn on the head sheet go with the head material, so they vanish here too
    ja,jh=imp('Military_Male_02'); print('MATS J',[m.name for m in jh.data.materials]); cut(jh,lambda n:'head' in n); cap(jh,False)
    for m in jh.data.materials: m.name='JHEAD'
    cell=lambda n:(1,0,1,1) if 'jhead' in n else (0,0,1,1) if 'body' in n else (0,1,1,1) if 'equ' in n else (1,1,.5,1)
    rows=2 if any(('equ' in m or 'pistol' in m or 'tools' in m or 'knife' in m) for m in mats) else 1
    atlas(me,cell,rows); atlas(jh,cell,rows)
    bpy.ops.object.select_all(action='DESELECT'); jh.select_set(True); me.select_set(True); bpy.context.view_layer.objects.active=me; bpy.ops.object.join(); bpy.data.objects.remove(ja)
    print('EYES',out,eyes(me,rows),'rows',rows); finish(arm,me,out)
