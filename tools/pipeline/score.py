# The Alpha Z score, rendered from Versilian VSCO 2 CE recordings
from snd import *; import sys,functools
from concurrent.futures import ProcessPoolExecutor
R='raw/sfz/'; rng=np.random.default_rng(5)
I=dict(cello=('Strings/Cello Section/susvib',12),spic=('Strings/Cello Section/spic',12),ctrem=('Strings/Cello Section/trem',12),bass=('Strings/Solo Contrabass/SusVib',12),pizz=('Strings/Solo Contrabass/Pizz',12),viola=('Strings/Viola Section/susvib',12),vln=('Strings/Violin Section/susVib',12),vtrem=('Strings/Violin Section/Trem',12),solo=('Strings/Solo Violin/Arco Vib',0),piano=('Keys/Upright Nr1',0),harp=('Strings/Harp',0),horn=('Brass/F Horn/sus',12))
ENV=dict(cello=(.25,.7),spic=(.004,.18),ctrem=(.4,.9),bass=(.3,.8),pizz=(.003,.4),viola=(.4,.9),vln=(.45,1.0),vtrem=(.5,1.0),solo=(.12,.6),piano=(.002,1.2),harp=(.002,1.5),horn=(.12,.6))
PAN=dict(cello=.35,spic=.3,ctrem=.35,bass=.5,pizz=.45,viola=.15,vln=-.45,vtrem=-.4,solo=-.12,piano=-.05,harp=-.35,horn=-.25)
@functools.lru_cache(None)
def lib(k):
    d,o=I[k]; L=[]
    for f in glob.glob(R+d+'/*.wav'):
        b=os.path.basename(f); n=nm(b)
        if n is None: continue
        v=2 if re.search(r'_(ff?|v3)[_.]',b) else 0 if re.search(r'_(pp|p|v1)[_.]',b) else 1; L.append((n+o,v,f))
    return L
@functools.lru_cache(300)
def smp(f):
    x=rd(f); p=np.abs(x).max(); e=np.abs(x).max(1); i=max(0,int(np.argmax(e>.04*p))-200); return x[i:i+SR*13]/(p+1e-6)
class Mix:
    def __init__(o,bpm,beats,tail=5): o.b=60/bpm; o.n=int((beats*o.b+tail)*SR); o.x=np.zeros((o.n,2),np.float32); o.w=np.zeros((o.n,2),np.float32); o.beats=beats
    def add(o,t,s,g,pan,wet):
        i=int(t*SR); s=s[:max(0,o.n-i)]; l=np.cos((pan+1)*np.pi/4)*1.3; r=np.sin((pan+1)*np.pi/4)*1.3; m=s.mean(1); st=np.stack([(s[:,0]*.5+m*.5)*l,(s[:,1]*.5+m*.5)*r],1)*g; o.x[i:i+len(s)]+=st; o.w[i:i+len(s)]+=st*wet
    def note(o,k,beat,dur,m,v=.5,wet=.35,swell=0):
        L=lib(k); want=0 if v<.38 else 1 if v<.72 else 2; n,_,f=min(L,key=lambda q:(abs(q[0]-m)+abs(q[1]-want)*1.2+rng.random()*.6)); s=smp(f); r=2**((m-n)/12); a,re_=ENV[k]; D=dur*o.b; N=int(min(D+re_,(len(s)-2)/SR/r)*SR); t=np.arange(N)*r; j=t.astype(int); fr=(t-j)[:,None].astype(np.float32); y=s[j]*(1-fr)+s[j+1]*fr
        T=np.arange(N)/SR; e=np.clip(T/a,0,1); end=N/SR; e=e*np.clip((end-T)/max(re_,.01),0,1)**1.4
        if swell: e=e*(1-swell+swell*np.sin(np.clip(T/max(D,.1),0,1)*np.pi))
        o.add(max(0,beat*o.b+rng.normal(0,.006)),y*e[:,None].astype(np.float32),v,PAN[k],wet)
    def ch(o,k,beat,dur,ms,v=.4,**q):
        for m in ms: o.note(k,beat,dur,m,v,**q)
    def hit(o,path,beat,v,pan=0,wet=.35,rate=1,cut=None,off=0):
        s=smp(R+path+'.wav')[int(off*SR):]; 
        if cut: s=s[:int(cut*SR)]*np.linspace(1,0,min(len(s),int(cut*SR)))[:,None]**.6
        if rate!=1: t=np.arange(0,len(s)-1,rate); j=t.astype(int); s=s[j]
        o.add(beat*o.b,s.astype(np.float32),v,pan,wet)
    def done(o,name,rms,lp=0):
        n=int(3.2*SR); g=np.random.default_rng(2); ir=g.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*2.1)[:,None]; ir[:int(.018*SR)]=0
        F=lambda a,m:np.fft.rfft(a,m,axis=0); m=1<<int(np.ceil(np.log2(o.n+n))); H=F(ir,m); fq=np.fft.rfftfreq(m,1/SR); H*=(1/(1+(fq/3800)**2))[:,None]*(fq/(fq+140))[:,None]; w=np.fft.irfft(F(o.w,m)*H,m,axis=0)[:o.n]; w*=np.sqrt((o.w**2).mean())/(np.sqrt((w**2).mean())+1e-9)
        y=o.x+w*1.0; Y=np.fft.rfft(y,axis=0); q=np.fft.rfftfreq(len(y),1/SR); Y*=(q/(q+28))[:,None]*(1/(1+(q/11000)**4))[:,None]; y=np.fft.irfft(Y,len(y),axis=0)
        L=np.sqrt((y[:int(o.beats*o.b*SR)]**2).mean()); y*=10**(rms/20)/L; pk=np.abs(y).max(); y=np.tanh(y/.92)*.92 if pk>.85 else y; k=int(.6*SR); y[-k:]*=np.linspace(1,0,k)[:,None]
        os.makedirs('out/mus',exist_ok=True); w_=wave.open(f'out/mus/{name}.wav','w'); w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes()); w_.close(); return name,round(len(y)/SR,2),round(float(pk),2),round(o.beats*o.b,3)
D2,F2,G2,A2,Bb2,C3,D3,E3,F3,G3,A3,Bb3,C4,Cs4,D4,E4,F4,G4,A4,Bb4,C5,Cs5,D5,E5,F5,G5,A5=38,41,43,45,46,48,50,52,53,55,57,58,60,61,62,64,65,67,69,70,72,73,74,76,77,79,81
def calm_a():
    m=Mix(56,40)
    for b,r in((0,D2),(8,D2),(16,Bb2-12),(24,F2),(32,D2)): m.note('bass',b,8,r,.30,swell=.6); m.note('cello',b+1,7,r+12,.22,swell=.7)
    for b,n,v in((2,A4,.34),(5,D5,.28),(10,F4,.32),(11.5,E4,.26),(18,D4,.3),(21,Bb4,.24),(26,A4,.3),(27.5,C5,.24),(29,G4,.24),(34,A4,.28),(37,D4,.24)): m.note('piano',b,4,n,v,wet=.8)
    m.note('vln',12,8,D5+12,.10,wet=.7,swell=.8); m.note('vln',28,9,A5,.10,wet=.7,swell=.8); return m.done('calm_a',-27)
def calm_b():
    m=Mix(52,40)
    for b,c in((0,(D3,A3)),(8,(Bb2,F3)),(16,(G2,D3)),(24,(A2,E3)),(32,(D3,A3))): m.ch('viola',b,8.4,[x+12 for x in c],.20,swell=.6,wet=.6)
    for b,d,n in((2,4,D3),(6,2,F3),(9,5,E3),(17,3,G3),(20,3.5,F3),(25,3,E3),(28,4,Cs4-12),(33,6,D3)): m.note('cello',b,d,n,.42,wet=.5,swell=.4)
    for b,n in((4,D4),(5,A4),(6,D5),(20,G4),(21,Bb4),(22,D5),(36,A4),(37,D5),(38,F5)): m.note('harp',b,3,n,.26,wet=.7)
    return m.done('calm_b',-27)
def calm_c():
    m=Mix(50,32)
    for b in(0,8,16,24): m.note('bass',b,8,[D2,D2,G2-12,A2-12][b//8],.26,swell=.7)
    m.hit('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_FX_scrape_2',3,.07,.5,wet=1); m.hit('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_FX_scrape_1',19,.06,-.5,wet=1)
    for b,d,n,v in((1,6,A4,.17),(9,6,Bb4,.17),(17,6,G4,.17),(24,7,A4,.15)): m.note('vln',b,d,n+12,v,wet=.7,swell=.8); m.note('viola',b+.5,d,n-5,v,wet=.6,swell=.8)
    for b,n in((6,D3),(14,F3),(22,D3),(29,E3)): m.note('piano',b,5,n,.36,wet=.8); m.note('piano',b,5,n-12,.28,wet=.8)
    return m.done('calm_c',-28)
def sus(name,var):
    m=Mix(80,32); B=[(D2,A2),(D2,A2),(Bb2-12,F2),(A2-12,E3-12)] if var==0 else [(D2,A2),(F2,C3),(G2-12,D2),(A2-12,E3-12)]
    for i in range(8):
        r,f=B[i//2]; b=i*4
        for q,n,v in((0,r,.55),(1.5,r,.3),(2.5,f,.36),(3.5,r,.26)): m.note('pizz',b+q,.6,n,v,wet=.25)
        if i%2==0: m.ch('ctrem' if var else 'viola',b,8,[r+24,r+31 if var==0 else r+27],.13,wet=.5,swell=.5)
        if i in(3,7): m.note('spic',b+3,.3,r+12,.32); m.note('spic',b+3.5,.3,r+12,.36)
        m.hit('VSCO 1 Percussion/drums/bass/bdrum_muted_pp_1',b,.22,0,.3)
        if var and i%2: m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_pp_2',b+2.5,.16,.3,.4)
    for b,d,n in(((8,5,A4),(22,6,Bb4)) if var==0 else ((4,5,D5),(18,7,Cs5))): m.note('vtrem',b,d,n,.13,wet=.7,swell=.8)
    return m.done(name,-26)
def fight(name,var):
    m=Mix(104,32); P=[[(D2,'m'),(Bb2-12,'M'),(G2-12,'m'),(A2-12,'M')],[(D2,'m'),(F2,'M'),(C3-12,'M'),(G2-12,'m')],[(D2,'m'),(D2,'m'),(Bb2-12,'M'),(A2-12,'M')],[(G2-12,'m'),(Bb2-12,'M'),(D2,'m'),(A2-12,'M')]][var]
    for i in range(8):
        r,q=P[i//2]; b=i*4; third=3 if q=='m' else 4; pat=[[0,0,7,0,12,0,7,0],[0,12,0,7,0,12,10 if q=='m' else 9,7],[0,None,0,0,None,0,7,None],[0,7,12,7,0,7,12,third+12]][var]
        for k,s in enumerate(pat):
            if s is None: continue
            v=.52 if k%4==0 else .33; m.note('spic',b+k*.5,.3,r+12+s,v,wet=.2)
            if k%4==0: m.note('pizz',b+k*.5,.5,r,.5,wet=.15)
        if var!=2 or i>=4: m.ch('horn' if i%2==0 and var in(0,3) else 'viola',b,3.8,[r+24,r+24+third,r+31],.26 if var in(0,3) else .2,wet=.4,swell=.5)
        big='VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_'; hd='VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_'
        for q_,v in(((0,.6),(2.5,.4)) if i%2==0 else ((0,.55),(1.5,.35),(3,.4))): m.hit(big+('f_1' if v>.5 else 'mf_1'),b+q_,v,0,.3)
        for q_ in((1,2,3.5) if var!=2 else (1,1.5,2,3,3.5)): m.hit(hd+rng.choice(['mp_1','mp_2','mp_3']),b+q_,.2,rng.uniform(-.5,.5),.25)
        if i==7:
            for z in range(4): m.hit('VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_mf_%d'%(z%4+1),b+2+z*.5,.18+.07*z,.2,.3)
    if var==1:
        for b,d,n in((0,3,A4),(4,3,F4),(8,3,C5),(12,3,A4),(16,3,G4),(20,3,E4),(24,3,Bb4),(28,3.5,A4)): m.note('vln',b,d,n,.3,wet=.4)
    if var==3:
        for b,d,n in((0,6,D4),(8,6,F4),(16,6,A4),(24,3,G4),(28,3.5,E4)): m.note('horn',b,d,n,.42,wet=.4)
    return m.done(name,-22)
def end():
    m=Mix(104,8,6); m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1',0,.6); m.note('bass',0,7,D2,.4); m.ch('cello',0,6,[D3,A3],.3); m.note('viola',1,7,F4,.2,wet=.7); m.note('piano',4,6,D4,.26,wet=.8); return m.done('fight_end',-25)
def horde():
    m=Mix(100,14,5); m.hit('VSCO 1 Percussion/drums/bass/bdrum_roll_long1',0,.5,0,.4,cut=6)
    for b in range(0,12,2): m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_%s'%('mf_1' if b<6 else 'f_1'),b,.35+.03*b)
    for b in np.arange(6,12,.5): m.hit('VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_mf_%d'%(int(b*2)%4+1),b,.12+.03*(b-6),.2)
    m.ch('horn',0,6,[D3,A3],.4); m.ch('horn',6,6,[D3,A3,D4,F4],.62); m.ch('cello',0,12,[D2+12,A2],.4); m.note('bass',0,12,D2,.5); m.ch('ctrem',4,8,[D3,F3],.32); m.ch('vtrem',6,6,[A4,D5],.3)
    m.hit('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc',4,.3,-.3,.5); m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1',12,.9); m.ch('horn',12,2,[D3,A3,D4],.6); m.note('bass',12,3,D2,.6); return m.done('horde',-19)
TH=[(0,1.5,A4),(1.5,.5,D5),(2,2,F5),(4,1,E5),(5,1,D5),(6,2,A4),(8,1.5,Bb4),(9.5,.5,D5),(10,2,G5),(12,1,F5),(13,3,E5),(16,1.5,A4),(17.5,.5,D5),(18,2,A5),(20,1,G5),(21,1,F5),(22,2,D5),(24,1.5,E5),(25.5,.5,F5),(26,2,E5),(28,4,D5)]
CH=[(0,D3,(D4,F4,A4)),(4,A2,(Cs4,E4,A4)),(8,Bb2,(D4,F4,Bb4)),(12,C3,(C4,E4,G4)),(16,D3,(D4,F4,A4)),(20,Bb2,(D4,F4,Bb4)),(24,A2,(Cs4,E4,A4)),(28,D3,(D4,F4,A4))]
def mara():
    m=Mix(60,72)
    for off in(0,36):
        for b,r,c in CH:
            m.note('piano',off+b,4,r,.34,wet=.6)
            for k,n in enumerate((c[0],c[1],c[2],c[1])): m.note('piano' if off==0 else 'harp',off+b+.5+k*.9,2.5,n,.2,wet=.7)
            m.ch('viola' if off==0 else 'cello',off+b,4.2,[c[0]-12,c[2]-12],.15,wet=.6,swell=.4)
            if off: m.note('bass',off+b,4,r-12,.24)
        for b,d,n in TH:
            if off==0: m.note('piano',off+b,d+1,n,.42,wet=.6)
            else: m.note('solo',off+b,d,n,.46,wet=.6,swell=.25)
    m.note('solo',68,4,D5+12,.16,wet=.8,swell=.6); return m.done('mara',-23)
def win():
    m=Mix(76,36,6)
    for b,r,c in CH: m.ch('horn',b,4,[c[0]-12,c[2]-12],.44,wet=.4,swell=.2); m.ch('cello',b,4.1,[r,r+7],.36); m.note('bass',b,4,r-12,.4); m.ch('viola',b,4.1,c,.24)
    for b,d,n in TH: m.note('vln',b,d,n,.46,wet=.45); m.note('horn',b,d,n-12,.36,wet=.4)
    for b in range(0,32,4): m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_f_1',b,.42); m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_mp_2',b+2.5,.2)
    m.ch('horn',32,4,[D3,A3,D4,F4+1],.55); m.ch('vln',32,4,[D5,A4],.4); m.note('bass',32,4,D2,.5); m.hit('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1',32,.7); return m.done('win',-20)
def dread():
    m=Mix(60,40)
    for b,r in((0,D2),(10,D2+1),(20,D2),(30,A2-12)): m.note('bass',b,10,r,.4,swell=.5); m.ch('ctrem',b,10,[r+12,r+18],.2,wet=.5,swell=.7); m.hit('VSCO 1 Percussion/drums/bass/bdrum_p_1',b,.3); m.note('piano',b+3,6,r+12,.3,wet=.9)
    for b,n in((5,A4),(15,Bb4),(25,A4),(35,Cs5)): m.note('solo',b,4.5,n,.2,wet=.8,swell=.8)
    return m.done('dread',-25)
J=[(calm_a,),(calm_b,),(calm_c,),(sus,'sus_a',0),(sus,'sus_b',1),(fight,'fight_a',0),(fight,'fight_b',1),(fight,'fight_c',2),(fight,'fight_d',3),(end,),(horde,),(mara,),(win,),(dread,)]
def go(j): return j[0](*j[1:])
if __name__=='__main__':
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(go,J): print(*r)
