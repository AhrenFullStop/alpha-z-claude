# Authors the player's fighting, staggering and crouched-running clips on the shared rig, reading the skeleton and the walk cycles from anims.glb. Needs only numpy.
# Run from the project root: python3 tools/pipeline/moves.py
import json, struct, math
import numpy as np
src = open('public/a/m/anims.glb', 'rb').read(); n = struct.unpack('<I', src[12:16])[0]; J = json.loads(src[20:20 + n]); N = J['nodes']
name = [x.get('name') for x in N]; ix = {v: i for i, v in enumerate(name)}; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
RT = [np.array(x.get('translation', [0, 0, 0]), float) for x in N]; RR = [np.array(x.get('rotation', [0, 0, 0, 1]), float) for x in N]
def mul(a, b): x, y, z, w = a; X, Y, Z, W = b; return np.array([w*X+x*W+y*Z-z*Y, w*Y-x*Z+y*W+z*X, w*Z+x*Y-y*X+z*W, w*W-x*X-y*Y-z*Z])
inv = lambda q: np.array([-q[0], -q[1], -q[2], q[3]])
def rot(q, v): u = q[:3]; return v + 2 * np.cross(u, np.cross(u, v) + q[3] * v)
def ax(a, d): r = math.radians(d) / 2; return np.array([*(np.array(a, float) * math.sin(r)), math.cos(r)])
def arc(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.array([*np.cross(a, b), 1 + a @ b]); return q / np.linalg.norm(q)
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1); b = lambda s: ix['Bip01 ' + s]
order = []; stack = [i for i in range(len(N)) if i not in par]
while stack: i = stack.pop(); order.append(i); stack += N[i].get('children', [])
class Pose:
    def __init__(s): s.r = [q.copy() for q in RR]; s.p = RT[b('Pelvis')].copy()
    def fk(s):
        W = {}
        for i in order:
            t = s.p if i == b('Pelvis') else RT[i]
            if i in par: q, p = W[par[i]]; W[i] = (mul(q, s.r[i]), p + rot(q, t))
            else: W[i] = (s.r[i], t)
        return W
    def turn(s, i, q): W = s.fk(); s.r[i] = mul(inv(W[par[i]][0]), mul(q, W[i][0]))
    def ik(s, a, m, c, tgt, pole):
        W = s.fk(); A, B, C = W[a][1], W[m][1], W[c][1]; l1, l2 = np.linalg.norm(B - A), np.linalg.norm(C - B); d = tgt - A; L = min(max(np.linalg.norm(d), .05), (l1 + l2) * .995); d = d / np.linalg.norm(d)
        ca = (l1*l1 + L*L - l2*l2) / (2 * l1 * L); pl = pole - A; pl = pl - d * (pl @ d); pl /= np.linalg.norm(pl); k = A + d * (l1 * ca) + pl * (l1 * math.sqrt(max(0, 1 - ca * ca)))
        s.turn(a, arc(B - A, k - A)); W = s.fk(); s.turn(m, arc(W[c][1] - W[m][1], A + d * L - W[m][1]))
BIN = src[20 + n + 8:]
def acc_(i): a = J['accessors'][i]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = J['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(BIN, '<f4', a['count'] * c, o).reshape(-1, c).astype(float)
def load(k, fps=30):
    """a clip from the shared file, as poses at a steady rate"""
    A = next(a for a in J['animations'] if a['name'] == k); T = max(acc_(s['input'])[-1, 0] for s in A['samplers']); t0 = min(acc_(s['input'])[0, 0] for s in A['samplers']); m = round((T - t0) * fps) + 1; P = [Pose() for _ in range(m)]; ts = np.linspace(t0, T, m)
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; x = acc_(s['input'])[:, 0]; v = acc_(s['output']); i = c['target']['node']
        for f, t in enumerate(ts):
            j = min(max(np.searchsorted(x, t) - 1, 0), max(len(x) - 2, 0)); u = 0 if len(x) < 2 else min(1, max(0, (t - x[j]) / (x[j + 1] - x[j]))); a = v[j]; e = v[min(j + 1, len(v) - 1)]
            if c['target']['path'] == 'translation': P[f].p = a + (e - a) * u if i == b('Pelvis') else P[f].p
            else: e = e if a @ e >= 0 else -e; q = a + (e - a) * u; P[f].r[i] = q / np.linalg.norm(q)
    return P, T - t0
def cp(p): o = Pose(); o.r = [q.copy() for q in p.r]; o.p = p.p.copy(); return o
def setw(o, i, q): W = o.fk(); o.r[i] = mul(inv(W[par[i]][0]), q)
FIST = load('g_idle')[0][0]; fing = [i for i, v in enumerate(name) if v and 'Finger' in v]
def fists(o):
    for i in fing: o.r[i] = FIST.r[i].copy()
R0 = Pose(); W0 = R0.fk(); v3 = lambda *a: np.array(a, float)
# ---- crouched running: the run, hips dropped and back bent, feet left where the run puts them
def sink(P, dy, lean, arms=0.):
    out = []
    for p in P:
        W = p.fk(); o = cp(p); o.p = o.p + v3(0, -dy, -.03); o.turn(b('Pelvis'), ax(X, lean * .4))
        for k, s in ((.2, 'Spine'), (.2, 'Spine1'), (.2, 'Spine2')): o.turn(b(s), ax(X, lean * k))
        o.turn(b('Neck'), ax(X, -lean * .35)); o.turn(b('Head'), ax(X, -lean * .35))
        for sd, sg in (('L', 1), ('R', -1)):
            Q = o.fk(); h = Q[b(f'{sd} Thigh')][1]; o.ik(b(f'{sd} Thigh'), b(f'{sd} Calf'), b(f'{sd} Foot'), W[b(f'{sd} Foot')][1], h + v3(sg * .12, -.2, 2)); setw(o, b(f'{sd} Foot'), W[b(f'{sd} Foot')][0])
        out.append(o)
    return out
clips = {}; P, T = load('run'); clips['c_run'] = (T, sink(P, .23, 46))
# ---- blows: a handful of key poses each, given as where the hips, chest, hands and feet are
G = dict(px=0, py=-.1, pz=0, hy=-24, sp=10, sy=0, sr=0, hd=0, lh=(.14, 1.3, .36), rh=(-.13, 1.27, .24), le=(.9, .5, 0), re=(-.9, .5, 0), lf=(.12, 0, .2), rf=(-.14, 0, -.2), lk=0, rk=16)
def key(t, **k): return (t, {**G, **k})
def pose(g):
    o = Pose(); o.p = o.p + v3(g['px'], g['py'], g['pz']); o.turn(b('Pelvis'), ax(Y, g['hy'])); o.turn(b('Pelvis'), ax(X, g['sp'] * .25))
    for s in ('Spine', 'Spine1', 'Spine2'): o.turn(b(s), ax(X, g['sp'] / 3)); o.turn(b(s), ax(Y, g['sy'] / 3)); o.turn(b(s), ax(Z, g['sr'] / 3))
    W = o.fk(); o.turn(b('Neck'), ax(Y, -(g['hy'] + g['sy']) * .4)); o.turn(b('Head'), ax(Y, -(g['hy'] + g['sy']) * .5)); o.turn(b('Head'), ax(X, g['hd'] - g['sp'] * .5))
    for sd, sg in (('L', 1), ('R', -1)):
        l = sd.lower(); W = o.fk(); A = W[b(f'{sd} UpperArm')][1]; t = v3(*g[l + 'h']) + v3(g['px'], g['py'] + .1, g['pz']); o.ik(b(f'{sd} UpperArm'), b(f'{sd} Forearm'), b(f'{sd} Hand'), t, A + v3(*g[l + 'e']) - v3(0, 1, 0))
        F = v3(*g[l + 'f']); f0 = W0[b(f'{sd} Foot')]; H = W[b(f'{sd} Thigh')][1]; o.ik(b(f'{sd} Thigh'), b(f'{sd} Calf'), b(f'{sd} Foot'), v3(F[0], f0[1][1] + F[1] + .06 * g[l + 'k'] / 30, F[2] + f0[1][2]), H + v3(sg * .3, -.1, 2)); setw(o, b(f'{sd} Foot'), mul(ax(Y, g['hy'] * .7 + sg * 10), mul(ax(X, g[l + 'k']), f0[0])))
    fists(o); return o
def play(T, K, fps=30):
    """run through the keys. Each key's own ease says how it is reached: > 1 snaps, < 1 floats"""
    m = round(T * fps) + 1; out = []
    for i in range(m):
        t = i / (m - 1); j = max(0, min(len(K) - 2, next((q for q in range(len(K) - 1) if t <= K[q + 1][0]), len(K) - 2))); (t0, a), (t1, e) = K[j], K[j + 1]; u = (t - t0) / (t1 - t0); z = e.get('ez', 1); u = u * u * (3 - 2 * u) if z == 1 else u ** z
        out.append(pose({k: tuple(np.array(a[k]) + (np.array(e[k]) - np.array(a[k])) * u) if isinstance(a[k], tuple) else a[k] + (e[k] - a[k]) * u for k in G}))
    return (T, out)
# standing ready, and moving with the hands up
clips['b_idle'] = (1.6, [pose({**G, 'py': -.1 + .012 * math.sin(i / 24 * 6.2832), 'sp': 10 + 1.5 * math.sin(i / 24 * 6.2832), 'lh': (.14, 1.3 + .012 * math.sin(i / 24 * 6.2832 + .6), .36), 'rh': (-.13, 1.27 + .012 * math.sin(i / 24 * 6.2832 + 1), .24)}) for i in range(25)])
for nm, src_, dy in (('b_walk', 'walk', .07), ('b_run', 'run', .05)):
    P, T = load(src_); L = sink(P, dy, 16)
    for i, o in enumerate(L):
        s = math.sin(i / (len(L) - 1) * 12.566) * .02
        for sd, sg, t in (('L', 1, (.13, .02, .36)), ('R', -1, (-.13, -.02, .28))): W = o.fk(); c = W[b('Spine2')][1]; A = W[b(f'{sd} UpperArm')][1]; o.ik(b(f'{sd} UpperArm'), b(f'{sd} Forearm'), b(f'{sd} Hand'), c + v3(*t) + v3(0, .06 + s, 0), A + v3(sg * .9, -.5, 0))
        fists(o)
    clips[nm] = (T, L)
# bare hands: left straight, right cross, left hook, front kick, two-handed smash
clips['h_jab'] = play(.44, [key(0), key(.16, hy=-34, sy=-6, pz=-.03, lh=(.16, 1.3, .22)), key(.4, hy=-6, sy=-26, pz=.12, sp=16, lh=(.0, 1.5, .78), le=(.5, .7, 0), rh=(-.12, 1.36, .2), rk=30, ez=.55), key(.55, hy=-8, sy=-24, pz=.12, sp=15, lh=(.02, 1.49, .72), rh=(-.12, 1.36, .2), rk=30), key(1)])
clips['h_cross'] = play(.5, [key(0), key(.2, hy=-46, sy=-20, pz=-.04, rh=(-.22, 1.24, .02), sp=6), key(.43, hy=22, sy=34, pz=.16, sp=18, rh=(.03, 1.5, .84), re=(-.5, .7, 0), lh=(.16, 1.34, .22), rk=52, rf=(-.14, .02, -.12), ez=.5), key(.58, hy=22, sy=32, pz=.16, sp=18, rh=(.04, 1.47, .76), lh=(.16, 1.34, .22), rk=50, rf=(-.14, .02, -.12)), key(1)])
clips['h_hook'] = play(.5, [key(0), key(.22, hy=12, sy=34, pz=.02, lh=(.5, 1.28, .16), le=(1.2, .9, -.2), sp=8, py=-.16), key(.44, hy=-44, sy=-44, pz=.12, sp=12, lh=(-.16, 1.5, .5), le=(1, 1.1, .4), rh=(-.14, 1.36, .2), lk=36, ez=.5), key(.58, hy=-50, sy=-46, pz=.12, sp=12, lh=(-.26, 1.46, .36), le=(1, 1.1, .4), rh=(-.14, 1.36, .2), lk=36), key(1)])
clips['h_kick'] = play(.62, [key(0), key(.26, hy=6, pz=-.02, py=-.07, sp=-4, rf=(-.1, .5, .3), rk=-10, rh=(-.34, 1.2, .1), lf=(.06, 0, .06)), key(.46, hy=30, sy=-10, pz=.14, py=-.02, sp=-20, rf=(-.02, .86, .92), rk=-62, rh=(-.42, 1.12, -.06), lh=(.24, 1.34, .3), lf=(.06, 0, .04), ez=.55), key(.6, hy=28, sy=-10, pz=.14, py=-.03, sp=-16, rf=(-.02, .78, .8), rk=-50, rh=(-.42, 1.12, -.06), lf=(.06, 0, .04)), key(.82, pz=.12, sp=14, rf=(-.12, .02, .16), lf=(.1, 0, -.04)), key(1)])
clips['h_smash'] = play(.74, [key(0), key(.36, hy=0, sp=-22, pz=-.06, py=-.02, hd=-8, lh=(.1, 1.98, -.02), rh=(-.1, 1.98, -.02), le=(1, 2, .3), re=(-1, 2, .3), lk=16), key(.54, hy=0, sp=48, pz=.2, py=-.26, lh=(.06, .98, .62), rh=(-.06, .98, .62), lf=(.13, 0, .3), rk=40, ez=.45), key(.7, hy=0, sp=50, pz=.2, py=-.28, lh=(.06, .9, .56), rh=(-.06, .9, .56), lf=(.13, 0, .3), rk=40), key(1)])
# something in the right hand: across, back across, down on top of him
clips['w_in'] = play(.52, [key(0), key(.24, hy=-52, sy=-44, sp=2, pz=-.03, rh=(-.66, 1.56, -.12), re=(-1, .7, -.8), lh=(.2, 1.24, .3)), key(.46, hy=20, sy=36, sp=20, pz=.16, rh=(.02, 1.34, .74), re=(-.9, .9, .2), lh=(.26, 1.2, .12), rk=46, ez=.5), key(.62, hy=36, sy=48, sp=22, pz=.16, rh=(.5, 1.1, .34), re=(-.4, .8, .6), lh=(.3, 1.16, .02), rk=50), key(1)])
clips['w_out'] = play(.52, [key(0, hy=30, sy=30, rh=(.42, 1.2, .3)), key(.2, hy=40, sy=46, sp=8, pz=.02, rh=(.5, 1.46, .16), re=(-.4, .9, .6), lh=(.3, 1.16, .02)), key(.44, hy=-20, sy=-22, sp=16, pz=.16, rh=(-.16, 1.38, .76), re=(-.7, .8, .2), lh=(.24, 1.2, .1), ez=.5), key(.62, hy=-46, sy=-44, sp=12, pz=.14, rh=(-.72, 1.28, .22), re=(-1, .8, -.4), lh=(.2, 1.2, .24)), key(1)])
clips['w_over'] = play(.78, [key(0), key(.36, hy=-20, sy=-16, sp=-20, hd=-6, pz=-.05, py=-.02, rh=(-.12, 2.0, -.14), lh=(.02, 1.94, -.06), le=(1, 2, .2), re=(-1, 2, .2)), key(.54, hy=6, sy=6, sp=44, pz=.2, py=-.24, rh=(-.02, .98, .74), lh=(.04, 1.04, .62), lf=(.13, 0, .32), rk=42, ez=.45), key(.7, hy=8, sy=6, sp=46, pz=.2, py=-.26, rh=(.0, .86, .66), lh=(.05, .94, .54), lf=(.13, 0, .32), rk=42), key(1)])
# running shoulder charge
clips['h_ram'] = play(.6, [key(0, sp=16), key(.24, hy=-50, sy=-20, sp=26, py=-.18, pz=-.02, lh=(.02, 1.26, .22), rh=(-.2, 1.1, .1)), key(.42, hy=-60, sy=-10, sp=34, py=-.16, pz=.26, lh=(-.02, 1.34, .2), le=(.6, 1, .9), rh=(-.3, 1.0, -.1), lf=(.1, 0, .42), rk=56, ez=.5), key(.62, hy=-56, sy=-8, sp=30, py=-.17, pz=.24, lh=(-.02, 1.32, .2), le=(.6, 1, .9), rh=(-.3, 1.0, -.1), lf=(.1, 0, .42), rk=50), key(1)])
# rifle butt: both hands shove across
clips['g_butt'] = play(.72, [key(0, rh=(-.18, 1.1, .2), lh=(.16, 1.24, .42)), key(.42, hy=-50, sy=-24, sp=2, pz=-.05, rh=(-.36, 1.36, -.06), lh=(-.02, 1.4, .34)), key(.6, hy=14, sy=26, sp=20, pz=.16, rh=(.0, 1.46, .6), lh=(.34, 1.34, .3), rk=42, ez=.5), key(.72, hy=16, sy=26, sp=20, pz=.16, rh=(.02, 1.42, .56), lh=(.34, 1.3, .28), rk=42), key(1, rh=(-.18, 1.1, .2), lh=(.16, 1.24, .42))])
# being hit: from his left, from his right, in the middle, and thrown back three steps
S = dict(rh=(-.24, 1.04, .22), lh=(.24, 1.08, .24), rk=0, hy=-6)
def st(t, **k): return key(t, **{**S, **k})
clips['r_left'] = play(.62, [st(0), st(.16, hy=-34, sy=-50, sr=-16, sp=6, hd=8, px=-.08, py=-.12, rh=(-.46, 1.16, .02), lh=(.12, 1.2, .3), ez=.45), st(.42, hy=-28, sy=-30, sr=-12, sp=18, px=-.12, py=-.16, rh=(-.42, 1.0, .1), lh=(.12, 1.3, .22), rf=(-.3, 0, -.14)), st(1)])
clips['r_right'] = play(.62, [st(0), st(.16, hy=26, sy=52, sr=16, sp=6, hd=8, px=.08, py=-.12, lh=(.48, 1.16, .02), rh=(-.1, 1.2, .3), ez=.45), st(.42, hy=20, sy=32, sr=12, sp=18, px=.12, py=-.16, lh=(.42, 1.0, .1), rh=(-.1, 1.3, .22), lf=(.3, 0, .1)), st(1)])
clips['r_gut'] = play(.7, [st(0), st(.18, sp=52, py=-.2, pz=-.16, hd=14, lh=(.12, 1.0, .3), rh=(-.1, 1.0, .3), ez=.45), st(.5, sp=44, py=-.22, pz=-.12, hd=10, lh=(.06, 1.02, .24), rh=(-.06, 1.0, .24), rf=(-.16, 0, -.34)), st(1)])
clips['r_back'] = play(1.0, [st(0), st(.12, sp=-26, py=-.08, pz=-.1, hd=-16, lh=(.5, 1.36, .3), rh=(-.5, 1.4, .24), ez=.45), st(.3, sp=-18, py=-.14, pz=-.08, lh=(.62, 1.24, .1), rh=(-.56, 1.34, .1), rf=(-.18, .12, -.44), lf=(.14, 0, .34)), st(.46, sp=-6, py=-.16, pz=-.04, lh=(.5, 1.1, .2), rh=(-.6, 1.2, .1), rf=(-.18, 0, -.4), lf=(.14, .1, .1)), st(.62, sp=12, py=-.18, lh=(.4, 1.0, .3), rh=(-.4, 1.0, .24), rf=(-.18, 0, -.24), lf=(.14, 0, .02)), st(1)])
# off the ground: a hop with the knees up, and over a sill with the left hand on it. The game lifts the whole body, so the sill is just above his feet when he is on top of it.
UP = dict(hy=0, lf=(.11, 0, .06), rf=(-.12, 0, -.08), rk=0, lh=(.26, 1.02, .14), rh=(-.26, 1.0, .06), py=-.04, le=(.45, -.3, -.7), re=(-.45, -.3, -.7))
def up(t, **k): return key(t, **{**UP, **k})
clips['jump'] = play(.66, [up(0, py=-.2, sp=24, lh=(.3, .98, -.16), rh=(-.3, .98, -.2)), up(.16, py=.02, sp=4, lh=(.3, 1.3, .34), rh=(-.34, 1.16, .2), lf=(.11, .02, .02), rf=(-.12, .06, -.2), rk=36, ez=.6), up(.46, py=-.02, sp=16, lh=(.36, 1.28, .3), rh=(-.4, 1.24, .18), lf=(.12, .3, .28), rf=(-.12, .24, -.1), rk=30, lk=10), up(.78, py=-.06, sp=14, lh=(.38, 1.2, .24), rh=(-.4, 1.16, .16), lf=(.12, .04, .2), rf=(-.12, .02, .0), lk=-8), up(.9, py=-.26, sp=30, lh=(.34, 1.0, .26), rh=(-.36, .98, .2), ez=.6), up(1, py=-.1, sp=14)])
clips['vault'] = play(.8, [up(0, py=-.12, sp=20), up(.18, py=-.16, sp=34, pz=.08, lh=(.24, .98, .52), rh=(-.2, 1.0, .5), rf=(-.12, .02, -.22), rk=40, ez=.7), up(.36, py=-.24, sp=48, hy=22, sr=-8, lh=(.3, .42, .3), le=(1, .8, .2), rh=(-.3, .9, .4), lf=(.06, .34, -.1), rf=(-.2, .42, .02), lk=40, rk=36), up(.54, py=-.34, sp=44, hy=30, sr=-10, lh=(.34, .36, -.02), le=(1, .9, -.2), rh=(-.34, .96, .34), lf=(.02, .4, .26), rf=(-.24, .44, .36), lk=20, rk=10), up(.7, py=-.26, sp=30, hy=16, lh=(.36, .7, -.16), rh=(-.36, 1.02, .28), lf=(.08, .16, .36), rf=(-.18, .22, .3), lk=-10, rk=-6), up(.86, py=-.34, sp=36, lh=(.32, .84, .2), rh=(-.32, .84, .2), lf=(.12, 0, .22), rf=(-.13, 0, -.1), rk=20, ez=.6), up(1, py=-.2, sp=24)])
# flat out: a man really running as fast as he can, from the Rocketbox library (m_run_fast), which has these same bones. bones, their turns in the world and the hips, frame by frame
def curl(o, d, sides='LR'):
    for sd in sides:
        for f_ in '1234':
            for j, k in (('', 1), ('1', 1.25), ('2', .8)):
                i = ix.get(f'Bip01 {sd} Finger{f_}{j}')
                if i is not None: o.r[i] = mul(RR[i], ax(Z, d * k))
def real(f, stride=1., lean=0., lift=0.):
    d = np.load(f'tools/pipeline/{f}.npz'); B = [str(x) for x in d['bones']]; R = d['R'].astype(float); Q = d['P'].astype(float); m = len(R); go = Q[-1, 2] - Q[0, 2]; out = []
    for f_ in range(m):
        o = Pose(); w = {B[k]: R[f_, k] for k in range(len(B))}; W = {}
        for i in order:
            up = W[par[i]] if i in par else np.array([0, 0, 0, 1.]); q = w.get(name[i]); W[i] = q if q is not None else mul(up, RR[i])
            if q is not None: o.r[i] = mul(inv(up), q)
        o.p = v3(Q[f_, 0], Q[f_, 1], Q[f_, 2] - go * f_ / (m - 1)); out.append(o)
    c = np.mean([o.p for o in out], 0); W = out[0].fk()
    for o in out:
        o.p = o.p - v3(c[0], -lift, c[2]); W = o.fk()
        for q in ('Spine', 'Spine1', 'Spine2'): o.turn(b(q), ax(X, lean / 3))
        o.turn(b('Neck'), ax(X, -lean * .4)); o.turn(b('Head'), ax(X, -lean * .5)); curl(o, 62)
        for sd in 'LR': i = b(f'{sd} Hand'); q = o.r[i] if o.r[i] @ RR[i] > 0 else -o.r[i]; q = q * .3 + RR[i] * .7; o.r[i] = q / np.linalg.norm(q)
        W = o.fk(); hip = W[b('Pelvis')][1]
        if stride != 1:
            for sd in 'LR': n = [b(f'{sd} {k}') for k in ('Thigh', 'Calf', 'Foot')]; t = W[n[2]][1].copy(); t[2] = hip[2] + (t[2] - hip[2]) * stride; kn = W[n[1]][1]; o.ik(*n, t, kn + (kn - (W[n[0]][1] + W[n[2]][1]) / 2) * 3); setw(o, n[2], W[n[2]][0])
    return ((m - 1) / 30, out)
clips['sprint'] = real('m_run_fast_01', 1.1, 9, .025)
buf = b''; acc = []; bv = []; an = []
def put(a, ty, mm=False):
    global buf; a = np.asarray(a, '<f4'); bv.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes}); buf += a.tobytes(); d = {'bufferView': len(bv) - 1, 'componentType': 5126, 'count': len(a), 'type': ty}
    if mm: d['min'] = [float(a.min())]; d['max'] = [float(a.max())]
    acc.append(d); return len(acc) - 1
for k, (T, P) in clips.items():
    t = put(np.linspace(0, T, len(P)), 'SCALAR', True); ch = []; sm = []
    def add(i, path, data, ty): sm.append({'input': t, 'output': put(data, ty), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm) - 1, 'target': {'node': i, 'path': path}})
    add(b('Pelvis'), 'translation', [p.p for p in P], 'VEC3')
    for i in range(len(N)):
        if not (name[i] or '').startswith('Bip01'): continue
        q = [p.r[i] for p in P]
        for m in range(1, len(q)):
            if q[m] @ q[m - 1] < 0: q[m] = -q[m]
        add(i, 'rotation', q, 'VEC4')
    an.append({'name': k, 'channels': ch, 'samplers': sm})
out = {'asset': J['asset'], 'scene': J['scene'], 'scenes': J['scenes'], 'nodes': N, 'animations': an, 'accessors': acc, 'bufferViews': bv, 'buffers': [{'byteLength': len(buf)}]}
js = json.dumps(out, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); g = struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf
open('public/a/m/moves.glb', 'wb').write(g); print(len(g), {k: (T, len(P)) for k, (T, P) in clips.items()})
