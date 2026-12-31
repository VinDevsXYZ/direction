# the drone, built in Blender in millimetres: x forward, y left, z up
import bpy,bmesh,math,numpy as np,pickle,random
from mathutils import Matrix,Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
P=[]   # name, mat, object, group
MAT={'carbon':0,'black':1,'metal':2,'blue':3,'copper':4,'pcb':5,'glass':6,'wrap':7,'strap':8,'red':9,'white':10,'prop':11,'rubber':12,'gold':13}
def obj(me,name,mat,grp='body',bev=0,seg=2,ang=35):
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if bev:
        m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(ang)
    P.append((name,mat,o,grp));return o
def plate(pts,z,th,name,mat,holes=(),grp='body',bev=.35,ch=None):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=th/2
    for q in[pts,*holes]:
        s=cu.splines.new('POLY');s.points.add(len(q)-1);s.use_cyclic_u=True
        for i,(x,y) in enumerate(q):s.points[i].co=(x,y,0,1)
    o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.001);bmesh.ops.dissolve_limit(bm,angle_limit=.01,verts=bm.verts,edges=bm.edges);bm.to_mesh(me);bm.free()
    me.transform(Matrix.Translation((0,0,z)));return obj(me,name,mat,grp,bev,1,60)
def rnd(pts,r,n=5):
    out=[];N=len(pts)
    for i in range(N):
        a,b,c=[Vector(pts[(i+k)%N]) for k in(-1,0,1)];u=(a-b).normalized();v=(c-b).normalized();an=u.angle(v);d=min(r/math.tan(an/2),(a-b).length*.45,(c-b).length*.45);p,q=b+u*d,b+v*d
        for k in range(n+1):
            t=k/n;w=(1-t)**2*p+2*t*(1-t)*b+t*t*q;out.append((w.x,w.y))
    return out
circ=lambda x,y,r,n=20:[(x+r*math.cos(i/n*2*math.pi),y+r*math.sin(i/n*2*math.pi)) for i in range(n)]
def lathe(prof,name,mat,at,n=40,grp='body',axis=None,bev=0):
    bm=bmesh.new();R=[]
    for r,z in prof:R.append([bm.verts.new((r*math.cos(i/n*2*math.pi),r*math.sin(i/n*2*math.pi),z)) for i in range(n)] if r>1e-6 else [bm.verts.new((0,0,z))])
    for a,b in zip(R,R[1:]):
        for i in range(n):
            j=(i+1)%n
            if len(a)==1 and len(b)>1:bm.faces.new((a[0],b[j],b[i]))
            elif len(b)==1 and len(a)>1:bm.faces.new((a[i],a[j],b[0]))
            elif len(a)>1:bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    M=Matrix.Translation(at)
    if axis:M=M@Vector((0,0,1)).rotation_difference(Vector(axis)).to_matrix().to_4x4()
    me.transform(M);return obj(me,name,mat,grp,bev)
def box(c,s,name,mat,bev=1.,grp='body',rot=None,seg=3):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();M=Matrix.Translation(c)
    if rot:M=M@rot.to_4x4()
    me.transform(M@Matrix.Diagonal((*s,1)));return obj(me,name,mat,grp,bev,seg)
def tube(pts,r,name,mat,grp='body',n=10,res=6):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=max(1,n//4);cu.use_fill_caps=True;cu.resolution_u=res;s=cu.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for b,p in zip(s.bezier_points,pts):b.co=p;b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);return obj(me,name,mat,grp)
AR=225/math.sqrt(2);random.seed(3)
# plates. bottom -14..-11.5, arms -11.5..-5.5, mid -5.5..-3, top 27.5..30
half=[(92,17),(70,30),(38,33),(16,24),(-16,24),(-38,33),(-70,30),(-92,17)]
out=rnd(half+[(x,-y) for x,y in half[::-1]],7)
slots=[rnd([(x-9,-7),(x+9,-7),(x+9,7),(x-9,7)],4) for x in(-58,58)]
plate(out,-12.75,2.5,'bottom','carbon',slots)
plate(out,-4.25,2.5,'mid','carbon',slots+[rnd([(-14,-9),(14,-9),(14,9),(-14,9)],4)])
top=rnd([(98,16),(84,27),(-84,27),(-98,16),(-98,-16),(-84,-27),(84,-27),(98,-16)],7)
plate(top,28.75,2.5,'top','carbon',[rnd([(x-11,-8),(x+11,-8),(x+11,8),(x-11,8)],4) for x in(-54,-18,18,54)])
for sx in(1,-1):
    for sy in(1,-1):
        d=Vector((sx,sy)).normalized();n=Vector((-d.y,d.x));C=d*225;q=[]
        for s,w in((26,11),(70,12.5),(150,9.5),(200,9.5)):q.append((s,w))
        L=[d*s+n*w for s,w in q];Rr=[d*s-n*w for s,w in q[::-1]];tip=[]
        for i in range(17):
            a=math.radians(152)*(1-2*i/16);tip.append(C+(d*math.cos(a)+n*math.sin(a))*21)
        pts=[tuple(p) for p in L]+[tuple(p) for p in tip]+[tuple(p) for p in Rr]
        plate(pts,-8.5,6,f'arm{sx}{sy}','carbon',[circ(*(C),5.2),rnd([tuple(d*a+n*b) for a,b in((88,-3.6),(134,-3.2),(134,3.2),(88,3.6))],3)])
        mx,my=C;g=f'm{sx}{sy}'
        # motor: base, windings, bell, shaft and nut. it stands on the arm at -5.5, propeller hub 16 to 22
        lathe([(0,-5.5),(15,-5.5),(16,-5),(16,-3.6),(9,-3),(9,1.5)],'mbase','metal',(mx,my,0),36)
        lathe([(8.6,-2.6),(8.6,6)],'mcore','black',(mx,my,0),24)
        for k in range(12):
            a=k/12*2*math.pi;box((mx+11.4*math.cos(a),my+11.4*math.sin(a),2.1),(5.2,3.9,6.2),'coil','copper',1.1,rot=Matrix.Rotation(a,3,'Z'),seg=2)
        lathe([(15.2,-2.3),(16.6,-2.3),(17,-1.9),(17,7.2),(16.6,8.8),(14.6,10.4),(7,11.6),(5.2,12.2),(5.2,15.6),(0,15.6)],'bell','black',(mx,my,0),48,g)
        lathe([(15.2,-2.3),(15.2,7),(14,9),(0,9)],'bellin','black',(mx,my,0),36,g)
        lathe([(17.02,3.1),(17.25,3.3),(17.25,5.4),(17.02,5.6)],'ring','blue',(mx,my,0),48,g)
        lathe([(0,30.2),(1.6,30),(2.5,29.2),(2.5,23)],'shaft','metal',(mx,my,0),16,g)
        lathe([(5.2,22),(5.2,22.6),(4.6,23),(4.6,26.4),(3.8,27.4),(2.5,27.4)],'nut','blue',(mx,my,0),6,g)
        # wires along the arm, on top of the carbon
        for w,o in(('black',-2.6),('black',0),('black',2.6)):
            tube([(*(d*200+n*o*1.2),-3.6),(*(d*170+n*o),-4.2),(*(d*100+n*(o+6)),-4.25),(*(d*62+n*(o+5)),-1.4),(*(d*36+n*(o+2)),-1.2),(*(d*25+n*o),-1.0)],1.15,'wire',w,n=8,res=4)
        # leg under the arm end, and its rubber foot
        lathe([(5.4,-11.5),(4.2,-14),(3.2,-46),(4.4,-50),(4.6,-52),(0,-52)],'leg','black',(*(d*205),0),20);lathe([(4.7,-49.5),(5.6,-51),(5.8,-54),(4.4,-56),(0,-56.4)],'foot','rubber',(*(d*205),0),20)
        for a in(45,135,225,315):
            q=C+Vector((math.cos(math.radians(a)),math.sin(math.radians(a))))*9.5;lathe([(0,-13.1),(2.4,-13.1),(2.7,-12.7),(2.7,-11.5)],'screw','metal',(q.x,q.y,0),12)
# standoffs with screw heads
for x in(-84,-36,36,84):
    for y in((15,-15) if abs(x)>60 else(25,-25)):
        lathe([(3,-3),(3.2,-2.6),(3.2,27.1),(3,27.5)],'post','blue',(x,y,0),18);lathe([(2.9,30),(2.9,30.9),(2.3,31.5),(1.3,31.5),(1.3,30.6),(0,30.6)] if abs(x)>60 else[(2.9,30),(2.7,30.3),(0,30.3)],'screw','metal',(x,y,0),16)
# electronics between the plates
for z,s in((1.2,36),(9.2,36),(17.2,30)):
    plate(rnd([(-s/2,-s/2),(s/2,-s/2),(s/2,s/2),(-s/2,s/2)],3),z,1.6,'board','pcb',bev=0)
    for k in range(9):
        x,y=random.uniform(-s/2+4,s/2-4),random.uniform(-s/2+4,s/2-4);u,v=random.choice(((5,5),(3,2),(2,3),(7,4)));box((x,y,z+.8+.6),(u,v,1.2),'chip','black' if random.random()<.75 else 'metal',.15,seg=1)
for x in(-15,15):
    for y in(-15,15):lathe([(1.5,-3),(1.5,20)],'peg','metal',(x,y,0),10)
box((-52,0,5),(30,24,16),'radio','black',1.5);box((-52,0,13.4),(20,14,.6),'label','white',.1,seg=1)
# camera in front, held by two cheeks, tilted up a little
tilt=Matrix.Rotation(math.radians(-12),3,'Y')
for y in(-13.2,13.2):plate(rnd([(78,-3),(112,0),(116,12),(108,24),(78,27.5)],5),0,2,'cheek','carbon',[circ(104,12,2.2)],bev=.3);o=P[-1][2];o.data.transform(Matrix.Translation((0,y,0))@Matrix.Rotation(math.pi/2,4,'X'))
box((104,0,12),(18,22,20),'cam','black',2.2,rot=tilt);ax=tilt@Vector((1,0,0));c=Vector((104,0,12))+ax*9
lathe([(0,0),(8.6,0),(8.6,7),(8.2,9),(7.4,9.6),(6.6,9.6),(6.4,7.6)],'barrel','black',c,36,axis=ax);lathe([(6.4,7.7),(4.6,8.8),(2.4,9.4),(0,9.6)],'lens','glass',c,32,axis=ax);lathe([(8.62,3),(8.9,3.2),(8.9,4.6),(8.62,4.8)],'lring','blue',c,36,axis=ax)
# position puck on a mast at the back, antennas, tail lights
tube([(-89,0,-1),(-112,0,14),(-135,0,46)],2.2,'mast','carbon');lathe([(0,46),(15,46),(16.5,47),(16.5,52),(15,55),(9,56.6),(0,57)],'puck','black',(-135,0,0),40);lathe([(3.4,56.75),(3.1,57.25),(0,57.35)],'dot','blue',(-135,0,0),20)
for y in(-1,1):tube([(-84,y*8,8),(-102,y*15,12),(-124,y*34,31),(-131,y*47,54)],1.5,'ant','black',n=8);tube([(-131,y*47,54),(-133.5,y*50,66)],2.6,'anttip','black',n=8)
for y in(-1,1):box((-96.5,y*9,2),(2.6,12,5),'tail','red',.6)
# the power plug at the back of the top plate and its lead
box((-101,11.5,24),(15,16,8.4),'plug','gold',1.2);tube([(-93.4,13.5,22.5),(-84,14,16),(-66,8,12),(-50,4,13)],2.3,'lead','red',n=10);tube([(-93.4,9.3,22.5),(-84,8.5,15),(-66,2,11.6),(-50,-1,13)],2.3,'lead','black',n=10)
box((0,0,30.85),(120,42,1.7),'pad','rubber',.4,seg=1)
# battery, one unit block on z=0..1. straps are part of it
def bat():
    box((0,0,.5),(1,1,1),'pack','wrap',.0,'bat')
# propeller: two blades with real twist, hub 16 to 22
def prop(sign,g):
    bm=bmesh.new();n=26;m=11;R0,R1=6.5,127
    for b in(0,1):
        rings=[]
        for i in range(n+1):
            t=i/n;r=R0+(R1-R0)*t;ch=(9+19*math.sin(min(1,t*1.35)*math.pi/2)-15*t**2.2)*(1 if t<.93 else math.sqrt(max(.02,1-((t-.93)/.07)**2)));pitch=math.atan(110/(2*math.pi*max(r,14)))*.92;th=max(.7,(3.6-2.7*t))*min(1,ch/10);rg=[]
            for j in range(m*2):
                u=j/m if j<m else 2-j/m;x=(u-.38)*ch;up=1 if j<=m else -1;y=.55*math.sin(u*math.pi)*ch*.055*2+up*th/2*(2.6*math.sqrt(max(u,0))*(1-u)*.95)*1.25
                X=x*math.cos(pitch)-y*math.sin(pitch);Z=-(x*math.sin(pitch))+y*math.cos(pitch)
                v=Vector((r,X*sign*1.,19+Z+1.6*t*t));v.rotate(Matrix.Rotation(b*math.pi,3,'Z'));rg.append(bm.verts.new(v))
            rings.append(rg)
        for a,c in zip(rings,rings[1:]):
            for j in range(m*2):bm.faces.new((a[j],a[(j+1)%(2*m)],c[(j+1)%(2*m)],c[j]))
        bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.01);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('blade');bm.to_mesh(me);bm.free();obj(me,'blade','prop',g)
    lathe([(2.6,15.7),(8.2,15.7),(8.8,16.3),(8.8,21.2),(8.2,22),(2.6,22)],'hub','prop',(0,0,0),32,g)
prop(1,'pa');prop(-1,'pb')
dg=bpy.context.evaluated_depsgraph_get();G={}
for name,mat,o,g in P:
    e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();v=np.array([w.co for w in me.vertices],float).reshape(-1,3);f=np.array([t.vertices for t in me.loop_triangles],int).reshape(-1,3)
    if len(f):G.setdefault(g,[]).append((name,(v,f),MAT[mat]))
import os;os.makedirs('out',exist_ok=True);pickle.dump(G,open('out/parts.pkl','wb'))
for g,l in G.items():print(g,len(l),'parts',sum(len(f) for _,(v,f),_ in l),'triangles')
