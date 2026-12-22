# Retargets Rocketbox clips onto the shared 55-bone rig and authors the missing combat clips
import bpy,sys,math,json
from mathutils import Matrix,Quaternion as Q,Vector as V,Euler
bpy.ops.wm.open_mainfile(filepath='work/out/char/Military_Male_02.blend')
rig=bpy.data.objects['Rig']; B=[b.name for b in rig.data.bones]; P={b.name:(b.parent.name if b.parent else None) for b in rig.data.bones}
RW={b.name:b.matrix_local.copy() for b in rig.data.bones}
RL={n:(RW[P[n]].inverted()@RW[n] if P[n] else RW[n].copy()) for n in B}
s=lambda n:'Bip01 '+n
class Pose:
    def __init__(o,rot=None,pos=None): o.r=rot or {n:RL[n].to_quaternion() for n in B}; o.p=pos.copy() if pos else RW[s('Pelvis')].translation.copy()
    def copy(o): return Pose({k:v.copy() for k,v in o.r.items()},o.p)
    def fk(o):
        W={}
        for n in B:
            if P[n]: pr,pp=W[P[n]]; W[n]=(pr@o.r[n],pp+pr@RL[n].translation)
            else: W[n]=(o.r[n].copy(),o.p.copy())
        return W
    def turn(o,n,q):  # apply a world-space rotation to a bone about its own head
        W=o.fk(); pr=W[P[n]][0] if P[n] else Q(); o.r[n]=pr.inverted()@(q@W[n][0])
    def ik(o,a,b,c,tgt,pole):
        W=o.fk(); A,Bb,C=W[a][1],W[b][1],W[c][1]; l1=(Bb-A).length;l2=(C-Bb).length
        d=tgt-A; L=min(max(d.length,.05),(l1+l2)*.999); d=d.normalized()
        ca=(l1*l1+L*L-l2*l2)/(2*l1*L); pl=pole-A; pl=(pl-d*pl.dot(d)).normalized()
        k=A+d*(l1*ca)+pl*(l1*math.sqrt(max(0,1-ca*ca)))
        o.turn(a,(Bb-A).rotation_difference(k-A)); W=o.fk()
        o.turn(b,(W[c][1]-W[b][1]).rotation_difference(A+d*L-W[b][1]))
    def feet(o,W0,dz=0):
        for sd in 'LR':
            t=W0[s(f'{sd} Foot')][1].copy(); t.z+=dz; W=o.fk(); hip=W[s(f'{sd} Thigh')][1]
            o.ik(s(f'{sd} Thigh'),s(f'{sd} Calf'),s(f'{sd} Foot'),t,V((hip.x+(.08 if sd=='L' else -.08),hip.y-2,.6)))
            o.setw(s(f'{sd} Foot'),W0[s(f'{sd} Foot')][0])
    def setw(o,n,q):
        W=o.fk(); o.r[n]=(W[P[n]][0].inverted() if P[n] else Q())@q
def mix(a,b,t):
    return Pose({n:a.r[n].slerp(b.r[n],t) for n in B},a.p.lerp(b.p,t))
X=lambda d:Q((1,0,0),math.radians(d)); Y=lambda d:Q((0,1,0),math.radians(d)); Z=lambda d:Q((0,0,1),math.radians(d))
speeds={}
def load(f,step=2):
    old=set(bpy.data.objects); oa=set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=f'raw/anim/{f}.fbx')
    new=[o for o in bpy.data.objects if o not in old]; A=[o for o in new if o.type=='ARMATURE'][0]
    fr=A.animation_data.action.frame_range; out=[]; xy=[]
    for i in range(int(fr[0]),int(fr[1])+1,step):
        bpy.context.scene.frame_set(i); mw=A.matrix_world; rq=mw.to_quaternion(); W={}
        for n in B:
            W[n]=rq@A.pose.bones[n].matrix.to_quaternion() if n in A.pose.bones else None
        r={n:(W[P[n]].inverted()@W[n] if P[n] else W[n]) for n in B}
        out.append(Pose(r,mw@A.pose.bones[s('Pelvis')].matrix.translation)); 
    for o in new: bpy.data.objects.remove(o)
    for a in set(bpy.data.actions)-oa: bpy.data.actions.remove(a)
    n=len(out)-1; d=(out[-1].p-out[0].p); d.z=0; o0=out[0].p.copy()
    c=V((sum(p.p.x for p in out)/len(out),sum(p.p.y for p in out)/len(out),0))
    mid=V((0,0,0))
    for i,p in enumerate(out): p.p=p.p-d*(i/max(n,1)); 
    c=V((sum(p.p.x for p in out)/len(out),sum(p.p.y for p in out)/len(out),0))
    for p in out: p.p-=c
    # ground speed from planted feet
    v=[]
    for a,b in zip(out,out[1:]):
        wa,wb=a.fk(),b.fk(); f=min('LR',key=lambda k:wa[s(f'{k} Foot')][1].z); v.append((wb[s(f'{f} Foot')][1]-wa[s(f'{f} Foot')][1]).y*30/step)
    v.sort(); speeds[f]=round(v[len(v)//2],2); print('CLIP',f,len(out),'drift',[round(x,2) for x in d],'speed',speeds[f],'pz',round(out[0].p.z,3))
    return out
def loopfix(c,k=4):
    n=len(c)
    for i in range(k): c[n-k+i]=mix(c[n-k+i],c[0],(i+1)/k)
    return c
clips={}
def put(n,c,fps=15): clips[n]=(c,fps)
def fingers(p,curl,sides='LR'):
    for sd in sides:
        for f in '1234':
            for j,k in(('',1),('1',1.15),('2',.8)):
                n=s(f'{sd} Finger{f}{j}'); 
                if n in p.r: p.r[n]=RL[n].to_quaternion()@Q((0,0,1),math.radians(-curl*k))
def hunch(p,a,arms=0,head=0):
    W0=p.fk(); 
    for n,k in(('Spine',.25),('Spine1',.35),('Spine2',.4)): p.turn(s(n),X(a*k))
    p.turn(s('Neck'),X(-a*.35)); p.turn(s('Head'),X(-a*.35+head))
    return p
base={f:load(f) for f in 'm_idle_neutral_01 m_idle_look_around_01 m_idle_drunk_01 m_idle_nervous_01 m_walk_neutral_01 m_walk_slow_01 m_walk_bruised m_walk_drunk m_run_injured m_run_neutral m_walk_fast_01 m_crouch_idle f_walk_injured f_walk_drunk f_idle_nervous_01'.split()}
cp=lambda c:[p.copy() for p in c]
for a,b in(('idle','m_idle_neutral_01'),('look','m_idle_look_around_01'),('fear','m_idle_nervous_01'),('walk','m_walk_neutral_01'),('run','m_run_neutral'),('fear_f','f_idle_nervous_01')):
    c=cp(base[b]); c=c[:110]; put(a,loopfix(c,8 if len(c)>60 else 3))
def reach(p,amt,sway=0,hi=0):
    W=p.fk(); 
    for sd,x in(('L',.17),('R',-.17)):
        sh=W[s(f'{sd} UpperArm')][1]; k=amt if sd=='L' else amt*.8
        t=sh+V((x*.2+sway*.05,-.50*k,(-.42+.42*k+hi)*(1 if sd=='L' else 1.05))); cur=W[s(f'{sd} Hand')][1]
        p.ik(s(f'{sd} UpperArm'),s(f'{sd} Forearm'),s(f'{sd} Hand'),cur.lerp(t,min(1,k+.2)),sh+V((x*3,.5,-1)))
    fingers(p,28); return p
def zwalk(f,h,arms,head):
    c=cp(base[f]); n=len(c)
    for i,p in enumerate(c):
        t=2*math.pi*i/(n-1); hunch(p,h+3*math.sin(t),head=head); p.turn(s('Head'),Y(9*math.sin(t+1))); 
        if arms: reach(p,arms,math.sin(t))
        else: fingers(p,25)
        p.r[s('MJaw')]=p.r[s('MJaw')]
    return loopfix(c,3)
put('z_walk1',zwalk('m_walk_bruised',16,0,14)); put('z_walk2',zwalk('m_walk_drunk',12,.75,6)); put('z_walk3',zwalk('f_walk_injured',18,.35,-4)); put('z_run',zwalk('m_run_injured',22,.55,-6))
zi=cp(base['m_idle_drunk_01'])[:90]
for i,p in enumerate(zi): hunch(p,20+3*math.sin(i*.14),head=12); fingers(p,28)
put('z_idle',loopfix(zi,10))
# crouched sneaking from the slow walk, feet kept planted
def crouch(c,dz,lean,arms=True):
    o=[]
    for p in c:
        W0=p.fk(); q=p.copy(); q.p.z-=dz; q.p.y+=.05; q.turn(s('Pelvis'),X(lean*.35)); hunch(q,lean*.65); q.feet(W0)
        if arms: reach(q,.35,hi=-.05)
        o.append(q)
    return o
put('sneak',loopfix(crouch(cp(base['m_walk_slow_01']),.27,40),3)); put('sneak_idle',loopfix(crouch(cp(base['m_idle_neutral_01'])[:80],.30,42),8))
# rifle: gun is parented to the right hand at runtime, so place both hands around it
def rifle(p,aim):
    W=p.fk(); ch=W[s('Spine2')][1]; 
    if aim: r=ch+V((-.15,-.24,.20)); l=ch+V((-.05,-.56,.21))
    else: r=ch+V((-.20,-.20,-.17)); l=ch+V((.13,-.36,-.02))
    p.ik(s('R UpperArm'),s('R Forearm'),s('R Hand'),r,ch+V((-1.2,.3,-.9))); p.ik(s('L UpperArm'),s('L Forearm'),s('L Hand'),l,ch+V((.9,-.1,-1.1)))
    fw=(l-r).normalized(); W=p.fk()
    for sd in 'RL':  # align hands with barrel, palms in
        h=s(f'{sd} Hand'); m=s(f'{sd} Finger2'); w=p.fk(); p.turn(h,(w[m][1]-w[h][1]).rotation_difference(fw*.75+V((0,0,.15))+V((.55 if sd=='R' else -.65,0,0)))) if m in w else None
    fingers(p,48); return p
for n,b,aim in(('g_idle','m_idle_look_around_01',0),('g_walk','m_walk_neutral_01',0),('g_run','m_run_neutral',0)):
    c=[rifle(p,aim) for p in cp(base[b])[:110]]; put(n,loopfix(c,8 if len(c)>60 else 3))
ai=[]
for p in cp(base['m_idle_neutral_01'])[:40]:
    W0=p.fk(); p.p.z-=.07; p.turn(s('Pelvis'),Z(-22)); hunch(p,9); p.turn(s('Spine1'),Z(22)); p.feet(W0); p.turn(s('Head'),Y(-8)); ai.append(rifle(p,1))
put('g_aim',loopfix(cp(ai),6))
sh=[]
for i in range(9):
    p=ai[0].copy(); k=[0,1,.7,.45,.3,.2,.1,.05,0][i]; p.turn(s('Spine1'),X(-5*k)); p.p.y+=.02*k; sh.append(p)
put('g_shoot',sh,30)
# death falls: pivot over the feet, knees fold, land flat
def fall(start,dirn,n=22,twist=0):
    out=[]; W0=start.fk()
    for i in range(n):
        t=i/(n-1); e=t*t*(3-2*t); f=min(1,(t/.78)**2.1); p=start.copy(); buckle=math.sin(min(1,t/.8)*math.pi)
        ang=84*f*dirn; h=start.p.z*math.cos(math.radians(ang))*(1-.22*buckle); p.p=V((.05*twist*f,-math.sin(math.radians(ang))*start.p.z*.72,max(h,.13)))
        p.turn(s('Pelvis'),Z(twist*20*f)@X(ang)); W=p.fk()
        for sd,k in(('L',1),('R',.6)):
            p.turn(s(f'{sd} Thigh'),X(-dirn*0-46*buckle*k-(8 if sd=='L' else 0)*f)); p.turn(s(f'{sd} Calf'),X(78*buckle*k+(16 if sd=='L' else 4)*f))
            up=Y(-62*f if sd=='L' else 48*f); p.turn(s(f'{sd} UpperArm'),up)
        p.turn(s('Head'),Y(28*f*(1 if twist>=0 else -1))); p.turn(s('Spine1'),X(12*buckle*dirn)); fingers(p,30)
        zmin=min(w[1].z for w in p.fk().values()); p.p.z+=max(0,.055-zmin); 
        if t>.8: p.p.z-=max(0,zmin-.07)*((t-.8)/.2)
        out.append(p)
    return out+[out[-1].copy()]*3
idle0=base['m_idle_neutral_01'][0]; z0=clips['z_idle'][0][0]
put('die_back',fall(idle0,-1,20,-1),30); put('die_front',fall(idle0,1,22,1),30); put('z_die',fall(z0,-1,24,1),30); put('z_die2',fall(z0,1,22,-1),30)
lie=clips['die_back'][0][-1]
br=[]
for i in range(30):
    p=lie.copy(); p.turn(s('Spine1'),X(-1.2*math.sin(i/29*2*math.pi))); br.append(p)
put('lie',br)
put('getup',[mix(a,b,.0) for a,b in zip(reversed(clips['die_back'][0]),reversed(clips['die_back'][0]))],15)
# attacks
def strike(st,n,fr):
    keys=[(0,0,0,0),(.28,-16,.15,.35),(.5,30,1.12,.12),(.68,26,1.0,-.10),(1,0,0,0)]; out=[]
    for i in range(n):
        t=i/(n-1)
        for a,b in zip(keys,keys[1:]):
            if a[0]<=t<=b[0]: u=(t-a[0])/(b[0]-a[0]); u=u*u*(3-2*u); v=[a[j]+(b[j]-a[j])*u for j in range(1,4)]; break
        p=st.copy(); W0=p.fk(); w=min(1,abs(v[1])*4+(.6 if .1<t<.85 else 0)); p.p.y-=.16*max(0,v[0])/30; p.p.z-=.05*max(0,v[0])/30; hunch(p,v[0],head=-6); p.feet(W0)
        q=reach(p.copy(),max(v[1],.15),hi=v[2]); out.append(mix(p,q,min(1,math.sin(t*math.pi)*1.8)))
    return out
put('z_attack',strike(z0,26,30),30)
# silent takedown: grab head and wrench
td=[]; st=clips['sneak_idle'][0][0]
for i in range(30):
    t=i/29; u=min(1,t/.3); p=mix(st,idle0,min(1,t*4)); W=p.fk(); k=math.sin(min(1,t/.85)*math.pi)**.6; ch=W[s('Spine2')][1]; tw=0 if t<.42 else min(1,(t-.42)/.1)
    q=p.copy(); q.ik(s('R UpperArm'),s('R Forearm'),s('R Hand'),ch+V((-.05-.12*tw,-.44,.20)),ch+V((-1.2,.2,-.4))); q.ik(s('L UpperArm'),s('L Forearm'),s('L Hand'),ch+V((.08+.05*tw,-.42,.12-.10*tw)),ch+V((1.2,.2,-.4))); fingers(q,40); q.turn(s('Spine1'),Z(-16*tw)); td.append(mix(p,q,k))
put('takedown',td,30)
wk=[]
for i,p in enumerate(crouch(cp(base['m_idle_neutral_01'])[:45],.30,22,False)):
    W=p.fk(); ch=W[s('Spine2')][1]; w=.015*math.sin(i*.8)
    p.ik(s('R UpperArm'),s('R Forearm'),s('R Hand'),ch+V((-.07+w,-.42,.0)),ch+V((-1,.2,-.8))); p.ik(s('L UpperArm'),s('L Forearm'),s('L Hand'),ch+V((.08,-.42,-.04+w)),ch+V((1,.2,-.8))); fingers(p,38); wk.append(p)
put('use',loopfix(wk,6))
hu=cp(crouch(cp(base['m_idle_nervous_01'])[:80],.42,40,False))
for p in hu:
    W=p.fk(); hd=W[s('Head')][1]
    for sd,x in(('L',1),('R',-1)): p.ik(s(f'{sd} UpperArm'),s(f'{sd} Forearm'),s(f'{sd} Hand'),hd+V((x*.10,-.04,.10)),hd+V((x*1.2,-.6,-.6)))
put('cower',loopfix(hu,8))
hs=[]
for i in range(24):
    t=i/23; p=idle0.copy(); W0=p.fk(); k=math.sin(min(1,t*2.5)*math.pi*.5) if t<.2 else max(0,1-(t-.2)/.8); p.turn(s('Spine1'),X(-14*k)@Z(10*k)); p.p.y+=.06*k; p.feet(W0); hs.append(p)
put('hit',hs,30)
# write actions
for o in list(bpy.data.objects):
    if o!=rig: bpy.data.objects.remove(o)
bpy.context.scene.render.fps=30; rig.animation_data_create(); ad=rig.animation_data
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
from bpy_extras import anim_utils
pinv=RL[s('Pelvis')].inverted(); 
for n,(c,fps) in clips.items():
    a=bpy.data.actions.new(n); ad.action=a; sl=a.slots.new('OBJECT','Rig'); ad.action_slot=sl; cb=anim_utils.action_ensure_channelbag_for_slot(a,sl); st=30/fps
    xs=[1+i*st for i in range(len(c))]
    def curve(path,idx,vals):
        fc=cb.fcurves.new(path,index=idx); fc.keyframe_points.add(len(vals)); fc.keyframe_points.foreach_set('co',[v for xy in zip(xs,vals) for v in xy]); 
        fc.keyframe_points.foreach_set('interpolation',[1]*len(vals)); fc.update()
    for b in B:
        inv=RL[b].to_quaternion().inverted(); qs=[]
        for p in c:
            q=inv@p.r[b]; q.normalize()
            if qs and q.dot(qs[-1])<0: q.negate()
            qs.append(q)
        for k in range(4): curve(f'pose.bones["{b}"].rotation_quaternion',k,[q[k] for q in qs])
    ls=[pinv@p.p for p in c]
    for k in range(3): curve(f'pose.bones["{s("Pelvis")}"].location',k,[l[k] for l in ls])
    tr=ad.nla_tracks.new(); tr.name=n; tr.strips.new(n,1,a); 
ad.action=None
for pb in rig.pose.bones: pb.rotation_mode='QUATERNION'
bpy.ops.export_scene.gltf(filepath='out/char/anims.glb',export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_frame_step=2,export_optimize_animation_size=True,export_yup=True)
json.dump(speeds,open('out/char/speeds.json','w')); print('DONE',{k:(len(v[0]),v[1]) for k,v in clips.items()})
bpy.ops.wm.save_as_mainfile(filepath='work/out/char/anims.blend')
