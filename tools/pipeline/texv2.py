import tex,sys,os; from tex import *; import glob
# composite sheets: clothes from one avatar, Jonah's infected head from another
def findx(c,k,t):
    m=[f for f in glob.glob(f'raw/char/{c}/*.tga') if k in os.path.basename(f) and t in os.path.basename(f) and 'wrinkle' not in f and '_ao' not in f]; return m[0] if m else None
def build2(a):
    out,src,seed,st,extra,S,hs,rows=a; HS=1024
    col=np.zeros((rows*S,2*S,3),np.float32);nor=np.zeros((rows*S,2*S,3),np.float32);nor[...]=(.5,.5,1);orm=np.zeros((rows*S,2*S,3),np.float32);orm[...]=(1,.85,0)
    def put(c,k,x,y,w,h,part,sd,s_):
        f=findx(c,k,'color')
        if not f: print('none',out,k); return
        rgb=L(f,(w,h)); s=findx(c,k,'specular'); sp=L(s,(w,h))[...,0] if s else np.full((h,w),.08,np.float32); ro=np.clip(.92-sp*1.5,.25,.95)
        if part=='head': ro=np.clip(ro-.18,.3,.9)
        if s_>0: rgb,ro=infect(rgb,ro,part,sd,s_)
        col[y:y+h,x:x+w]=rgb; orm[y:y+h,x:x+w,1]=ro; n=findx(c,k,'normal')
        if n: nor[y:y+h,x:x+w]=L(n,(w,h))
    put(src,'body',0,0,S,S,'bare' if out=='J_bare' else 'body',seed,st); put(hs,'head',S,0,S,S,'head',11+S if hs=='Military_Male_02' else seed+S,.62 if hs=='Military_Male_02' else st)
    if rows==2:
        for i,k in enumerate(extra): put(src,k,[0,S][i],S,[S,S//2][i],S,'gear',0,0)
    sv=lambda n,x:Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)).save(f'out/tex/{out}_{n}.png')
    sv('c',col); sv('n',nor); sv('o',orm); return out
def hat(a):
    name,src,k=a; d=f'raw/ph/{name}/textures'; os.makedirs(d,exist_ok=True); Image.open(findx(src,k,'color')).convert('RGB').resize((1024,1024)).save(f'{d}/{name}_diff_1k.jpg',quality=95); Image.open(findx(src,k,'normal')).convert('RGB').resize((1024,1024)).save(f'{d}/{name}_nor_gl_1k.jpg',quality=95)
    s=findx(src,k,'specular'); sp=L(s,(1024,1024))[...,0] if s else np.full((1024,1024),.1); o=np.zeros((1024,1024,3),np.float32); o[...,0]=1; o[...,1]=np.clip(.9-sp*1.5,.25,.95); Image.fromarray((o*255).astype(np.uint8)).save(f'{d}/{name}_arm_1k.jpg',quality=95); return name
M2='Military_Male_02'
J2=[('J_fatigues',M2,11,.62,(),2048,M2,1),('J_work','Construction_Male_01',31,.8,('tools',),1024,M2,2),('J_lab','Medical_Male_01',37,1,(),1024,M2,1),('J_burn','Fire_Male_01',41,.7,(),1024,M2,1),('J_riot','Police_Male_03',43,.5,('equ','pistol'),1024,M2,2),('J_harrow','Military_Male_01',47,.6,('equipment','combat_knife'),1024,M2,2),('J_bare','Sports_Male_01',53,1,(),1024,M2,1),('J_flight','Pilot_Male_01',59,.4,(),1024,M2,1)]
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:
        r=ex.map(build2,J2); h=ex.map(hat,[('hat_fire','Fire_Male_01','helmet'),('hat_hard','Construction_Male_01','helmet'),('hat_helmet','Military_Male_01','helmet')])
        # Mara, Strand, heavy guards, and the big infected
        q=ex.map(build,[('Female_Adult_08',1,71,.30,1024,'mara'),('Military_Female_02',1,0,0,1024,'strand'),('Fire_Male_03',1,81,1,1024,'zbrute'),('Police_Male_03',1,0,0,1024,'heavy0')]); print(list(r),list(h),list(q))
