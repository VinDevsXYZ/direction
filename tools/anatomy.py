"""Procedural anatomy as signed distance primitives (metres, y up, body faces +z).
Patient's right side is -x. Shared by the mesh builder and the MRI slice renderer."""
import numpy as np

# ---------- primitives: each is (kind, params, bbox_min, bbox_max) ----------
def ellipsoid(c, r):
    c, r = np.array(c, float), np.abs(np.array(r, float))
    return ('ell', (c, r), c - r - .01, c + r + .01)

def cone(a, b, r1, r2):
    a, b = np.array(a, float), np.array(b, float)
    m = max(r1, r2) + .01
    return ('cone', (a, b, r1, r2), np.minimum(a, b) - m, np.maximum(a, b) + m)

def sphere(c, r):
    return ellipsoid(c, (r, r, r))

def mirror(fn, *args):
    """Build a primitive for the patient's left (+x) and right (-x)."""
    out = []
    for s in (1, -1):
        out.append(fn(*[_mx(a, s) for a in args]))
    return out

def _mx(a, s):
    if isinstance(a, (tuple, list)) and len(a) == 3:
        return (a[0] * s, a[1], a[2])
    return a

def eval_prim(p, P):
    kind, prm = p[0], p[1]
    if kind == 'ell':
        c, r = prm
        q = (P - c) / r
        k0 = np.linalg.norm(q, axis=-1)
        k1 = np.linalg.norm((P - c) / (r * r), axis=-1)
        return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)
    if kind == 'cone':
        a, b, r1, r2 = prm
        ba = b - a
        pa = P - a
        h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
        return np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (r1 + (r2 - r1) * h)
    raise ValueError(kind)

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

# ---------- spine curve ----------
SY = [0.96, 1.04, 1.12, 1.20, 1.30, 1.40, 1.47, 1.56]
SZ = [-0.052, -0.018, -0.008, -0.030, -0.048, -0.040, -0.024, -0.010]
def spine_z(y):
    return np.interp(y, SY, SZ)

def vertebrae():
    """List of dicts: level name, centre y, half height, body radii, scale."""
    out, y = [], 1.015
    levels = [('L5', .027, 1.0), ('L4', .027, 1.0), ('L3', .026, .98), ('L2', .025, .96), ('L1', .024, .94)]
    levels += [('T%d' % i, .0165 + .0003 * i, .78 + .012 * i) for i in range(12, 0, -1)]
    levels += [('C%d' % i, .012, .62) for i in range(7, 0, -1)]
    for name, h, s in levels:
        yc = y + h / 2
        out.append(dict(name=name, y=yc, h=h, s=s, z=float(spine_z(yc)), w=.026 * s, d=.020 * s))
        y += h + (.008 if name[0] == 'L' else .0045 if name[0] == 'T' else .0035)
    return out

VERT = vertebrae()
def vert(name):
    return next(v for v in VERT if v['name'] == name)

def canal_z(v):
    return v['z'] - v['d'] - .010 * v['s']

# ---------- body shell ----------
def body_prims():
    P = []
    P += [ellipsoid((0, 1.655, .005), (.072, .105, .092)),          # cranium
          ellipsoid((0, 1.585, .03), (.058, .05, .062)),             # jaw
          ellipsoid((0, 1.632, .093), (.011, .022, .02)),            # nose
          cone((0, 1.44, -.01), (0, 1.57, -.005), .052, .047)]       # neck
    P += mirror(ellipsoid, (.071, 1.645, -.005), (.012, .028, .02))  # ears
    P += [ellipsoid((0, 1.33, -.005), (.165, .13, .105)),            # chest
          ellipsoid((0, 1.17, -.002), (.14, .12, .092)),             # waist
          ellipsoid((0, 1.0, -.01), (.165, .1, .1))]                 # hips
    P += mirror(cone, (.03, 1.46, -.03), (.17, 1.415, -.02), .05, .04)          # trapezius
    P += mirror(ellipsoid, (.185, 1.375, -.008), (.06, .06, .058))             # deltoid
    P += mirror(ellipsoid, (.07, 1.32, .055), (.075, .06, .045))               # pectoral
    P += mirror(cone, (.19, 1.37, -.01), (.262, 1.11, -.012), .052, .04)       # upper arm
    P += mirror(cone, (.262, 1.11, -.012), (.328, .865, .0), .042, .027)       # forearm
    P += mirror(ellipsoid, (.3, 1.04, -.005), (.035, .065, .035))              # forearm muscle
    P += mirror(ellipsoid, (.345, .8, .005), (.018, .05, .038))                # palm
    for i, (dz, ln) in enumerate([(.03, .05), (.012, .06), (-.006, .062), (-.024, .055)]):
        P += mirror(cone, (.35, .76, dz), (.36, .76 - ln, dz * 1.1), .0095, .007)
    P += mirror(cone, (.34, .8, .03), (.338, .745, .052), .011, .008)          # thumb
    P += mirror(ellipsoid, (.075, .9, -.07), (.08, .09, .07))                  # gluteal
    P += mirror(cone, (.088, .93, 0), (.098, .505, .005), .088, .052)          # thigh
    P += mirror(ellipsoid, (.093, .72, .015), (.07, .14, .07))                 # quadriceps
    P += mirror(cone, (.098, .505, .005), (.1, .085, -.008), .052, .035)        # shin
    P += mirror(ellipsoid, (.1, .34, -.035), (.048, .11, .048))                # calf
    P += mirror(ellipsoid, (.1, .505, .035), (.03, .035, .02))                 # kneecap bulge
    P += mirror(cone, (.1, .05, -.035), (.108, .03, .14), .035, .026)          # foot
    P += mirror(sphere, (.1, .055, -.03), .036)                                # heel
    return P

# ---------- skeleton ----------
def bone_prims():
    P = []
    for v in VERT:
        s, y, z = v['s'], v['y'], v['z']
        P.append(ellipsoid((0, y, z), (v['w'], v['h'] * .46, v['d'])))
        cz = canal_z(v)
        P.append(cone((0, y, z - v['d'] - .02 * s), (0, y - v['h'] * .7, z - v['d'] - .042 * s), .006 * s, .0045 * s))  # spinous
        P += mirror(cone, (.011 * s, y, z - v['d'] * .7), (.004 * s, y, cz - .009 * s), .0055 * s, .0055 * s)        # lamina
        tx = .036 * s if v['name'][0] != 'C' else .03
        P += mirror(cone, (.012 * s, y, z - v['d'] * .8), (tx, y + .002, z - v['d'] * 1.3), .006 * s, .004 * s)      # transverse
    # sacrum and pelvis
    P += [cone((0, 1.0, -.078), (0, .9, -.098), .042, .014)]
    P += mirror(ellipsoid, (.098, .99, -.03), (.072, .058, .016))              # iliac wing
    P += mirror(cone, (.05, .975, -.07), (.1, .93, -.005), .018, .02)          # sacroiliac to acetabulum
    P += mirror(cone, (.1, .93, -.005), (.068, .87, .035), .017, .013)         # ischial ramus
    P += mirror(cone, (.068, .875, .045), (.008, .885, .065), .012, .013)      # pubic ramus
    P += mirror(cone, (.1, .94, -.005), (.13, 1.02, .05), .014, .011)          # ASIS
    # legs
    P += mirror(sphere, (.088, .925, .0), .024)                                 # femoral head
    P += mirror(cone, (.088, .925, 0), (.128, .9, -.005), .016, .02)            # femoral neck
    P += mirror(cone, (.125, .9, -.005), (.1, .52, 0), .016, .016)              # femur
    P += mirror(ellipsoid, (.1, .505, -.006), (.036, .02, .028))                # condyles
    P += mirror(ellipsoid, (.1, .52, .038), (.02, .024, .01))                   # patella
    P += mirror(ellipsoid, (.1, .482, -.004), (.036, .013, .028))               # tibial plateau
    P += mirror(cone, (.1, .48, -.002), (.098, .085, .004), .019, .013)         # tibia
    P += mirror(cone, (.13, .462, -.016), (.12, .075, -.012), .0075, .006)    # fibula
    P += mirror(sphere, (.087, .072, .004), .013)                               # medial malleolus
    P += mirror(sphere, (.121, .066, -.012), .011)                               # lateral malleolus
    P += mirror(cone, (.103, .05, -.06), (.104, .045, .0), .022, .018)          # calcaneus and talus
    for i in range(5):
        x = .082 + i * .011
        P += mirror(cone, (x, .035, .01), (x + .004 * (i - 2), .016, .105 - i * .006), .0065, .005)  # metatarsals
        P += mirror(cone, (x + .004 * (i - 2), .016, .105 - i * .006), (x + .005 * (i - 2), .012, .14 - i * .01), .0045, .004)
    # shoulder girdle and arms
    P += mirror(cone, (.022, 1.432, .045), (.165, 1.445, -.005), .009, .007)    # clavicle
    P += mirror(ellipsoid, (.1, 1.34, -.074), (.05, .07, .008))              # scapula
    P += mirror(cone, (.07, 1.39, -.083), (.165, 1.435, -.03), .006, .008)       # scapular spine and acromion
    P += mirror(sphere, (.176, 1.392, -.012), .024)                             # humeral head
    P += mirror(cone, (.18, 1.38, -.012), (.26, 1.115, -.012), .013, .012)      # humerus
    P += mirror(ellipsoid, (.262, 1.105, -.012), (.028, .016, .018))            # elbow
    P += mirror(cone, (.265, 1.1, -.004), (.327, .868, .012), .0075, .0095)     # radius
    P += mirror(cone, (.258, 1.1, -.022), (.322, .866, -.01), .0095, .0065)     # ulna
    P += mirror(ellipsoid, (.334, .848, .002), (.015, .014, .024))              # carpals
    for i, dz in enumerate([.026, .01, -.006, -.022]):
        P += mirror(cone, (.338, .838, dz), (.35, .775, dz), .0045, .004)                       # metacarpals
        ln = [.045, .055, .058, .05][i]
        P += mirror(cone, (.35, .772, dz), (.358, .772 - ln, dz * 1.08), .0038, .003)            # phalanges
    P += mirror(cone, (.334, .842, .03), (.336, .752, .05), .005, .0035)                         # thumb
    return P

def ribs():
    """Rib centre lines as lists of 3D points (for tubes in the browser)."""
    out = []
    for i in range(1, 13):
        v = vert('T%d' % i)
        y0, z0 = v['y'], v['z'] - .006
        a = [.055, .085, .105, .118, .126, .13, .132, .13, .126, .118, .105, .09][i - 1]
        drop = [.015, .04, .06, .075, .085, .095, .1, .1, .095, .085, .06, .04][i - 1]
        front = .1 if i < 11 else .055
        sweep = 1.0 if i < 8 else [.92, .86, .78, .55, .45][i - 8]
        for s in (1, -1):
            pts = []
            for t in np.linspace(0, np.pi * sweep, 26):
                x = s * a * np.sin(t)
                z = z0 + (front - z0) * (1 - np.cos(t)) / 2 - .02 * np.sin(t)
                y = y0 - drop * (1 - np.cos(t)) / 2 + .012 * np.sin(t)
                pts.append((x + s * .012 * (1 - t / np.pi), y, z))
            out.append(dict(level='T%d' % i, side=s, pts=pts))
    return out

def field(prims, P, k=None):
    """Union of primitives at points P (N,3). Smooth when k is set."""
    d = np.full(len(P), 1.0)
    for pr in prims:
        lo, hi = pr[2], pr[3]
        m = np.all((P >= lo) & (P <= hi), axis=1)
        if not m.any():
            continue
        dd = eval_prim(pr, P[m])
        d[m] = smin(d[m], dd, k) if k else np.minimum(d[m], dd)
    return d

def carve_orbits(d, P):
    for s in (1, -1):
        o = np.linalg.norm(P - np.array([s * .03, 1.666, .078]), axis=1) - .019
        d = np.maximum(d, -o)
    o = np.linalg.norm((P - np.array([0, 1.635, .088])) / np.array([1, 1.6, 1]), axis=1) - .012  # nasal aperture
    return np.maximum(d, -o)

# ---------- skull, built separately at fine resolution ----------
def skull_prims():
    """Adult skull to standard proportions: length 19 cm, width 14.5 cm, bizygomatic 13 cm,
    orbits 4 x 3.3 cm, face height nasion to menton 12 cm."""
    P = [ellipsoid((0, 1.674, -0.008), (0.071, 0.067, 0.093)),      # vault
         ellipsoid((0, 1.672, 0.034), (0.062, 0.058, 0.054)),       # frontal
         cone((-0.04, 1.667, 0.083), (0.04, 1.667, 0.083), 0.0058, 0.0058),     # brow ridge
         cone((0, 1.661, 0.088), (0, 1.632, 0.097), 0.0045, 0.003),             # nasal bones
         ellipsoid((0, 1.603, 0.064), (0.034, 0.019, 0.025))]       # maxilla
    P += mirror(ellipsoid, (0.047, 1.634, 0.062), (0.017, 0.013, 0.016))        # cheekbone
    P += mirror(cone, (0.058, 1.633, 0.05), (0.066, 1.636, 0.0), 0.0058, 0.0048)  # zygomatic arch
    P += mirror(cone, (0.038, 1.663, 0.077), (0.047, 1.64, 0.072), 0.005, 0.005)  # lateral orbital rim
    P += mirror(ellipsoid, (0.05, 1.612, -0.026), (0.008, 0.012, 0.008))        # mastoid
    # mandible as a plate: two stacked rods round the arch, then the ramus up to the condyle
    arch = [(0.05, 1.57, 0.002), (0.046, 1.566, 0.035), (0.03, 1.56, 0.066), (0.012, 1.557, 0.078), (0.0, 1.556, 0.08)]
    for dy, r in ((0.009, 0.0062), (-0.006, 0.0068)):
        for a, b in zip(arch, arch[1:]):
            P += mirror(cone, (a[0], a[1] + dy, a[2]), (b[0], b[1] + dy, b[2]), r, r)
    P += mirror(cone, (0.05, 1.566, 0.002), (0.054, 1.618, -0.006), 0.0075, 0.0058)   # ramus
    P += mirror(ellipsoid, (0.055, 1.621, -0.006), (0.008, 0.005, 0.005))              # condyle
    P += mirror(cone, (0.049, 1.585, 0.012), (0.047, 1.612, 0.02), 0.005, 0.003)       # coronoid
    P.append(ellipsoid((0, 1.548, 0.077), (0.015, 0.009, 0.007)))                       # chin
    # teeth: upper row just under the maxilla, lower row behind it
    for y, zoff in ((1.585, 0.0), (1.574, -0.0025)):
        for i in range(8):
            t = (i + 0.5) / 8 * (np.pi * 0.5)
            for s in (1, -1):
                x = s * 0.028 * np.sin(t); z = 0.058 + 0.026 * np.cos(t) + zoff
                w = 0.0032 if i < 3 else 0.0045
                P.append(ellipsoid((x, y, z), (w, 0.0055, 0.0034 if i < 3 else 0.0046)))
    return P

def skull_carve(d, P):
    for s in (1, -1):
        o = np.linalg.norm((P - np.array([s * 0.032, 1.645, 0.084])) / np.array([1.0, 0.83, 1.4]), axis=1) - 0.02   # orbits
        d = np.maximum(d, -o)
        t = np.linalg.norm((P - np.array([s * 0.066, 1.64, 0.018])) / np.array([0.45, 1.0, 1.0]), axis=1) - 0.013  # temporal fossa
        d = np.maximum(d, -t)
    n = np.linalg.norm((P - np.array([0, 1.618, 0.092])) / np.array([1.0, 1.45, 1.3]), axis=1) - 0.0115            # nasal aperture
    return np.maximum(d, -n)
