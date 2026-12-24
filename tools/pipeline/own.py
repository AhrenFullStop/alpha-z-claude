import bpy,sys,os; sys.path.insert(0,os.getcwd()); from lib_char import *
for out,src in(('Heavy','Police_Male_03'),('Strand','Military_Female_02')):
    bpy.ops.wm.read_factory_settings(use_empty=True); arm,me=imp(src); cut(me,lambda n:not('helmet' in n or 'opacity' in n)); atlas(me,lambda n:(0,0,1,1) if 'body' in n else (1,0,1,1) if 'head' in n else (0,1,1,1) if 'equ' in n else (1,1,.5,1),2); print('EYES',out,eyes(me,2)); finish(arm,me,out)
