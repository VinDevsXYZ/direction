import numpy as np,json
from scipy import ndimage as nd
from PIL import Image
H=np.load('/tmp/H.npy');K=np.load('/tmp/K.npy');im=np.load('/tmp/im.npy');w=np.load('/tmp/wat.npy');O='../../ridge/a/'
Image.fromarray(im).save(O+'ground.webp',quality=82,method=6)
h=H.reshape(512,4,512,4).mean((1,3));wl=nd.binary_dilation(w.reshape(512,4,512,4).any((1,3)),iterations=3);cl=nd.gaussian_filter(nd.grey_closing(h,size=(11,11)),1.6);wm=nd.gaussian_filter(wl.astype(float),1.2);h=h*(1-wm)+cl*wm;m=float(h.max());q=np.clip(h/m*65535,0,65535).astype(np.uint16)
cov=(nd.gaussian_filter(w.astype(float),1.4).reshape(512,4,512,4).mean((1,3))*255).astype(np.uint8);Image.fromarray(np.stack([(q>>8).astype(np.uint8),(q&255).astype(np.uint8),cov],-1)).save(O+'height.webp',lossless=True,method=6)
up=nd.zoom(q/65535*m,4,order=1,mode='nearest',grid_mode=True);k=np.clip(H+K-up,0,31.8)*8;k=np.where(K>0,k,0);far=~nd.binary_dilation(w,iterations=3);k=np.where(far|(np.abs(np.arange(2048)[:,None]/2048-.56)*2600<4.3),k,0);k=np.where(w,0,k)
Image.fromarray(k.astype(np.uint8)).convert('RGB').save(O+'over.webp',quality=80,method=6)
meta=json.load(open('/tmp/meta.json'));meta['hmax']=m
f=lambda p:round(float(H[int(p[1]*2048),int(p[0]*2048)]),1)
for n in('bridge','lake','hut','church'):meta[n].append(f(meta[n]))
json.dump(meta,open('meta.json','w'));print(meta)
