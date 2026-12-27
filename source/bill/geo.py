import numpy as np,trimesh,pickle,sys
from load import *
from scipy import ndimage as nd
from skimage.measure import marching_cubes
import fast_simplification as fs
# units: millimetres. x to the patient's left, y up, z to the front
O=np.array([-.0005,1.5335,.0520]);T={}
NAMES={}
for p in A:
    if 'tooth' in p['name']:
        P,F=get(p['id']);P=(P-O)*1000;m=trimesh.Trimesh(P,F,process=True);m.merge_vertices(digits_vertex=4);v,f=trimesh.remesh.subdivide_loop(m.vertices,m.faces,1);T[p['id']]=trimesh.Trimesh(v,f,process=False);NAMES[p['id']]=p['name']
kind=['central','lateral','canine','first secondary premolar','second secondary premolar','first secondary molar','second secondary molar']
def uni(n): # number a US dentist would write on the bill
    k=next(i for i,q in enumerate(kind) if q in n);up='upper' in n;L=n.startswith('Left');return (9+k if L else 8-k) if up else (24-k if L else 25+k)
NUM={i:uni(n) for i,n in NAMES.items()}
def clean(m):m=trimesh.Trimesh(m.vertices,m.faces,process=True);m.merge_vertices();return m
def mc(vol,org,h,keep,sm=0,level=0.):
    if sm:vol=nd.gaussian_filter(vol,sm)
    v,f,_,_=marching_cubes(vol,level,spacing=(h,)*3);v=v+org;f=f[:,::-1]
    m=trimesh.Trimesh(v,f,process=True)
    if m.volume<0:m.invert()
    if len(m.faces)>keep:v,f=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_reduction=1-keep/len(m.faces),agg=3);m=trimesh.Trimesh(v,f,process=True)
    return m
# ---- gums on a flat stone base, the way a teaching model is made
def gum(id,upper,h=.4):
    P,F=get(id);m=trimesh.Trimesh((P-O)*1000,F,process=True);s=-1 if upper else 1
    x=np.arange(-41,41,h);z=np.arange(-28,34,h);X,Z=np.meshgrid(x,z,indexing='ij')
    # highest gum point above each spot, seen from the biting side
    o=np.stack([X.ravel(),np.full(X.size,60*s),Z.ravel()],1);d=np.tile([0,-1.*s,0],(X.size,1));R=trimesh.ray.ray_pyembree.RayMeshIntersector(m) if hasattr(trimesh.ray,'ray_pyembree') else m.ray
    loc,ir,_=m.ray.intersects_location(o,d,multiple_hits=False);H=np.full(X.size,np.nan);H[ir]=loc[:,1]*s;H=H.reshape(X.shape);return x,z,H,m
G={}
if __name__=="__main__":
    for id,up in(("FJ1252",True),("FJ1253",False)):
        x,z,H,m=gum(id,up);G[id]=(x,z,H)
    pickle.dump((T,NUM,NAMES,G),open("geo1.pkl","wb"))
