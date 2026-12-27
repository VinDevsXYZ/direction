# One hospital ward and its garden, seen from above with the roof off. Metres. x runs along the corridor to the garden, y away from us.
import bpy,math,random,sys,bmesh
from mathutils import Vector,noise,Matrix
A=sys.argv[1:];W,H,SPP=int(A[0]),int(A[1]),int(A[2]);OUT=A[3]
random.seed(11);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data;OBJ=[]
def N(t,ty,**k):
    n=t.nodes.new(ty)
    for a,v in k.items():
        if a in n.inputs:n.inputs[a].default_value=v
        else:setattr(n,a,v)
    return n
def ramp(t,src,stops):
    r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for i,(p,c) in enumerate(stops):e[i].position=p;e[i].color=(*c,1)
    t.links.new(src,r.inputs[0]);return r.outputs[0]
def mat(n,c,r=.6,me=0,c2=None,sc=3,r2=None,bump=0,bs=60,st=(1,1,1),**k):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    if c2:
        co=N(t,'ShaderNodeTexCoord');mp=N(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=st;t.links.new(co.outputs['Object'],mp.inputs[0]);n=N(t,'ShaderNodeTexNoise',Scale=sc,Detail=8.,Roughness=.62);t.links.new(mp.outputs[0],n.inputs['Vector'])
        t.links.new(ramp(t,n.outputs[0],[(.3,c),(.7,c2)]),b.inputs['Base Color']);r2=r2 or r*1.25;t.links.new(ramp(t,n.outputs[0],[(.3,(r,)*3),(.7,(min(r2,1),)*3)]),b.inputs['Roughness'])
        if bump:
            q=N(t,'ShaderNodeTexNoise',Scale=bs,Detail=5.);t.links.new(mp.outputs[0],q.inputs['Vector']);bp=N(t,'ShaderNodeBump',Strength=bump,Distance=.006);t.links.new(q.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def reg(o,n,grp):o.name=n;o['g']=grp or n;OBJ.append(o);return o
def box(n,c,s,m,bev=.012,rz=0,g=None,seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz));o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=min(bev,min(s)*.45);b.segments=seg;b.limit_method='ANGLE'
        for p in o.data.polygons:p.use_smooth=True
        o.modifiers.new('w','WEIGHTED_NORMAL')
    o.data.materials.append(m);return reg(o,n,g)
def cyl(n,c,r,h,m,rot=(0,0,0),g=None,v=28,bev=.004):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=c,rotation=rot,vertices=v);o=bpy.context.object
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=min(bev,r*.4,h*.4);b.segments=2;b.limit_method='ANGLE'
    for p in o.data.polygons:p.use_smooth=True
    if bev:o.modifiers.new('w','WEIGHTED_NORMAL')
    o.data.materials.append(m);return reg(o,n,g)
def tube(n,pts,r,m,g=None):
    cu=D.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts):p.co=(*q,1)
    o=D.objects.new(n,cu);S.collection.objects.link(o);cu.materials.append(m);return reg(o,n,g)
def soft(n,c,s,m,amp=.02,fr=6,puff=.5,g=None,rz=0,sub=48):
    # a cushion or a blanket: full in the middle, creased
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz));o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.subdivide(number_cuts=sub//3);bpy.ops.object.mode_set(mode='OBJECT')
    hx,hy,hz=s[0]/2,s[1]/2,s[2]/2
    for v in o.data.vertices:
        p=v.co;ex=1-abs(p.x)/hx;ey=1-abs(p.y)/hy;k=min(1,min(ex,ey)*4+.0);k=k*(2-k);f=1-puff+puff*k
        if p.z>0:p.z=p.z*f+amp*noise.noise(Vector((p.x*fr+c[0]*3,p.y*fr*.6+c[1],1)))*k+amp*.6*abs(noise.noise(Vector((p.x*fr*2.1+p.y*7,p.y*fr*.5,c[0]))))*k
        rr=.92+.08*min(1,max(ex,0)*9+0);
    for p in o.data.polygons:p.use_smooth=True
    b=o.modifiers.new('b','SUBSURF');b.levels=1;b.render_levels=1;o.data.materials.append(m);return reg(o,n,g)
WALL=1.25
floor=mat('floor',(.60,.68,.67),.30,0,(.67,.74,.73),.9,.42,.05,40);floor2=mat('floor2',(.66,.62,.54),.32,0,(.73,.69,.61),1.1,.45,.05,40);wall=mat('wall',(.80,.82,.80),.75,0,(.86,.87,.85),1.2,.8,.12,30);cut=mat('cut',(.06,.16,.20),.6);teal=mat('teal',(.10,.33,.33),.55,0,(.13,.38,.38),3)
wood=mat('wood',(.44,.28,.15),.45,0,(.56,.37,.21),4,.55,.15,30,(1,9,1));white=mat('white',(.84,.85,.85),.35);steel=mat('steel',(.62,.63,.64),.28,1);rub=mat('rub',(.03,.03,.035),.6);dark=mat('dark',(.05,.07,.08),.35)
linen=mat('linen',(.86,.87,.88),.9,0,(.92,.92,.92),9,1,.3,220,(1,1,1),Sheen_Weight=.3,Subsurface_Weight=.12,Subsurface_Scale=.01);blank=mat('blanket',(.13,.40,.42),.95,0,(.18,.48,.50),12,1,.5,260,(1,1,1),Sheen_Weight=.5);blank2=mat('blanket2',(.55,.62,.66),.95,0,(.63,.69,.72),12,1,.5,260,Sheen_Weight=.5)
curt=mat('curtain',(.50,.66,.66),.9,0,(.57,.72,.72),3,.95,.2,200,Subsurface_Weight=.25,Subsurface_Scale=.02);glass=mat('glass',(.75,.88,.88),.05,0,Transmission_Weight=.92,IOR=1.2,Alpha=.35)
# --- shell
box('slab',(5.75,4.45,-.16),(11.7,9.3,.30),mat('slab',(.42,.44,.44),.8),.01)
box('floor corridor',(5.6,4.2,.0),(11.2,2.1,.02),floor2,.0,g='shell')
for i,x in enumerate((.05,3.8,7.55)):box('floor room',(x+1.8,7.05,.0),(3.6,3.5,.02),floor,.0,g='shell')
box('floor front',(5.6,1.55,.0),(11.2,3.1,.02),floor,.0,g='shell')
def wl(x0,y0,x1,y1,h=WALL,t=.14):
    c=((x0+x1)/2,(y0+y1)/2);s=(abs(x1-x0)+t if abs(x1-x0)>1e-6 else t,abs(y1-y0)+t if abs(y1-y0)>1e-6 else t);box('wall',(*c,h/2+.01),(*s,h),wall,.006,g='shell');box('cut',(*c,h+.016),(s[0]-.004,s[1]-.004,.014),cut,.0,g='shell')
wl(-.07,-.05,-.07,8.95);wl(.07,8.95,11.2,8.95);wl(11.34,5.35,11.34,8.95);wl(11.34,-.05,11.34,3.05);
for x in(3.72,7.47):wl(x,5.42,x,8.81)
# corridor walls with door openings (1.2 m)
for a,b in((.07,2.25),(3.45,6.0),(7.2,9.75),(10.95,11.2)):wl(a,5.28,b,5.28)
wl(-.0,-.05,11.2,-.05,.42)           # low front wall so we can see in
wl(.07,3.05,3.3,3.05,.9)
wl(8.6,3.05,11.2,3.05,.9);wl(8.6,.09,8.6,2.91,.9)
# handrails and skirting along the corridor
for a,b in((.15,2.2),(3.5,5.95),(7.25,9.7)):
    tube('rail',[(a,5.155,.88),(b,5.155,.88)],.021,wood,g='shell');box('band',((a+b)/2,5.2,.30),(b-a,.012,.5),teal,.0,g='shell')
# glass door to the garden, standing open
for y,r in((3.17,0),(5.23,0)):box('door post',(11.34,y,1.05),(.12,.09,2.1),steel,.006,g='door')
box('door head',(11.34,4.2,2.13),(.12,2.15,.08),steel,.006,g='door')
for y,sg in((3.24,-1),(5.16,1)):
    box('door leaf',(11.88,y,1.03),(.94,.035,1.94),glass,.004,g='door%d'%sg)
    for x in(11.43,12.33):box('door stile',(x,y,1.03),(.05,.05,1.98),steel,.006,g='door%d'%sg)
    for z in(.08,2.0):box('door rail',(11.88,y,z),(.86,.05,.07),steel,.006,g='door%d'%sg)
# --- a bed, head against the back wall
def bed(x,y,m,g,sleep=True):
    L,w=2.06,.92
    for dx in(-.36,.36):
        for dy in(-.86,.86):
            cyl('wheel',(x+dx,y+dy,.075),.065,.035,rub,(0,math.pi/2,0),g);cyl('fork',(x+dx,y+dy,.20),.018,.19,steel,g=g)
    box('bed frame',(x,y,.34),(w-.06,L-.04,.09),white,.02,g=g);box('mattress',(x,y,.485),(w-.04,L-.08,.17),mat('mt',(.70,.74,.76),.8),.045,g=g,seg=5);soft('sheet',(x,y+.02,.585),(w-.05,L-.10,.05),linen,.006,4,.3,g)
    box('head',(x,y+L/2+.012,.72),(w,.045,.62),wood,.03,g=g);box('foot',(x,y-L/2-.012,.62),(w,.045,.44),wood,.03,g=g)
    soft('pillow',(x,y+.74,.68),(.62,.40,.17),linen,.018,7,.75,g)
    if sleep:soft('blanket',(x,y-.32,.645),(w+.02,1.28,.10),m,.035,5,.35,g);soft('fold',(x,y+.30,.69),(w+.0,.26,.065),linen,.012,7,.5,g)
    else:
        soft('blanket',(x-.02,y-.62,.655),(w+.0,.66,.13),m,.05,7,.5,g,rz=.05);soft('fold',(x+.05,y-.20,.665),(w-.14,.30,.10),linen,.035,9,.6,g,rz=-.10)
    for sx in(-1,1):
        X=x+sx*(w/2+.022);tube('side rail',[(X,y+.08,.40),(X,y+.08,.80),(X,y+.16,.86),(X,y+.62,.86),(X,y+.70,.80),(X,y+.70,.40)],.013,steel,g=g)
def cabinet(x,y,g,jug=True):
    box('cab',(x,y,.40),(.44,.42,.72),white,.015,g=g);box('cab top',(x,y,.775),(.47,.45,.03),wood,.01,g=g);box('drawer',(x,y-.214,.60),(.38,.012,.18),mat('dr',(.78,.82,.82),.4),.004,g=g);box('hand',(x,y-.226,.60),(.12,.014,.014),steel,.004,g=g)
    if jug:cyl('jug',(x-.10,y+.05,.866),.045,.15,mat('jug',(.70,.86,.92),.1,0,Transmission_Weight=.7),g=g);cyl('cup',(x+.08,y-.06,.838),.032,.092,white,g=g)
def drip(x,y,g):
    for a in range(5):t=a*2*math.pi/5;tube('leg',[(x,y,.10),(x+.27*math.cos(t),y+.27*math.sin(t),.055)],.013,steel,g=g);cyl('cast',(x+.27*math.cos(t),y+.27*math.sin(t),.0355),.024,.022,rub,(math.pi/2,0,0),g)
    cyl('pole',(x,y,.98),.012,1.78,steel,g=g);tube('hook',[(x-.13,y,1.90),(x-.13,y,1.86),(x+.13,y,1.86),(x+.13,y,1.90)],.007,steel,g=g);soft('bag',(x+.13,y,1.70),(.12,.045,.24),mat('bag',(.85,.92,.95),.15,0,Transmission_Weight=.6),.004,9,.2,g,sub=18);box('pump',(x,y-.055,1.18),(.15,.09,.20),mat('pump',(.55,.62,.66),.4),.02,g=g);box('pump face',(x,y-.103,1.20),(.10,.006,.06),mat('pf',(.02,.10,.09),.2,0,Emission_Color=(.1,.9,.6,1),Emission_Strength=.35),.0,g=g)
def curtain(x,y0,y1,g):
    vs=[];fs=[];n=150;z0,z1=.22,1.95
    for i in range(n+1):
        t=i/n;y=y0+(y1-y0)*t;dx=.050*math.sin(t*2*math.pi*9)+.012*math.sin(t*37)
        for j in range(9):z=z0+(z1-z0)*j/8;k=1.25-.45*j/8;vs.append((x+dx*k,y+.018*math.sin(t*2*math.pi*18)*k,z))
    for i in range(n):
        for j in range(8):a=i*9+j;fs.append((a,a+1,a+10,a+9))
    me=D.meshes.new('curtain');me.from_pydata(vs,[],fs);o=D.objects.new('curtain',me);S.collection.objects.link(o);me.materials.append(curt)
    for p in me.polygons:p.use_smooth=True
    so=o.modifiers.new('s','SOLIDIFY');so.thickness=.006;reg(o,'curtain',g);tube('track',[(x,y0-.05,1.985),(x,y1+.08,1.985)],.014,steel,g=g)
def chair(x,y,rz,g,m=teal):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z');q=[]
    def P(a):return tuple(M@Vector(a))
    for sx in(-.24,.24):tube('ch leg',[P((sx,-.23,.012)),P((sx,-.23,.62)),P((sx,.20,.62)),P((sx,.26,.012))],.014,steel,g=g)
    c=P((0,-.02,.42));soft('seat',c,(.44,.46,.12),m,.004,5,.35,g,rz=rz);c=P((0,.215,.72));soft('back',c,(.44,.09,.44),m,.004,5,.25,g,rz=rz)
    for z in(.36,):tube('bar',[P((-.24,-.23,z)),P((.24,-.23,z))],.010,steel,g=g);tube('bar',[P((-.24,.238,z)),P((.24,.238,z))],.010,steel,g=g)
bed(1.15,7.72,blank2,'bed1');bed(4.95,7.72,blank,'bed2',False);bed(8.70,7.72,blank2,'bed3');bed(10.45,7.72,blank,'bed4')
bed(2.88,7.72,blank,'bed0',False)
cabinet(.35,8.50,'cab1');cabinet(2.02,8.50,'cab0');cabinet(4.16,8.50,'cab2');cabinet(7.88,8.50,'cab3',False);cabinet(9.58,8.50,'cab4')
drip(1.98,7.35,'drip1');drip(9.60,7.30,'drip2');curtain(2.02,6.35,7.05,'cur1');curtain(9.60,6.10,6.95,'cur2')
chair(6.35,7.85,.0-.35,'chair2');chair(6.35,6.6,-1.2,'chair3');box('table',(5.95-.02,7.25,.70),(.62,.62,.03),wood,.01,g='tab');cyl('table leg',(5.93,7.25,.36),.03,.65,steel,g='tab');cyl('table foot',(5.93,7.25,.025),.20,.022,steel,g='tab')
# flowers on that table
cyl('vase',(5.93,7.25,.785),.045,.14,mat('vase',(.75,.55,.35),.25),g='tab')
for k in range(9):
    a=k*2.4;r=.035+.05*random.random();z=.98+.10*random.random();tube('stem',[(5.93,7.25,.80),(5.93+r*math.cos(a),7.25+r*math.sin(a),z)],.0035,mat('stem',(.10,.25,.08),.6),g='tab');bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.032,location=(5.93+r*math.cos(a),7.25+r*math.sin(a),z));o=bpy.context.object;o.scale=(1,1,.6);o.data.materials.append(mat('fl%d'%k,random.choice([(.85,.62,.12),(.85,.80,.72),(.80,.35,.28)]),.7));reg(o,'flower','tab')
# --- nurses' desk
box('desk front',(5.95,2.62,.562),(3.9,.09,1.10),teal,.012,g='desk');box('desk ledge',(5.95,2.62,1.125),(4.0,.30,.035),wood,.012,g='desk');box('desk top',(5.95,2.14,.74),(3.8,.76,.035),white,.01,g='desk')
for x in(4.09,7.81):box('desk side',(x,2.16,.3715),(.05,.80,.72),white,.01,g='desk')
for i,x in enumerate((5.0,6.7)):
    box('mon foot',(x,2.22,.765),(.24,.17,.014),dark,.006,g='desk');cyl('mon neck',(x,2.27,.86),.018,.18,dark,g='desk');box('mon',(x,2.25,1.08),(.56,.028,.33),dark,.01,g='desk');box('screen',(x,2.234,1.08),(.53,.004,.30),mat('scr%d'%i,(.01,.05,.06),.2,0,Emission_Color=(.35,.85,.82,1),Emission_Strength=.9),.0,g='desk');box('keyb',(x,1.98,.768),(.42,.14,.018),white,.006,g='desk')
box('papers',(5.86,2.05,.764),(.21,.297,.012),white,.002,.25,g='desk');cyl('mug',(5.62,2.20,.805),.038,.09,mat('mug',(.62,.24,.16),.3),g='desk');cyl('pencup',(7.35,2.25,.81),.036,.10,dark,g='desk')
def office(x,y,rz,g):
    for a in range(5):t=a*2*math.pi/5+rz;tube('oleg',[(x,y,.12),(x+.29*math.cos(t),y+.29*math.sin(t),.075)],.018,dark,g=g);cyl('ocast',(x+.29*math.cos(t),y+.29*math.sin(t),.0415),.030,.03,rub,(math.pi/2,0,t),g)
    cyl('ocol',(x,y,.27),.024,.32,steel,g=g);soft('oseat',(x,y,.47),(.48,.47,.12),blank,.003,4,.35,g,rz=rz);b=Vector((-math.sin(rz),math.cos(rz)))*-.24;tube('oarm',[(x,y,.40),(x+b.x*1.1,y+b.y*1.1,.42),(x+b.x*1.2,y+b.y*1.2,.62)],.016,dark,g=g);soft('oback',(x+b.x*1.02,y+b.y*1.02,.80),(.44,.09,.48),blank,.003,4,.25,g,rz=rz)
office(5.0,1.30,.25,'o1');office(6.72,1.26,-.3,'o2')
# shelves and trolley at the front left, linen cupboard on the right
box('shelf back',(1.7,.20,.62),(2.9,.03,1.2),white,.005,g='shelf')
for z in(.10,.48,.86,1.2):box('shelf',(1.7,.37,z),(2.9,.34,.025),wood,.004,g='shelf')
for x in(.26,1.7,3.14):box('shelf end',(x,.37,.62),(.025,.34,1.2),wood,.004,g='shelf')
for z in(.1125,.4925,.8725):
    x=.34
    while x<2.98:
        w=random.uniform(.16,.34);
        if abs(x+w-1.7)<.03 or x<1.7<x+w:x=1.73;continue
        if x+w>3.1:break
        h=random.uniform(.16,.27);box('bin',(x+w/2,.37,z+h/2+.001),(w-.02,.26,h),random.choice([teal,linen,blank2,mat('bn',(.70,.72,.70),.5),mat('bn2',(.75,.62,.42),.6)]),.012,g='bin%f'%(x+z));x+=w+.02
def trolley(x,y,g):
    for dx in(-.33,.33):
        for dy in(-.20,.20):cyl('tw',(x+dx,y+dy,.0565),.045,.025,rub,(math.pi/2,0,0),g);cyl('tp',(x+dx,y+dy,.50),.012,.80,steel,g=g)
    for z in(.22,.55,.90):box('tray',(x,y,z),(.74,.48,.025),steel,.008,g=g)
    tube('push',[(x+.37,y-.18,.90),(x+.46,y-.18,.98),(x+.46,y+.18,.98),(x+.37,y+.18,.90)],.012,steel,g=g)
    for k,(dx,c) in enumerate(((-.22,teal),(-.02,white),(.18,blank2))):box('box',(x+dx,y+.05,.975+.0),(.15,.22,.12),c,.01,g=g)
    soft('towels',(x-.08,y,.63),(.44,.32,.13),linen,.01,8,.3,g,sub=18)
trolley(7.0,4.72+.0,'tro');trolley(1.9,2.05,'tro2')
for i in range(2):box('cupboard',(9.35+i*.92,.62,.52),(.90,.55,1.0),white,.012,g='cup%d'%i);box('cupdoor',(9.35+i*.92,.90,.53),(.84,.014,.92),mat('cd',(.72,.80,.80),.4),.006,g='cup%d'%i);box('cuph',(9.35+i*.92+(.34 if i==0 else -.34),.915,.56),(.018,.018,.18),steel,.004,g='cup%d'%i)
for i,(dx,c) in enumerate(((-.25,linen),(.05,blank),(.95,blank2))):soft('stack',(9.35+dx,.62,1.09),(.26,.40,.13),c,.006,6,.3,'st%d'%i,sub=18)
box('gloves',(9.35+1.28,.66,1.075),(.13,.24,.09),teal,.008,g='st9')
chair(9.6,2.2,math.pi*.5,'chair5',blank2);chair(9.6,1.45+.05,math.pi*.5,'chair6',blank2)
# the two white boxes that catch the signal, on the corridor wall
for x in(1.2,8.4):box('ap',(x,5.19,1.13),(.20,.034,.20),white,.03,g='shell');cyl('apl',(x+.06,5.168,1.06),.007,.006,mat('apg',(.0,.3,.2),.4,0,Emission_Color=(.1,1,.7,1),Emission_Strength=6),(math.pi/2,0,0),g='shell',bev=0)
# plant by the desk
def plant(x,y,g,h=1.0):
    cyl('pot',(x,y,.20),.17,.38,mat('pot',(.55,.53,.50),.7),g=g);cyl('soil',(x,y,.385),.15,.02,mat('soil',(.05,.035,.025),1),g=g,bev=0)
    lf=mat('leaf',(.05,.17,.06),.45,0,(.10,.27,.09),5,.5,Subsurface_Weight=.1);vs=[];fs=[]
    for k in range(34):
        a=k*2.399;tl=.55+.45*random.random();le=h*.75*tl;w=.055;b=len(vs)
        for i in range(9):
            t=i/8;rr=le*(t*.75);z=.40+h*.95*tl*(t-.62*t*t)*1.25;ww=w*math.sin(math.pi*min(1,t*.93+.06))
            c=Vector((x+rr*math.cos(a),y+rr*math.sin(a),z));sd=Vector((-math.sin(a),math.cos(a),0));vs+= [tuple(c-sd*ww+Vector((0,0,.012))),tuple(c),tuple(c+sd*ww+Vector((0,0,.012)))]
        for i in range(8):q=b+i*3;fs+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
    me=D.meshes.new('leaves');me.from_pydata(vs,[],fs);o=D.objects.new('leaves',me);S.collection.objects.link(o);me.materials.append(lf)
    for p in me.polygons:p.use_smooth=True
    reg(o,'leaves',g)
plant(3.62,2.55,'plant1');plant(10.55,3.60,'plant2',.62)
# --- the garden
X0,X1,Y0,Y1=11.65,19.4,-.2,9.1
soil=mat('ground',(.10,.13,.05),1,0,(.17,.20,.08),2.2,1);box('ground',((X0+X1)/2,(Y0+Y1)/2,-.16),(X1-X0,Y1-Y0,.30),soil,.01)
pav=mat('pave',(.50,.46,.40),.85,0,(.62,.58,.51),2.5,.95,.5,45)
def onpath(x,y):
    a=(3.35<y<5.05 and x<16.9);b=((x-16.3)**2+(y-4.75)**2)<1.62**2;return a or b
random.seed(5)
for i in range(9):
    for j in range(3):
        x=11.98+i*.565;y=3.64+j*.565
        if (x-16.3)**2+(y-4.75)**2>1.98**2:box('slab p',(x+random.uniform(-.004,.004),y,.014),(.55,.55,.045),pav,.012,random.uniform(-.006,.006),g='paving')
for r,n in((.34,1),(.85,9),(1.42,16)):
    for k in range(n):
        if n==1:cyl('round',(16.3,4.75,.014),.42,.045,pav,g='paving',v=48,bev=.01);continue
        a0=2*math.pi*k/n;a1=2*math.pi*(k+1)/n;ri,ro=(.45,1.02) if n==9 else (1.05,1.62);gp=.013;vs=[];m=8
        for z in(-.008,.036):
            for q in range(m+1):t=a0+gp/ro+(a1-a0-2*gp/ro)*q/m;vs.append((16.3+ro*math.cos(t),4.75+ro*math.sin(t),z))
            for q in range(m+1):t=a1-gp/ri-(a1-a0-2*gp/ri)*q/m;vs.append((16.3+ri*math.cos(t),4.75+ri*math.sin(t),z))
        L=2*(m+1);fs=[tuple(range(L,2*L)),tuple(range(L-1,-1,-1))]+[(q,(q+1)%L,L+(q+1)%L,L+q) for q in range(L)];me=D.meshes.new('seg');me.from_pydata(vs,[],fs);o=D.objects.new('seg',me);S.collection.objects.link(o);me.materials.append(pav);b=o.modifiers.new('b','BEVEL');b.width=.01;b.segments=2;b.limit_method='ANGLE';reg(o,'seg','paving')
# grass: real blades
gm=mat('grass',(.10,.23,.045),.6,0,(.20,.36,.08),1.4,.7,Subsurface_Weight=.15,Subsurface_Scale=.01)
vs=[];fs=[]
for k in range(int(A[4]) if len(A)>4 else 120000):
    x=random.uniform(X0+.03,X1-.03);y=random.uniform(Y0+.03,Y1-.03)
    if onpath(x,y) or (x<12.5 and 3.0<y<5.4) or y>8.35 or x>18.75 or (x-17.6)**2+(y-7.1)**2<.25**2:continue
    h=.045+.05*random.random()+.02*noise.noise(Vector((x*1.5,y*1.5,0)));a=random.uniform(0,6.283);w=.0045;lx,ly=random.gauss(0,.022),random.gauss(0,.022);b=len(vs);c,s=math.cos(a)*w,math.sin(a)*w
    vs+=[(x-c,y-s,-.012),(x+c,y+s,-.012),(x+lx*.5+c*.7,y+ly*.5+s*.7,h*.6),(x+lx*.5-c*.7,y+ly*.5-s*.7,h*.6),(x+lx,y+ly,h)];fs+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4)]
me=D.meshes.new('grass');me.from_pydata(vs,[],fs);o=D.objects.new('grass',me);S.collection.objects.link(o);me.materials.append(gm);o['g']='grass'
# hedge round two sides
def leaves(n,pts,size,m,g):
    vs=[];fs=[]
    for p in pts:
        q=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(.6,.8))).normalized();u=q.orthogonal().normalized();u=(Matrix.Rotation(random.uniform(0,6.28),3,q)@u);v=q.cross(u);l=size*random.uniform(.7,1.3);w=l*.5;b=len(vs);p=Vector(p)
        vs+=[tuple(p),tuple(p+u*l*.45+v*w*.5+q*l*.08),tuple(p+u*l),tuple(p+u*l*.45-v*w*.5+q*l*.08)];fs+=[(b,b+1,b+2),(b,b+2,b+3)]
    me=D.meshes.new(n);me.from_pydata(vs,[],fs);o=D.objects.new(n,me);S.collection.objects.link(o);me.materials.append(m);return reg(o,n,g)
hl=mat('hedge',(.035,.11,.03),.5,0,(.085,.21,.055),3,.6,Subsurface_Weight=.1,Subsurface_Scale=.01);hd=mat('hedgein',(.012,.03,.01),1)
def hedge(x0,x1,y0,y1,h,g):
    box('hedge core',((x0+x1)/2,(y0+y1)/2,h/2-.03),(x1-x0-.16,y1-y0-.16,h-.1),hd,.05,g=g);p=[]
    area=((x1-x0)*(y1-y0)+2*h*((x1-x0)+(y1-y0)))
    for k in range(int(area*2600)):
        f=random.random()*area
        if f<(x1-x0)*(y1-y0):q=[random.uniform(x0,x1),random.uniform(y0,y1),h]
        else:
            z=random.uniform(.02,h)
            if random.random()<(x1-x0)/((x1-x0)+(y1-y0)):q=[random.uniform(x0,x1),random.choice((y0,y1)),z]
            else:q=[random.choice((x0,x1)),random.uniform(y0,y1),z]
        n=noise.noise(Vector((q[0]*2.4,q[1]*2.4,q[2]*2.4)))*.10;c=Vector(((x0+x1)/2 if x1-x0<y1-y0 else q[0],(y0+y1)/2 if y1-y0<=x1-x0 else q[1],h*.5));d=(Vector(q)-c).normalized();p.append(Vector(q)+d*(n-.06-.07*random.random()))
    leaves('hedge',p,.055,hl,g)
hedge(11.75,19.3,8.45,9.05,1.15,'hedge1');hedge(18.8,19.35,.0,8.38,1.0,'hedge2')
# a tree: trunk that forks, leaf clouds on the twigs
bark=mat('bark',(.16,.11,.075),.9,0,(.26,.19,.13),6,.95,.8,40,(4,4,1));tips=[]
def branch(p,d,l,r,dep):
    pts=[p];q=Vector(p);dd=Vector(d).normalized();n=6
    for i in range(n):dd=(dd+Vector((random.gauss(0,.10),random.gauss(0,.10),.05+random.gauss(0,.05)))).normalized();q=q+dd*l/n;pts.append(q.copy())
    cu=D.curves.new('br','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=3;sp=cu.splines.new('POLY');sp.points.add(n)
    for i,(a,b) in enumerate(zip(sp.points,pts)):a.co=(*b,1);a.radius=r*(1-.45*i/n)
    o=D.objects.new('br',cu);S.collection.objects.link(o);cu.materials.append(bark);reg(o,'branch','tree')
    if dep==0:tips.extend(pts[2:]);return
    for k in range(3 if dep>1 else 4):
        a=random.uniform(0,6.283);t=.62;e=(dd*(1-t*.55)+Vector((math.cos(a),math.sin(a),.15))*t).normalized();branch(pts[-1] if k else pts[-2],e,l*random.uniform(.62,.78),r*.55,dep-1)
random.seed(21);branch((17.6,7.1,-.05),(0,0,1),1.15,.085,3)
lp=[]
for t in tips:
    for k in range(64):v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,.8)));lp.append(t+v*.17)
leaves('tree leaves',lp,.075,mat('tleaf',(.10,.24,.05),.5,0,(.22,.38,.10),2.5,.6,Subsurface_Weight=.2,Subsurface_Scale=.02),'tree')
# flower bed along the building
random.seed(9);box('bedsoil',(12.15,6.95,.0),(.8,2.7,.05),mat('sl',(.05,.035,.022),1,0,(.09,.06,.04),9,1,.8,60),.02,g='fbed');fp=[]
for k in range(1500):fp.append((random.uniform(11.85,12.45),random.uniform(5.75,8.15),.05+random.random()*.22))
leaves('bed leaves',fp,.075,hl,'fbed')
for c,cn in(((.80,.30,.32),'p'),((.88,.80,.62),'w'),((.55,.35,.70),'v')):
    m=mat('bl'+cn,c,.6,0,Subsurface_Weight=.2);fp=[]
    for k in range(42):
        q=Vector((random.uniform(11.88,12.42),random.uniform(5.75,8.15),.27+random.random()*.08))
        for z in range(9):fp.append(q+Vector((random.gauss(0,.012),random.gauss(0,.012),random.gauss(0,.01))))
    leaves('bloom'+cn,fp,.038,m,'fbed')
# the bench
bx,by=16.3,5.62
for i in range(4):box('slat',(bx,by-.21+i*.115,.445),(1.55,.095,.028),wood,.008,g='bench')
for i in range(3):box('bslat',(bx,by+.255+i*.022,.58+i*.125),(1.55,.026,.095),wood,.008,g='bench')
for sx in(-.62,.62):
    X=bx+sx;tube('b leg',[(X,by-.20,.0385),(X,by-.22,.42),(X,by+.20,.42),(X,by+.30,.88)],.020,dark,g='bench');tube('b leg2',[(X,by+.19,.42),(X,by+.27,.042)],.020,dark,g='bench')
bpy.ops.mesh.primitive_plane_add(size=60,location=(9,4,-.312));o=bpy.context.object;o.is_shadow_catcher=True;o.name='catcher'
# --- light and camera
w=D.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.72,.84,1,1);bg.inputs[1].default_value=.72
l=D.lights.new('sun','SUN');l.energy=5.2;l.color=(1,.90,.76);l.angle=math.radians(1.6);o=D.objects.new('sun',l);S.collection.objects.link(o);o.rotation_euler=Vector((.62,-.42,.78)).to_track_quat('Z','Y').to_euler()
c=D.cameras.new('c');cam=D.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam;c.type='ORTHO';T=Vector((9.55,4.35,.35));az,el=math.radians(-17),math.radians(47);d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)));cam.location=T+d*40;cam.rotation_euler=d.to_track_quat('Z','Y').to_euler();c.ortho_scale=21.9;c.clip_end=100
R=S.render;R.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=7;C.diffuse_bounces=4;C.transparent_max_bounces=8;C.sample_clamp_indirect=6;C.caustics_reflective=False;C.caustics_refractive=False
R.film_transparent=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.25;R.resolution_x,R.resolution_y=W,H;R.filepath=OUT
if __name__=='__main__':
    bpy.context.view_layer.update()
    # where a few floor points land in the picture, so the page can move the patient over it
    from bpy_extras.object_utils import world_to_camera_view as wc
    import json
    P={k:[round(v,5) for v in wc(S,cam,Vector(p))[:2]] for k,p in {'o':(0,0,0),'x':(1,0,0),'y':(0,1,0),'z':(0,0,1)}.items()};json.dump(P,open('/home/claude/build/away/out/map.json','w'));print('MAP',P)
    if OUT!='none':bpy.ops.render.render(write_still=True)
