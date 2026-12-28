# the engine, the test rack and nothing else. millimetres, z up, the viewer stands at -y
import numpy as np, manifold3d as m3, pickle
from manifold3d import Manifold as M, CrossSection
def C(ps):
    a=ps[0];x,y=a.T
    return CrossSection([a if (x*np.roll(y,-1)-np.roll(x,-1)*y).sum()>0 else a[::-1]])
def rev(pts,seg=96): return C([np.array(pts,float)]).revolve(seg)          # (r,z)
def rnd(r0,z0,r1,z1,c,n=5):                                                                   # rounded rectangle in r,z
    p=[]
    for cx,cz,a in((r1-c,z0+c,-90),(r1-c,z1-c,0)):
        for t in np.linspace(a,a+90,n):p.append((cx+c*np.cos(np.radians(t)),cz+c*np.sin(np.radians(t))))
    if r0>0:
        for cx,cz,a in((r0+c,z1-c,90),(r0+c,z0+c,180)):
            for t in np.linspace(a,a+90,n):p.append((cx+c*np.cos(np.radians(t)),cz+c*np.sin(np.radians(t))))
    else:p+=[(0,z1),(0,z0)]
    return p
def cyl(r,z0,z1,c=.6,x=0,y=0,seg=64): return rev(rnd(0,z0,r,z1,c),seg).translate((x,y,0))
def hole(r,z0,z1,x=0,y=0,seg=36): return M.cylinder(z1-z0,r,r,seg).translate((x,y,z0))
def hx(r,x0,x1,z,y=0,seg=28): return M.cylinder(x1-x0,r,r,seg).rotate((0,90,0)).translate((x0,y,z))
def box(x0,x1,y0,y1,z0,z1,r=1.0):                                                             # all edges rounded
    s=M.sphere(r,16);return M.batch_hull([s.translate((x,y,z)) for x in(x0+r,x1-r) for y in(y0+r,y1-r) for z in(z0+r,z1-r)])
def rbox(x0,x1,y0,y1,z0,z1,cr,c):                                                             # upright block, round corners, softened top and bottom
    q=[M.sphere(c,16).scale((1,1,1)),];t=rev([(0,0)]+[(cr-c+c*np.cos(a),c+c*np.sin(a)) for a in np.linspace(-np.pi/2,0,5)]+[(cr-c+c*np.cos(a),z1-z0-c+c*np.sin(a)) for a in np.linspace(0,np.pi/2,5)]+[(0,z1-z0)],48)
    return M.batch_hull([t.translate((x,y,z0)) for x in(x0+cr,x1-cr) for y in(y0+cr,y1-cr)])
def hexn(r,h,c=.7): return M.cylinder(h,r,r,6)^rev([(0,0),(r-c*1.6,0),(r+.02,c),(r+.02,h-c),(r-c*1.6,h),(0,h)],48)
def tube(path,r,seg=20,ri=0):                                                                 # swept pipe
    P=np.array(path,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];n=np.cross(T[0],[.3,.9,.2]);n/=np.linalg.norm(n);V=[];
    for p,t in zip(P,T):
        n=n-t*(n@t);n/=np.linalg.norm(n);b=np.cross(t,n);a=np.arange(seg)/seg*2*np.pi;V.append(p+r*(np.cos(a)[:,None]*n+np.sin(a)[:,None]*b))
    k=len(P);v=np.concatenate(V+[P[:1],P[-1:]]);f=[]
    for i in range(k-1):
        for j in range(seg):
            a,b_=i*seg+j,i*seg+(j+1)%seg;c,d=a+seg,b_+seg;f+=[(a,b_,d),(a,d,c)]
    for j in range(seg):f+=[(k*seg,(j+1)%seg,j),(k*seg+1,(k-1)*seg+j,(k-1)*seg+(j+1)%seg)]
    return M(m3.Mesh(vert_properties=v.astype(np.float32),tri_verts=np.array(f,np.uint32)))
def bend(pts,r=8,n=8):                                                                        # polyline with round corners
    P=[np.array(p,float) for p in pts];o=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        u=(a-b)/np.linalg.norm(a-b);w=(c-b)/np.linalg.norm(c-b)
        for t in np.linspace(0,1,n):o.append((1-t)**2*(b+u*r)+2*t*(1-t)*b+t*t*(b+w*r))
    o.append(P[-1]);q=[o[0]]
    for a,b in zip(o,o[1:]):
        k=max(1,int(np.linalg.norm(b-a)/9));q+=[a+(b-a)*i/k for i in range(1,k+1)]
    return q
VX=[-35,-15.5,15.5,35]
# ---- printed body: chamber, throat, bell, block and lug in one piece
t=np.linspace(0,1,22);bell=lambda r0,r1,z0,z1:[(r0+(r1-r0)*(1.42*s-.42*s*s if True else s),z0+(z1-z0)*s) for s in t]
inner=[(0,-2),(12.2,-2),(13,-2.8),(13,-28)]+[(13-9.4*(1-np.cos(a))/2,-28-19*a/np.pi) for a in np.linspace(0,np.pi,14)[1:]]+bell(3.6,23.6,-48,-92)[1:]+[(23.6,-93),(0,-93)]
outer=[(0,2),(25.4,2),(26,1.4),(26,-5.4),(25.4,-6)]+[(19.6,-6),(19,-6.8)]
for k in range(6):
    z=-10.5-k*3.6;outer+=[(19,z),(20.9,z-.55),(21.3,z-1.1),(21.3,z-1.5),(20.9,z-2.05),(19,z-2.6)]
outer+=[(19-9.2*(1-np.cos(a))/2,-32.5-15.5*a/np.pi) for a in np.linspace(0,np.pi,14)]+[(r+1.7+.9*(1-i/21),z) for i,(r,z) in enumerate(bell(8.1-1.7,23.6,-49.5,-88))]+[(26.6,-88.8),(27.1,-89.6),(27.1,-91.3),(26.6,-92),(0,-92)]
shell=rev(outer,112)
block=rbox(-47,47,-15,15,0,22,7,1.2);lug=rbox(-15,15,8,38,3,19,2,1.0)
gus=[M.batch_hull([M.sphere(1.6,12).translate(p) for p in((s*18,0,-4),(s*40,0,1),(s*19,0,1))]) for s in(-1,1)]
body=M.batch_boolean([shell,block,lug]+gus,m3.OpType.Add)
R=1.75;cuts=[rev(inner,96)]
for s in(-1,1):
    cuts+=[hx(R,s*47-2 if s>0 else -49,49 if s>0 else -45,15) if False else hx(R,min(s*39.6,s*49),max(s*39.6,s*49),14.5),M.sphere(R,28).translate((s*39.6,0,14.5)),hole(R,14.5,23,s*39.6),
      hole(R,7,23,s*35),M.sphere(R,28).translate((s*35,0,7)),hx(R,min(s*35,s*20.1),max(s*35,s*20.1),7),M.sphere(R,28).translate((s*20.1,0,7)),hole(R,7,23,s*20.1),
      hole(R,3.4,23,s*15.5),M.sphere(R,28).translate((s*15.5,0,3.4)),hx(R,min(s*15.5,s*7.6),max(s*15.5,s*7.6),3.4),M.sphere(R,28).translate((s*7.6,0,3.4)),hole(R*.8,-3,3.4,s*7.6)]
cuts+=[hole(2.9,-3,23)]
body=body-M.batch_boolean(cuts,m3.OpType.Add)
for x in VX: body=body-cyl(9.35,21.2,26,.3,x)       # a shallow pocket each valve sits in
# ---- valves
def housing(x):
    s=1 if x>0 else -1;o=x>0
    h=rev([(0,21.2),(8.9,21.2),(9.3,21.6),(9.3,26.4),(8.9,26.9),(8.2,27.2),(8.2,29.4),(7.75,29.8),(7.75,31.2),(8.2,31.6),(8.2,60.2),(7.4,61),(0,61)],80)
    cav=rev([(0,25),(6.7,25),(6.7,56),(3.2,56),(3.2,50),(0,50)],64)
    pt=x+s*4.6
    return h.translate((x,0,0))-cav.translate((x,0,0))-hole(R,20,25.5,x)-hole(R,20,25.5,pt)
houses=[housing(x) for x in VX]
coil=lambda x:rev(rnd(3.7,34,6.5,55,.4),64).translate((x,0,0))
plug=rev([(0,25),(2.0,25),(3.05,26.2),(3.05,38),(2.8,38.2),(2.8,39),(3.05,39.2),(3.05,45.5),(2.6,46),(0,46)],48)
def spring(n=5,r=2.1,w=.42,h=4.0):
    a=np.linspace(0,2*np.pi*n,n*18);return tube(np.stack([r*np.cos(a),r*np.sin(a),w+(h-2*w)*a/a[-1]],1),w,8)
cap=lambda x:cyl(6.2,61,67.5,.9,x)+cyl(3.1,67.5,71.5,.7,x)
cable=lambda x:tube(bend([(x,0,71.5),(x,0,86),(x,45,86),(x,45,46)],12),1.55,12)
spark_c=rev([(0,-1.2),(1.5,-1.2),(2.4,1),(2.75,3),(2.75,22),(4.6,22),(4.6,27),(3.7,28),(3.7,29.2),(4.2,29.6),(4.2,30.4),(3.4,31),(3.4,32.2),(3.8,32.6),(3.8,33.4),(2.6,34.4),(2.6,40),(0,40)],48)
spark_m=cyl(.55,-4.2,-1.2,.2)+cyl(1.9,40,44,.5)
spark_w=tube(bend([(0,0,44),(0,0,92),(0,45,92),(0,45,46)],12),1.3,12)
pipe0=lambda s:tube(bend([(s*47.05,0,14.5),(s*58,0,14.5),(s*58,0,112 if s<0 else 96),(s*58,53.8,112 if s<0 else 96)],6.5),3,18)
nut=lambda s:hexn(5.6,6.4).rotate((0,90,0)).translate((47 if s>0 else -53.4,0,14.5))-pipe0(s)
def pipe(s): z=112 if s<0 else 96;return pipe0(s)+hexn(4.9,6).rotate((90,0,0)).translate((s*58,46,z))
bolts=[(hexn(2.7,3.2,.4)+M.cylinder(1.2,1.5,1.5,20).translate((0,0,3.2))).rotate((180,0,0)).translate((22.6*np.cos(a),22.6*np.sin(a),-6)) for a in np.radians(np.arange(8)*45+22.5)]
lugb=[(cyl(2.9,0,3.4,.5)-hexn(1.4,3).translate((0,0,1.6))).rotate((90,0,0)).translate((x,8-0,z)) for x in() for z in()]
# ---- the rack, one 130 mm piece
W=65
slot=lambda y,z,ax:M()
def beam():
    p=C([np.array([(38.8,-9),(77.2,-9),(78,-8.2),(78,30.2),(77.2,31),(38.8,31),(38,30.2),(38,-8.2)],float)])
    for z in(-3.6,25.6):                                                                       # open grooves, one above and one below the lug
        p=p-C([np.array([(37,z-2.6),(41,z-2.6),(41,z-4.6 if z>0 else z-4.2),(46,z-3.0),(46,z+3.0),(41,z+4.6 if z<0 else z+4.2),(41,z+2.6),(37,z+2.6)],float)])
    q=p.extrude(2*W)                    # y,z -> x,y ; extrusion -> z
    return q.transform(np.array([[0,0,1,-W],[1,0,0,0],[0,1,0,0]],float))
duct=box(-W-4,W+4,39,52,31,46,1.2)^M.cube((2*W,60,60)).translate((-W,20,20))
p1=hx(6,-W,W,112,62,36);p2=hx(6,-W,W,96,62,36)
def post(s):
    q=box(s*W-2.5 if s>0 else -W-2.5,s*W+2.5 if s>0 else -W+2.5,58,66,31,122,1.0)+box(s*W-2.5,s*W+2.5,53,71,87,121,.9)
    q=q-hx(6.0,-200,200,112,62,36)-hx(6.0,-200,200,96,62,36);return q^M.cube((2*W,200,300)).translate((-W,-50,-100))
tee=lambda s:hx(8,min(s*52,s*62.2),max(s*52,s*62.2),112 if s<0 else 96,62,36)-hx(6,-200,200,112 if s<0 else 96,62,36)
half=M.cube((400,200,500)).translate((-200,-200,-250))                                         # everything in front of the cut
def parts():
    P=dict(full=[],cut=[],front=[],rack=[],plug=[],spring=[])
    add=lambda k,m,mt,name:P[k].append((name,m,mt))
    add('full',body,0,'body');add('cut',body-half,0,'body');add('front',body^half,0,'body')
    for i,x in enumerate(VX):
        h=houses[i];add('full',h,1,f'valve{i}');add('cut',h-half,1,f'valve{i}');add('front',h^half,1,f'valve{i}')
        add('cut',coil(x)-half,3,f'coil{i}')
        for k in('full','cut'):add(k,cap(x),2,f'cap{i}');add(k,cable(x),2,f'cable{i}')
    for k in('full','cut'):
        add(k,spark_c,4,'spark');add(k,spark_m,1,'tip');add(k,spark_w,2,'wire')
        for s in(-1,1):add(k,nut(s),1,'nut'+str(s));add(k,pipe(s),1,'pipe'+str(s))
    for i,b in enumerate(bolts):
        add('full',b,1,f'bolt{i}');add('cut' if b.bounding_box()[1]>0 else 'front',b,1,f'bolt{i}')
    add('rack',beam(),5,'beam');add('rack',duct,2,'duct');add('rack',p1,1,'supply1');add('rack',p2,1,'supply2')
    for s in(-1,1):add('rack',post(s),5,'post'+str(s));add('rack',tee(s),1,'tee'+str(s))
    add('plug',plug,7,'plunger');add('spring',spring(),1,'spring');return P
if __name__=='__main__':
    P=parts();o={}
    for k,l in P.items():
        print(k,[(n,m.status().name if hasattr(m.status(),'name') else m.status(),m.num_tri(),len(m.decompose())) for n,m,_ in l if m.num_tri()==0 or len(m.decompose())!=1 or 'NoError' not in str(m.status())])
        o[k]=[(n,(lambda g:(np.array(g.vert_properties)[:,:3].copy(),np.array(g.tri_verts).copy()))(m.to_mesh()),mt) for n,m,mt in l]
        print(k,sum(len(a[1][1]) for a in o[k]),'triangles')
    pickle.dump(o,open('out/parts.pkl','wb'))
    # nothing may sit inside anything else
    A=[(n,m) for n,m,_ in P['full']]+[('r_'+n,m) for n,m,_ in P['rack']]+[(f'coil{i}',coil(x)) for i,x in enumerate(VX)]+[(f'plunger{i}{u}',plug.translate((x,0,u))) for i,x in enumerate(VX) for u in(0,)]+[(f'spring{i}',spring().translate((x,0,46))) for i,x in enumerate(VX)]
    bad=0;n=0
    for i in range(len(A)):
        for j in range(i):
            v=(A[i][1]^A[j][1]).volume();n+=1
            if v>.05 and not(A[i][0][:6]==A[j][0][:6]=='plunge'):print('overlap',A[i][0],A[j][0],round(v,2));bad+=1
    B=[(nm,m.translate((130,0,0))) for nm,m in A]
    for a in A:
        for b in B:
            n+=1;v=(a[1]^b[1]).volume()
            if v>.05:print('overlap next engine',a[0],b[0],round(v,2));bad+=1
    print(n,'pairs',bad,'overlaps')
