import numpy as np,re
def rd(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); h,w=map(int,re.findall(rb'\d+',b[i:j])); p=j+1; d=np.frombuffer(b,np.uint8); out=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[p]);p+=1
                if n>128: out[y,x:x+n-128,c]=d[p];p+=1;x+=n-128
                else: out[y,x:x+n,c]=d[p:p+n];p+=n;x+=n
    e=out[...,3].astype(np.int32); return out[...,:3].astype(np.float32)*np.ldexp(1.0,e-136)[...,None]*(e>0)[...,None]
def wr(f,a):
    h,w,_=a.shape; m=a.max(2); fr,e=np.frexp(np.maximum(m,1e-30)); s=np.where(m>1e-9,fr*256/np.maximum(m,1e-30),0); o=np.zeros((h,w,4),np.uint8); o[...,:3]=np.clip(a*s[...,None],0,255); o[...,3]=np.where(m>1e-9,e+128,0)
    buf=bytearray(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%(h,w))
    for y in range(h):
        buf+=bytes((2,2,w>>8,w&255))
        for c in range(4):
            r=o[y,:,c]; x=0; ch=np.flatnonzero(np.diff(r))+1; st=np.concatenate(([0],ch)); en=np.concatenate((ch,[w])); lit=bytearray()
            def fl():
                k=0
                while k<len(lit): q=lit[k:k+128]; buf.append(len(q)); buf.extend(q); k+=128
                lit.clear()
            for a0,b0 in zip(st,en):
                n=int(b0-a0)
                if n>=4:
                    fl()
                    while n>0: k=min(n,127); buf.append(128+k); buf.append(int(r[a0])); n-=k
                else: lit.extend(bytes([int(r[a0])])*n)
            fl()
    open(f,'wb').write(buf); return len(buf)
import sys
for src,dst in(('qwantani_dawn_puresky_2k','dawn'),('qwantani_night_puresky_2k','night'),('qwantani_sunrise_puresky_2k','sunrise')):
    import glob; f=glob.glob('../alpha-z-work/raw/sky/'+src.replace('_2k','')+'*.hdr')[0]; a=rd(f); L=a.mean(2); y,x=np.unravel_index(L.argmax(),L.shape); h,w=L.shape
    print(src,a.shape,'max',L.max(),'az u',x/w,'elev',90-180*y/h,'mean sky',a[:h//2].mean((0,1)),'low',a[h//2:].mean((0,1)))
    a=np.minimum(a,30); a=np.round(a*1.0,6); print(dst,wr(f'public/a/sky/{dst}.hdr',a))
