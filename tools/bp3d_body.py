"""Build the Pierline skeleton and body surface from BodyParts3D
(CC BY-SA 2.1 JP, (c) 2008 Life Science Integrated Database Center).
Outputs meshes plus anatomical landmarks the browser uses to route nerves."""
import json, re, sys, numpy as np, fast_simplification as fs, trimesh
SRC = '/home/claude/kevin-mattheus-moerman/bodyparts3d/assets/BodyParts3D_data/stl/'
rows = [l.rstrip('\n').split('\t') for l in open('/tmp/bonelist.tsv')]
NAME = {f: n for f, n in rows}

def load_stl(p):
    b = open(p, 'rb').read()
    n = int(np.frombuffer(b[80:84], np.uint32)[0])
    if 84 + n * 50 == len(b):
        d = np.frombuffer(b[84:84 + n * 50], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
        return d['v'].reshape(-1, 3).astype(np.float64)
    v = [list(map(float, l.split()[1:4])) for l in b.decode(errors='ignore').splitlines() if l.strip().startswith('vertex')]
    return np.array(v, np.float64)

def weld(tri):
    q = np.round(tri * 100).astype(np.int64); u, inv = np.unique(q, axis=0, return_inverse=True)
    return u / 100.0, inv.reshape(-1, 3).astype(np.int32)

raw = {f: load_stl(SRC + f + '.stl') for f in NAME}
skin_raw = load_stl(SRC + 'FMA7163.stl')
# orientation: Z up, -Y anterior; is the patient's right on +X?
rh = raw[[f for f, n in NAME.items() if n == 'right humerus'][0]].mean(0)[0]
FLIP = rh > 0          # we want the patient's right on -x
lo = skin_raw.min(0); hi = skin_raw.max(0)
H = hi[2] - lo[2]; S = 1.76 / H
cx = (skin_raw[:, 0].min() + skin_raw[:, 0].max()) / 2; cy = (skin_raw[:, 1].min() + skin_raw[:, 1].max()) / 2
def tw(P):
    x = (P[:, 0] - cx) * S * (-1 if FLIP else 1); y = (P[:, 2] - lo[2]) * S; z = -(P[:, 1] - cy) * S
    return np.stack([x, y, z], 1)
def tri_fix(F):
    return F[:, [0, 2, 1]] if FLIP else F
print('height mm', H, 'scale', S, 'flip', FLIP)

def simplify(V, F, keep):
    if len(F) > keep:
        V, F = fs.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - keep / len(F))
    return V, F

# ---- bones
parts = {}
for f, n in NAME.items():
    V, F = weld(raw[f]); V = tw(V); F = tri_fix(F)
    head = any(k in n for k in ('skull',))
    small = re.search(r'phalanx|carpal|metacarpal|metatarsal|scaphoid|lunate|triquetral|pisiform|trapez|capitate|hamate|cuneiform|cuboid|navicular|sesamoid|hyoid', n)
    ratio = 0.03 if small else 0.042
    keep = max(120 if small else 300, int(len(F) * ratio))
    parts[f] = simplify(V, F, keep)
# skull from the earlier fit, re-decimated a little
sk = np.load('/home/claude/beforeafter/tools/skull_bp3d.npz')
skV, skF = simplify(sk['v'].astype(np.float64), sk['f'].astype(np.int32), 30000)

def lm(name):
    f = [k for k, v in NAME.items() if v == name]
    return parts[f[0]][0] if f else None

# align the fitted skull with this body's head: put its base on top of the atlas
atlas = lm('atlas'); skin_top = tw(skin_raw)[:, 1].max()
dy = (skin_top - 0.012) - skV[:, 1].max()
ax_c = atlas.mean(0)
skV = skV + np.array([ax_c[0] - (skV[:, 0].max() + skV[:, 0].min()) / 2, dy, 0])
# z: the foramen magnum sits over the atlas; the skull's mid-depth is ~2 cm in front of it
skV[:, 2] += (ax_c[2] + 0.018) - (skV[:, 2].max() + skV[:, 2].min()) / 2

Vs, Fs, Cs, off = [], [], [], 0
for f, (V, F) in parts.items():
    disk = NAME[f].startswith('intervertebral')
    Vs.append(V); Fs.append(F + off); Cs.append(np.tile([1 if disk else 0], len(V))); off += len(V)
Vs.append(skV); Fs.append(skF + off); Cs.append(np.zeros(len(skV))); off += len(skV)
BV = np.concatenate(Vs).astype(np.float32); BF = np.concatenate(Fs).astype(np.int64); isdisk = np.concatenate(Cs)
print('bones', len(BV), len(BF))

# ---- ambient occlusion on the whole skeleton (cavities: orbits, pelvis, between ribs and vertebrae)
m = trimesh.Trimesh(BV, BF, process=False); N = m.vertex_normals
inter = trimesh.ray.ray_pyembree.RayMeshIntersector(m)
rng = np.random.default_rng(3); R = 32
u1, u2 = rng.random(R), rng.random(R); rr = np.sqrt(u1); th = 2 * np.pi * u2
loc = np.stack([rr * np.cos(th), rr * np.sin(th), np.sqrt(1 - u1)], 1)
ao = np.zeros(len(BV))
for c in range(0, len(BV), 5000):
    n = N[c:c + 5000]; O = BV[c:c + 5000] + n * 0.0005
    t = np.where(np.abs(n[:, 0:1]) < 0.9, [[1, 0, 0]], [[0, 1, 0]]); T = np.cross(n, t); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(n, T)
    D = (loc[None, :, 0:1] * T[:, None] + loc[None, :, 1:2] * B[:, None] + loc[None, :, 2:3] * n[:, None]).reshape(-1, 3)
    Os = np.repeat(O, R, axis=0)
    it, ir, lc = inter.intersects_id(Os, D, multiple_hits=False, return_locations=True)
    hit = np.zeros(len(Os), bool)
    if len(ir): hit[ir[np.linalg.norm(lc - Os[ir], axis=1) < 0.035]] = True
    ao[c:c + 5000] = 1 - hit.reshape(-1, R).mean(1)
bone = np.array([236, 228, 212.]); disc = np.array([186, 214, 226.])
base = np.where(isdisk[:, None] > 0, disc, bone)
BC = np.clip(base * (0.3 + 0.7 * ao[:, None] ** 1.3), 0, 255).astype(np.uint8)
print('ao mean', ao.mean().round(3))

# ---- skin (glass body)
sV, sF = weld(skin_raw); sV = tw(sV); sF = tri_fix(sF)
sV, sF = simplify(sV, sF, 34000)

# ---- landmarks
def top(P, q=0.06): return P[P[:, 1] >= np.quantile(P[:, 1], 1 - q)].mean(0)
def bot(P, q=0.06): return P[P[:, 1] <= np.quantile(P[:, 1], q)].mean(0)
L = {}
ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
vlist = [('C1', 'atlas'), ('C2', 'axis')] + [(f'C{i+1}', f'{ORD[i]} cervical vertebra') for i in range(2, 7)] + \
        [(f'T{i+1}', f'{ORD[i]} thoracic vertebra') for i in range(12)] + [(f'L{i+1}', f'{ORD[i]} lumbar vertebra') for i in range(5)]
vert = []
for key, nm in vlist:
    P = lm(nm)
    if P is None: continue
    c = P.mean(0); mid = P[np.abs(P[:, 1] - c[1]) < 0.01]
    zf, zb = mid[:, 2].max(), mid[:, 2].min(); w = P[:, 0].max() - P[:, 0].min()
    vert.append(dict(name=key, y=round(float(c[1]), 4), z=round(float(zf - 0.33 * (zf - zb)), 4),
                     canal=round(float(zf - 0.5 * (zf - zb)), 4), s=round(float(w / 0.09), 3), x=round(float(c[0]), 4)))
vert.sort(key=lambda v: -v['y'])
sac = lm('sacrum'); L['sacrum_top'] = top(sac, .1).tolist(); L['sacrum_bot'] = bot(sac, .1).tolist()
L['sacrum_back'] = sac[sac[:, 2] <= np.quantile(sac[:, 2], .1)].mean(0).tolist()
for side, s in (('right', -1), ('left', 1)):
    k = 'R' if side == 'right' else 'L'
    hum = lm(f'{side} humerus'); rad = lm(f'{side} radius'); uln = lm(f'{side} ulna')
    fem = lm(f'{side} femur'); tib = lm(f'{side} tibia'); fib = lm(f'{side} fibula'); pat = lm(f'{side} patella')
    cal = lm(f'{side} calcaneus'); cla = lm(f'{side} clavicle'); sca = lm(f'{side} scapula')
    hh = top(hum, .05); he = bot(hum, .05)
    med = lambda P: P[np.argmin(np.abs(P[:, 0]))]
    lat = lambda P: P[np.argmax(np.abs(P[:, 0]))]
    hb = hum[hum[:, 1] <= np.quantile(hum[:, 1], .06)]
    L[k] = dict(
        hum_head=hh.tolist(), hum_mid=hum[np.abs(hum[:, 1] - (hh[1] + he[1]) / 2) < 0.01].mean(0).tolist(), elbow=he.tolist(),
        epi_med=med(hb).tolist(), epi_lat=lat(hb).tolist(),
        rad_top=top(rad).tolist(), rad_bot=bot(rad).tolist(), uln_top=top(uln).tolist(), uln_bot=bot(uln).tolist(),
        fem_head=fem[fem[:, 1] >= np.quantile(fem[:, 1], .95)][np.argsort(np.abs(fem[fem[:, 1] >= np.quantile(fem[:, 1], .95)][:, 0]))][:20].mean(0).tolist(),
        fem_bot=bot(fem).tolist(), patella=pat.mean(0).tolist(), tib_top=top(tib).tolist(), tib_bot=bot(tib).tolist(),
        fib_top=top(fib).tolist(), fib_bot=bot(fib).tolist(), heel=cal[np.argmin(cal[:, 2])].tolist(),
        cla_lat=lat(cla).tolist(), cla_med=med(cla).tolist(), sca=sca.mean(0).tolist(),
        hum_back=hum[np.abs(hum[:, 1] - (hh[1] + he[1]) / 2) < 0.01][np.argmin(hum[np.abs(hum[:, 1] - (hh[1] + he[1]) / 2) < 0.01][:, 2])].tolist())
    # fingers and toes: tips of distal phalanges, bases of proximal phalanges
    fing = []
    for fn in ('thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'):
        d = lm(f'distal phalanx of {side} {fn}'); p = lm(f'proximal phalanx of {side} {fn}')
        if d is not None and p is not None: fing.append(dict(base=top(p, .1).tolist(), tip=bot(d, .1).tolist()))
    L[k]['fingers'] = fing
    mt = [lm(f'{side} {o} metatarsal bone') for o in ('first', 'second', 'third', 'fourth', 'fifth')]
    L[k]['toes'] = [dict(base=P[np.argmin(P[:, 2])].tolist(), tip=P[np.argmax(P[:, 2])].tolist()) for P in mt if P is not None]
# ribs: centre lines from the meshes, ordered from the spine round to the front
ribs = []
for side, s in (('right', -1), ('left', 1)):
    for i, o in enumerate(ORD):
        P = lm(f'{side} {o} rib')
        if P is None: continue
        v = vert[[x['name'] for x in vert].index(f'T{i+1}')] if f'T{i+1}' in [x['name'] for x in vert] else vert[0]
        phi = np.arctan2(s * P[:, 0], -(P[:, 2] - v['canal'] + 0.0))
        bins = np.linspace(phi.min(), phi.max(), 22)
        pts = [P[(phi >= a) & (phi < b)].mean(0) for a, b in zip(bins, bins[1:]) if ((phi >= a) & (phi < b)).sum() > 3]
        ribs.append(dict(level=f'T{i+1}', side=s, pts=np.round(pts, 4).tolist()))
meta = dict(vert=vert, ribs=ribs, L=L, skin_top=float(sV[:, 1].max()))
out = sys.argv[1]
sys.path.insert(0, '/home/claude/beforeafter/tools'); import build_body as BB
BB.pack({'body': (sV.astype(np.float32), sF.astype(np.uint32)), 'bones': (BV, BF.astype(np.uint32), BC)}, out)
json.dump(meta, open(out.replace('.bin', '.json'), 'w'), separators=(',', ':'))
print('vert', [(v['name'], v['y']) for v in vert[::4]], 'ribs', len(ribs))
print('R', {k: np.round(v, 3).tolist() for k, v in L['R'].items() if k in ('hum_head', 'elbow', 'rad_bot', 'fem_head', 'fem_bot', 'patella', 'tib_bot', 'heel')})
