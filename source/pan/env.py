# the studio as the pan sees it, blurred for five levels of shine, in one small picture
import numpy as np,pickle,cv2
W,H=512,256
u=(np.arange(W)+.5)/W*2*np.pi-np.pi;v=(np.arange(H)+.5)/H*np.pi
P,T=np.meshgrid(u,v);D=np.stack([np.sin(T)*np.cos(P),np.sin(T)*np.sin(P),np.cos(T)],-1)   # z up
dw=np.sin(T)*(np.pi/H)*(2*np.pi/W)
pan=np.load('out/pano.npy')[::-1]  # row 0 = up
pan=cv2.resize(pan,(W,H),interpolation=cv2.INTER_AREA)
# blender pano looks along +y at the middle, x to the right
def samp(d):
    a=np.arctan2(d[...,0],d[...,1]);x=((a/(2*np.pi)+.5)*W).astype(int)%W;y=np.clip((np.arccos(d[...,2])/np.pi*H).astype(int),0,H-1);return pan[y,x]
base=samp(D);O=np.array([0,0,.17])
dn=D[...,2]<-.02
# below: the steel plate of the scale is brighter than the dark box in the bake
hit=O+D*((.076-O[2])/np.minimum(D[...,2],-1e-3))[...,None];on=dn&(np.abs(hit[...,0])<.25)&(np.abs(hit[...,1])<.19);base[on]=np.array([.50,.51,.52])
def rect(loc,tgt,sx,sy,col,soft=.05):
    loc=np.array(loc,float);n=loc-np.array(tgt,float);n/=np.linalg.norm(n);up=np.array([0,1,0]) if abs(n[1])<.9 else np.array([0,0,1.])
    # same frame as to_track_quat('Z','Y')
    y=up-n*(up@n);y/=np.linalg.norm(y);x=np.cross(y,n)
    den=D@n;t=((loc-O)@n)/np.where(den>1e-4,den,1e9);h=O+D*t[...,None]-loc;a,b=np.abs(h@x)/(sx/2),np.abs(h@y)/(sy/2);m=np.maximum(a,b)
    return ((den>1e-4)&(t>0))[...,None]*np.clip((1+soft-m)/soft/2,0,1)[...,None]*np.array(col)
L=[rect((-1.0,.55,1.25),(0,0,.05),1.3,.9,(1,.985,.96)),rect((1.25,-.35,.75),(0,0,.08),.35,1.2,(.92,.96,1)),rect((0,-1.5,1.3),(0,0,.05),1.4,.5,(1,1,1))]
s=pickle.load(open('out/sphere.bake','rb'));n=s['n'];e=s['e'].mean(1)
def irr(E):
    c=np.maximum(n@D.reshape(-1,3).T,0);return c@(E.mean(-1)*dw).ravel()/np.pi
A=np.stack([irr(base)]+[irr(l) for l in L],1);from scipy.optimize import nnls
k,_=nnls(A,e);print('scales',k.round(2),'fit err',np.abs(A@k-e).max().round(3),'e max',e.max().round(2))
E=base*k[0]+sum(l*q for l,q in zip(L,k[1:]));E=np.where(E>14,14,E)
np.save('out/E.npy',E.astype(np.float32))
# order-3 light by direction, for telling shade from open air
def sh(n):
    x,y,z=n.T;return np.stack([np.ones_like(x),x,y,z,x*y,y*z,z*x,x*x-y*y,3*z*z-1],1)
c,*_=np.linalg.lstsq(sh(n),e,rcond=None);print('sh err',np.abs(sh(n)@c-e).max().round(3));pickle.dump(c,open('out/sh.pkl','wb'))
OW,OH=256,128;lv=[];d2=cv2.resize(E.astype(np.float32),(OW,OH),interpolation=cv2.INTER_AREA)
d3=cv2.resize(E.astype(np.float32),(128,64),interpolation=cv2.INTER_AREA);q=(np.arange(128)+.5)/128*2*np.pi-np.pi;r=(np.arange(64)+.5)/64*np.pi;PP,TT=np.meshgrid(q,r);S=np.stack([np.sin(TT)*np.cos(PP),np.sin(TT)*np.sin(PP),np.cos(TT)],-1).reshape(-1,3);sw=np.sin(TT).ravel()
for ro in(0,.28,.42,.58,.8):
    if ro==0:lv.append(d2);continue
    a=ro*ro;C=np.clip(S@S.T,-1,1);ch=np.sqrt((1+C)/2);w=(a*a/((ch*ch*(a*a-1)+1)**2))*np.maximum(C,0)*sw;w/=w.sum(1,keepdims=True)
    b=(w@d3.reshape(-1,3)).reshape(64,128,3);lv.append(cv2.resize(np.concatenate([b[:,-4:],b,b[:,:4]],1).astype(np.float32),(136*2,128),interpolation=cv2.INTER_CUBIC)[:,8:8+256])
at=np.concatenate(lv,0);print('atlas',at.shape,at.max())
cv2.imwrite('out/env.png',np.clip(np.sqrt(np.maximum(at,0)/14)*255+.5,0,255).astype(np.uint8)[:,:,::-1])
