"""Real skull from BodyParts3D (CC BY-SA 2.1 JP, (c) 2008 Life Science Integrated Database Center),
merged, decimated and fitted to the Pierline body's head."""
import glob, numpy as np, fast_simplification as fs
def load_stl(p):
    b=open(p,'rb').read()
    if b[:5]==b'solid' and b'facet' in b[:400]:
        v=[list(map(float,l.split()[1:4])) for l in b.decode(errors='ignore').splitlines() if l.strip().startswith('vertex')]
        return np.array(v,np.float32).reshape(-1,3)
    n=int(np.frombuffer(b[80:84],np.uint32)[0]);d=np.frombuffer(b[84:84+n*50],dtype=np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]))
    return d['v'].reshape(-1,3).astype(np.float32)
def weld(tri):
    q=np.round(tri*1000).astype(np.int64);u,inv=np.unique(q,axis=0,return_inverse=True)
    return u.astype(np.float32)/1000,inv.reshape(-1,3).astype(np.int32)
parts={p.split('/')[-1][:-4]:load_stl(p) for p in glob.glob(__file__.rsplit('/',1)[0]+'/bp3d/*.stl')}
allv=np.concatenate(list(parts.values()))
mand=parts['FMA52748']
lo,hi=allv.min(0),allv.max(0);print('extent mm',hi-lo,'mandible centroid',mand.mean(0),'all centroid',allv.mean(0))
import trimesh
s_=0.00092
def to_world(V):
    return np.stack([V[:,0],V[:,2],-V[:,1]],1)*s_
vs,fs_,off=[],[],0
for k,tri in parts.items():
    V,F=weld(tri)  # (x,y,z)->(x,z,-y) is a proper rotation: winding stays
    keep=max(400,int(len(F)*0.2))
    if len(F)>keep:
        V,F=fs.simplify(V.astype(np.float32),F,target_reduction=1-keep/len(F))
    vs.append(to_world(V));fs_.append(F+off);off+=len(V)
P=np.concatenate(vs);F=np.concatenate(fs_)
P[:,0]-=(P[:,0].max()+P[:,0].min())/2; P[:,1]+=1.742-P[:,1].max(); P[:,2]+=0.092-P[:,2].max()
m=trimesh.Trimesh(P,F,process=False)
n=m.vertex_normals
# ambient occlusion: cosine-weighted hemisphere rays, 3 cm reach
rng=np.random.default_rng(3);R=40
u1,u2=rng.random(R),rng.random(R);r=np.sqrt(u1);th=2*np.pi*u2
loc=np.stack([r*np.cos(th),r*np.sin(th),np.sqrt(1-u1)],1)
ao=np.zeros(len(P))
inter=trimesh.ray.ray_pyembree.RayMeshIntersector(m)
for c in range(0,len(P),4000):
    N=n[c:c+4000];O=P[c:c+4000]+N*0.0004
    t=np.where(np.abs(N[:,0:1])<0.9,np.array([[1,0,0]]),np.array([[0,1,0]]))
    T=np.cross(N,t);T/=np.linalg.norm(T,axis=1,keepdims=True);B=np.cross(N,T)
    D=(loc[None,:,0:1]*T[:,None]+loc[None,:,1:2]*B[:,None]+loc[None,:,2:3]*N[:,None]).reshape(-1,3)
    Os=np.repeat(O,R,axis=0)
    idx_tri,idx_ray,locs=inter.intersects_id(Os,D,multiple_hits=False,return_locations=True)
    hit=np.zeros(len(Os),bool)
    if len(idx_ray):
        dist=np.linalg.norm(locs-Os[idx_ray],axis=1);hit[idx_ray[dist<0.03]]=True
    ao[c:c+4000]=1-hit.reshape(-1,R).mean(1)
base=np.array([236,228,212],float)
col=np.clip(base[None]*(0.28+0.72*ao[:,None]**1.4),0,255).astype(np.uint8)
np.savez(__file__.rsplit('/',1)[0]+'/skull_bp3d.npz',v=P.astype(np.float32),f=F.astype(np.uint32),c=col)
print('skull verts',len(P),'tris',len(F),'ao mean',ao.mean().round(3),'min',ao.min().round(3))
