# What is outside each window. Same lawn, same tree, seven months.
import sys;sys.path.insert(0,'/home/claude/build/ward')
from geo import *
import numpy as np
month=sys.argv[1];W_=int(sys.argv[2]) if len(sys.argv)>2 else 2048;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 96
s=reset();R=random.Random(7);N=np.random.default_rng(7)
def nmat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;return m,t,t.nodes['Principled BSDF']
def noise(t,scale,det=6,rough=.6,co=None):
    q=t.nodes.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=scale;q.inputs['Detail'].default_value=det;q.inputs['Roughness'].default_value=rough
    c=t.nodes.new('ShaderNodeTexCoord');t.links.new(c.outputs['Object'],q.inputs['Vector']);return q
def ramp(t,src,stops):
    r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for a,(p,c) in zip(e,stops):a.position=p;a.color=(*c,1)
    t.links.new(src,r.inputs[0]);return r
def up(t,a,b,lo,hi):  # colour b on faces that look up
    g=t.nodes.new('ShaderNodeNewGeometry');x=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(g.outputs['Normal'],x.inputs[0]);mr=t.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=lo;mr.inputs[2].default_value=hi;t.links.new(x.outputs[2],mr.inputs[0])
    mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(mr.outputs[0],mx.inputs[0]);t.links.new(a,mx.inputs[6]);mx.inputs[7].default_value=(*b,1);return mx.outputs[2]
snow=month=='jan';frost=month=='dec'
G=dict(sep=[(.055,.10,.018),(.10,.15,.03)],oct=[(.07,.10,.02),(.13,.14,.035)],nov=[(.06,.08,.025),(.10,.10,.035)],dec=[(.22,.27,.2),(.36,.40,.35)],jan=[(.80,.84,.9),(.88,.9,.94)],feb=[(.055,.07,.025),(.09,.09,.035)],mar=[(.06,.13,.018),(.12,.20,.03)])[month]
# ground
gx=np.linspace(-2,160,160)**1;gy=np.linspace(-130,130,200)
def hz(x,y):return -.35+ .012*max(0,x-6)+.16*math.sin(x*.19+1)*math.cos(y*.13)*min(1,max(0,x-3)/8)
v=[(x,y,hz(x,y)) for x in gx for y in gy];n2=len(gy);f=[(i*n2+j,(i+1)*n2+j,(i+1)*n2+j+1,i*n2+j+1) for i in range(len(gx)-1) for j in range(n2-1)]
m,t,b=nmat('ground');q=noise(t,1.3,9,.7);r=ramp(t,q.outputs[0],[(.3,G[0]),(.7,G[1])]);t.links.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.95;b.inputs['Specular IOR Level'].default_value=.15
bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.35 if not snow else .12;bp.inputs['Distance'].default_value=.08;q2=noise(t,14 if not snow else 2.5,8,.75);t.links.new(q2.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
g=mesh('ground',v,f,m)
for p in g.data.polygons:p.use_smooth=True
# grass blades
def blades(n,x0,x1,hgt,cols,name,wid=.006):
    x=x0+(x1-x0)*N.random(n)**1.5;y=(N.random(n)-.5)*2*(x*3.2+5);z=np.array([hz(a,b) for a,b in zip(x,y)]);a=N.random(n)*6.283;h=hgt*(.5+N.random(n)*.8);l=h*(.3+.6*N.random(n));wd=wid*(1+x/5)
    dx,dy=np.cos(a),np.sin(a);P=np.stack([np.stack([x-dy*wd,y+dx*wd,z-.01],1),np.stack([x+dy*wd,y-dx*wd,z-.01],1),np.stack([x+dx*l,y+dy*l,z+h],1)],1).reshape(-1,3)
    me=bpy.data.meshes.new(name);me.from_pydata(P.tolist(),[],[(3*i,3*i+1,3*i+2) for i in range(n)]);o=link(bpy.data.objects.new(name,me))
    m,t,b=nmat(name);q=t.nodes.new('ShaderNodeNewGeometry');r=ramp(t,q.outputs['Random Per Island'],[(0,cols[0]),(1,cols[1])]);t.links.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6;b.inputs['Transmission Weight'].default_value=0;me.materials.append(m)
if not snow:blades(330000,1.2,30,.05,[tuple(c*.9 for c in G[0]),tuple(c*1.25 for c in G[1])],'grass')
# tree
segs=[];tips=[]
def grow(p,d,r,l,lev):
    n=5 if lev<3 else 4;pts=[(p.copy(),r)]
    for i in range(n):
        d=(d+Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)+.25))*(.09+.035*lev)).normalized();p=p+d*(l/n);r2=r*(1-.45*(i+1)/n);pts.append((p.copy(),r2))
        if lev>=1 and lev<5 and R.random()<.75:side(p,d,r2,l,lev)
        if lev>=3:tips.append((p.copy(),d.copy()))
    segs.append(pts)
    if lev<5:
        for _ in range(3 if lev==0 else 2):side(p,d,pts[-1][1]*1.25,l,lev,True)
def side(p,d,r,l,lev,top=False):
    a=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)));a=(a-d*a.dot(d)).normalized();ang=math.radians(R.uniform(22,42) if top else R.uniform(38,65));e=(d*math.cos(ang)+a*math.sin(ang)).normalized()
    if r<.0025:return
    grow(p,e,r*.72,l*R.uniform(.62,.82),lev+1)
def tree(at,sc,seed):
    global segs,tips;R.seed(seed);segs=[];tips=[];grow(Vector((0,0,-.1)),Vector((0,.02,1)),.17,2.3,0)
    cu=bpy.data.curves.new('tree','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=2
    for pts in segs:
        sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
        for q,(p,r) in zip(sp.points,pts):q.co=(*p,1);q.radius=max(r,.004)
    o=link(bpy.data.objects.new('tree',cu));cu.materials.append(BARK);o.location=at;o.scale=(sc,)*3;o.rotation_euler=(0,0,seed);lo=None
    dens=dict(sep=5,oct=3.4,nov=.12,dec=0,jan=0,feb=0,mar=3.2)[month]
    if dens:
        k=int(len(tips)*dens);idx=N.integers(0,len(tips),k);P=np.array([tuple(tips[i][0]) for i in idx])+N.normal(0,.085,(k,3));u=N.normal(0,1,(k,3))+[0,0,-.5];u/=np.linalg.norm(u,axis=1)[:,None];w=np.cross(u,N.normal(0,1,(k,3)));w/=np.linalg.norm(w,axis=1)[:,None]
        sz=(.034 if month=='mar' else .062)*(.7+.6*N.random(k))[:,None]
        nn=np.cross(u,w);V=np.stack([P,P+u*sz*.45+w*sz*.42+nn*sz*.1,P+u*sz*1.25,P+u*sz*.45-w*sz*.42+nn*sz*.1],1).reshape(-1,3)
        me=bpy.data.meshes.new('lv');me.from_pydata(V.tolist(),[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(k)]);lo=link(bpy.data.objects.new('lv',me));me.materials.append(LEAF);lo.location=at;lo.scale=(sc,)*3;lo.rotation_euler=(0,0,seed);print('leaves',k)
    return o,lo
BARK,t,b=nmat('bark');q=noise(t,9,10,.7);r=ramp(t,q.outputs[0],[(.3,(.035,.026,.02)),(.7,(.13,.10,.08))]);c=r.outputs[0]
if snow or frost:c=up(t,c,(.86,.89,.93) if snow else (.5,.53,.56),.35 if snow else .1,.7)
t.links.new(c,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.9
LEAF,t,b=nmat('leaf');LC=dict(sep=[(.05,.12,.015),(.10,.17,.02),(.20,.22,.03)],oct=[(.42,.12,.015),(.58,.24,.02),(.62,.38,.05)],nov=[(.3,.12,.02),(.4,.2,.03),(.4,.25,.05)],mar=[(.82,.56,.62),(.9,.74,.78),(.94,.88,.88)]).get(month,[(.1,.1,.1)]*3)
q=t.nodes.new('ShaderNodeNewGeometry');r=ramp(t,q.outputs['Random Per Island'],[(0,LC[0]),(.5,LC[1]),(1,LC[2])]);t.links.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.5
tr=t.nodes.new('ShaderNodeBsdfTranslucent');t.links.new(r.outputs[0],tr.inputs[0]);mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.45;out=t.nodes['Material Output'];t.links.new(b.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],out.inputs[0])
a,la=tree((8.6,3.4,hz(8.6,3.4)),1.0,3)
def inst(at,sc,rot):
    for o in(a,la):
        if o:
            k=link(bpy.data.objects.new('i',o.data));k.location=at;k.scale=(sc,sc,sc*R.uniform(.92,1.12));k.rotation_euler=(0,0,rot)
for x,y,sc in((19,-9,1.05),(24,11,1.15),(33,-20,1.2),(36,1,1.1),(40,24,1.3),(30,30,1.1),(28,-34,1.25),(52,-8,1.3),(55,16,1.3),(20,-38,1.2),(26,46,1.2),(31,62,1.3),(34,-60,1.3),(17,27,1.0),(60,-30,1.4),(62,40,1.4),(64,-52,1.4),(66,2,1.4)):inst((x,y,hz(x,y)),sc,R.random()*6)
# fallen leaves / daffodils
def litter(n,x0,x1,cx,cy_,rad,cols,z,size,name):
    P=[];F=[]
    for i in range(n):
        r_=rad*math.sqrt(R.random())*(1.3 if R.random()<.3 else 1);th=R.random()*6.28;x=cx+r_*math.cos(th);y=cy_+r_*math.sin(th)
        if x<1:continue
        h=hz(x,y)+z*R.uniform(.7,1.2);a_=R.random()*6;c,s_=math.cos(a_)*size,math.sin(a_)*size;tl=R.uniform(-.4,.4)*size;k=len(P);P+=[(x+c,y+s_,h+tl),(x-s_*.6,y+c*.6,h),(x-c,y-s_,h-tl*.3),(x+s_*.6,y-c*.6,h+.004)];F.append((k,k+1,k+2,k+3))
    me=bpy.data.meshes.new(name);me.from_pydata(P,[],F);o=link(bpy.data.objects.new(name,me));m,t,b=nmat(name);q=t.nodes.new('ShaderNodeNewGeometry');r=ramp(t,q.outputs['Random Per Island'],[(0,cols[0]),(1,cols[1])]);t.links.new(r.outputs[0],b.inputs['Base Color']);me.materials.append(m)
if month in('oct','nov'):litter(9000 if month=='oct' else 14000,0,0,8.6,3.4,5.5,((.35,.1,.015),(.6,.32,.04)),.05,.04,'fallen')
if month=='mar':
    for k in range(16):litter(70,0,0,R.uniform(3.5,13),R.uniform(-10,13),R.uniform(.3,.8),((.8,.55,.02),(.95,.78,.1)),.26,.035,'daf')
# hedge, houses, hills
def hedge(x,y0,y1,h,d):
    n=90000;y=y0+(y1-y0)*N.random(n);u=N.random(n);zz=h*np.where(u<.75,N.random(n),1)+N.normal(0,.05,n);xx=x+np.where(u<.75,-d/2,(N.random(n)-.5)*d)+N.normal(0,.06,n);P=np.stack([xx,y,zz+[hz(x,q) for q in y]],1);a_=N.normal(0,1,(n,3));a_/=np.linalg.norm(a_,axis=1)[:,None];b_=np.cross(a_,N.normal(0,1,(n,3)));b_/=np.linalg.norm(b_,axis=1)[:,None];z=.055
    V=np.stack([P-a_*z,P+b_*z*.5,P+a_*z,P-b_*z*.5],1).reshape(-1,3);me=bpy.data.meshes.new('h');me.from_pydata(V.tolist(),[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(n)]);o=link(bpy.data.objects.new('h',me))
    m,t,b=nmat('hedge');q=t.nodes.new('ShaderNodeNewGeometry');r=ramp(t,q.outputs['Random Per Island'],[(0,(.02,.045,.012)),(1,(.06,.1,.025))]);c=r.outputs[0]
    if snow:c=up(t,c,(.85,.88,.92),.1,.5)
    t.links.new(c,b.inputs['Base Color']);me.materials.append(m);box('hc',(x,(y0+y1)/2,hz(x,0)+h/2-.05),(d*.8,y1-y0,h-.1),mat('hd',(.01,.02,.008),.9),0)
hedge(22,-130,130,1.5,1.0)
br,t,b=nmat('brick');c=t.nodes.new('ShaderNodeTexCoord');q=t.nodes.new('ShaderNodeTexBrick');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(math.pi/2,0,math.pi/2);t.links.new(c.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],q.inputs[0]);q.inputs['Scale'].default_value=4.4
for i,cc in enumerate(((.26,.1,.06),(.33,.15,.09),(.4,.36,.32))):q.inputs[1+i].default_value=(*cc,1)
t.links.new(q.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.9
roof=mat('roof',(.84,.87,.92) if snow else (.11,.085,.08),.85);gw=mat('hw',(.03,.04,.05),.08);ww=mat('hwh',(.8,.8,.78),.5)
for k in range(17):
    y=-126+k*15.5;x=47+4*math.sin(k*1.7);z=hz(x,y)-.3;w=11.5;box('ho',(x+4,y,z+2.7),(8,w,5.4),br,0);mesh('rf',[(x-.5,y-w/2-.3,z+5.3),(x-.5,y+w/2+.3,z+5.3),(x+4,y+w/2+.3,z+8.3),(x+4,y-w/2-.3,z+8.3)],[(0,1,2,3)],roof);box('ch',(x+4,y-w/2+.8,z+8.6),(.9,.9,1.6),br,0)
    for dy in(-3.6,0,3.6):
        for h in(1.5,4.1):
            if h<2 and dy==0:box('dr',(x-.02,y,z+1.25),(.12,1,2.1),mat('dr'+str(k%3),[(.25,.04,.03),(.05,.1,.2),(.05,.15,.09)][k%3],.4),0);continue
            box('wf',(x-.02,y+dy,z+h),(.1,1.5,1.3),ww,0);box('wg',(x-.06,y+dy,z+h),(.06,1.28,1.1),gw,0)
hm=mat('hill',dict(jan=(.62,.68,.78),dec=(.34,.38,.42)).get(month,(.10,.14,.12)),1)
for j,(X,hh,ph) in enumerate(((190,26,0),(420,70,2.1))):
    ys=np.linspace(-700,700,140);zz=[hh*(.55+.3*math.sin(y*.008+ph)+.15*math.sin(y*.021+ph*2)) for y in ys];mesh('hl',[(X,y,-5) for y in ys]+[(X,y,z) for y,z in zip(ys,zz)],[(i,i+1,i+141,i+140) for i in range(139)],hm)
# sky
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];sc,sp,kc,kp=DAY[month]
c=t.nodes.new('ShaderNodeTexCoord');xy=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(c.outputs['Generated'],xy.inputs[0])
top,hor=dict(sep=((.16,.34,.72),(.78,.82,.84)),oct=((.22,.36,.62),(.95,.80,.62)),nov=((.45,.5,.56),(.74,.77,.8)),dec=((.25,.42,.72),(.95,.82,.74)),jan=((.72,.77,.84),(.88,.9,.93)),feb=((.36,.41,.48),(.66,.7,.74)),mar=((.13,.33,.78),(.78,.87,.95)))[month]
r=ramp(t,xy.outputs[2],[(0,hor),(.55,top)])
mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,3.4);t.links.new(c.outputs['Generated'],mp.inputs[0]);q=t.nodes.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=2.6;q.inputs['Detail'].default_value=9;q.inputs['Roughness'].default_value=.58;t.links.new(mp.outputs[0],q.inputs[0])
cl=dict(sep=(.52,.72),oct=(.5,.78),nov=(.2,.8),dec=(.55,.8),jan=(.1,.9),feb=(.3,.7),mar=(.5,.66))[month];cr=ramp(t,q.outputs[0],[(cl[0],(0,0,0)),(cl[1],(1,1,1))]);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(cr.outputs[0],mx.inputs[0]);t.links.new(r.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=dict(nov=(.62,.65,.69,1),feb=(.5,.54,.59,1),oct=(1,.9,.8,1)).get(month,(.97,.97,.98,1));t.links.new(mx.outputs[2],bg.inputs[0]);bg.inputs[1].default_value=dict(nov=.9,feb=.8,jan=1.05).get(month,1)
if sp:
    l=bpy.data.lights.new('sun','SUN');l.energy=dict(sep=3.4,oct=3.4,dec=2.4,mar=4)[month];l.color=sc;l.angle=.01;o=link(bpy.data.objects.new('sun',l));o.rotation_euler=Vector((-.55,.7,-.5) if month!='dec' else (-.5,.8,-.28)).to_track_quat('-Z','Y').to_euler()
# haze by distance, in the compositor-free way: a thin volume is slow, so the far things are already paler
cam=bpy.data.cameras.new('c');cam.type='PANO';cam.panorama_type='EQUIRECTANGULAR';cam.latitude_min=math.radians(-40);cam.latitude_max=math.radians(50);cam.longitude_min=math.radians(-90);cam.longitude_max=math.radians(90)
o=link(bpy.data.objects.new('c',cam));o.location=(.1,0,1.3);o.rotation_euler=(math.radians(90),0,math.radians(-90));s.camera=o
s.render.resolution_x=W_;s.render.resolution_y=W_//2;s.cycles.samples=SPP;s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='16'
s.render.filepath=f'/home/claude/build/ward/p_{month}.exr';bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(s.render.filepath);s.render.image_settings.file_format='JPEG';im.save_render(f'/home/claude/build/ward/p_{month}.jpg',scene=s)
