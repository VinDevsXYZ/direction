import bpy,math,random,sys
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
W,H,SPP=int(A[0]),int(A[1]),int(A[2]);LAY=A[3].split(',')
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data
def mat(n,col,rough=.5,metal=0,f=None,**k):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    if f:f(t,b)
    return m
def N(t,ty,**k):
    n=t.nodes.new(ty)
    for a,v in k.items():
        if a in n.inputs:n.inputs[a].default_value=v
        else:setattr(n,a,v)
    return n
def ramp(t,src,stops):
    r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for i,(p,c) in enumerate(stops):e[i].position=p;e[i].color=(*c,1) if len(c)==3 else c
    t.links.new(src,r.inputs[0]);return r.outputs[0]
def vary(c1,c2,scale=6,r1=.35,r2=.65,bump=.0,bs=60,st=(1,1,1)):
    def f(t,b):
        co=N(t,'ShaderNodeTexCoord');mp=N(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=st;t.links.new(co.outputs['Object'],mp.inputs[0])
        n=N(t,'ShaderNodeTexNoise',Scale=scale,Detail=9.,Roughness=.62);t.links.new(mp.outputs[0],n.inputs['Vector']);o=n.outputs[0]
        t.links.new(ramp(t,o,[(.32,c1),(.68,c2)]),b.inputs['Base Color']);t.links.new(ramp(t,o,[(.3,(r1,)*3),(.7,(r2,)*3)]),b.inputs['Roughness'])
        if bump:
            n2=N(t,'ShaderNodeTexNoise',Scale=bs,Detail=6.);t.links.new(mp.outputs[0],n2.inputs['Vector']);bp=N(t,'ShaderNodeBump',Strength=bump,Distance=.002);t.links.new(n2.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return f
def box(n,c,s,m,bev=.004,rot=0,seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rot));o=bpy.context.object;o.name=n;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=min(bev,min(s)*.3);b.segments=seg;b.limit_method='ANGLE'
        for p in o.data.polygons:p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL')
    o.data.materials.append(m);return o
def cyl(n,c,r,h,m,rot=(0,0,0),bev=.002,v=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=c,rotation=rot,vertices=v);o=bpy.context.object;o.name=n
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;b.limit_method='ANGLE'
        for p in o.data.polygons:p.use_smooth=True
        o.modifiers.new('w','WEIGHTED_NORMAL')
    o.data.materials.append(m);return o
def emi(n,col,s):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=N(t,'ShaderNodeEmission',Strength=s);e.inputs[0].default_value=(*col,1);o=N(t,'ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0]);return m
FL=-.9
# table: ground steel with a hole every 50 mm, scratched and stained where people work
def tablef(t,b):
    co=N(t,'ShaderNodeTexCoord').outputs['Object']
    def nz(sc,st,det=8.,ro=.6):
        mp=N(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=st;t.links.new(co,mp.inputs[0]);n=N(t,'ShaderNodeTexNoise',Scale=sc,Detail=det,Roughness=ro);t.links.new(mp.outputs[0],n.inputs['Vector']);return n.outputs[0]
    big=nz(5,(1,1,1));brush=nz(7,(1.5,90,1),4.);fine=nz(26,(1,1,1),10.,.7)
    mx=N(t,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');mx.inputs[0].default_value=1
    t.links.new(ramp(t,big,[(.30,(.30,.285,.275)),(.52,(.44,.44,.435)),(.72,(.53,.53,.54))]),mx.inputs[6]);t.links.new(ramp(t,fine,[(.30,(.80,.77,.74)),(.52,(1,1,1))]),mx.inputs[7]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
    ma=N(t,'ShaderNodeMath',operation='ADD');t.links.new(ramp(t,big,[(.3,(.20,)*3),(.7,(.10,)*3)]),ma.inputs[0]);t.links.new(ramp(t,brush,[(.3,(.08,)*3),(.7,(.17,)*3)]),ma.inputs[1]);t.links.new(ma.outputs[0],b.inputs['Roughness'])
    # scratches: thin lines of a stretched voronoi
    v=N(t,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',Scale=9.);mp=N(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,3.1,1);mp.inputs['Rotation'].default_value=(0,0,.5);t.links.new(co,mp.inputs[0]);t.links.new(mp.outputs[0],v.inputs['Vector'])
    sc=ramp(t,v.outputs[0],[(.0,(0,0,0)),(.006,(1,1,1))])
    b1=N(t,'ShaderNodeBump',Strength=.10,Distance=.0006);t.links.new(brush,b1.inputs['Height']);b2=N(t,'ShaderNodeBump',Strength=.22,Distance=.0004);t.links.new(sc,b2.inputs['Height']);t.links.new(b1.outputs[0],b2.inputs['Normal']);t.links.new(b2.outputs[0],b.inputs['Normal'])
TM=mat('table',(.3,.3,.3),.4,1,tablef);DARK=mat('dark',(.02,.02,.022),.6)
def table(x0,x1,y0,y1,p=.05,r=.008,ch=.0010,n=32):
    vs=[];fs=[];nx=round((x1-x0)/p);ny=round((y1-y0)/p)
    for i in range(nx):
        for j in range(ny):
            cx=x0+(i+.5)*p;cy=y0+(j+.5)*p;b=len(vs);h=p/2
            for k in range(n):
                a=2*math.pi*k/n+math.pi/4;c,s=math.cos(a),math.sin(a);m=h/max(abs(c),abs(s));vs.append((cx+c*m,cy+s*m,0))
            for rr,z in((r+ch,0),(r,-ch),(r,-.022)):
                for k in range(n):
                    a=2*math.pi*k/n+math.pi/4;vs.append((cx+math.cos(a)*rr,cy+math.sin(a)*rr,z))
            for q in range(3):
                for k in range(n):fs.append((b+q*n+k,b+q*n+(k+1)%n,b+(q+1)*n+(k+1)%n,b+(q+1)*n+k))
    me=D.meshes.new('table');me.from_pydata(vs,[],fs);me.validate();o=D.objects.new('table',me);S.collection.objects.link(o);me.materials.append(TM)
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.z for f in bm.faces if abs(f.normal.z)>.99)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(me);bm.free()
TX,TY0,TY1=.75,-.55,.55
table(-TX-.05,TX+.05,TY0-.05,TY1+.05,.1);TX+=.05;TY0-=.05;TY1+=.05;box('table edge f',(0,TY0-.006,-.06),(2*TX+.024,.012,.12),TM,.002);box('table edge b',(0,TY1+.006,-.06),(2*TX+.024,.012,.12),TM,.002);box('table edge l',(-TX-.006,0,-.06),(.012,2*TX*.0+TY1-TY0,.12),TM,.002);box('table edge r',(TX+.006,0,-.06),(.012,TY1-TY0,.12),TM,.002)
box('table under',(0,0,-.075),(2*TX-.02,TY1-TY0-.02,.08),DARK,0)
for x in(-.65,.65):
    for y in(-.45,.45):box('leg',(x,y,-.51),(.08,.08,.77),mat('leg',(.03,.05,.12),.45),.004)
# shell of the workshop
floor=mat('floor',(.3,.3,.3),.3,0,vary((.20,.20,.195),(.33,.325,.31),1.1,.16,.42,.25,30))
wall=mat('wall',(.6,.6,.58),.7,0,vary((.50,.50,.47),(.62,.62,.59),1.6,.6,.8,.1,20));lower=mat('lower',(.09,.14,.22),.5,0,vary((.07,.11,.18),(.11,.165,.26),2.5,.35,.6))
box('floor',(1,3,FL-.05),(10,14,.1),floor,0)
YB=8.2;XL=-3.0
box('back wall',(1.5,YB+.1,1.1),(9.4,.2,4),wall,0);box('back lower',(1.5,YB-.02,FL+.6),(9.0,.03,1.2),lower,.004)
WY0,WP,WNP,WZ0,WZM,WZ1=1.1-1.2,1.2,6,.0,1.5,2.35
box('left sill',(XL-.1,3,(FL+WZ0)/2),(.2,14,WZ0-FL-.0),wall,0);box('left top',(XL-.1,3,2.75),(.2,14,.8),wall,0);box('left near',(XL-.1,(WY0-4)/2-.0,1.17),(.2,4+WY0,2.35),wall,0);yE=WY0+WP*WNP;box('left far',(XL-.1,(yE+10)/2,1.17),(.2,10-yE,2.35),wall,0)
fr=mat('frame',(.75,.75,.72),.4)
for i in range(WNP+1):box('mull',(XL-.05,WY0+WP*i,(WZ0+WZ1)/2),(.07,.055,WZ1-WZ0),fr,.006)
for z in(WZ0+.03,WZM,WZ1-.03):box('bar',(XL-.05,(WY0+yE)/2,z),(.062,yE-WY0,.05),fr,.006)
box('window board',(XL+.09,(WY0+yE)/2,WZ0-.03),(.24,yE-WY0,.035),fr,.008)
box('roof',(1,3,3.2),(10,14,.1),mat('roof',(.42,.43,.44),.7),0);box('right wall',(5.6,3,1.1),(.2,14,4.2),wall,0);box('near wall',(1,-4.1,1.1),(10,.2,4.2),wall,0)
stl=mat('beam',(.18,.22,.28),.5)
for y in(1.4,4.2,7.0):box('truss',(1,y,2.72),(9,.10,.22),stl,.008)
box('column',(-.98,7.75,1.1),(.22,.22,4),mat('col',(.55,.38,.08),.5),.01)
# a turning centre: pale body, dark sliding door, screen
bod=mat('body',(.62,.63,.63),.32,0,vary((.58,.59,.59),(.66,.67,.67),2,.25,.42));blk=mat('blk',(.025,.027,.032),.25);gls=mat('gls',(.02,.025,.03),.06);blue=mat('blue',(.04,.07,.30),.35)
MX,MY=.85,5.2
box('mc base',(MX,MY,FL+.32),(2.5,1.3,.64),bod,.02);box('mc body',(MX,MY+.1,FL+1.27),(2.5,1.1,1.26),bod,.04);box('mc stripe',(MX,MY-.665,FL+.52),(2.4,.03,.10),blue,.004);box('mc door',(MX-.35,MY-.472,FL+1.28),(1.25,.04,.98),blk,.02);box('mc glass',(MX-.35,MY-.500,FL+1.36),(.86,.012,.56),gls,.006);box('mc handle',(MX+.21,MY-.53,FL+1.28),(.03,.05,.5),mat('ch',(.7,.7,.7),.2,1),.01)
box('mc panel',(MX+.86,MY-.505,FL+1.42),(.46,.10,.66),blk,.02);box('mc screen',(MX+.86,MY-.560,FL+1.56),(.34,.006,.25),emi('scr',(.25,.55,1),2.2),0)
cyl('mc lamp',(MX+1.05,MY+.1,FL+1.98),.03,.12,emi('grn',(.1,1,.3),6.));cyl('mc lamp foot',(MX+1.05,MY+.1,FL+1.91),.034,.02,blk)
# steel rack on the back wall: sheets standing, bars lying
sts=[mat('st%d'%i,(.3,.3,.3),.4,1,vary(tuple(c*.8 for c in q),tuple(c*1.2 for c in q),3,.28,.5)) for i,q in enumerate(((.20,.21,.24),(.30,.30,.31),(.36,.29,.22),(.45,.46,.47)))]
rk=mat('rack',(.52,.15,.05),.5)
RX,RY=-1.95,5.6
for x in(RX-.62,RX+.62):
    box('rk post',(x,RY,FL+1.15),(.07,.07,2.3),rk,.006)
    for z in(.35,.85,1.35,1.85):box('rk arm',(x,RY-.26,FL+z),(.06,.45,.06),rk,.006)
for z in(.35,.85,1.35,1.85):
    y=RY-.485
    for i in range(7):
        r=random.choice((.018,.024,.03));y+=r;cyl('bar',(RX+random.uniform(-.04,.04),y,FL+z+.0305+r),r,1.44,random.choice(sts),(0,math.pi/2,0),.001,20);y+=r+.004
for i in range(5):o=box('sheet',(2.95+i*.03,6.9,FL+.80),(.008,1.9,1.5),sts[i%4],0);o.rotation_euler=(0,-.10,0)
# pallet with cut blanks, trolley
pal=mat('pal',(.45,.30,.16),.7,0,vary((.36,.23,.12),(.52,.36,.20),9,.6,.8,.3,40,(1,8,1)))
PX,PY=-.62,3.6
for y in(-.36,0,.36):box('pal b',(PX,PY+y,FL+.06),(.8,.1,.10),pal,.004)
for i in range(6):box('pal t',(PX-.35+i*.14,PY,FL+.121),(.11,.86,.02),pal,.003)
for i in range(3):
    for j in range(9):box('blank',(PX-.23+i*.23+random.uniform(-.006,.006),PY,FL+.1365+j*.0085),(.18,.44,.008),sts[(i+j)%4],.001)
# lamps
for x in(-.6,2.2):
    for y in(2.8,5.6):cyl('lamp body',(x,y,2.50),.20,.10,blk);cyl('lamp',(x,y,2.44),.17,.012,emi('lampe',(1,.93,.82),0 if 'rest' not in LAY[0:1] else 26.))
# things that live on this table, outside the circle the part turns in
mug=mat('mug',(.03,.04,.17),.18,0,None,Coat_Weight=.6);wh=mat('mugw',(.85,.84,.80),.25)
def lathe(n,prof,c,m,seg=72):
    vs=[];fs=[]
    for r,z in prof:
        for k in range(seg):a=2*math.pi*k/seg;vs.append((c[0]+r*math.cos(a),c[1]+r*math.sin(a),c[2]+z))
    for i in range(len(prof)-1):
        for k in range(seg):fs.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    me=D.meshes.new(n);me.from_pydata(vs,[],fs);o=D.objects.new(n,me);S.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
MC=(-.36,.36,0)
lathe('mug',[(0,.0012),(.030,.0012),(.033,0),(.0365,.0016),(.040,.006),(.041,.012),(.041,.080),(.0418,.0835),(.0408,.0855),(.0392,.0835),(.0385,.078),(.0385,.010),(.034,.005),(0,.004)],MC,mug);lathe('coffee',[(0,.066),(.0375,.066),(.0383,.0668)],MC,mat('cof',(.030,.013,.006),.05))
bpy.ops.mesh.primitive_torus_add(major_radius=.024,minor_radius=.0048,location=(MC[0]+.041+.0155,MC[1]-.0,.043),rotation=(math.pi/2,0,0),major_segments=48,minor_segments=16);o=bpy.context.object;o.name='mug handle';o.data.materials.append(mug)
for p in o.data.polygons:p.use_smooth=True
# steel square and scribe
br=mat('sq',(.55,.55,.54),.24,1,vary((.48,.48,.47),(.60,.60,.59),30,.18,.34,.05,200,(1,12,1)))
SQ=(.33,.34);box('sq stock',(SQ[0],SQ[1],.0115),(.024,.14,.023),br,.0012,-.5);
d=Vector((math.sin(.5),math.cos(.5)));e=Vector((math.cos(.5),-math.sin(.5)));p=Vector(SQ)-d*.058+e*(.0125+.09);box('sq blade',(p.x,p.y,.0115),(.18,.028,.0022),br,.0004,-.5)
# leather glove-ish roll replaced by folded shop cloth
import bmesh
bpy.ops.mesh.primitive_grid_add(x_subdivisions=90,y_subdivisions=90,size=.2,location=(-.47,.02,0));o=bpy.context.object;o.name='cloth';o.scale=(1.0,.8,1);bpy.ops.object.transform_apply(location=False,scale=True)
from mathutils import noise
for v in o.data.vertices:
    q=v.co;ed=min(.1-abs(q.x),.08-abs(q.y));h=.004+.020*max(0,noise.noise(Vector((q.x*17,q.y*13,2))))+.012*abs(noise.noise(Vector((q.x*31+q.y*22,q.y*6,7))));q.z=h*min(1,.18+ed/.022)+.0012;q.x+=.010*noise.noise(Vector((q.y*18,3,1)));q.y+=.010*noise.noise(Vector((q.x*18,9,4)))
for p in o.data.polygons:p.use_smooth=True
so=o.modifiers.new('s','SOLIDIFY');so.thickness=.0011;so.offset=1;o.data.materials.append(mat('cloth',(.42,.06,.05),.9,0,vary((.33,.045,.04),(.50,.085,.07),14,.85,.95,.5,500),Sheen_Weight=.5,Subsurface_Weight=.08,Subsurface_Scale=.004))
# outside: snow, a line of trees
snow=mat('snow',(.86,.89,.95),.6,0,None,Subsurface_Weight=.4,Subsurface_Scale=.05);box('snow',(-23.2,6,FL-.25),(40,70,.1),snow,0)
def treem():
    m=D.materials.new('tree');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];o=t.nodes['Material Output'];b.inputs['Base Color'].default_value=(.20,.25,.27,1);b.inputs['Roughness'].default_value=.9
    uv=N(t,'ShaderNodeTexCoord').outputs['UV'];sp=N(t,'ShaderNodeSeparateXYZ');t.links.new(uv,sp.inputs[0]);n=N(t,'ShaderNodeTexNoise',Scale=46.,Detail=10.,Roughness=.8);t.links.new(uv,n.inputs['Vector'])
    M=lambda op,a,b_:(lambda q:([t.links.new(x,q.inputs[i]) if hasattr(x,'links') else setattr(q.inputs[i],'default_value',x) for i,x in enumerate((a,b_))],q.outputs[0])[1])(N(t,'ShaderNodeMath',operation=op))
    w=M('MULTIPLY',M('SUBTRACT',1.,sp.outputs[1]),.46);dx=M('ABSOLUTE',M('SUBTRACT',sp.outputs[0],.5),0.);al=M('GREATER_THAN',M('SUBTRACT',M('ADD',w,M('MULTIPLY',M('SUBTRACT',n.outputs[0],.5),.34)),dx),0.);t.links.new(al,b.inputs['Alpha']);return m
TR=treem()
for i in range(150):
    y=random.uniform(-6,70);x=-random.uniform(30,52);h=random.uniform(6,11)*(.30 if abs(y+x*.6)<8 else 1);bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,FL-.2+h/2),rotation=(math.pi/2,0,math.pi/2+random.uniform(-.2,.2)));o=bpy.context.object;o.name='tree';o.scale=(h*.34,h,1);o.data.materials.append(TR)
# light, one layer at a time
w=D.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];tc=N(w.node_tree,'ShaderNodeTexCoord');sp=N(w.node_tree,'ShaderNodeSeparateXYZ');w.node_tree.links.new(tc.outputs['Generated'],sp.inputs[0]);w.node_tree.links.new(ramp(w.node_tree,sp.outputs[2],[(.0,(1,.86,.70)),(.16,(.80,.87,1.)),(.6,(.36,.55,.95))]),bg.inputs[0])
SUN=Vector((-.835,.50,.232)).normalized()
def sun():
    l=D.lights.new('sun','SUN');l.energy=15;l.color=(1,.80,.56);l.angle=math.radians(.9);o=D.objects.new('sun',l);S.collection.objects.link(o);o.rotation_euler=SUN.to_track_quat('Z','Y').to_euler();return o
def fill():
    l=D.lights.new('fill','AREA');l.shape='RECTANGLE';l.size=2.2;l.size_y=1.2;l.energy=30;l.color=(1,.95,.88);o=D.objects.new('fill',l);S.collection.objects.link(o);o.location=(1.6,-1.6,2.3);o.rotation_euler=(Vector(o.location)-Vector((0,0,0))).to_track_quat('Z','Y').to_euler();o.visible_camera=False;return o
so_=sun();fo=fill()
def layer(n):
    bg.inputs[1].default_value={'win':3.4,'all':3.4}.get(n,0);so_.hide_render=n not in('sun','all');fo.hide_render=n not in('rest','all')
    for m in D.materials:
        if m.name.startswith(('lampe','scr','grn')):
            for nd in m.node_tree.nodes:
                if nd.type=='EMISSION':nd.inputs['Strength'].default_value=({'l':26.,'s':2.2,'g':6.}[m.name[0]]) if n in('rest','all') else 0
c=D.cameras.new('c');cam=D.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.location=(.27,-.90,.285);tg=Vector((-.0,0,.098));cam.rotation_euler=(cam.location-tg).to_track_quat('Z','Y').to_euler();c.lens=48;c.sensor_width=36;c.dof.use_dof=True;c.dof.focus_distance=(cam.location-tg).length;c.dof.aperture_fstop=4.5;c.clip_start=.01
R=S.render;R.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=7;C.diffuse_bounces=4;C.glossy_bounces=4;C.sample_clamp_indirect=8;C.caustics_reflective=False;C.caustics_refractive=False
R.threads_mode='AUTO';S.view_settings.view_transform='Raw';R.image_settings.file_format='OPEN_EXR';R.image_settings.color_depth='16'
if __name__=='__main__':
    import time
    if A[-1]=='pano':
        c.type='PANO';c.panorama_type='EQUIRECTANGULAR';c.dof.use_dof=False;cam.location=(0,0,.09);cam.rotation_euler=(math.pi/2,0,0)
    R.resolution_x,R.resolution_y=W,H
    if 'patch' in A:R.use_border=True;R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=0,.40,.76,1
    for n in LAY:
        layer(n);t=time.time();R.filepath=f'/home/claude/build/q/out/{"p" if A[-1]=="pano" else "q" if A[-1]=="patch" else "r"}_{n}_{W}.exr';bpy.ops.render.render(write_still=True);print('DONE',n,round(time.time()-t,1),flush=True)
