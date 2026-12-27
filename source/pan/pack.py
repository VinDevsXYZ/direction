import pickle,numpy as np,json,subprocess,cv2,hashlib,glob,os,sys
from PIL import Image
M={'body':0,'alu':1,'steel':2,'ring':3,'plug':4}
s0=pickle.load(open('out/sphere.bake','rb'));c=pickle.load(open('out/sh.pkl','rb'))
def oct_(n):
    n=n/(np.abs(n).sum(1,keepdims=True)+1e-9);a=n[:,:2].copy();neg=n[:,2]<0;b=(1-np.abs(a[:,::-1]))*np.where(a>=0,1,-1);a[neg]=b[neg];return np.round(np.clip(a,-1,1)*32767).astype('<i2')
info={'sh':[round(float(x),4) for x in c]};os.makedirs('web',exist_ok=True)
for f in glob.glob('web/*'):os.remove(f)
for K in [k for k in ('plastic','alu','steel') if os.path.exists(f'out/{k}.bake')]:
    P=pickle.load(open(f'out/{K}.pkl','rb'));B=pickle.load(open(f'out/{K}.bake','rb'));V=[];I=[];o=0
    for n,(v,f,g) in P.items():
        a=np.zeros(len(v),dtype=[('p','<i2',3),('e','u1'),('m','u1'),('n','<i2',2)]);a['p']=np.round(v*100).astype('<i2');a['e']=np.clip(np.sqrt(np.maximum(B[n].mean(1),0)/2.2)*255+.5,0,255);a['m']=M[n];a['n']=oct_(g);V.append(a);I.append(f+o);o+=len(v)
    V=np.concatenate(V);I=np.concatenate(I).astype('<u4');V.tofile('out/v.raw');I.tofile('out/i.raw');r=subprocess.run(['node','enc.mjs',str(len(V)),str(V.itemsize),str(I.size)],capture_output=True,text=True);
    if r.returncode:sys.exit(r.stderr)
    h=json.loads(r.stdout);d=open('out/enc.bin','rb').read();nm=f"{K}.{hashlib.md5(d).hexdigest()[:8]}.bin";open('web/'+nm,'wb').write(d);info[K]={**h,'f':nm};print(K,len(V),I.size//3,len(d)//1024,'KB')
    pl=np.clip(B['plate'].mean(-1)/np.maximum(s0['plate0'].mean(-1),1e-3),0,1.2);GR=np.load(f'out/{K}_g.npy') if os.path.exists(f'out/{K}_g.npy') else B['ground'];gr=np.clip(GR.mean(-1)/np.maximum(s0['ground0'].mean(-1),1e-3),0,1.2)
    pl=cv2.GaussianBlur(pl.astype(np.float32),(0,0),.7);gr=cv2.GaussianBlur(gr.astype(np.float32),(0,0),1.0);gr/=np.median(gr[:12]);gr=np.minimum(gr,1)
    A=np.ones((384,640),np.float32);A[:,:384]=gr;A[:190,384:384+250]=pl;A[190:,384:634]=pl[-1:];Image.fromarray((np.clip(A/1.2,0,1)*255+.5).astype('uint8')).save(f'web/{K}.webp',quality=88);print('  shade',os.path.getsize(f'web/{K}.webp'))
Image.open('out/env.png').save('web/env.webp',quality=94);json.dump(info,open('out/info.json','w'))
