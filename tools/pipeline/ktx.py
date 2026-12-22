import os,glob,subprocess,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
K=os.path.abspath('tools/ktx/bin/ktx.exe'); O='../alpha-z-claude/public/a/t'; os.makedirs(O,exist_ok=True); os.makedirs('tmp',exist_ok=True)
def enc(a):
    src,name,kind,sz=a; dst=f'{O}/{name}.ktx2'
    if not name.startswith('p_') and os.path.exists(dst) and os.path.getmtime(dst)>os.path.getmtime(src): return os.path.getsize(dst)
    im=Image.open(src); im=im.convert('RGBA' if kind=='c' and im.mode=='RGBA' else 'RGB'); r=sz/max(im.size)
    im=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS); t=f'tmp/{name}.png'; im.save(t)
    fmt='R8G8B8A8' if im.mode=='RGBA' else 'R8G8B8'; srgb=kind=='c'
    c=[K,'create','--format',fmt+('_SRGB' if srgb else '_UNORM'),'--assign-tf','srgb' if srgb else 'linear','--generate-mipmap','--threads','2']
    if kind=='n' and name.startswith('p_'): c+=['--encode','basis-lz','--clevel','3','--qlevel','230']
    elif kind=='n': c+=['--encode','uastc','--uastc-quality','1','--uastc-rdo','--uastc-rdo-l','1.2','--zstd','18']
    else: c+=['--encode','basis-lz','--clevel','2','--qlevel','170' if kind=='c' else '110']
    r=subprocess.run(c+[t,dst],capture_output=True,text=True)
    if r.returncode: print('ERR',name,r.stderr[:300])
    return os.path.getsize(dst) if os.path.exists(dst) else 0
J=[]
for f in glob.glob('out/tex/*.png'):
    b=os.path.basename(f)[:-4]; k=b[-1]; hero=b.startswith('jonah')
    J.append((f,'ch_'+b,k,{'c':4096 if hero else 2048,'n':2048 if hero or 'guard' in b else 1024,'o':1024 if hero else 512}[k]))
for f in glob.glob('raw/tex/*.jpg'):
    b=os.path.basename(f)[:-4]; k={'diff':'c','nor':'n','arm':'o'}[b.rsplit('_',1)[1]]; J.append((f,'s_'+b.rsplit('_',1)[0]+'_'+k,k,(1024 if k=='c' or 'asphalt' in b or 'wall_007' in b else 512)))
for d in os.listdir('raw/ph'):
    fs=sorted(glob.glob(f'raw/ph/{d}/textures/*.*'),key=len)
    for tag,k in(('_diff_','c'),('_nor_gl_','n'),('_arm_','o')):
        m=[f for f in fs if tag in f]
        if not m and tag=='_arm_': m=[f for f in fs if '_rough_' in f]
        if m: J.append((m[0],'p_'+d+'_'+k,k,512 if k!='o' else 256))
        else: print('missing',d,tag)
only=sys.argv[1:] 
if only: J=[j for j in J if any(o in j[1] for o in only)]
with ThreadPoolExecutor(4) as ex: r=list(ex.map(enc,J))
t={}
for j,s in zip(J,r): key=j[1].split('_')[0]+j[2]; t[key]=t.get(key,0)+s
print({k:round(v/1e6,2) for k,v in t.items()},'total MB',sum(r)/1e6,len(J))
