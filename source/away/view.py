# crop the render to what's in it and work out where each metre of floor lands
import json,numpy as np,sys,os
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA');a=np.asarray(im);W,H=im.size;m=a[...,3]>26;ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0]
x0,x1,y0,y1=max(0,xs[0]-14),min(W,xs[-1]+15),max(0,ys[0]-14),min(H,ys[-1]+22);c=im.crop((x0,y0,x1,y1));w,h=c.size
# the shadow on the table comes out hard and black, so keep its shape but make it soft and light, and let it fade before the picture ends
import cv2
A=np.asarray(c).astype(np.float32).copy();al=A[...,3]/255;sh=(A[...,:3].max(-1)<26)&(al<.985);S=np.where(sh,al,0).astype(np.float32);S=np.clip(S-.10,0,1)
wt=cv2.GaussianBlur(sh.astype(np.float32),(0,0),14);S=cv2.GaussianBlur(S,(0,0),14)/np.maximum(wt,.05);S=np.clip(S,0,1)*.36
ex=np.minimum(np.arange(w),np.arange(w)[::-1])/110;ey=np.minimum(np.arange(h),np.arange(h)[::-1])/110;f=np.clip(np.minimum(ex[None],ey[:,None]),0,1);f=f*f*(3-2*f)
A[...,3]=np.where(sh,S*f*255,A[...,3]);A[sh,:3]=(0,45,58);c=Image.fromarray(A.round().astype('uint8'))
tw=min(w,2000);c=c.resize((tw,round(h*tw/w)),Image.LANCZOS);c.save('out/ward.webp',quality=86,alpha_quality=80,method=6);P=json.load(open('out/map.json'));f=lambda p:np.array([(p[0]*W-x0)/w,((1-p[1])*H-y0)/h]);o=f(P['o']);v={'ar':round(w/h,5),'w':c.size[0],'h':c.size[1],'o':[round(float(q),6) for q in o]}
for k in 'xyz':v[k]=[round(float(q),6) for q in f(P[k])-o]
json.dump(v,open('out/view.json','w'));print(v,os.path.getsize('out/ward.webp')//1024,'KB')
