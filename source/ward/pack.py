import numpy as np,json,os,cv2
from PIL import Image,ImageFilter
B='/home/claude/build/ward/';A='/home/claude/direction/ward/a/';os.makedirs(A,exist_ok=True)
R=np.random.default_rng(1);M=7;LS=10.0  # light is stored as sqrt(v/LS)
enc=lambda v:np.clip(np.sqrt(np.clip(v,0,None)/LS),0,1)
T=np.load(B+'maps.npz')
def full(n,k,size,sig):
    d=T[f'{n}{k}_d'];i=T[f'{n}{k}_i'];i=cv2.GaussianBlur(i,(0,0),sig);i=cv2.resize(i,(size,size),interpolation=cv2.INTER_CUBIC);d=cv2.resize(d,(size,size),interpolation=cv2.INTER_AREA if d.shape[0]>size else cv2.INTER_CUBIC)
    d=cv2.bilateralFilter(d.astype('f'),0,.25,2.2);return d+i
def atlas(n,size,sig,q):
    a=np.concatenate([full(n,k,size,sig) for k in range(-1,M)],1);a=enc(a)*255;a+=R.random(a.shape[:2]+(1,))-.5
    Image.fromarray(np.clip(a+.5,0,255).astype('uint8')[::-1]).save(A+n+'L.webp',quality=q,method=6);print(n,a.shape,(a/255).mean(),a.max())
atlas('floor',512,1.2,90);atlas('left',512,1.2,90);atlas('ceil',160,1.5,90);atlas('right',256,1.2,90)
D=np.load(B+'mesh.npz',allow_pickle=True)
# material: linear colour, texture (0 none, 1 oak, 2 knit), gloss 0..1
MT=dict(white=((.80,.80,.78),0,.45),beech=((.62,.44,.28),1,.35),wall=((.80,.80,.76),0,.1),low=((.33,.47,.49),0,.3),steel=((.52,.54,.55),0,1),navy=((.012,.03,.13),0,.5),door=((.055,.30,.33),0,.5),rub=((.03,.03,.03),0,.1),scarf=((.40,.022,.022),2,0),stick=((.06,.022,.01),1,.8),pad=((.05,.14,.36),0,.55),floor=((.5,.5,.5),0,.1),pic=((.5,.5,.5),0,.1),alu=((.5,.5,.5),0,.6),led=((1,1,1),0,0))
def heal(l,f,n):
    # corners tucked inside another part get no light: give them their neighbours' light
    l=l.astype('f').copy();e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);s0=l.sum(1)
    mx=np.zeros(len(l));np.maximum.at(mx,e[:,0],s0[e[:,1]]);bad=(s0<.03)|(s0<.12*mx)
    for _ in range(12):
        if not bad.any():break
        g=~bad[e[:,1]]&bad[e[:,0]];a=np.zeros_like(l);c=np.zeros(len(l));np.add.at(a,e[g,0],l[e[g,1]]);np.add.at(c,e[g,0],1);k=bad&(c>0);l[k]=a[k]/c[k,None]*.72;bad&=~k
    return l
buf=bytearray();man={}
def add(n,arr):
    while len(buf)%4:buf.append(0)
    man[n]=[len(buf),arr.size,str(arr.dtype)];buf.extend(arr.tobytes())
def group(n,names,light=True):
    V=[];N=[];F=[];C=[];L=[];o=0
    for k in names:
        v,nn,f,m,mn=D[k+'_v'],D[k+'_n'],D[k+'_f'],D[k+'_m'],D[k+'_mn'];V.append(v);N.append(nn);F.append(f+o);o+=len(v)
        C.append(np.array([[*[np.sqrt(c) for c in MT[mn[i]][0]],MT[mn[i]][1]*.25+MT[mn[i]][2]*.2] for i in m]));L.append(enc(heal(D[k+'_l'],f,nn)) if light else np.zeros((len(v),3)))
    V=np.concatenate(V);lo=V.min(0);hi=V.max(0);q=np.round((V-lo)/(hi-lo+1e-9)*65535).astype('uint16');q=np.concatenate([q,np.zeros((len(q),1),'uint16')],1)
    add(n+'.p',q.reshape(-1));N=np.concatenate(N);add(n+'.n',np.concatenate([np.round(N*127).astype('int8'),np.zeros((len(N),1),'int8')],1).reshape(-1));add(n+'.c',np.round(np.concatenate(C)*255).astype('uint8').reshape(-1))
    L=np.round(np.concatenate(L)*255).astype('uint8');add(n+'.l',np.concatenate([L,np.zeros((len(L),1),'uint8')+255],1).reshape(-1));F=np.concatenate(F);add(n+'.i',F.astype('uint16' if len(V)<65536 else 'uint32').reshape(-1));man[n]=dict(lo=lo.tolist(),hi=hi.tolist());print(n,len(V),len(F))
group('props',[f'props{k}' for k in range(-1,M)]+[f'dress{k}' for k in range(M)]+[f'sign{k}' for k in range(M)])
group('her',['scarf','stick'])
group('pads',['pads']);group('frame',['frame'])
for n in('pads','frame'):
    a=np.stack([enc(heal(D[f'{n}_l{i}'],D[n+'_f'],0)) for i in range(28)]);a=np.round(a*255).astype('uint8');add(n+'.L',np.concatenate([a,np.full(a.shape[:2]+(1,),255,'uint8')],2).reshape(-1))
add('picL',np.round(enc(np.stack([D[f'pic{k}_l'].mean(0) for k in range(M)]))*255).astype('uint8').reshape(-1))
for e in(5,7):
    group(f'dframe{e}',[f'dframe{e}'])
    for c in'LR':group(f'leaf{c}{e}',[f'leaf{c}{e}',f'trim{c}{e}'])
    d=D[f'end{e}_d']+cv2.resize(cv2.GaussianBlur(D[f'end{e}_i'],(0,0),1.5),(256,256),interpolation=cv2.INTER_CUBIC);Image.fromarray(np.round(enc(d)*255).astype('uint8')[::-1]).save(A+f'end{e}L.webp',quality=90)
for e in(5,7):
    d=D[f'door{e}_d']+cv2.resize(cv2.GaussianBlur(D[f'door{e}_i'],(0,0),1.5),(256,256),interpolation=cv2.INTER_CUBIC);Image.fromarray(np.round(enc(cv2.bilateralFilter(d.astype('f'),0,.25,2))*255).astype('uint8')[::-1]).save(A+f'door{e}L.webp',quality=92)
open(A+'ward.bin','wb').write(buf);json.dump(man,open(A+'ward.json','w'),separators=(',',':'));print(len(buf))
for t in('floor','scuff','ceil','paint','oak'):Image.open(B+f't/{t}.webp').save(A+t+'.webp',quality=84)
# outside
import OpenEXR
for m in('sep','oct','nov','dec','jan','feb','mar'):
    with OpenEXR.File(B+f'p_{m}.exr') as f:
        c=f.channels();k=[x for x in c][0];a=c[k].pixels
    a=a[...,:3].astype('f');a=a[::-1];e=np.clip(np.sqrt(np.clip(a,0,None)/4),0,1)*255
    Image.fromarray(np.clip(e+R.random(e.shape[:2]+(1,))*.9,0,255).astype('uint8')[::-1]).save(A+f'p_{m}.webp',quality=80,method=6)
