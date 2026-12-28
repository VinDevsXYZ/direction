# one open carton of 18 avocados, seen from the front and above. four ages of the same fruit, row by row
import bpy,sys,math,random,numpy as np,time
from mathutils import Vector,Matrix,noise
var=int(sys.argv[1]);what=sys.argv[2];W=int(sys.argv[3]);SPP=int(sys.argv[4]);OUT='/home/claude/build/fruit/out/'
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data;S.world=D.worlds.new('w');S.world.use_nodes=True;rnd=random.Random(50+var)
def link(o):S.collection.objects.link(o);return o
TILT=math.radians(56)                                     # how far above the table the camera looks from
X0,X1,Y0,Y1,H=-.218,.218,-.158,.158,.064                  # inside of the carton, metres
def nodes(m):t=m.node_tree;return t,t.nodes,t.links.new
def mat(n,c,r=.5):
    m=D.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;return m
# ---- skin. age 0 hard and green, 1 turning, 2 ready, 3 gone
AGE=[dict(lo=(.034,.082,.012),hi=(.135,.245,.032),spk=(.24,.33,.07),ro=.36,coat=.30),dict(lo=(.026,.034,.012),hi=(.080,.094,.024),spk=(.17,.17,.06),ro=.38,coat=.25),dict(lo=(.016,.008,.012),hi=(.064,.030,.036),spk=(.12,.07,.05),ro=.40,coat=.22),dict(lo=(.012,.008,.006),hi=(.034,.023,.016),spk=(.06,.045,.03),ro=.72,coat=0)]
def skin(age,seed):
    a=AGE[age];m=D.materials.new(f's{age}{seed}');m.use_nodes=True;t,N,L=nodes(m);b=N['Principled BSDF'];tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(seed*3.1,seed*1.7,seed);L(tc.outputs['Object'],mp.inputs[0]);P=mp.outputs[0]
    def tex(k,sc,**q):
        x=N.new(k);x.inputs['Scale'].default_value=sc;L(P,x.inputs['Vector'])
        for u,v in q.items():x.inputs[u].default_value=v
        return x
    big=tex('ShaderNodeTexNoise',34,Detail=5);att=N.new('ShaderNodeAttribute');att.attribute_name='h'
    r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.25;r.inputs[2].default_value=.95;L(att.outputs['Fac'],r.inputs[0])
    q=N.new('ShaderNodeMath');q.operation='MULTIPLY_ADD';q.inputs[1].default_value=.75;L(r.outputs[0],q.inputs[0]);r2=N.new('ShaderNodeMapRange');r2.inputs[1].default_value=.35;r2.inputs[2].default_value=.7;r2.inputs[3].default_value=-.12;r2.inputs[4].default_value=.35;L(big.outputs[0],r2.inputs[0]);L(r2.outputs[0],q.inputs[2])
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.clamp_factor=True;mx.inputs[6].default_value=(*a['lo'],1);mx.inputs[7].default_value=(*a['hi'],1);L(q.outputs[0],mx.inputs[0])
    sp=tex('ShaderNodeTexNoise',520,Detail=2);sr=N.new('ShaderNodeMapRange');sr.inputs[1].default_value=.67;sr.inputs[2].default_value=.76;sr.inputs[4].default_value=.42;L(sp.outputs[0],sr.inputs[0]);m2=N.new('ShaderNodeMix');m2.data_type='RGBA';L(sr.outputs[0],m2.inputs[0]);L(mx.outputs[2],m2.inputs[6]);m2.inputs[7].default_value=(*a['spk'],1);last=m2.outputs[2]
    if age==1:                                                 # turns in patches, not all at once
        g=tex('ShaderNodeTexNoise',30,Detail=4);gr=N.new('ShaderNodeMapRange');gr.inputs[1].default_value=.44;gr.inputs[2].default_value=.60;L(g.outputs[0],gr.inputs[0]);m3=N.new('ShaderNodeMix');m3.data_type='RGBA';m3.blend_type='MULTIPLY';L(gr.outputs[0],m3.inputs[0]);L(last,m3.inputs[6]);m3.inputs[7].default_value=(.62,.36,.62,1);last=m3.outputs[2]
    if age==3:                                                 # dull grey bloom in patches on fruit nobody ate
        g=tex('ShaderNodeTexNoise',42,Detail=7,Roughness=.68);gr=N.new('ShaderNodeMapRange');gr.inputs[1].default_value=.53;gr.inputs[2].default_value=.63;gr.inputs[4].default_value=.85;L(g.outputs[0],gr.inputs[0]);m3=N.new('ShaderNodeMix');m3.data_type='RGBA';L(gr.outputs[0],m3.inputs[0]);L(last,m3.inputs[6]);m3.inputs[7].default_value=(.26,.27,.24,1);last=m3.outputs[2]
    L(last,b.inputs['Base Color']);rr=N.new('ShaderNodeMapRange');rr.inputs[3].default_value=a['ro']-.08;rr.inputs[4].default_value=a['ro']+.16;L(big.outputs[0],rr.inputs[0]);L(rr.outputs[0],b.inputs['Roughness']);b.inputs['Coat Weight'].default_value=a['coat'];b.inputs['Coat Roughness'].default_value=.22;b.inputs['Subsurface Weight'].default_value=.06 if age<2 else 0;b.inputs['Subsurface Radius'].default_value=(.004,.006,.002)
    fi=tex('ShaderNodeTexNoise',900,Detail=2);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.16;bp.inputs['Distance'].default_value=.0004;L(fi.outputs[0],bp.inputs['Height']);L(bp.outputs[0],b.inputs['Normal']);return m
stemm=mat('stem',(.20,.12,.055),.8)
from mathutils import kdtree
def fruit(i,age,loc,rot,sz):
    q=random.Random(1000*var+i);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7 if W>300 else 6,radius=1);o=bpy.context.object;me=o.data;n=len(me.vertices);v=np.empty(n*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    neck=q.uniform(.38,.56);fat=q.uniform(.94,1.05);z=v[:,2];rad=np.sqrt(np.maximum(0,1-z*z))
    # pear: round low end, narrower neck
    prof=(1-neck*np.clip((z+.15)/1.15,0,1)**1.35)*(1+.03*np.sin(z*3));p=np.stack([v[:,0]*prof*.0348*fat,v[:,1]*prof*.0348*fat,z*.049*q.uniform(.95,1.05)],1)
    p[:,0]+=.004*q.uniform(-1,1)*np.clip(z,0,1)**2                                   # slight lean of the neck
    c=[q.uniform(0,50) for _ in range(3)];amp=.00115*(1 if age<3 else .8);h=np.empty(n);dx=np.empty(n)
    # pebbles: cells of leather with worn tops
    ks=np.random.default_rng(q.randrange(1<<30));m=2100;u=ks.normal(size=(m,3));u/=np.linalg.norm(u,axis=1)[:,None];from scipy.spatial import cKDTree
    d,_=cKDTree(u).query(v+.035*np.stack([np.sin(v[:,1]*17+c[0]),np.sin(v[:,2]*19+c[1]),np.sin(v[:,0]*18+c[2])],1),k=2);e=(d[:,1]-d[:,0]);h=np.clip(e/.045,0,1);h=h*h*(3-2*h)
    low=np.array([noise.noise(Vector((a*2.3+c[0],b*2.3+c[1],g*2.3+c[2]))) for a,b,g in v]) if True else 0
    nr=v/np.linalg.norm(v*1,axis=1)[:,None];dent=np.zeros(n)
    if age==3:                                                                        # soft fruit sinks in
        for _ in range(11):
            k=ks.normal(size=3);k/=np.linalg.norm(k);dent-=.0062*ks.uniform(.5,1)*np.exp(-((1-nr@k)/ks.uniform(.03,.10)))
        w=np.array([noise.noise(Vector((a*5.5+c[1],b*5.5,g*3+c[0]))) for a,b,g in v]);dent-=.0034*np.abs(w)+.0012
    p+=nr*(amp*(h-.5)+.0011*low+dent)[:,None]
    tip=np.exp(-((1-z)/.012));p[:,2]-=.0035*tip
    me.vertices.foreach_set('co',(p*sz).ravel());at=me.attributes.new('h','FLOAT','POINT');at.data.foreach_set('value',h.astype(np.float32));me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.update()
    me.materials.append(skin(age,i%6));bpy.ops.mesh.primitive_cylinder_add(radius=.0042,depth=.005,vertices=20,location=(0,0,(.0465)*sz));s=bpy.context.object;s.data.materials.append(stemm);s.parent=o;bv=s.modifiers.new('b','BEVEL');bv.width=.0012;bv.segments=2
    o.matrix_world=Matrix.Translation(loc)@rot;return o,s
COLS,ROWS=6,3;cell=(X1-X0)/COLS;F={}
def place():
    P=[]
    for r in range(ROWS):
        for c in range(COLS):
            i=r*COLS+c;q=random.Random(77*var+i);x=X0+cell*(c+.5);y=Y1-(Y1-Y0)/ROWS*(r+.5);flip=q.random()<.5;ang=q.uniform(-.09,.09)+(math.pi if flip else 0)
            rot=Matrix.Rotation(ang,4,'Z')@Matrix.Rotation(-math.pi/2+q.uniform(-.10,.02),4,'X')@Matrix.Rotation(q.uniform(0,6.28),4,'Z');P.append((i,Vector((x,y,.040)),rot,q.uniform(.955,1.0)))
    return P
def fruits(age,only=None):
    for i,l,ro,sz in place():
        o,s=fruit(i,age,l,ro,sz);row=i//COLS
        if only is not None and row!=only:o.visible_camera=False;s.visible_camera=False
        F[i]=(o,s)
# ---- carton: folded card with a moulded paper tray in it
def card():
    m=mat('card',(.47,.335,.205),.82);t,N,L=nodes(m);b=N['Principled BSDF'];g=N.new('ShaderNodeNewGeometry');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=260;n.inputs['Detail'].default_value=6;mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.18,1,1);L(g.outputs['Position'],mp.inputs[0]);L(mp.outputs[0],n.inputs['Vector']);n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=9;n2.inputs['Detail'].default_value=4;L(g.outputs['Position'],n2.inputs['Vector'])
    a=N.new('ShaderNodeMath');a.operation='ADD';L(n.outputs[0],a.inputs[0]);L(n2.outputs[0],a.inputs[1]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.7;r.inputs[2].default_value=1.35;r.inputs[3].default_value=.80;r.inputs[4].default_value=1.14;L(a.outputs[0],r.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=(.47,.335,.205,1);L(r.outputs[0],x.inputs[7]);L(x.outputs[2],b.inputs['Base Color'])
    u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.10;u.inputs['Distance'].default_value=.0006;L(n.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal']);return m
def bx(x0,x1,y0,y1,z0,z1,m,b=.0012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(x1-x0,y1-y0,z1-z0);bpy.ops.object.transform_apply(scale=True,location=False);md=o.modifiers.new('b','BEVEL');md.width=b;md.segments=3;o.data.materials.append(m);return o
def cut(o,x,y,z,w,h,d):
    bpy.ops.mesh.primitive_cylinder_add(radius=h/2,depth=d,vertices=40,location=(x-w/2,y,z),rotation=(math.pi/2,0,0));a=bpy.context.object;bpy.ops.mesh.primitive_cylinder_add(radius=h/2,depth=d,vertices=40,location=(x+w/2,y,z),rotation=(math.pi/2,0,0));b=bpy.context.object;c=bx(x-w/2,x+w/2,y-d/2,y+d/2,z-h/2,z+h/2,None,.0001) if False else None
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));c=bpy.context.object;c.scale=(w,d,h)
    for q in(a,b,c):
        md=o.modifiers.new('c','BOOLEAN');md.object=q;md.operation='DIFFERENCE';md.solver='EXACT';q.hide_render=True;o.modifiers.move(len(o.modifiers)-1,0)
def carton():
    K=card();T=.005;R=[]
    R.append(bx(X0-T,X1+T,Y0-T,Y1+T,0,.004,K))
    fr=bx(X0-T,X1+T,Y0-T,Y0-.0002,.0042,H,K);bk=bx(X0-T,X1+T,Y1+.0002,Y1+T,.0042,H,K);cut(fr,0,Y0-T/2,.043,.062,.020,.02);cut(bk,0,Y1+T/2,.043,.062,.020,.02);R+=[fr,bk]
    for s in(-1,1):R.append(bx(s*(X1+.0002) if s>0 else X0-T,X1+T if s>0 else X0-.0002,Y0,Y1,.0042,H+.012,K))
    for s in(-1,1):R.append(bx(X1-.0075 if s>0 else X0-T,X1+T if s>0 else X0+.0075,Y0,Y1,H+.0122,H+.0162,K))          # folded shoulders the next carton stands on
    # tray with a cup for every fruit
    nx,ny=300,216;gx,gy=np.meshgrid(np.linspace(X0+.0006,X1-.0006,nx),np.linspace(Y0+.0006,Y1-.0006,ny));z=np.full(gx.shape,.0235)
    for i,l,ro,sz in place():
        c=ro@Vector((0,0,1));a=math.atan2(c.y,c.x);dx,dy=gx-l.x,gy-l.y;u=dx*math.cos(a)+dy*math.sin(a);w=-dx*math.sin(a)+dy*math.cos(a);q=(u/.052)**2+(w/.0355)**2;z=np.minimum(z,np.where(q<1.15,l.z-.0368*np.sqrt(np.clip(1.15-q,0,1.15)),.0235))
    z=np.maximum(z,.0045);import cv2;z=cv2.GaussianBlur(z.astype(np.float32),(0,0),1.6);me=D.meshes.new('tray');idx=np.arange(nx*ny).reshape(ny,nx);f=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4);me.from_pydata(np.stack([gx,gy,z],-1).reshape(-1,3).tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));o=link(D.objects.new('tray',me));m=mat('pulp',(.30,.26,.36),.95);t,N,L=nodes(m);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=420;n.inputs['Detail'].default_value=5;g=N.new('ShaderNodeNewGeometry');L(g.outputs['Position'],n.inputs['Vector']);b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.5;b.inputs['Distance'].default_value=.0009;L(n.outputs[0],b.inputs['Height']);L(b.outputs[0],N['Principled BSDF'].inputs['Normal']);me.materials.append(m);R.append(o);return R
def area(loc,tgt,sx,sy,e,col=(1,1,1)):
    l=D.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=link(D.objects.new('a',l));o.location=loc;o.rotation_euler=(Vector(loc)-Vector(tgt)).to_track_quat('Z','Y').to_euler();return o
def lights():
    area((-.95,.75,1.35),(0,0,0),1.1,.8,26,(1,.985,.955));area((1.3,-.3,1.0),(0,0,0),.5,1.2,7,(.90,.96,1));bg=S.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.90,.95,1,1);bg.inputs[1].default_value=.55
VW,VH=.500,.370                                               # what one picture covers, metres across the view
def cam():
    c=D.cameras.new('c');c.type='ORTHO';c.ortho_scale=VW;o=link(D.objects.new('c',c));S.camera=o;d=Vector((0,-math.cos(TILT),math.sin(TILT)));o.location=Vector((0,0,.03))+d*2;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();c.clip_end=10
def render(n,spp=None):
    R=S.render;R.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=spp or SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;R.film_transparent=True;R.resolution_x=W;R.resolution_y=round(W*VH/VW);S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';R.image_settings.color_depth='8';R.filepath=OUT+n+'.png';t=time.time();bpy.ops.render.render(write_still=True);print('DONE',n,round(time.time()-t,1),flush=True)
