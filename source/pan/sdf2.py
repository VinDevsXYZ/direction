# The oil pan as distance fields, in millimetres. x along the engine, y across, z up. Top face at z=150.
import numpy as np,sys,time,pickle
from skimage.measure import marching_cubes
import subprocess
H=float(sys.argv[2]) if len(sys.argv)>2 else 1.5
KIND=sys.argv[1]
f=np.float32
x=np.arange(-268,232,H,dtype=f)[:,None,None];y=np.arange(-160,176,H,dtype=f)[None,:,None];z=np.arange(-12,166,H,dtype=f)[None,None,:]
def smin(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def rbox2(px,py,hx,hy,r):
    qx=np.abs(px)-hx+r;qy=np.abs(py)-hy+r
    return np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(qx,qy),0)-r
def box(cx,cy,cz,hx,hy,hz,r=0):
    qx=np.abs(x-cx)-hx+r;qy=np.abs(y-cy)-hy+r;qz=np.abs(z-cz)-hz+r
    return np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2+np.maximum(qz,0)**2)+np.minimum(np.maximum(np.maximum(qx,qy),qz),0)-r
def cylz(cx,cy,r,z0,z1):return np.maximum(np.sqrt((x-cx)**2+(y-cy)**2)-r,np.maximum(z0-z,z-z1))
def cyl(p,q,r):
    p=np.array(p,f);q=np.array(q,f);d=q-p;L=np.linalg.norm(d);d/=L
    t=(x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2];rr=np.sqrt(np.maximum((x-p[0])**2+(y-p[1])**2+(z-p[2])**2-t*t,0))
    return np.maximum(rr-r,np.maximum(-t,t-L))
def cone(cx,cy,r0,r1,z0,z1):
    t=np.clip((z-z0)/(z1-z0),0,1);return np.maximum((np.sqrt((x-cx)**2+(y-cy)**2)-(r0+(r1-r0)*t))*.97,np.maximum(z0-z,z-z1))
# outline seen from above: long rounded box with a shoulder on the back edge, like the one in the photo
def outline(g=0):
    a=rbox2(x+4,y,186+g,112+g,40);b=rbox2(x-70,y-9,112+g,112+g,34);return smin(a,b,14)
BOLT=[(-176,-76),(-188,-14),(-178,58),(-132,-110),(-70,-116),(0,-117),(70,-116),(136,-112),(181,-70),(190,0),(184,66),(-124,110),(-62,117),(4,126),(76,127),(142,122)]
def tub(step,draft):
    dz=np.maximum(150-z,0);ins=dz*draft+step*(1/(1+np.exp((z-74)/2.2)))
    d=outline()+ins
    d=smax(d,(x*.72+(-z)*.694-(118))*1.0,10)          # long slope at the far end
    d=smax(d,(-x*.86+(-z)*.51-(150)),12)               # short slope at the near end
    # the floor falls towards the drain
    fl=6+14*(lambda q:q*q*(3-2*q))(np.clip((x+90)/270,0,1))
    return d,smax(d,fl-z,13)
def shell(step,draft,t,k=9):
    d,o=tub(step,draft);dz=np.maximum(150-z,0)
    fl=6+14*(lambda q:q*q*(3-2*q))(np.clip((x+90)/270,0,1))
    i=smax(d+t,fl+t-z,max(13-t,4));return o,np.maximum(np.maximum(o,z-157),-i),i
def flange(h,w=15):
    o=outline(0);return smax(np.maximum(o-w,-(o+7)),np.abs(z-(153.5-h/2))-(h/2+3.5),2.0)
def bosses(r,z0,rh=3.9,k=8,d=None):
    b=None
    for bx,by in BOLT:
        c=cone(bx+(5 if bx<-150 else -5 if bx>150 else 0)*0,by,r*.62,r,z0,z0+26) if z0<150 else 0
        c=np.minimum(c,cylz(bx,by,r,z0+24,157));b=c if b is None else np.minimum(b,c)
    return smin(d,b,k)
def holes(d,r=3.9):
    for bx,by in BOLT:d=smax(d,-cylz(bx,by,r,124,170),1.6)
    return d
parts={}
if KIND=='plastic':
    o,s,i=shell(5,.045,3.4)
    d=smin(s,flange(8.5),5);d=bosses(9.5,112,d=d)
    # outside ribs, in pairs, following the wall and running a little under the floor
    out=np.maximum(np.maximum(o-13,-(o-1)),z-147)
    lim=np.maximum(-6-z,0)
    ribs=None
    for rx in(-118,-92,-58,-32,2,26,60,86,118):
        r=np.abs(x-rx)-1.6;ribs=r if ribs is None else np.minimum(ribs,r)
    taper=o-np.interp(z,[-6,8,60,110,147],[11,14,13,9,6]).astype(f)
    front=np.maximum(np.maximum(ribs,taper),np.maximum(-(o-.2)-4,z-147));front=np.maximum(front,np.maximum(-5-z,np.abs(y)*-1+72))
    d=smin(d,front,3.2)
    e=None
    for ry in(-66,-38,-12,16,44,70):
        r=np.abs(y-ry)-1.6;e=r if e is None else np.minimum(e,r)
    ends=np.maximum(np.maximum(e,taper),np.maximum(-(o-.2)-4,z-147));ends=np.maximum(ends,np.maximum(8-z,120-np.abs(x)));d=smin(d,ends,3.2)
    # weld line where the two mouldings meet
    d=smin(d,np.maximum(np.abs(o-2)-3.4,np.abs(z-74)-1.9),2.2)
    # floor ribs underneath
    for ry in(-54,-18,18,54):d=smin(d,np.maximum(np.maximum(np.abs(y-ry)-1.6,np.abs(x+10)-118),np.maximum(-4-z,z-12)),3)
    # foot at the far end, drain boss at the near end
    d=smin(d,np.maximum(cone(150,-84,8,15,-5,70),-(o-0)-3),7)
    d=smin(d,cyl((-150,-108,24),(-150,-86,24),15),6)
    # inside: columns under the bolts, a shelf, ribs
    ins=None
    for bx,by in BOLT:
        if by>100 or by<-100:
            c=cylz(bx,by*.985-(9 if by>0 else -9),9,16,146);ins=c if ins is None else np.minimum(ins,c)
    d=smin(d,np.maximum(ins,np.maximum(o+.5,z-146)),6)
    sh=np.maximum(rbox2(x+138,y,50,120,30),np.abs(z-112)-1.8);sh=smax(sh,-(np.sqrt((x+82)**2+(y-6)**2)-50),3);d=smin(d,np.maximum(sh,o+1),6)
    for ry in(-62,-20,24,66):d=smin(d,np.maximum(np.maximum(np.abs(y-ry)-1.4,o+.5),np.maximum(np.maximum(-x+60,z-62),-(z-10))),4) if ry in(-20,24) else d
    # pipes on the back
    for px,r,zt in((-34,13,166),(20,7,164)):
        pipe=np.maximum(cylz(px,143,r,96,163),0-1e9);d=smin(d,cylz(px,143,r,92,162),5);d=smin(d,np.maximum(np.maximum(np.abs(x-px)-r*.7,np.abs(z-112)-14),np.maximum(110-y,y-146)),5);d=np.maximum(d,-cylz(px,143,r-3.2,110,170))
    d=smax(d,z-163,2);pm=np.minimum(np.sqrt((x+34)**2+(y-143)**2)-13.6,np.sqrt((x-20)**2+(y-143)**2)-7.6);d=smax(d,np.where((pm<0)&(y>130.5),z-164,z-150).astype(f),2.6)
    d=holes(d,5.2);parts['body']=d
    # aluminium bracket bolted to the near end
    b=smin(box(-206,-60,104,46,20,30,7),box(-150,-134,104,58,9,31,6),14)
    b=smin(b,box(-238,-36,92,14,38,36,8),12);b=smin(b,cyl((-128,-160,86),(-128,-120,86),11),9);b=smin(b,cyl((-196,-122,126),(-196,-70,126),12),9)
    b=np.maximum(b,-(o-4.5 if False else np.minimum(d-1.2,o-1.5)))
    for a,c,r in(((-128,-175,86),(-128,-118,86),5),((-196,-140,126),(-196,-40,126),5.5),((-262,-50,108),(-180,-50,108),6),((-262,-20,72),(-190,-20,72),8)):b=np.maximum(b,-cyl(a,c,r))
    b=np.maximum(b,-box(-246,-44,128,30,16,14,6));parts['alu']=b
    ring=None
    for bx,by in BOLT:
        c=np.maximum(cylz(bx,by,5.0,126,150.4),-cylz(bx,by,3.4,100,170));ring=c if ring is None else np.minimum(ring,c)
    ring=np.maximum(ring,.4-parts['body']);parts['ring']=ring
elif KIND=='alu':
    o,s,i=shell(2,.05,5.0)
    d=smin(s,flange(12,16),8);d=bosses(12,96,d=d,k=12)
    ribs=None
    for rx in(-104,-34,36,106):
        r=np.abs(x-rx)-2.6;ribs=r if ribs is None else np.minimum(ribs,r)
    taper=o-np.interp(z,[-6,12,100,140],[9,10,8,5]).astype(f)
    fr=np.maximum(np.maximum(ribs,taper),np.maximum(-(o-.2)-4,z-140));fr=np.maximum(fr,np.maximum(-5-z,72-np.abs(y)));d=smin(d,fr,8)
    d=smin(d,np.maximum(np.maximum(np.abs(z-58)-2.6,np.maximum(taper,-(o-.2)-4)),72-np.abs(y)),8)
    d=smin(d,cyl((-150,-108,24),(-150,-86,24),17),10);d=smin(d,np.maximum(cone(150,-84,9,17,-5,70),-(o)-3),10)
    for px,r in((-34,14),):d=smin(d,cylz(px,143,r,92,162),8);d=smin(d,np.maximum(np.maximum(np.abs(x-px)-r*.8,np.abs(z-112)-16),np.maximum(110-y,y-146)),8);d=np.maximum(d,-cylz(px,143,r-4,110,170))
    ins=None
    for bx,by in BOLT:
        if by>100 or by<-100:
            c=cylz(bx,by*.985-(9 if by>0 else -9),11,16,146);ins=c if ins is None else np.minimum(ins,c)
    d=smin(d,np.maximum(ins,o+.5),9)
    b=smin(box(-216,-60,104,40,22,32,8),box(-238,-36,92,14,38,36,8),14);b=np.maximum(b,-(i))
    for a,c,r in(((-262,-50,108),(-226,-50,108),6),((-262,-20,72),(-226,-20,72),8)):b=np.maximum(b,-cyl(a,c,r))
    b=np.maximum(b,-box(-246,-44,128,30,16,14,6));d=smin(d,b,16)
    d=smax(d,np.where((np.sqrt((x+34)**2+(y-143)**2)-14.6<0)&(y>130.5),z-164,z-150).astype(f),2.6);d=holes(d,4.2);parts['alu']=d
elif KIND=='steel':
    # cast frame on top, pressed sheet below
    dz=np.maximum(150-z,0);o2=outline()+dz*.03
    fr=np.maximum(np.maximum(o2,-(o2+6)),np.maximum(96-z,z-157));fr=smin(fr,flange(10,15),7)
    lo=np.maximum(np.maximum(o2-15,-(o2+7)),np.abs(z-100.5)-4.5);fr=smin(fr,lo,7);fr=bosses(11,100,d=fr,k=10)
    for cx in(-96,-20,56,128):fr=smin(fr,np.maximum(smax(np.abs(x-cx)-7,np.abs(z-127)-13,5),o2+1),10)
    for cx in(-96,-20,56,128):fr=np.maximum(fr,-cyl((cx,0,150),(cx,.01,150),0)) if False else fr
    ribs=None
    for rx in(-104,-34,36,106):
        r=np.abs(x-rx)-2.6;ribs=r if ribs is None else np.minimum(ribs,r)
    fr=smin(fr,np.maximum(np.maximum(ribs,o2-9),np.maximum(-(o2)-3,np.maximum(98-z,np.maximum(z-146,72-np.abs(y))))),7)
    b=smin(box(-216,-60,118,40,22,24,8),box(-238,-36,114,14,38,22,8),14);b=np.maximum(b,-(o2+4))
    b=np.maximum(b,-cyl((-262,-50,112),(-226,-50,112),6));b=np.maximum(b,-box(-246,-44,136,30,16,12,6));fr=smin(fr,b,14)
    fr=smax(fr,z-150,2.6);fr=smax(fr,96-z,1.6);fr=holes(fr,4.2);parts['alu']=fr
    # sheet: generous radii, a bead pressed into each long side, 2.2 mm drawn thick enough to see
    dz=np.maximum(96-z,0);dd=outline()+10+dz*.10
    dd=smax(dd,(x*.72-z*.694-(112)),26);dd=smax(dd,(-x*.86-z*.51-(146)),26);fl=4+0*x
    # beads
    def bead(cx,cz,l,r):
        q=np.sqrt(np.maximum(np.abs(x-cx)-l,0)**2+(z-cz)**2);return np.exp(-(q/r)**2)*4.5
    bd=(bead(-62,56,46,9)+bead(58,60,40,9))*np.clip((np.abs(y)-60)/20,0,1)
    dd=dd+bd
    def cr(cy,l,r):
        q=np.sqrt(np.maximum(np.abs(x+34)-l,0)**2+(y-cy)**2);return np.exp(-(q/r)**2)*4
    fl2=fl+cr(-38,70,10)+cr(0,70,10)+cr(38,70,10)
    O=smax(dd,fl2-z,30);I=smax(dd+2.4,fl2+2.4-z,28);sh=np.maximum(np.maximum(O,-I),z-95.4)
    lip=np.maximum(np.maximum(outline()-13,-(outline()+13)),np.abs(z-94.2)-1.2);sh=smin(sh,lip,7);sh=smax(sh,z-95.4,.8);sh=smin(sh,np.maximum(cyl((-128,-112,26),(-128,-84,26),14),-I),6)
    parts['steel']=sh
    bl=None
    for bx,by in BOLT:
        q=np.maximum(np.maximum(np.abs(x-bx),np.abs((x-bx)*.5+(y-by)*.866)),np.abs((x-bx)*.5-(y-by)*.866))-5.0
        c=np.minimum(np.maximum(q,np.maximum(86.2-z,z-91)),cylz(bx,by,8,91,92.9));bl=c if bl is None else np.minimum(bl,c)
    bl=np.maximum(np.maximum(bl,.4-parts['steel']),.4-parts['alu']);parts['ring']=bl
# drain plug, all three
px=-128 if KIND=='steel' else -150
q=np.maximum(np.maximum(np.abs(x-px),np.abs((x-px)*.5+(z-(26 if KIND=='steel' else 24))*.866)),np.abs((x-px)*.5-(z-(26 if KIND=='steel' else 24))*.866))-7.5
ya=-112 if KIND=='steel' else -108
plug=np.minimum(np.maximum(q,np.maximum(ya-11-y,y-(ya-3))),cyl((px,ya-3,26 if KIND=='steel' else 24),(px,ya-.3,26 if KIND=='steel' else 24),11));plug=np.maximum(plug,.4-parts['body' if KIND=='plastic' else KIND]);parts['plug']=plug
ERR={'ring':'.08','plug':'.05'}
LONG={'body':20,'alu':20,'steel':20,'ring':20,'plug':20}
T={'body':110000,'alu':70000 if KIND=='alu' else 70000 if KIND=='steel' else 15000,'steel':34000,'ring':14000,'plug':2200}
out={}
org=np.array([x.flat[0],y.flat[0],z.flat[0]])
for n,d in parts.items():
    d=np.broadcast_to(d,(x.size,y.size,z.size)).astype(f);t=time.time()
    v,fa,_,_=marching_cubes(d,0,spacing=(H,H,H));v=v+org
    from scipy.ndimage import map_coordinates
    e=.8
    def s(p):return map_coordinates(d,((p-org)/H).T,order=1,mode='nearest')
    g=np.stack([s(v+np.eye(3)[k]*e)-s(v-np.eye(3)[k]*e) for k in range(3)],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
    top=(g[:,2]>.985)&(v[:,2]>149.8)&(v[:,2]<150.2);g[top]=(0,0,1)
    v.astype('<f4').tofile('out/s.v');g.astype('<f4').tofile('out/s.n');fa.astype('<u4').tofile('out/s.f')
    q=subprocess.run(['node','simp.mjs','out/s',str(T[n]),ERR.get(n,'.22')],capture_output=True,text=True,cwd='/home/claude/build/pan');print(q.stdout.strip(),q.stderr[-300:])
    f2=np.fromfile('out/s.o','<u4').reshape(-1,3);u,f2=np.unique(f2,return_inverse=True);f2=f2.reshape(-1,3).astype(np.int64);v2=v[u];g=g[u]
    # cut long edges so light and shine never get stretched across a big flat face
    for _ in range(9):
        E3=np.stack([f2,np.roll(f2,-1,1)],-1);k3=np.sort(E3,-1).reshape(-1,2);ue,inv=np.unique(k3,axis=0,return_inverse=True);inv=inv.reshape(-1,3);ln=np.linalg.norm(v2[ue[:,0]]-v2[ue[:,1]],axis=1);mk=ln>LONG[n]
        if not mk.any():break
        mid=np.full(len(ue),-1);mid[mk]=np.arange(mk.sum())+len(v2);v2=np.concatenate([v2,(v2[ue[mk,0]]+v2[ue[mk,1]])/2]);m=g[ue[mk,0]]+g[ue[mk,1]];g=np.concatenate([g,m/(np.linalg.norm(m,axis=1,keepdims=True)+1e-9)])
        M=mid[inv];c=(M>=0).sum(1);new=[f2[c==0]];t3=c==3;a,b,q=f2[t3].T;x1,x2,x3=M[t3].T
        for w in((a,x1,x3),(x1,b,x2),(x3,x2,q),(x1,x2,x3)):new.append(np.stack(w,1))
        for r in range(3):
            F=np.roll(f2,-r,1);R=np.roll(M,-r,1);w=(c==1)&(R[:,0]>=0);a,b,q=F[w].T;x1=R[w,0];new+= [np.stack((a,x1,q),1),np.stack((x1,b,q),1)]
            w=(c==2)&(R[:,2]<0);a,b,q=F[w].T;x1,x2=R[w,0],R[w,1];new+=[np.stack((x1,b,x2),1),np.stack((a,x1,x2),1),np.stack((a,x2,q),1)]
        f2=np.concatenate(new)
    fn=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]);flip=np.sum((fn*g[f2].mean(1)).sum(1)<0)>len(f2)/2
    if flip:f2=f2[:,::-1]
    out[n]=(v2.astype(f),f2.astype(np.int32),g.astype(f));print(KIND,n,len(fa),'->',len(f2),'verts',len(v2),round(time.time()-t,1),flush=True)
pickle.dump(out,open(f'out/{KIND}.pkl','wb'))
