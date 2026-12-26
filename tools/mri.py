"""Illustrative axial T2-style MRI slices generated from the same procedural anatomy.
Radiological view: patient's right on image left, anterior at the top."""
import json, sys, numpy as np, cv2
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import anatomy as A

N = 384
rng = np.random.default_rng(7)

def noise(shape, scale, seed):
    r = np.random.default_rng(seed)
    out = np.zeros(shape, np.float32)
    amp, tot = 1.0, 0
    for o in range(4):
        s = max(2, int(shape[0] / scale * 2 ** o))
        n = r.standard_normal((s, s)).astype(np.float32)
        out += cv2.resize(n, shape[::-1], interpolation=cv2.INTER_CUBIC) * amp
        tot += amp; amp *= .5
    return out / tot

class Slice:
    def __init__(self, y, cx, cz, fov):
        self.y, self.cx, self.cz, self.fov = y, cx, cz, fov
        u = (np.arange(N) + .5) / N - .5
        X, Zr = np.meshgrid(cx + u * fov, cz - u * fov)      # columns: +x to the right, rows: anterior first
        self.X, self.Z = X, Zr
        self.P = np.stack([X.ravel(), np.full(X.size, y), Zr.ravel()], 1)
        self.img = np.zeros((N, N), np.float32)
    def px(self, x, z):
        return ((x - self.cx) / self.fov + .5) * N, ((self.cz - z) / self.fov + .5) * N
    def ell(self, x, z, rx, rz, ang=0):
        c, s = np.cos(ang), np.sin(ang)
        dx, dz = self.X - x, self.Z - z
        a, b = (dx * c + dz * s) / rx, (-dx * s + dz * c) / rz
        return np.sqrt(a * a + b * b) - 1               # <0 inside (scaled)
    def put(self, mask, val, soft=1.2):
        m = mask.astype(np.float32)
        if soft:
            m = cv2.GaussianBlur(m, (0, 0), soft)
        self.img = self.img * (1 - m) + val * m

def base(sl, seed, septa=14):
    db = A.field(A.body_prims(), sl.P, k=.035).reshape(N, N)
    dk = A.carve_orbits(A.field(A.bone_prims(), sl.P, k=.006), sl.P).reshape(N, N)
    inside = db < 0
    # muscle with grain, then septa between muscle groups from a Voronoi split
    grain = noise((N, N), 18, seed) * .035 + noise((N, N), 90, seed + 1) * .02
    sl.put(inside, .2 + 0, 0); sl.img += inside * grain
    pts = np.argwhere(inside)
    if len(pts):
        seeds = pts[rng.choice(len(pts), septa, replace=False)]
        d1 = np.full((N, N), 1e9); d2 = np.full((N, N), 1e9)
        yy, xx = np.mgrid[0:N, 0:N]
        for sy, sx in seeds:
            d = np.hypot(yy - sy + noise((N, N), 30, int(sx))[...] * 6, xx - sx)
            d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
        sl.put(inside & (d2 - d1 < 1.6), .62, .8)
    fat = noise((N, N), 40, seed + 2) * .003 + .009
    sl.put(inside & (db > -fat), .8, 1.0)
    sl.put(inside & (db > -.0016), .5, .7)
    bone = dk < 0
    sl.put(bone, .04, .8)
    marrow = dk < -.0024
    sl.put(marrow, .44, .9); sl.img += marrow * (noise((N, N), 70, seed + 3) * .05)
    return db, dk

def finish(sl, path):
    im = cv2.GaussianBlur(sl.img, (0, 0), .7)
    # surface coil falloff and Rician-like noise
    yy, xx = np.mgrid[0:N, 0:N] / N - .5
    im *= 1.05 - .25 * (xx ** 2 + yy ** 2)
    n1, n2 = rng.normal(0, .025, im.shape), rng.normal(0, .025, im.shape)
    im = np.sqrt((im + n1) ** 2 + n2 ** 2)
    cv2.imwrite(path, np.clip(im * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86])

def spine_canal(sl, v, cauda):
    s, z = v['s'], v['z']; cz = A.canal_z(v)
    sl.put(sl.ell(0, cz, .0085 * s + .002, .0065 * s + .0015) < 0, .95, .8)   # CSF
    if cauda:
        for i in range(14):
            a = rng.uniform(0, 6.28); r = rng.uniform(0, .004)
            sl.put(sl.ell(r * np.cos(a), cz - .001 + r * np.sin(a) * .7, .0009, .0009) < 0, .42, .4)
    else:
        sl.put(sl.ell(0, cz, .0055, .0038) < 0, .5, .7)                     # cord
        sl.put(sl.ell(0, cz, .0028, .0014) < 0, .58, .6)                    # grey matter hint
    for side in (1, -1):
        x = side * .021 * s
        sl.put(sl.ell(x, cz + .002, .005, .0045) < 0, .82, .9)             # foraminal fat
        sl.put(sl.ell(x, cz + .002, .0022, .0022) < 0, .4, .5)              # nerve root
    return cz

def neck(out):
    v = A.vert('C6'); y = v['y'] + v['h'] / 2 + .0025
    sl = Slice(y, 0, -.012, .17); base(sl, 11, 12)
    s, z = v['s'], v['z']
    sl.put(sl.ell(0, z, v['w'] * 1.05, v['d'] * 1.05) < 0, .2, .8)         # annulus
    sl.put(sl.ell(0, z, v['w'] * .55, v['d'] * .5) < 0, .82, 1.1)          # nucleus
    cz = spine_canal(sl, v, False)
    sl.put(sl.ell(0, z + .05, .011, .009) < 0, .02, .6)                     # trachea
    sl.put((sl.ell(0, z + .05, .013, .011) < 0) & (sl.ell(0, z + .05, .011, .009) > 0), .35, .5)
    sl.put(sl.ell(-.002, z + .033, .007, .004) < 0, .3, .7)                 # oesophagus
    for side in (1, -1):
        sl.put(sl.ell(side * .017, z + .048, .008, .012, side * .4) < 0, .52, .9)   # thyroid
        sl.put(sl.ell(side * .03, z + .028, .0045, .0045) < 0, .02, .5)              # carotid
        sl.put(sl.ell(side * .04, z + .03, .006, .0045) < 0, .1, .6)                 # jugular
        sl.put(sl.ell(side * .045, z + .012, .013, .022, side * .5) < 0, .17, .8)    # sternocleidomastoid
    # right C6 root swollen by a small posterolateral disc bulge
    hx, hz = -.012, z - v['d'] * .9
    sl.put(sl.ell(hx, hz, .006, .004, .5) < 0, .2, .8)
    rx, rz = -.021 * s, cz + .002
    finish(sl, out + 'mri_neck.jpg')
    return dict(hot=sl.px(rx, rz), level='C5-C6', note='the right C6 nerve root')

def back(out):
    v4, v5 = A.vert('L4'), A.vert('L5')
    y = (v4['y'] - v4['h'] / 2 + v5['y'] + v5['h'] / 2) / 2
    v = dict(v4); v['y'] = y
    sl = Slice(y, 0, -.01, .36); base(sl, 21, 18)
    s, z = v['s'], v['z']
    sl.put(sl.ell(0, z, v['w'] * 1.1, v['d'] * 1.05) < 0, .18, .8)
    sl.put(sl.ell(.002, z + .002, v['w'] * .55, v['d'] * .48) < 0, .8, 1.3)
    sl.put(sl.ell(-.012, z - v['d'] * .85, .011, .007, .5) < 0, .22, .8)  # right posterolateral bulge
    cz = spine_canal(sl, v, True)
    for side in (1, -1):
        sl.put(sl.ell(side * .045, z + .006, .02, .024, side * .3) < 0, .21, .9)          # psoas
        sl.put(sl.ell(side * .026, cz - .024, .02, .019, side * .2) < 0, .24, .9)          # multifidus and erector
        for i in range(2):                                                                 # facet joints
            sl.put(sl.ell(side * .019, cz - .006, .004, .006, side * .6) < 0, .7 if i else .06, .5)
    sl.put(sl.ell(.014, z + .035, .009, .009) < 0, .02, .5)              # aorta
    sl.put(sl.ell(-.016, z + .032, .011, .007) < 0, .12, .6)             # vena cava
    for i in range(26):                                                   # bowel loops
        x, zz = rng.uniform(-.1, .1), rng.uniform(z + .055, .065)
        r = rng.uniform(.008, .018)
        sl.put(sl.ell(x, zz, r, r * rng.uniform(.6, 1)) < 0, rng.choice([.85, .3, .05, .6]), 1.2)
    rx, rz = -.021 * s, cz + .002
    finish(sl, out + 'mri_back.jpg')
    return dict(hot=sl.px(rx, rz), level='L4-L5', note='the right L5 nerve root')

def shoulder(out):
    y = 1.392
    sl = Slice(y, -.15, -.02, .17); base(sl, 31, 10)
    hx, hz = -.176, -.012
    sl.put(sl.ell(-.135, -.03, .007, .016, .5) < 0, .05, .6)            # glenoid rim
    sl.put(sl.ell(-.152, -.022, .003, .012, .5) < 0, .9, .6)            # joint fluid
    sl.put(sl.ell(hx + .006, hz + .026, .013, .004, -.3) < 0, .06, .6)  # subscapularis tendon
    sl.put(sl.ell(hx + .01, hz - .027, .015, .0045, .35) < 0, .06, .6)  # infraspinatus tendon
    sl.put(sl.ell(hx - .005, hz + .02, .0035, .0035) < 0, .05, .4)      # biceps tendon
    px, pz = hx + .012, hz - .024
    sl.put(sl.ell(px, pz, .006, .0016, .35) < 0, .75, .5)               # irritated tendon
    finish(sl, out + 'mri_shoulder.jpg')
    return dict(hot=sl.px(px, pz), level='Glenohumeral', note='a rotator cuff tendon')

def knee(out):
    y = .514
    sl = Slice(y, -.1, .0, .16); base(sl, 41, 9)
    sl.put(sl.ell(-.1, .028, .018, .0022) < 0, .58, .5)                 # cartilage
    sl.put(sl.ell(-.1, .024, .02, .003) < 0, .9, .7)                    # effusion
    sl.put(sl.ell(-.1, -.028, .004, .004) < 0, .02, .5)                 # popliteal artery
    sl.put(sl.ell(-.094, -.032, .005, .0035) < 0, .12, .5)                # vein
    sl.put(sl.ell(-.1, -.037, .0028, .0028) < 0, .4, .4)                # tibial nerve
    for x in (-.082, -.118):
        sl.put(sl.ell(x, -.03, .011, .012) < 0, .18, .8)               # gastrocnemius heads
    px, pz = -.1, .03
    finish(sl, out + 'mri_knee.jpg')
    return dict(hot=sl.px(px, pz), level='Patellofemoral', note='behind the kneecap')

def ankle(out):
    y = .12
    sl = Slice(y, -.102, -.012, .14); base(sl, 51, 7)
    sl.put(sl.ell(-.1, -.03, .011, .0045, .1) < 0, .03, .6)             # Achilles
    sl.put(sl.ell(-.1, -.019, .009, .0055) < 0, .82, 1)                 # Kager fat
    for (x, z, r) in [(-.086, -.006, .0024), (-.089, -.012, .0022), (-.096, -.016, .0024), (-.124, -.02, .0026), (-.12, -.025, .0024), (-.093, .021, .0025), (-.104, .023, .0022)]:
        sl.put(sl.ell(x, z, r, r) < 0, .05, .4)                          # tendons
    sl.put(sl.ell(-.091, -.02, .0022, .0022) < 0, .42, .4)              # tibial nerve
    px, pz = -.1, -.03
    sl.put(sl.ell(px, pz, .005, .0015, .1) < 0, .6, .5)                 # tendinopathy signal
    finish(sl, out + 'mri_ankle.jpg')
    return dict(hot=sl.px(px, pz), level='Above the ankle', note='the Achilles tendon')

if __name__ == '__main__':
    out = sys.argv[1]
    meta = {k: f(out) for k, f in [('neck', neck), ('back', back), ('shoulder', shoulder), ('knee', knee), ('ankle', ankle)]}
    for m in meta.values():
        m['hot'] = [round(float(m['hot'][0]) / N, 4), round(float(m['hot'][1]) / N, 4)]
    json.dump(meta, open(out + 'mri.json', 'w'), indent=1)
    print(meta)
