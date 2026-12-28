import pickle,numpy as np,subprocess,json,hashlib,os,glob,cv2,sys
from PIL import Image
O=pickle.load(open('out/baked.pkl','rb'));os.makedirs('web',exist_ok=True)
for f in glob.glob('web/*.bin'):os.remove(f)
def oct_(n):
    n=n/(np.abs(n).sum(1,keepdims=True)+1e-9);a=n[:,:2].copy();neg=n[:,2]<0;b=(1-np.abs(a[:,::-1]))*np.where(a>=0,1,-1);a[neg]=b[neg];return np.round(np.clip(a,-1,1)*32767).astype('<i2')
T={'full':(26000,.12),'cut':(60000,.05),'front':(30000,.05),'rack':(9000,.05),'plug':(700,.03),'spring':(1100,.03)}
def pack(k,tgt,err):
    v,n,m,a,f=O[k];q=np.concatenate([n,(a*1.0)[:,None],(m/4.)[:,None]],1)
    v.astype('<f4').tofile('out/s.v');q.astype('<f4').tofile('out/s.n');f.astype('<u4').tofile('out/s.f');r=subprocess.run(['node','simp.mjs','out/s',str(tgt),str(err)],capture_output=True,text=True);print(k,r.stdout.strip(),r.stderr[-300:])
    f=np.fromfile('out/s.o','<u4').reshape(-1,3);u,inv=np.unique(f,return_inverse=True);v,n,m,a=v[u],n[u],m[u],a[u];f=inv.reshape(-1,3)
    A=np.zeros(len(v),dtype=[('p','<i2',3),('e','u1'),('m','u1'),('n','<i2',2)]);A['p']=np.round(v*100).clip(-32767,32767).astype('<i2');A['e']=np.clip(np.sqrt(a)*255+.5,0,255);A['m']=m;A['n']=oct_(n)
    A.tofile('out/v.raw');f.astype('<u4').tofile('out/i.raw');r=subprocess.run(['node','../pan/enc.mjs',str(len(v)),'12',str(f.size)],capture_output=True,text=True)
    if r.returncode:sys.exit(r.stderr)
    h=json.loads(r.stdout);return h,open('out/enc.bin','rb').read()
info={};
for g,ks in(('a',('full','rack')),('b',('cut','front','plug','spring'))):
    d=b'';
    for k in ks:
        h,b=pack(k,*T[k]);b+=b'\0'*((4-len(b)%4)%4);info[k]={**h,'o':len(d),'g':g};d+=b
    nm=f"{g}.{hashlib.md5(d).hexdigest()[:8]}.bin";open('web/'+nm,'wb').write(d);info['f'+g]=nm;print(nm,len(d)//1024,'KB')
json.dump(info,open('src/info.json','w'))
