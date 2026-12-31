# bakes one valley: ground height, canopy height (trees, houses, bridge) and a lit colour map. world is 2600 m across
import numpy as np
from scipy import ndimage as nd
from PIL import Image
W=2600.;N=2048;G=512;rs=np.random.default_rng(12)
def vn(n,f,seed):# value noise, smooth
    r=np.random.default_rng(seed).random((int(f)+3,int(f)+3));c=np.linspace(0,f,n,endpoint=False);i=c.astype(int);t=c-i;t=t*t*t*(t*(t*6-15)+10)
    a=r[np.ix_(i,i)];b=r[np.ix_(i,i+1)];d=r[np.ix_(i+1,i)];e=r[np.ix_(i+1,i+1)];tx=t[None,:];ty=t[:,None];return (a*(1-tx)+b*tx)*(1-ty)+(d*(1-tx)+e*tx)*ty
def vr(X,Z,f,seed,ang):# same noise on a turned grid, so nothing lines up with the map edges
    c,s=np.cos(ang),np.sin(ang);u=(X*c+Z*s)*f+f*1.6+4;v=(-X*s+Z*c)*f+f*1.6+4;n=int(f*3.4+12);r=np.random.default_rng(seed).random((n,n));i=u.astype(int);j=v.astype(int);tx=u-i;ty=v-j;tx=tx*tx*tx*(tx*(tx*6-15)+10);ty=ty*ty*ty*(ty*(ty*6-15)+10)
    return (r[j,i]*(1-tx)+r[j,i+1]*tx)*(1-ty)+(r[j+1,i]*(1-tx)+r[j+1,i+1]*tx)*ty
def fbm(n,f,o,seed,g=.5):
    s=0;a=1;m=0
    for k in range(o):s=s+a*vn(n,f*2**k,seed+k);m+=a;a*=g
    return s/m
g=np.linspace(0,1,G,endpoint=False);X,Z=np.meshgrid(g,g)
warp=sum((vr(X,Z,3*2**k,5+k,.4+k)-.5)*.5**k for k in range(4))*.13;warp2=sum((vr(X,Z,3*2**k,15+k,.9+k)-.5)*.5**k for k in range(4))*.13
axis=lambda z:.50+.085*np.sin(z*5.1+.6)+.03*np.sin(z*12.3)
d=np.abs(X+warp*.5-axis(Z));floor=.052+.02*np.sin(Z*7)
side=np.clip((d-floor)/(.5-floor),0,1.15)
rid=0;a=1;f=3.2;w=1
for k in range(6):
    r=1-np.abs(2*vr(X+warp*.4,Z+warp2*.4,f,40+k,.5+k*.7)-1);r=r*r*w;w=np.clip(r*1.9,0,1);rid=rid+a*r;a*=.5;f*=2
h=side**1.15*430+side*rid*250+(fbm(G,14,4,70)-.5)*14*np.clip(side*8,0,1)+Z*-26+30
# water does the sculpting
cell=W/G
def erode(h,drops=260000,batch=6500,steps=46):
    h=h.copy()
    for b in range(drops//batch):
        p=rs.random((batch,2))*(G-3)+1;v=np.zeros((batch,2));sed=np.zeros(batch);wat=np.ones(batch);sp=np.ones(batch)
        for s in range(steps):
            i=p.astype(int);t=p-i;y,x=i[:,0],i[:,1];ty,tx=t[:,0],t[:,1];h00=h[y,x];h01=h[y,x+1];h10=h[y+1,x];h11=h[y+1,x+1]
            gx=(h01-h00)*(1-ty)+(h11-h10)*ty;gy=(h10-h00)*(1-tx)+(h11-h01)*tx;H=(h00*(1-tx)+h01*tx)*(1-ty)+(h10*(1-tx)+h11*tx)*ty
            v=v*.12-np.stack([gy,gx],1)*.88;L=np.linalg.norm(v,axis=1)+1e-6;v/=L[:,None];q=np.clip(p+v,1,G-3);i2=q.astype(int);t2=q-i2
            H2=(h[i2[:,0],i2[:,1]]*(1-t2[:,1])+h[i2[:,0],i2[:,1]+1]*t2[:,1])*(1-t2[:,0])+(h[i2[:,0]+1,i2[:,1]]*(1-t2[:,1])+h[i2[:,0]+1,i2[:,1]+1]*t2[:,1])*t2[:,0]
            dh=H2-H;cap=np.maximum(-dh/cell,.012)*sp*wat*9.
            up=dh>0;dep=np.where(up,np.minimum(dh,sed),np.where(sed>cap,(sed-cap)*.28,0));ero=np.where(~up&(sed<=cap),np.minimum((cap-sed)*.24,-dh),0);am=np.clip(dep-ero,-2.2,2.2)
            for oy,ox,wt in((0,0,(1-ty)*(1-tx)),(0,1,(1-ty)*tx),(1,0,ty*(1-tx)),(1,1,ty*tx)):np.add.at(h,(y+oy,x+ox),am*wt)
            sed=np.clip(sed-am,0,30);sp=np.sqrt(np.clip(sp*sp-dh*.35,.05,12));wat*=.982;p=q
    return h
h0=h;h=erode(h);h=np.clip(h,h0-70,h0+45);h=nd.gaussian_filter(h,.6)
# river bed on the valley floor, falling steadily
rx=axis(g)-warp[np.arange(G),np.clip((axis(g)*G).astype(int),0,G-1)]*.5;rx=nd.gaussian_filter1d(rx,5)
bed=np.array([h[k,max(0,int(rx[k]*G)-3):int(rx[k]*G)+4].min() for k in range(G)]);bed=np.minimum.accumulate(nd.gaussian_filter1d(bed,14));bed=nd.gaussian_filter1d(bed,6)-1.5
dr=np.abs(X-rx[:,None])*W;flat=np.clip(1-(dr-60)/90,0,1);flat=flat*flat*(3-2*flat)
fl=bed[:,None]+3.2+np.clip(dr-9,0,200)*.035;h=h*(1-flat)+np.minimum(h,fl+4*0+2)*flat*.25+fl*flat*.75
h=np.where(dr<9,bed[:,None]+(dr/9)**2*3.2,h)
# a small lake on a shelf
lx,lz=.735,.40;dl=np.hypot(X-lx,(Z-lz)*1.35)*W;lev=np.sort(h[dl<95])[int((dl<95).sum()*.25)];ed=np.clip((dl-62)/55,0,1);ed=ed*ed*(3-2*ed);h=(lev+np.clip(dl-62,-9,60)*.05)*(1-ed)+h*ed;h=np.where(dl<62,lev-4,h)
h-=h.min();print('range',h.min(),h.max())
up=lambda a:nd.zoom(a,N/G,order=3,mode='nearest',grid_mode=True)
H=up(h);H+=(fbm(N,120,3,90)-.5)*2.6;gN=(np.arange(N)+.5)/N;XN,ZN=np.meshgrid(gN,gN);DR=up(dr);DL=up(dl);tex=W/N
gy,gx=np.gradient(nd.gaussian_filter(H,1.2),tex);slope=np.hypot(gx,gy)
water=(DR<8.2)|(DL<58);H=np.where(DR<8.2,up(np.repeat(bed[:,None]-h.min()*0,G,1)) if 0 else H,H)
alt=H-H[DR<30].mean();nz=fbm(N,9,5,120);nf=fbm(N,60,4,140);nh=rs.random((N,N))
C=np.zeros((N,N,3));lin=lambda *c:(np.array(c)/255.)**2.2
def mix(m,c):
    global C;C=C*(1-m[...,None])+np.asarray(c)*m[...,None]
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
C[:]=lin(92,104,58);mix(sm(.35,.7,nz),lin(116,118,72));mix(sm(.45,.7,nf)*.6,lin(76,92,50))
mix(sm(150,330,alt+(nz-.5)*160),lin(132,126,84));rock=sm(.62,1.0,slope+(nf-.5)*.35);strata=(.5+.5*np.sin(H*.17+nz*26+nf*3))*(.3+.7*(fbm(N,22,3,160)>.52));mix(rock,lin(126,120,112));C*= (1-rock*.17*strata)[...,None];C*=(1-rock*.3*(nf<.45))[...,None]
snow=sm(395,470,alt+(nz-.5)*170-slope*70);mix(snow,lin(232,236,242))
# fields by the river
fm=(DR>16)&(DR<175)&(slope<.16)&(alt<60);fi=np.floor(ZN*17+np.sin(XN*9)*.3)+31*np.floor(XN*13);fr=(np.sin(fi*127.1)*43758.5453)%1
fc=np.stack([np.interp(fr,[0,.3,.6,1],[98,136,88,152])/255,np.interp(fr,[0,.3,.6,1],[116,134,104,142])/255,np.interp(fr,[0,.3,.6,1],[62,82,56,96])/255],-1)**2.2
fm=nd.gaussian_filter(fm.astype(float),1.2);C=C*(1-fm[...,None]*.8)+fc*fm[...,None]*.8;C*=(1-.07*fm*(np.sin((XN*np.cos(fr*3)+ZN*np.sin(fr*3))*N*.9)>0))[...,None]
K=np.zeros((N,N),np.float32)
# road beside the river and the bridge across it
rp=rx+(34+8*np.sin(g*19))/W;RP=np.interp(gN,g,rp);DD=np.abs(XN-RP[:,None])*W;mix((DD<3.4).astype(float),lin(150,148,142));mix(((DD>3.4)&(DD<4.4)).astype(float)*.6,lin(170,160,130))
bz=.56;bx=np.interp(bz,g,rx);bb=(np.abs(ZN-bz)*W<4.2)&(np.abs(XN-bx)*W<44);mix((np.abs(ZN-bz)*W<3)&(XN>bx-.13)&(XN<np.interp(bz,g,rp))&~bb,lin(150,148,142)) if 0 else None
road2=(np.abs(ZN-bz-.012*np.sin((XN-bx)*30)*(np.abs(XN-bx)*W>50))*W<3)&(XN>bx-.075)&(XN<np.interp(bz,g,rp)+.001);mix(road2.astype(float),lin(156,152,144))
deck=H[bb].max()+3.2;water=water|False
# houses
HS=[];tries=0
def house(cx,cz,w,l,ht,ang,roof):
    ca,sa=np.cos(ang),np.sin(ang);R=int((w+l)/tex)+3;ix,iz=int(cx*N),int(cz*N);sl=np.s_[iz-R:iz+R,ix-R:ix+R];x=(XN[sl]-cx)*W;z=(ZN[sl]-cz)*W;u=x*ca+z*sa;v=-x*sa+z*ca;ins=(np.abs(u)<w/2)&(np.abs(v)<l/2);base=H[sl][ins].min();top=base+ht+(w/2-np.abs(u))*.75-H[sl];K[sl]=np.where(ins,np.maximum(top,0),K[sl]);c=np.array(roof)*(np.where(u>0,1.0,.82))[...,None];C[sl]=np.where(ins[...,None],c,C[sl])
vx=np.interp(.60,g,rp)
for k in range(26):
    cz=.600+rs.normal()*.026;cx=np.interp(cz,g,rp)+(rs.choice([-1,1])*rs.uniform(15,30)+rs.integers(0,3)*26*1)/W
    if abs(cx-np.interp(cz,g,rx))*W<22 or any(np.hypot(cx-a,cz-b)*W<21 for a,b in HS) or abs(cz-bz)*W<14:continue
    HS.append((cx,cz));house(cx,cz,rs.uniform(9,12),rs.uniform(12,18),rs.uniform(5,8),rs.uniform(-.3,.3)+rs.choice([0,1.57]),[lin(158,72,52),lin(140,64,48),lin(96,84,78),lin(172,92,64)][rs.integers(4)])
chx,chz=np.interp(.632,g,rp)+44/W,.632;house(chx,chz,12,27,9,.1,lin(92,88,92));house(chx+.0002,chz-16/W,7,7,27,.1,lin(70,96,92))
hut=(.262,.70);house(hut[0],hut[1],9,13,4,.5,lin(150,120,90))
print('houses',len(HS),'bridge',bx,bz,'lake',lx,lz,'hut',hut,'church',chx,chz)
# forest
fmask=sm(.44,.56,fbm(N,8,5,200)+ (alt>20)*.06)*(slope<.95)*(slope>.10)*(alt<sm(0,1,nz)*90+300)*(alt>6)*(DL>78)*(DR>70);fmask=np.where((slope<.16)&(alt<50),fmask*.12,fmask)
near=nd.binary_dilation(K>0,iterations=9);fmask=np.where(near|(DD<11),0,fmask);hx,hz=int(hut[0]*N),int(hut[1]*N);yy,xx=np.ogrid[:N,:N];fmask=np.where((xx-hx)**2+(yy-hz)**2<34**2,0,fmask)
pts=[];cand=rs.random((210000,2));keep=rs.random(210000)<fmask[(cand[:,1]*N).astype(int),(cand[:,0]*N).astype(int)];cand=cand[keep];print('trees',len(cand))
R=4;oy,ox=np.mgrid[-R:R+1,-R:R+1]
for x,z in cand:
    px,pz=x*N,z*N;ix,iz=int(px),int(pz)
    if ix<R+1 or iz<R+1 or ix>N-R-2 or iz>N-R-2:continue
    a_=alt[iz,ix];ht=rs.uniform(12,23)*np.clip(1.25-a_/520,.45,1);rad=ht*.135/tex*1.15;dd=np.hypot(ox+ix+.5-px,oy+iz+.5-pz);cone=np.clip(1-dd/rad,0,1)*ht*.86+ht*.14*(dd<rad);sl=np.s_[iz-R:iz+R+1,ix-R:ix+R+1];m=cone>K[sl];K[sl]=np.where(m,cone,K[sl]);q=rs.random();col=lin(38+22*q,62+20*q,34+8*q) if rs.random()<.86 else lin(92,96,40);C[sl]=np.where((m&(dd<rad))[...,None],col*(.55+.75*np.clip(cone/ht,0,1))[...,None],C[sl])
K=np.where(water&~bb,0,K);K=np.where(bb,np.maximum(deck-H,0),K);C[bb]=lin(168,162,150)
# light: sun from the west, 34 degrees up
T=H+K;az=np.radians(222);el=np.radians(41);sx,sz=np.cos(az),np.sin(az);sh=np.zeros((N,N),np.float32);s=1.
while s<900:
    ds=s*tex;S=nd.shift(T,(-sz*s,-sx*s),order=1,mode='nearest') if s<60 else np.roll(T,(-int(round(sz*s)),-int(round(sx*s))),(0,1));sh=np.maximum(sh,np.clip((S-T-ds*np.tan(el))/(1.0+ds*.022)+.5,0,1));s=s+max(1,s*.045)
Ty,Tx=np.gradient(nd.gaussian_filter(T,.55),tex);nrm=np.stack([-Tx,np.ones_like(Tx),-Ty],-1);nrm/=np.linalg.norm(nrm,axis=-1,keepdims=True);L=np.array([sx*np.cos(el),np.sin(el),sz*np.cos(el)]);ndl=np.clip((nrm*L).sum(-1),0,1)
ao=1.
for r,k in((3,.05),(12,.028),(50,.010)):ao=ao*np.clip(1-np.clip(nd.gaussian_filter(T,r)-T,0,None)*k,.35,1)
sun=np.array([1.0,.93,.80])*3.1;sky=np.array([.42,.56,.80])*.62;bnc=np.array([.30,.27,.18])*.35
E=ndl[...,None]*(1-sh)[...,None]*sun+(ao*(.55+.45*nrm[...,1]))[...,None]*sky+(ao*(1-nrm[...,1]))[...,None]*bnc
out=C*E;dep=np.clip(np.where(DL<58,(58-DL)/40,(8.2-DR)/6),0,1);wc=lin(36,84,88)*(1-dep[...,None]*.55);out=np.where((water&~bb)[...,None],wc*(.35+.65*(1-sh))[...,None]*1.6,out)
o=out*.86;o=o*(2.51*o+.03)/(o*(2.43*o+.59)+.14);im=(np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)
np.save('/tmp/T.npy',T.astype(np.float32));np.save('/tmp/H.npy',H.astype(np.float32));np.save('/tmp/K.npy',K.astype(np.float32));np.save('/tmp/im.npy',im);np.save('/tmp/wat.npy',(water&~bb));Image.fromarray(im).save('/tmp/top.png');Image.fromarray(im[1000:1400,900:1500]).resize((1200,800)).save('/tmp/topz.png')
import json;json.dump(dict(bridge=[bx,bz],lake=[lx,lz],hut=list(hut),church=[chx,chz],hmin=0,hmax=float(H.max()),world=W),open('/tmp/meta.json','w'))
