# Gun sounds: cut from the Free Firearm Sound Library and the Medieval Weapons library by Still North Media (CC0) into one sprite. python3 -I guns.py <wav folder> <repo>
import sys,json,subprocess,numpy as np
D,R=sys.argv[1:3]; SR=44100; rng=np.random.default_rng(4)
def rd(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{D}/{n}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def flt(x,lo=0,hi=0):
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR)
    if lo: X=X*(q/lo)**4/(1+(q/lo)**4)
    if hi: X=X/(1+(q/hi)**4)
    return np.fft.irfft(X,len(x)).astype(np.float32)
def hits(x,a=.3,gap=60):
    h=441; e=np.abs(x[:len(x)//h*h]).reshape(-1,h).max(1); p=e.max(); on=[]
    for i in range(1,len(e)):
        if e[i]>a*p and e[max(0,i-10):i].max(initial=0)<.3*e[i] and (not on or i-on[-1]>gap): on.append(i)
    o=[]
    for i in on: s=max(0,(i-1)*h); w=np.abs(x[s:s+3*h]); o.append(s+int(np.argmax(w>.12*w.max())))
    return o
norm=lambda x,p=1.: x/(np.abs(x).max()+1e-9)*p
def add(a,b,at,g):
    i=int(at*SR); n=max(len(a),i+len(b)); o=np.zeros(n,np.float32); o[:len(a)]+=a; o[i:i+len(b)]+=b*g; return o
def cut(x,i,L,k): s=x[max(0,i-40):i-40+int(L*SR)].copy(); t=np.arange(len(s))/SR; s*=np.exp(-np.maximum(0,t-.09)*k); n=int(.05*SR); s[-n:]*=np.linspace(1,0,n); return norm(s)
def sub(f,a,d): t=np.arange(int(.35*SR))/SR; return (np.sin(2*np.pi*np.cumsum(f*(1+1.6*np.exp(-t*40)))/SR)*np.exp(-t*d)*a).astype(np.float32)
O={}
rack=norm(rd('1911_rack')); drop=rd('ppq_fwd'); h0=int(np.argmax(np.abs(drop))); slide=norm(flt(drop[max(0,h0-900):h0+5200],300)); slide*=np.linspace(1,0,len(slide))
def shot(n,x,i,L,k,f,a,d,drv,sl,pk):
    s=cut(flt(x,95),i,L,k)+cut(flt(x,700),i,L,k*1.5)*.9+cut(flt(x,2600),i,L,k*3)*.5; s=norm(s); s=np.tanh(s*drv)/np.tanh(drv); s=add(s,sub(f,a,d),.001,.42)
    s=np.tanh(norm(s)*3.4)/np.tanh(3.4)
    if sl: s=add(s,slide,.052,sl*1.3)
    O[n]=norm(s,pk)
P=[('ppq_near',0),('ppq_near',2),('1911_near',0),('1911_near',1)]
for j,(n,k) in enumerate(P): x=rd(n); shot(f'pistol{j}',x,hits(x)[k],.95,5.5,74,.8,16,2.6,.2,.92)
for j,(n,k) in enumerate([('ar_near',0),('ar_near',1),('ak_near',1),('ak_near',2)]): x=rd(n); shot(f'rifle{j}',x,hits(x)[k],1.5,3.6,58,.95,12,3,.16,.97)
x=rd('mosin_near'); hs=hits(x)
for j in (0,1): shot(f'snipe{j}',x,hs[j],2.2,2.1,50,1,9,3.2,0,.97)
for j,n in enumerate(('mv1','mv1','sup_near')): x=rd(n); h=hits(x); s=cut(flt(x,60,7000),h[(1,3,0)[j]],.42,13); s=np.tanh(s*1.6)/np.tanh(1.6); s=add(s,sub(82,.35,26),0,1); s=np.tanh(norm(s)*2.2)/np.tanh(2.2); O[f'hush{j}']=norm(add(s,slide,.045,.5),.6)
def clip(n,L,pk,src,off=0): x=flt(rd(src),90); p=int(np.argmax(np.abs(x)))+int(off*SR); s=x[max(0,p):p+int(L*SR)].copy(); m=int(.03*SR); s[:200]*=np.linspace(0,1,200); s[-m:]*=np.linspace(1,0,m); O[n]=norm(s,pk)
clip('magout',.4,.6,'ppq_detach',-.12); clip('magin',.42,.75,'ppq_insert',-.1); clip('slide',.34,.8,'ppq_fwd',-.07); clip('slideback',.34,.6,'ppq_back',-.1); clip('rmagout',.5,.65,'ar_detach',-.16); clip('rmagin',.5,.8,'ar_insert',-.16); clip('rack',.62,.8,'ar_rack',-.42); clip('dryfire',.16,.55,'ppq_dry',-.02)
# a brass case: a few thin ringing taps, closer and closer together
for j in range(3):
    s=np.zeros(int(.62*SR),np.float32); at=.0; g=1.
    for b in range(5):
        t=np.arange(int(.12*SR))/SR; r=sum(a*np.sin(2*np.pi*f*(1+rng.uniform(-.01,.01))*t+rng.uniform(0,6))*np.exp(-t*d) for f,a,d in ((3350+j*180,.7,60),(5900+j*240,1,75),(8700,.55,110),(12100,.3,160))); r[:20]*=np.linspace(0,1,20); i=int(at*SR); s[i:i+len(r)]+=(r*g)[:len(s)-i]; at+=.19*.62**b; g*=.62
    O[f'brass{j}']=norm(s,.5)
# a round going into somebody: a slap, a wet middle and a thump underneath
for j in range(3):
    t=np.arange(int(.3*SR))/SR; w=rng.normal(0,1,len(t)).astype(np.float32); s=flt(w,900,5200)*np.exp(-t*120)*.8+flt(w[::-1],180,900)*np.exp(-t*26)*3.2*(1+.6*np.sin(2*np.pi*(31+j*5)*t)); s=norm(s)+np.sin(2*np.pi*np.cumsum((190-j*14)*np.exp(-t*16)+60)/SR)*np.exp(-t*24)*.55; O[f'meat{j}']=norm(np.tanh(s*1.7),.85)
for j,n in enumerate(('axe-swing-1','axe-swing-2','axe-swing-3','seax-swing-2','seax-swing-4','spear-swing-2')): x=flt(rd(n),120); p=int(np.argmax(np.abs(x))); a=max(0,p-int(.16*SR)); y=x[a:p+int(.26*SR)].copy(); w=min(len(y)//3,int(.05*SR)); y[:w]*=np.linspace(0,1,w); y[-w:]*=np.linspace(1,0,w); O[f'swing{j}']=norm(y,.6)
cur=0; parts=[]; J={}
for n,x in O.items(): J[n]=[round(cur/SR+.05,4),round(len(x)/SR,3)]; x=np.concatenate([np.zeros(int(.05*SR)),x,np.zeros(int(.12*SR))]); parts.append(x); cur+=len(x)
y=(np.clip(np.concatenate(parts),-1,1)*32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','128k',f'{R}/public/a/au/guns.mp3'],input=y,check=True); json.dump(J,open(f'{R}/src/guns.json','w'))
for n,x in O.items(): e=np.sqrt((x[:int(.1*SR)]**2).mean()); X=np.abs(np.fft.rfft(x))**2; q=np.fft.rfftfreq(len(x),1/SR); print(n,'%.2fs'%(len(x)/SR),'rms100 %.2f'%e,'low %.2f mid %.2f high %.2f'%tuple(X[(q>=a)&(q<b)].sum()/X.sum() for a,b in ((0,200),(200,2500),(2500,22050))),'peak at %.0f ms'%(np.argmax(np.abs(x))/SR*1000))
print('total',round(cur/SR,1),'s')
