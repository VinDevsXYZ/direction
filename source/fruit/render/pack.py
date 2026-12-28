import numpy as np,json,cv2,os
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
O='out/';R=lambda n:np.array(Image.open(O+n+'.png').convert('RGBA')).astype(np.float32);rows=[]
def feather(a,p=.06,k=.85):                                      # a shadow never ends in a straight line
    h,w=a.shape[:2];y=np.minimum(np.arange(h),np.arange(h)[::-1])/(h*p);x=np.minimum(np.arange(w),np.arange(w)[::-1])/(w*p);m=np.clip(np.minimum(y[:,None],x[None]),0,1);m=m*m*(3-2*m);s=(a[...,:3].max(2)<14)&(a[...,3]<250);a[...,3]=np.where(s|(a[...,3]<200),a[...,3]*m*k,a[...,3]);return a
S=lambda a,n,q:(Image.fromarray(np.clip(a+.5,0,255).astype('uint8')).save('web/'+n,quality=q,method=6,exact=False),print(n,os.path.getsize('web/'+n)//1024,'KB'))
VS_=[v for v in(1,2) if os.path.exists(O+f'v{v}_id_r2.png')]
for v in VS_:
    S(feather(R(f'v{v}_empty')),f'e{v}.webp',86);S(feather(R(f'v{v}_full')),f'f{v}.webp',86);L=[[R(f'v{v}_a{a}_r{r}') for a in range(4)] for r in range(3)];H,W=L[0][0].shape[:2]
    bb=[(min(np.where(x[...,3].max(1)>2)[0].min() for x in l),max(np.where(x[...,3].max(1)>2)[0].max() for x in l)) for l in L];h=max(b-a for a,b in bb)+7;y0=[max(0,min(a-3,H-h)) for a,b in bb];rows.append([y/H for y in y0]+[h/H])
    S(np.concatenate([np.concatenate([x[y:y+h] for x in l],1) for l,y in zip(L,y0)],0),f'a{v}.webp',88)
    I=np.zeros((H,W,3),'uint8')
    for r in range(3):
        g=R(f'v{v}_id_r{r}');k=np.where(g[...,3]>200,np.round(g[...,0]/255*8),0);_,ix=edt(k==0,return_indices=True);d=edt(k==0);I[...,r]=np.where(d<16,k[ix[0],ix[1]],0)*30
    Image.fromarray(I).save(f'web/i{v}.png',optimize=True);print(f'i{v}',os.path.getsize(f'web/i{v}.png')//1024)
for t in('tall','wide'):
    if os.path.exists(O+f'table_{t}.png'):a=feather(R('table_'+t),.115,.42);S(a,t+'.webp',80);print(a.shape)
S(np.concatenate([R(f'heap{k}') for k in range(8)],1),'heap.webp',84)
W,H=620,459;VW,VH=.5,.37;c=np.sin(np.radians(56));up=lambda y,z:(.5-(y*c+(z-.03)*np.cos(np.radians(56)))/VH)   # table y,z to picture
json.dump(dict(w=VW,h=VH,rows=rows,cell=[.5-.218/VW,.436/VW,float(up(.158,.03)),float(up(-.158,.03)-up(.158,.03))]),open('src/meta.json','w'));print(rows)
