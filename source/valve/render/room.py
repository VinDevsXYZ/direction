# the test cell: wall picture and what the metal reflects
import bpy,sys,pickle,math,random,numpy as np
sys.path.insert(0,'../pan')
import scene as sc
from mathutils import Vector
mode=sys.argv[1];S=sc.reset();D=bpy.data;mat=sc.mat;random.seed(4)
def link(o):S.collection.objects.link(o);return o
def soup(k,off,m):
    for n,(v,f),mt in pickle.load(open('out/parts.pkl','rb'))[k]:
        me=D.meshes.new(n);me.from_pydata(((v+np.array(off))*.001).tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));o=link(D.objects.new(n,me));me.materials.append(m[mt]);md=o.modifiers.new('e','EDGE_SPLIT');md.split_angle=.55
def bx(x0,x1,y0,y1,z0,z1,m,b=.002):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(x1-x0,y1-y0,z1-z0);bpy.ops.object.transform_apply(scale=True,location=False)
    if b:md=o.modifiers.new('b','BEVEL');md.width=b;md.segments=3
    o.data.materials.append(m);return o
def rod(a,b,r,m,n=32):
    a,b=Vector(a),Vector(b);bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=(b-a).length,location=(a+b)/2,vertices=n);o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();bpy.ops.object.shade_smooth();md=o.modifiers.new('e','EDGE_SPLIT');o.data.materials.append(m);return o
def emi(n,c,s):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=s;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0]);return m
def plate(name,c,ro,me,sc1,amt,streak=6):                                   # painted steel: patchy shine, runs, fine grain
    m=mat(name,c,ro,me);t=m.node_tree;b=t.nodes['Principled BSDF'];L=t.links.new;g=t.nodes.new('ShaderNodeNewGeometry')
    mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,1/streak);L(g.outputs['Position'],mp.inputs[0]);a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=sc1;a.inputs['Detail'].default_value=9;a.inputs['Roughness'].default_value=.62;L(mp.outputs[0],a.inputs['Vector'])
    r=t.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=1-amt;r.inputs[4].default_value=1+amt*.6;L(a.outputs[0],r.inputs[0])
    x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=(*c,1);L(r.outputs[0],x.inputs[7]);L(x.outputs[2],b.inputs['Base Color'])
    n2=t.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=34;n2.inputs['Detail'].default_value=6;L(g.outputs['Position'],n2.inputs['Vector']);r2=t.nodes.new('ShaderNodeMapRange');r2.inputs[1].default_value=.3;r2.inputs[2].default_value=.7;r2.inputs[3].default_value=ro-.1;r2.inputs[4].default_value=ro+.14;L(n2.outputs[0],r2.inputs[0]);L(r2.outputs[0],b.inputs['Roughness'])
    n3=t.nodes.new('ShaderNodeTexNoise');n3.inputs['Scale'].default_value=420;n3.inputs['Detail'].default_value=3;L(g.outputs['Position'],n3.inputs['Vector']);u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.12;u.inputs['Distance'].default_value=.0006;L(n3.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal']);return m
steel=plate('panel',(.105,.110,.118),.44,.25,3.2,.42);dark=plate('dark',(.02,.021,.023),.5,.2,5,.3);galv=plate('galv',(.40,.41,.42),.38,1,9,.25);blk=mat('blk',(.012,.012,.013),.45);white=mat('w',(.75,.76,.77),.4);red=mat('red',(.55,.012,.02),.42)
Y=.30
bx(-1.7,1.7,Y+.004,Y+.03,-1.2,.9,dark,0)
xs=[-1.62+.405*i for i in range(9)];zs=[-1.13,-.76,-.39,-.02,.35,.72]
for x0,x1 in zip(xs,xs[1:]):
    for z0,z1 in zip(zs,zs[1:]):
        d=random.uniform(-.0008,.0008);bx(x0+.0022,x1-.0022,Y-.004+d,Y+.004,z0+.0022,z1-.0022,steel,.0016)
        for u in(.018,.2025,.387):
            for w in(.018,.352):rod((x0+u,Y-.004+d,z0+w),(x0+u,Y-.0085,z0+w),.0052,galv,6)
# lamp over the rack, seen in the picture
bx(-.86,.86,Y-.052,Y-.0095,.196,.232,blk,.003);lamp=emi('lamp',(1,.97,.93),30);bx(-.845,.845,Y-.046,Y-.016,.1925,.1955,lamp,0)
for x in(-.6,0,.6):rod((x,Y-.03,.232),(x,Y-.03,.40),.006,galv);
bx(-1.5,1.5,Y-.055,Y-.0095,.40,.428,galv,.002)
# conduit, box, gauges: what a real cell has on its wall
for z in(-.215,-.24):
    rod((-1.6,Y-.022,z),(1.6,Y-.022,z),.0082,galv)
    for x in np.arange(-1.45,1.5,.29):bx(x-.012,x+.012,Y-.0335,Y-.009,z-.0112,z+.0112,galv,.002)
rod((.52,Y-.022,-.2525),(.52,Y-.022,-.40),.0082,galv);bx(.44,.60,Y-.07,Y-.009,-.55,-.40,mat('box',(.30,.31,.32),.42),.005)
for x in(-.66,-.52):
    rod((x,Y-.012,-.47),(x,Y-.045,-.47),.050,galv,64);rod((x,Y-.0452,-.47),(x,Y-.0462,-.47),.043,white,64);a=2.4 if x<-.6 else 2.1;rod((x,Y-.0466,-.47),(x+.033*math.cos(a),Y-.0466,-.47+.033*math.sin(a)),.0013,red,8)
    for i in range(11):
        q=math.radians(225-27*i);rod((x+.036*math.cos(q),Y-.0464,-.47+.036*math.sin(q)),(x+.040*math.cos(q),Y-.0464,-.47+.040*math.sin(q)),.0008,blk,6)
    rod((x,Y-.022,-.418),(x,Y-.022,-.2525),.006,galv)
# lamps behind the viewer: only the metal sees them
def card(loc,tgt,w,h,s,c=(1,1,1)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);o=bpy.context.object;o.scale=(w,h,1);o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('Z','Y').to_euler();o.data.materials.append(emi('c',c,s));return o
C=[card((-.35,-1.0,1.05),(0,0,0),1.5,.42,9,(1,.985,.96)),card((-1.25,-.45,.15),(0,0,0),.22,1.3,7,(1,.98,.95)),card((1.35,-.5,.1),(0,0,0),.14,1.1,5,(.86,.93,1))]
bx(-3,3,-2.6,2,-1.25,-1.21,mat('floor',(.09,.09,.095),.6),0)
bg=S.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.55,.62,.72,1);bg.inputs[1].default_value=.05
M={0:mat('inc',(.42,.39,.36),.42,1),1:mat('st',(.62,.62,.63),.28,1),2:blk,3:red,4:white,5:mat('al',(.70,.71,.72),.36,1),7:white}
rows=[0]
for x in(-325,-195,-65,65,195,325):soup('rack',(x,0,0),M)
if mode=='wall':
    for x in(-325,-195,-65,65,195,325):soup('full',(x,0,0),M)
    S.world.node_tree.nodes['Background'].inputs[1].default_value=.05
    cd=D.cameras.new('c');cd.type='ORTHO';cd.ortho_scale=2.4;cd.clip_start=.02;co=link(D.objects.new('c',cd));co.location=(0,Y-.095,-.25);co.rotation_euler=(math.pi/2,0,0);cd.clip_start=.001;S.camera=co
    w=int(sys.argv[2]);sc.cyc(S,w,int(w*.56),int(sys.argv[3]));S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.filepath='//wall.exr'
else:
    cd=D.cameras.new('c');cd.type='PANO';cd.panorama_type='EQUIRECTANGULAR';co=link(D.objects.new('c',cd));co.location=(0,-.03,-.01);co.rotation_euler=(math.pi/2,0,0);S.camera=co;sc.cyc(S,1024,512,128);S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.filepath='//pano.exr'
S.render.filepath='/home/claude/build/valve/out/'+('wall' if mode=='wall' else 'pano')+'.exr';S.render.image_settings.color_depth='32';bpy.ops.render.render(write_still=True)
