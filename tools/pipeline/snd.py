import numpy as np,wave,glob,re,os,subprocess
SR=44100
def rd(f,mono=False):
    w=wave.open(f); n=w.getnframes(); c=w.getnchannels(); b=w.getsampwidth(); r=w.getframerate(); d=w.readframes(n)
    if b==2: x=np.frombuffer(d,'<i2').astype(np.float32)/32768
    elif b==3: a=np.frombuffer(d,np.uint8).reshape(-1,3); x=((a[:,0].astype(np.int32)<<8|a[:,1].astype(np.int32)<<16|a[:,2].astype(np.int32)<<24)>>8).astype(np.float32)/8388608
    else: x=np.frombuffer(d,'<i4').astype(np.float32)/2147483648
    x=x.reshape(-1,c); x=x[:,:2] if c>=2 else np.repeat(x,2,1)
    if r!=SR: t=np.arange(0,len(x)-1,r/SR); x=np.stack([np.interp(t,np.arange(len(x)),x[:,k]) for k in(0,1)],1).astype(np.float32)
    return x.mean(1) if mono else x
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nm(s):
    m=re.search(r'_([A-G])(#?)(\d)[_.]',s) or re.search(r'(?:^|_)([A-G])(#?)(\d)',s); return N[m[1]]+(1 if m[2] else 0)+12*(int(m[3])+1) if m else None
def f0(x):  # strongest autocorrelation peak of the steady part
    m=x[int(.25*SR):int(.25*SR)+16384] if len(x)>SR*.7 else x[1500:1500+16384]
    if len(m)<4000: return 0
    m=m-m.mean(); F=np.fft.rfft(m*np.hanning(len(m)),65536); a=np.fft.irfft(np.abs(F)**2)[:3000]; a/=a[0]+1e-9; lo=20; i=lo+np.argmax(a[lo:]); 
    for q in range(2,9):
        j=round(i/q)
        if j>=lo and a[max(lo,j-2):j+3].max()>.86*a[i]: i=max(lo,j-2)+np.argmax(a[max(lo,j-2):j+3])
    return SR/i
