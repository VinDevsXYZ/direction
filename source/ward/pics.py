# seven quiet landscapes in soft paint, the kind a hospital hangs
import numpy as np,cv2
from PIL import Image
import sys;sys.argv=['x']
exec(open('tex.py').read().split("n=1024")[0])
R=np.random.default_rng(12);W,H=680,460;out=[]
PAL=[((214,226,224),(150,176,172),(92,128,124),(216,178,112)),((240,226,204),(212,164,120),(140,92,78),(70,88,104)),((222,228,236),(160,180,204),(96,120,156),(236,206,150)),((232,232,222),(174,190,160),(104,134,104),(222,140,104)),((226,232,238),(182,196,208),(120,140,158),(200,96,70)),((236,230,218),(196,184,160),(120,126,116),(84,120,140)),((238,234,214),(188,204,150),(112,150,92),(236,170,70))]
for k,p in enumerate(PAL):
    p=[np.array(c)/255. for c in p];n=1024;g=fbm(n,6,3,.6)[:H,:W];im=p[0]*(1-.0)+(g[...,None]-.5)*.10;yy=np.arange(H)[:,None];x=np.arange(W)
    sx,sy,sr=R.uniform(.2,.8)*W,R.uniform(.18,.34)*H,R.uniform(26,46);d=np.hypot(x[None]-sx,yy-sy);a=np.clip((sr-d)/2.5+.5,0,1)[...,None]*.9;im=im*(1-a)+p[3]*a
    for j in range(5):
        h=H*(.42+.115*j)+np.interp(x,np.linspace(0,W,9),R.normal(0,26-3*j,9));h=cv2.GaussianBlur(h[None].astype('f'),(0,0),26)[0]+fbm(n,5,6,.6)[j*50,:W]*12
        c=p[1]*(1-j/4)+p[2]*(j/4);q=fbm(n,6,4,.62,(1,.35))[:H,:W];a=np.clip((yy-h[None])/1.6,0,1)[...,None];wash=.80+.34*q[...,None]-.18*np.exp(-np.clip(yy-h[None],0,None)/9)[...,None];im=im*(1-a*.94)+np.clip(c*wash,0,1)*a*.94
    im+=(R.random((H,W,1))-.5)*.035;out.append(np.clip(im,0,1))
Image.fromarray((np.concatenate(out,1)*255).astype('uint8')).save('/home/claude/direction/ward/a/pics.webp',quality=82)
Image.fromarray((np.concatenate(out[:4],1)*255).astype('uint8')).save('pics.png')
