# what the metal reflects, blurred for five levels of shine. first the test room, then orbit
import numpy as np,cv2,json
from PIL import Image
W,H=512,256;OW,OH=256,128
def grid(w,h):
    P,T=np.meshgrid((np.arange(w)+.5)/w*2*np.pi-np.pi,(np.arange(h)+.5)/h*np.pi);return np.stack([np.sin(T)*np.cos(P),np.sin(T)*np.sin(P),np.cos(T)],-1),T
D,T=grid(W,H)
pan=cv2.resize(np.load('out/pano.npy'),(W,H),interpolation=cv2.INTER_AREA)   # row 0 up, middle column looks along +y, x to the right
x=((np.arctan2(D[...,0],D[...,1])/(2*np.pi)+.5)*W).astype(int)%W;y=np.clip((T/np.pi*H).astype(int),0,H-1);room=pan[y,x]*1.9
print('room',room.mean(),room.max())
def blob(d,a,c):
    d=np.array(d,float);d/=np.linalg.norm(d);return np.clip((D@d-np.cos(np.radians(a)))/(1-np.cos(np.radians(a)))*3,0,1)[...,None]*np.array(c)
rg=np.random.default_rng(3);dn=np.clip(-D[...,2]-.12,0,1)[...,None]                 # planet below, sun up on the left, foil behind
cl=cv2.GaussianBlur(rg.random((H,W)).astype(np.float32),(0,0),9);cl=(cl-cl.min())/(cl.max()-cl.min())
space=np.zeros((H,W,3))+.004+np.minimum(dn*5,1)*(np.array([.16,.30,.52])+cl[...,None]**2*np.array([.55,.55,.55]))+blob((-.75,-.75,.55),9,(60,58,54))+blob((.9,-.5,.1),16,(.7,.75,.85))
space+=np.clip(D[...,1]-.25,0,1)[...,None]*np.array([.34,.22,.08])*(.4+cl[...,None])
def atlas(E):
    E=np.minimum(E,14).astype(np.float32);d3=cv2.resize(E,(128,64),interpolation=cv2.INTER_AREA);S,TT=grid(128,64);S=S.reshape(-1,3);sw=np.sin(TT).ravel();lv=[cv2.resize(E,(OW,OH),interpolation=cv2.INTER_AREA)]
    C=np.clip(S@S.T,-1,1);ch2=(1+C)/2
    for ro in(.28,.42,.58,.8):
        a=ro*ro;w=(a*a/((ch2*(a*a-1)+1)**2))*np.maximum(C,0)*sw;w/=w.sum(1,keepdims=True);b=(w@d3.reshape(-1,3)).reshape(64,128,3);lv.append(cv2.resize(np.concatenate([b[:,-4:],b,b[:,:4]],1).astype(np.float32),(272,128),interpolation=cv2.INTER_CUBIC)[:,8:264])
    w=np.maximum(C,0)*sw;w/=w.sum(1,keepdims=True);b=(w@d3.reshape(-1,3)).reshape(64,128,3);lv.append(cv2.resize(b.astype(np.float32),(256,128)))
    return np.concatenate(lv,0)
for n,E in(('env',room),('orbit',space)):
    a=atlas(E);Image.fromarray(np.clip(np.sqrt(np.maximum(a,0)/14)*255+.5,0,255).astype(np.uint8)).save(f'web/{n}.webp',quality=94,method=6);print(n,a.shape,[a[i*128:(i+1)*128].mean().round(3) for i in range(6)])
