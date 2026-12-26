"""Marching-cubes meshes for the Pierline glass body and skeleton, written as a compact binary."""
import json, struct, sys, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import anatomy as A

def grid_field(prims, lo, hi, step, k=None, post=None):
    lo, hi = np.array(lo), np.array(hi)
    shape = np.ceil((hi - lo) / step).astype(int) + 1
    d = np.full(shape, 1.0, np.float32)
    for pr in prims:
        a = np.clip(np.floor((pr[2] - lo) / step).astype(int), 0, shape - 1)
        b = np.clip(np.ceil((pr[3] - lo) / step).astype(int) + 1, 0, shape)
        if np.any(b <= a):
            continue
        xs, ys, zs = [lo[i] + step * np.arange(a[i], b[i]) for i in range(3)]
        X, Y, Z = np.meshgrid(xs, ys, zs, indexing='ij')
        P = np.stack([X, Y, Z], -1).reshape(-1, 3)
        dd = A.eval_prim(pr, P).reshape(X.shape).astype(np.float32)
        sl = d[a[0]:b[0], a[1]:b[1], a[2]:b[2]]
        d[a[0]:b[0], a[1]:b[1], a[2]:b[2]] = A.smin(sl, dd, k) if k else np.minimum(sl, dd)
    if post is not None:
        X, Y, Z = np.meshgrid(*[lo[i] + step * np.arange(shape[i]) for i in range(3)], indexing='ij')
        P = np.stack([X, Y, Z], -1).reshape(-1, 3)
        d = post(d.reshape(-1), P).reshape(shape).astype(np.float32)
    return d

def mesh(d, lo, step, target, smooth=2):
    v, f, _, _ = marching_cubes(d, 0.0, spacing=(step, step, step))
    v += np.array(lo)
    for _ in range(smooth):                      # Taubin-ish smoothing via neighbour averaging
        acc = np.zeros_like(v); cnt = np.zeros(len(v))
        for i in range(3):
            for j in range(3):
                if i != j:
                    np.add.at(acc, f[:, i], v[f[:, j]]); np.add.at(cnt, f[:, i], 1)
        v = v * .5 + .5 * acc / cnt[:, None]
    red = 1 - target / len(f)
    if red > 0:
        v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=red)
    return v.astype(np.float32), f.astype(np.uint32)

def pack(parts, path):
    head, blobs, off = {}, [], 0
    for name, part in parts.items():
        v, f = part[0], part[1]
        mn, mx = v.min(0), v.max(0)
        q = np.round((v - mn) / (mx - mn) * 65535).astype(np.uint16)
        idx = f.astype(np.uint16 if len(v) < 65536 else np.uint32)
        b1, b2 = q.tobytes(), idx.tobytes()
        head[name] = dict(min=mn.tolist(), max=mx.tolist(), nv=len(v), ni=idx.size, off=off, idx32=bool(len(v) >= 65536))
        blobs.append(b1); off += len(b1)
        pad = (-off) % 4; blobs.append(b'\0' * pad); off += pad
        head[name]['io'] = off; blobs.append(b2); off += len(b2)
        if len(part) > 2:
            pad = (-off) % 4; blobs.append(b'\0' * pad); off += pad
            b3 = np.ascontiguousarray(part[2], np.uint8).tobytes(); head[name]['col'] = off; blobs.append(b3); off += len(b3)
        pad = (-off) % 4
        blobs.append(b'\0' * pad); off += pad
    hj = json.dumps(head).encode(); hj += b' ' * ((-len(hj)) % 4)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<I', len(hj))); fh.write(hj); fh.write(b''.join(blobs))
    print(path, sum(len(b) for b in blobs) + len(hj), {k: (h['nv'], h['ni'] // 3) for k, h in head.items()})

if __name__ == '__main__':
    out = sys.argv[1]
    lo, hi = (-.44, -.01, -.2), (.44, 1.8, .2)
    db = grid_field(A.body_prims(), lo, hi, .007, k=.035)
    body = mesh(db, lo, .007, 26000, smooth=3)
    blo, bhi = (-.4, .0, -.17), (.4, 1.77, .16)
    dk = grid_field(A.bone_prims(), blo, bhi, .0035, k=.006)
    bones = mesh(dk, blo, .0035, 42000, smooth=1)
    sk = np.load(__file__.rsplit('/', 1)[0] + '/skull_bp3d.npz')   # BodyParts3D scan, CC BY-SA 2.1 JP
    skull = (sk['v'].astype(np.float32), sk['f'].astype(np.uint32), sk['c'])
    pack({'body': body, 'bones': bones, 'skull': skull}, out)
    meta = dict(ribs=[dict(level=r['level'], side=r['side'], pts=np.round(r['pts'], 4).tolist()) for r in A.ribs()],
                vert=[dict(name=v['name'], y=round(v['y'], 4), z=round(v['z'], 4), canal=round(A.canal_z(v), 4), s=round(v['s'], 3)) for v in A.VERT])
    json.dump(meta, open(out.replace('.bin', '.json'), 'w'), separators=(',', ':'))
