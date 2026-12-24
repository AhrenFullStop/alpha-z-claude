from snd import *; import json
W='raw/sfx/w/'; r=lambda n:rd(W+n+'.wav',True)
def lp(x,f,o=2): X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(q/f)**(2*o)),len(x)).astype(np.float32)
def hp(x,f): X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X*(q/f)**4/(1+(q/f)**4),len(x)).astype(np.float32)
def trim(x,th=.03): e=np.abs(x); p=e.max(); i=np.argmax(e>th*p); j=len(x)-np.argmax(e[::-1]>th*.4*p); return x[max(0,i-60):j]
def fade(x,s=.03): x=x.copy(); n=min(len(x)//2,int(s*SR)); x[-n:]*=np.linspace(1,0,n); return x
O={}
def put(n,x,pk=.8): x=fade(trim(x)); O[n]=x/np.abs(x).max()*pk
def shots(f,n,L):
    x=r(f); h=441; e=np.abs(x[:len(x)//h*h]).reshape(-1,h).max(1); c=[]
    for i in range(1,len(e)-25):
        if e[i]>.6*e.max() and e[max(0,i-8):i-1].max(initial=0)<.35*e[i] and (not c or i-c[-1]>40): c.append(i)
    print(f,'shots at',[round(i/100,2) for i in c],'body',[round(float(np.sqrt((x[i*h:i*h+13000]**2).mean())),3) for i in c]); return [x[max(0,i*h-200):i*h-200+int(L*SR)] for i in c][:n]
P=shots('shots_cz',3,1.0); M=shots('shots_mosin',3,1.7); K=shots('shots_sks',3,1.4)
body=lambda x,f=110,a=.5:x/np.abs(x).max()+a*np.sin(2*np.pi*np.cumsum(f*np.exp(-np.arange(len(x))/SR*9)+38)/SR)*np.exp(-np.arange(len(x))/SR*14)
for i,x in enumerate(P): put(f'pistol{i}',np.tanh(1.6*body(x)),.85)
for i,x in enumerate(M or K): put(f'rifle{i}',np.tanh(1.7*body(x,90,.7)),.95)
for i,x in enumerate(P[:2]): n=int(.28*SR); y=lp(x[:n],1500)*np.exp(-np.arange(n)/SR*16); put(f'hush{i}',y+.12*hp(x[:n],3000)*np.exp(-np.arange(n)/SR*60),.5)
st=r('steps_stone01'); gr=r('steps_gravel'); wd=[r('steps_wood0%d'%i) for i in(1,2,3)]
put('step0',st,.5); put('step1',gr[:int(.24*SR)],.45); put('step2',gr[int(.24*SR):int(.5*SR)],.45); put('step3',.7*st[:len(wd[1])][:9000]+.5*np.resize(wd[1]/np.abs(wd[1]).max()*.25,9000),.5)
for i,n in enumerate(['undead_undead-1','undead_undead-2','undead_undead-3','undead_undead-4','zn_zombienoise1','zn_zombienoise2']): put(f'groan{i}',lp(r(n),5200),.7)
for i,n in enumerate(['01_zombey','02_zombey','03_zombey','04_zombey_0','06_zombey','07_zombey','zn_fastzombie1']): put(f'snarl{i}',lp(r(n),6500),.75)
m=r('moan1'); h=2205; e=np.sqrt((m[:len(m)//h*h].reshape(-1,h)**2).mean(1)); on=e>.12*e.max(); seg=[];s0=None
for i,v in enumerate(list(on)+[False]):
    if v and s0 is None: s0=i
    if not v and s0 is not None:
        if (i-s0)*h/SR>.5: seg.append((s0,i))
        s0=None
print('moan segs',[(round(a*h/SR,1),round(b*h/SR,1)) for a,b in seg])
for i,(a,b) in enumerate(seg[:4]): put(f'moan{i}',lp(m[a*h:min(b*h,a*h+int(2.6*SR))],5000),.7)
for n,f,p,L in(('door_o','metal_door_open_01',.6,1.4),('door_c','cc100_door_close_02',.6,1.2),('bash0','metal_metal_slam_01',.85,1.2),('bash1','cc100_slam_03',.85,1.2),('bash2','metal_metal_sheet_03',.8,1.2),('bash3','cc100_metal_05',.8,1.2),('gate','metal_metal_falling_01',.8,2.2),('gate2','metal_metal_falling_02',.85,2.2),('unlock','metal_lock_open_01',.6,1.2),('keys','metal_keys_03',.5,1),('switch','cc100_switch_01',.5,.5),('tick','metal_tools_04',.3,.3),('loot','metal_metal_open_01',.5,1.2),('loot2','cc100_wooded_box_open',.5,1.3),('cloth','cc100_paper_02',.35,.8),('mag0','metal_metal_close_01',.5,.7),('mag1','cc100_key_open_01',.55,.7),('bolt','metal_tools_08',.55,.8),('wood','metal_wood_breaking_01',.7,1.2),('hit0','cc100_hit_01',.7,.6),('hit1','cc100_hit_03',.7,.6),('swing','cc100_noise_01',.0,.1),('glass','cc100_glass_02',.5,1.2)):
    if p: put(n,r(f)[:int(L*SR)],p)
cur=0; parts=[]; J={}
for n,x in O.items(): J[n]=[round(cur/SR+.05,3),round(len(x)/SR,3)]; x=np.concatenate([np.zeros(int(.05*SR)),x,np.zeros(int(.12*SR))]); parts.append(x); cur+=len(x)
y=np.concatenate(parts); w=wave.open('out/sfx.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes()); w.close(); json.dump(J,open('../alpha-z-claude/src/sprite.json','w')); print(len(O),'sounds',round(cur/SR,1),'s'); print({n:v[1] for n,v in J.items()})
