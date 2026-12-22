# Builds colour / normal / ORM atlases; optional procedural infection
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter
from concurrent.futures import ProcessPoolExecutor
S=1024
def noise(h,w,cells,seed,oct=4):
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32);a=1;t=0
    for i in range(oct):
        c=cells*2**i; g=(r.random((c+1,c+1))*255).astype(np.uint8)
        o+=a*np.asarray(Image.fromarray(g).resize((w,h),Image.BICUBIC),np.float32)/255;t+=a;a*=.55
    return o/t
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def L(f,sz,mode='RGB'): return np.asarray(Image.open(f).convert(mode).resize(sz,Image.LANCZOS),np.float32)/255
def find(c,k,t):
    m=[f for f in glob.glob(f'raw/char/{c}/*.tga') if k in os.path.basename(f) and t in os.path.basename(f) and 'wrinkle' not in f]
    return m[0] if m else None
def infect(rgb,rough,part,seed,strength):
    h,w,_=rgb.shape; lum=rgb@np.array([.3,.59,.11],np.float32)
    mx=rgb.max(2);mn=rgb.min(2);sat=(mx-mn)/(mx+1e-3)
    skin=((rgb[...,0]>rgb[...,1]*1.04)&(rgb[...,1]>=rgb[...,2]*.98)&(sat>.18)&(lum>.09)).astype(np.float32)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); yy/=h; xx/=w
    if part=='head':
        area=((yy<.75)|((yy<.86)&(sat>.38)&(rgb[...,0]>.5))).astype(np.float32); eye=((xx-.26)**2+(yy-.925)**2<.09**2); 
        skin=np.maximum(skin,0)*area
    else: skin=skin*((((yy>.72)|(yy<.42))&((xx<.36)|(xx>.64))&(xx<2))|((sat>.40)&(rgb[...,0]>.45))) if part=='body' else skin*0
    skin=np.asarray(Image.fromarray((np.clip(skin,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)),np.float32)/255
    n1=noise(h,w,5,seed);n2=noise(h,w,14,seed+1);n3=noise(h,w,40,seed+2,3)
    # dead skin: desaturate towards grey green, keep pore detail
    lm=lum[...,None]; tone=np.array([.86,.93,.80],np.float32)*(1 if seed%2 else 1.0); dead=np.clip(lm**.92*tone*1.02,0,1)
    blot=ss(n1,.5,.68)[...,None]; dead=dead*(1-blot*.45*np.array([.55,1.0,.8],np.float32))
    vein=np.exp(-((n2-.5)/.012)**2)*ss(n1,.35,.6); dead*=1-vein[...,None]*.42*np.array([1,.75,.55],np.float32)
    k=(skin*strength)[...,None]; out=rgb*(1-k)+dead*k
    if part=='head':
        for ex in(.425,.575):   # sunken eyes
            d=((xx-ex)/.055)**2+((yy-.265)/.040)**2; m=(np.exp(-d)*.72*strength)[...,None]; out=out*(1-m)+out*np.array([.28,.16,.17],np.float32)*m
        d=((xx-.5)/.085)**2+((yy-.40)/.075)**2; bl=np.exp(-d*1.1)*ss(n2,.38,.55)
        blood=np.clip(bl*1.5,0,1)*strength
        # clouded iris (eye tile, bottom-left of the head sheet)
        r=np.sqrt((xx-.262)**2+(yy-.925)**2); e=(r<.034); milky=np.array([.80,.83,.76],np.float32)
        out=np.where(e[...,None],out*.25+milky*.75*(.8+.2*lm),out)
    else: blood=ss(n1*.6+n2*.4,.60,.67)*.9*strength
    # grime on cloth
    grime=ss(noise(h,w,3,seed+7),.42,.7)*(.35+.65*n3)*strength*(.75 if part!='head' else .35)
    out=out*(1-grime[...,None]*np.array([.52,.60,.70],np.float32))
    bc=np.array([.17,.022,.016],np.float32)*(.55+.9*n3[...,None]); out=out*(1-blood[...,None])+bc*blood[...,None]
    rough=rough*(1-blood*.55)+blood*.55*.28; rough=np.clip(rough+grime*.12-.10*skin*strength,.12,1)
    return np.clip(out,0,1),rough
def build(a):
    c,look,seed,strength,S,out=a
    parts=['body','head']; op=find(c,'opacity','color'); hel=find(c,'helmet','color')
    rows=2 if(op or hel) else 1
    col=np.zeros((rows*S,2*S,4),np.float32);nor=np.zeros((rows*S,2*S,3),np.float32);nor[...]=(.5,.5,1);orm=np.zeros((rows*S,2*S,3),np.float32);orm[...]=(1,.85,0)
    def put(k,x,y,w,h,part,sk=True):
        f=find(c,k,'color'); 
        if not f: return
        im=L(f,(w,h),'RGBA'); rgb=im[...,:3]; al=im[...,3] if k=='opacity' else np.ones((h,w),np.float32)
        s=find(c,k,'specular'); sp=L(s,(w,h))[...,0] if s else np.full((h,w),.08,np.float32)
        ro=np.clip(.92-sp*1.5,.25,.95)
        if part=='head': ro=np.clip(ro-.18,.3,.9)
        if strength>0 and k!='opacity': rgb,ro=infect(rgb,ro,part,seed+x+y,strength)
        elif strength>0: rgb=rgb*.6
        col[y:y+h,x:x+w,:3]=rgb;col[y:y+h,x:x+w,3]=al; orm[y:y+h,x:x+w,1]=ro
        n=find(c,k,'normal')
        if n: nor[y:y+h,x:x+w]=L(n,(w,h))
    put('body',0,0,S,S,'body');put('head',S,0,S,S,'head')
    if op: put('opacity',0,S,S,S,'op')
    if hel: put('helmet',0,S,S,S,'gear');put('equipment',S,S,S,S//2,'gear');put('combat_knife',S,S+S//2,S//2,S//2,'gear')
    sv=lambda n,x:Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)).save(f'out/tex/{out}_{n}.png')
    sv('c',col if op else col[...,:3])
    if look: sv('n',nor)
    sv('o',orm); return out
J=[('Military_Male_02',1,11,.62,2048,'jonah'),('Military_Male_01',1,0,0,1024,'guard')]
for c,b in(('Military_Male_06','zsoldier'),('Medical_Male_01','zmedic'),('Medical_Female_01','znurse'),('Male_Adult_05','zcivA'),('Male_Adult_08','zcivB'),('Female_Adult_01','zcivC')):
    J+=[(c,1,21+len(J),1,1024,b+'1'),(c,0,57+len(J),1,1024,b+'2')]
for c,b in(('Medical_Male_01','hmedic'),('Medical_Female_01','hnurse'),('Male_Adult_05','hcivA'),('Male_Adult_08','hcivB'),('Female_Adult_01','hcivC')): J.append((c,0,0,0,1024,b))
if __name__=='__main__':
    with ProcessPoolExecutor(2) as ex: print(list(ex.map(build,J)))
    W=Image.new('RGB',(6*330,3*170))
    for i,n in enumerate(['jonah','zsoldier1','zmedic1','znurse1','zcivA1','zcivC1','guard','zsoldier2','zmedic2','znurse2','zcivA2','zcivC2']):
        m=Image.open(f'out/tex/{n}_c.png').convert('RGB'); m=m.crop((0,0,m.width,m.width//2)).resize((326,163)); W.paste(m,(i%6*330,i//6*170))
    W.save('tex_z.png')
