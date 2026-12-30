# Turns the story's outposts, measured by a page (posts.json: boxes, doors, rooms, lockers, guards), into src/mp/posts.ts for the match.
import json,sys
D=json.load(open(sys.argv[1])); OUT=sys.argv[2]; X0,X1,Z0,Z1=-34.5,31.5,-26.5,17.5
CTRL={'0':('radio',18.2,-16.9),'4':('sec',-8.6,-16.8),'7':('ops',-2.4,-14.8)}
CAMS={'0':[(13.6,5,200),(14.6,-10.6,215),(-13.6,-2,90)],'4':[(3.6,-4.6,0),(-13.4,-12,270),(13.4,-12,90)],'7':[(9.8,-6.6,0),(-9.4,-12.6,270),(17.6,1.6,270)]}
c=lambda v:int(round(v*100)); L=[]
def lit(n,t,v): return f"const {n}: {t}[] = [{', '.join(str(q) for q in v)}];"
def runs(B):
    out=[]; B=sorted(B)
    for ax in (0,1):
        S=[b for b in B if (b[2]-b[0]<b[3]-b[1])==(ax==1)]; g={}
        for b in S: g.setdefault((round(b[0 if ax else 1],1)),[]).append(b)
        for k,q in g.items():
            q.sort(key=lambda b:b[1 if ax else 0]); cur=None
            for b in q:
                if cur and b[1 if ax else 0]<=cur[3 if ax else 2]+.06: cur[3 if ax else 2]=max(cur[3 if ax else 2],b[3 if ax else 2])
                else:
                    if cur: out.append(cur)
                    cur=list(b)
            out.append(cur)
    return out
for key,m in (('0',4),('4',5),('7',6)):
    o=D[key]; solid=[]; wire=[]
    for b in o['boxes']:
        x0,z0,x1,z1=max(b['x0'],X0),max(b['z0'],Z0),min(b['x1'],X1),min(b['z1'],Z1); t=b.get('tag') or ''
        if x1-x0<.04 or z1-z0<.04 or b['h']<.16: continue
        if t.startswith('door:wire'): wire.append((x0,z0,x1,z1)); continue
        if t.startswith('door:'): continue
        solid.append((x0,b.get('y0') or 0,z0,x1,min(b['h'],6),z1,1 if t=='bars' or b.get('see') else 0))
    boxes=[]
    for b in solid: boxes+=[c(v) for v in b[:6]]+[31 if b[6] else 30]
    for b in runs(wire): boxes+=[c(b[0]),0,c(b[1]),c(b[2]),270,c(b[3]),31]
    for r in o['rooms']:
        if r[0]>X0 and r[2]<X1 and r[1]>Z0 and r[3]<Z1+.6: boxes+=[c(r[0]-.15),c(r[4]),c(r[1]-.15),c(r[2]+.15),c(r[4]+.22),c(r[3]+.15),32]
    doors=[]; names=[]
    for q in o['doors']:
        if q['kind']=='wire' or not(X0<q['x']<X1 and Z0<q['z']<Z1): continue
        a=(q['x']-.06,q['z'],q['x']+.06,q['z']+q['w']) if q['ver'] else (q['x'],q['z']-.06,q['x']+q['w'],q['z']+.06)
        doors+=[c(v) for v in a]+[{'door':1,'bars':2,'gate':3,'panel':3}.get(q['kind'],1)]; names.append(q['id'])
    spots=[]
    for h in o['hides']: spots+=[c(h['x']),c(h['z'])]
    for l in o['loot']: spots+=[c(l['p']['x']),c(l['p']['z'])]
    way=[]; first=[]
    for g in o['day']:
        if g.get('tower'): continue
        R=[r for r in g['route'] if X0<r['x']<X1 and Z0<r['z']<Z1]; first+=[len(way)//2,len(R)]
        for r in R: way+=[c(r['x']),c(r['z'])]
    pw=next(g['p'] for g in o['goals'] if g['id']=='power'); gt=o['P']['gate']
    keys=[c(pw['x']),c(pw['z']),c(CTRL[key][1]),c(CTRL[key][2]),c(gt['x']),c(gt['z'])]
    for x,z,y in CAMS[key]: keys+=[c(x),c(z),y]
    L.append((m,boxes,doors,spots,way,first,keys,names,o['name'])); print(o['name'],'boxes',len(boxes)//7,'doors',len(names),'spots',len(spots)//2,'guards',len(first)//2)
s="import { Simulated, type i32 } from '@purrnet/cheetah';\n// The story's outposts as numbers, in centimetres. Made by tools/pipeline/posts.py out of the places themselves: change those, not this.\n/** solid things: x0 y0 z0 x1 y1 z1 and what it is (30 solid, 31 wire and bars, which stop people but no bullets, 32 a roof) */ export class Posts extends Simulated {\n"
for f,i,d in (('boxes',1,''),('doors',2,'/** x0 z0 x1 z1 and what: 1 a door, 2 bars, 3 a gate in the wire */ '),('spots',3,'/** where things may lie */ '),('way',4,'/** where guards walk */ '),('first',5,'/** and for each guard, his first point and how many */ '),('keys',6,'/** the generator, the control room, the front gate, and three cameras with the way they look */ ')):
    s+=f"  {d}static {f}(m: i32): i32[] {{ "
    for q in L: s+=("if (m === %d) { "%q[0] if q[0]<6 else "")+lit('v','i32',q[i])+" return v; "+("} " if q[0]<6 else "")
    s+="}\n"
s+="}\n"; open(OUT,'w').write(s); print(len(s)); print([q[7] for q in L])
