import numpy as np,trimesh,pickle
from geo import mc,clean
from scipy import ndimage as nd
def grid(lo,hi,h):return [np.arange(lo[k],hi[k]+h,h) for k in range(3)]
# ---- inside the three treated teeth
def field(m,h,pad=1.4):
    lo,hi=m.bounds[0]-pad,m.bounds[1]+pad;x,y,z=grid(lo,hi,h);X,Z=np.meshgrid(x,z,indexing='ij')
    o=np.stack([X.ravel(),np.full(X.size,lo[1]-5),Z.ravel()],1)+[1e-4,0,1.3e-4];loc,ir,_=m.ray.intersects_location(o,np.tile([0,1.,0],(X.size,1)),multiple_hits=True)
    V=np.zeros((X.size,len(y)),np.int16);k=np.clip(np.ceil((loc[:,1]-lo[1])/h).astype(int),0,len(y)-1);np.add.at(V,(ir,k),1);V=(np.cumsum(V,1)%2==1).reshape(len(x),len(z),len(y)).transpose(0,2,1)
    V=nd.binary_opening(V,iterations=1)|nd.binary_erosion(V);d=nd.distance_transform_edt(~V)-nd.distance_transform_edt(V);return x,y,z,nd.gaussian_filter(d.astype(np.float32)*h,.9)-.5*h*0
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def noise(shape,s,seed):r=np.random.default_rng(seed).normal(size=shape).astype(np.float32);r=nd.gaussian_filter(r,s);return r/r.std()
def smax(a,b,k):return np.logaddexp(a/k,b/k)*k
def samp(vol,x,y,z,v,h,order=1):return nd.map_coordinates(vol,((v-[x[0],y[0],z[0]])/h).T,order=order,mode='nearest')
