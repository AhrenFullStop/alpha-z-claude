# Authors the crawler's clips straight onto the shared rig, reading the skeleton from anims.glb. Needs only numpy.
# Run from the project root: python3 tools/pipeline/crawl.py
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
def prone(t, move=1., lift=0., bite=0.):
    """t runs 0..1 over one cycle: right arm and left knee, then left arm and right knee"""
    o = Pose(); c = math.sin(t * 2 * math.pi); o.p = np.array([.035 * c * move, .2 + .015 * abs(c) * move + lift * .06, 0.])
    o.turn(b('Pelvis'), ax(X, 82 - lift * 8)); o.turn(b('Pelvis'), ax(Y, 9 * c * move)); o.turn(b('Spine'), ax(Y, -7 * c * move)); o.turn(b('Spine1'), ax(X, -13 - lift * 22)); o.turn(b('Spine2'), ax(X, -10 - lift * 10)); o.turn(b('Spine2'), ax(Y, -10 * c * move)); o.turn(b('Neck'), ax(X, -26)); o.turn(b('Head'), ax(X, -30 + 22 * bite)); o.turn(b('Head'), ax(Z, 9 * c))
    for sd, sg, ph in (('L', 1, 0.), ('R', -1, .5)):
        u = (t + ph) % 1; plant = u < .5; k = u / .5 if plant else (u - .5) / .5; e = k * k * (3 - 2 * k); z = (.98 - .5 * k if plant else .48 + .5 * e) if move else .86; y = .055 + (0 if plant or not move else .15 * math.sin(k * math.pi)); reach = bite * .18
        W = o.fk(); sh = W[b(f'{sd} UpperArm')][1]; o.ik(b(f'{sd} UpperArm'), b(f'{sd} Forearm'), b(f'{sd} Hand'), np.array([sg * (.27 - .1 * bite), y + lift * .3 + bite * .1, z + reach]), sh + np.array([sg * .8, .25, -.35]))
        W = o.fk(); h = b(f'{sd} Hand'); d = rot(W[h][0], np.array([1., 0, 0])); f = np.array([-sg * .12, -.22, 1.]); o.turn(h, arc(d, f))
        kn = (t + ph) % 1; q = .5 - .5 * math.cos(kn * 2 * math.pi) if move else (.25 if sd == 'L' else .6); W = o.fk(); hip = W[b(f'{sd} Thigh')][1]
        o.ik(b(f'{sd} Thigh'), b(f'{sd} Calf'), b(f'{sd} Foot'), np.array([sg * (.16 + .1 * q), .1, hip[2] - .8 + .34 * q]), hip + np.array([sg * 1., .02, -.3])); W = o.fk(); ft = b(f'{sd} Foot'); toe = W[b(f'{sd} Toe0')][1] - W[ft][1]; o.turn(ft, arc(toe, np.array([sg * .35, -.12, -1.])))
    return o
clips = {}
clips['crawl'] = (1.3, [prone(i / 26) for i in range(27)])
clips['crawl_idle'] = (3.2, [prone(.25 + .012 * math.sin(i / 16 * 2 * math.pi), 0, .12 + .1 * math.sin(i / 16 * 2 * math.pi)) for i in range(17)])
B = [0, .25, .7, 1, 1, .8, .4, .1, 0]; clips['crawl_bite'] = (.85, [prone(.25, 0, .1 + .9 * v, v) for v in B])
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
open('public/a/m/crawl.glb', 'wb').write(g); W = clips['crawl'][1][0].fk(); print(len(g), {s: np.round(W[b(s)][1], 2).tolist() for s in ('Head', 'Pelvis', 'L Hand', 'R Hand', 'L Foot', 'R Foot')})
