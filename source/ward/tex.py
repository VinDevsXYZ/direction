# surfaces that repeat: speckled vinyl, ceiling tiles, painted wall, oak, and three framed prints
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
import os
R=np.random.default_rng(3);O='/home/claude/build/ward/t/';os.makedirs(O,exist_ok=True)
def fbm(n,oct=5,f0=4,g=.55,ax=(1,1)):
    o=np.zeros((n,n));a=1
    for k in range(oct):
        fy,fx=max(1,int(f0*2**k*ax[0])),max(1,int(f0*2**k*ax[1]));G=R.random((fy,fx));y=np.arange(n)/n*fy;x=np.arange(n)/n*fx;i,j=y.astype(int),x.astype(int);u,v=y-i,x-j;u=u*u*(3-2*u);v=v*v*(3-2*v);u=u[:,None];v=v[None]
        o+=a*((G[i%fy][:,j%fx]*(1-v)+G[i%fy][:,(j+1)%fx]*v)*(1-u)+(G[(i+1)%fy][:,j%fx]*(1-v)+G[(i+1)%fy][:,(j+1)%fx]*v)*u);a*=g
    o-=o.min();return o/o.max()
def sv(a,n,q=88):Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(O+n,quality=q)
n=1024
# vinyl: 1.35 m square, flecks in three greys
b=np.ones((n,n,3))*[.70,.72,.71]
def flecks(k,smin,smax,c,al):
    im=Image.new('L',(n*2,n*2));d=ImageDraw.Draw(im)
    for _ in range(k):
        x,y=R.random(2)*n*2;r=R.uniform(smin,smax)*2;p=[(x+r*np.cos(t)*R.uniform(.5,1.2),y+r*np.sin(t)*R.uniform(.5,1.2)) for t in np.linspace(0,6.283,7)[:-1]]
        for ox in(-n*2,0,n*2):
            for oy in(-n*2,0,n*2):
                if -40<x+ox<n*2+40 and -40<y+oy<n*2+40:d.polygon([(a+ox,c_+oy) for a,c_ in p],fill=255)
    m=np.asarray(im.resize((n,n),Image.LANCZOS))/255.*al;return m[...,None],np.array(c)
for k,a,z,c,al in((2600,1.5,4.5,(.56,.60,.60),.75),(1700,1.2,3.6,(.86,.87,.85),.8),(520,1,3,(.30,.36,.40),.75),(300,1,2.6,(.62,.52,.38),.6)):
    m,c=flecks(k,a,z,c,al);b=b*(1-m)+c*m
b*=(.965+.07*fbm(n,4,3))[...,None];sv(b,'floor.webp')
# scuffs: where trolley wheels dull the shine
g=fbm(n,5,3,.6);im=Image.new('L',(n,n));d=ImageDraw.Draw(im)
for _ in range(70):
    x,y=R.random(2)*n;l=R.uniform(30,260);a=np.pi/2+R.normal(0,.12);d.line([(x,y),(x+l*np.cos(a),y+l*np.sin(a))],fill=int(R.uniform(60,190)),width=int(R.integers(1,4)))
w=np.asarray(im.filter(ImageFilter.GaussianBlur(1)))/255.;sv(np.clip(.25+.55*g+.45*w,0,1),'scuff.webp',80)
# ceiling: one 600 mm mineral fibre tile with its grid
n=512;b=np.ones((n,n))*.93;im=Image.new('L',(n*2,n*2));d=ImageDraw.Draw(im)
for _ in range(900):
    x,y=R.random(2)*n*2;a=R.random()*3.14;l=R.uniform(4,26);d.line([(x,y),(x+l*np.cos(a),y+l*np.sin(a)*.6)],fill=int(R.uniform(90,230)),width=int(R.integers(2,6)))
for _ in range(2600):
    x,y=R.random(2)*n*2;r=R.uniform(1,3);d.ellipse((x-r,y-r,x+r,y+r),fill=int(R.uniform(80,200)))
b-=.22*np.asarray(im.resize((n,n),Image.LANCZOS))/255.;b*=.98+.04*fbm(n,3,4)
e=np.minimum.reduce([np.arange(n)[:,None]*np.ones((1,n)),np.arange(n)[None]*np.ones((n,1)),n-1-np.arange(n)[:,None]*np.ones((1,n)),n-1-np.arange(n)[None]*np.ones((n,1))])
b=np.where(e<9,.965,b);b=np.where((e>=9)&(e<14),.55+.07*(e-9),b);sv(np.stack([b,b,b*.985],-1),'ceil.webp',84)
# paint: roller texture, and marks at trolley height are added in the page
n=512;g=fbm(n,3,70,.7);l=fbm(n,4,2);sv(.955+.05*(g-.5)+.03*(l-.5),'paint.webp',86)
# oak, 1 m long grain
n=512;x=fbm(n,5,2,.55,(9,.6));r=np.sin((x*7+fbm(n,4,2,.5,(3,.5))*3)*6.283)*.5+.5;p=fbm(n,2,90,.6,(2.2,.05));c=np.array([.72,.50,.30])*(1-.28*r[...,None])*(1-.22*(p[...,None]>.62));sv(c*(.93+.12*x[...,None]),'oak.webp',88)
