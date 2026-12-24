import bpy,sys,os,math; sys.path.insert(0,os.getcwd()); from lib_char import *; import bmesh
bpy.ops.wm.read_factory_settings(use_empty=True); arm,me=imp('Military_Male_02'); cut(me,lambda n:'head' in n)
bm=bmesh.new(); bm.from_mesh(me.data); bm.faces.ensure_lookup_table(); uv=bm.loops.layers.uv[0]; seen=set(); 
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; seen.add(f.index); g=[]
    while st:
        q=st.pop(); g.append(q)
        for e in q.edges:
            for h in e.link_faces:
                if h.index not in seen: seen.add(h.index); st.append(h)
    vs=[v.co for q in g for v in q.verts]; us=[l[uv].uv for q in g for l in q.loops]
    print('PART',len(g),'z',round(min(v.z for v in vs),3),round(max(v.z for v in vs),3),'y',round(min(v.y for v in vs),3),round(max(v.y for v in vs),3),'u',round(min(u.x for u in us),2),round(max(u.x for u in us),2),'v',round(min(u.y for u in us),2),round(max(u.y for u in us),2))
