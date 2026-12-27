import bpy,pickle,math,sys,numpy as np
from mathutils import Vector
D=bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.world=D.worlds.new('w');S.world.use_nodes=True;return S
def mat(n,col,rough,metal=0,**k):
    m=D.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m
def mesh(n,v,f,nr,m,sc=.001):
    me=D.meshes.new(n);me.from_pydata((v*sc).tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));me.normals_split_custom_set_from_vertices(nr.tolist());o=D.objects.new(n,me);bpy.context.scene.collection.objects.link(o);me.materials.append(m);return o
def area(loc,tgt,sx,sy,e,col=(1,1,1)):
    l=D.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=D.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(loc)-Vector(tgt)).to_track_quat('Z','Y').to_euler();return o
MATS={'body':((.018,.019,.020),.42,0),'alu':((.62,.63,.64),.42,1),'steel':((.42,.43,.44),.34,1),'ring':((.72,.72,.73),.3,1),'plug':((.35,.35,.36),.3,1)}
def pan(kind,z0=.0):
    P=pickle.load(open(f'out/{kind}.pkl','rb'));r=[]
    for n,(v,f,g) in P.items():
        c,ro,me=MATS[n];o=mesh(n,v,f,g,mat(n,c,ro,me));o.location.z=z0;r.append(o)
    return r
def lights():
    # one big soft window to the left and behind, a smaller strip on the right
    area((-1.0,.55,1.25),(0,0,.05),1.3,.9,34,(1,.985,.96));area((1.25,-.35,.75),(0,0,.08),.35,1.2,9,(.92,.96,1));area((0,-1.5,1.3),(0,0,.05),1.4,.5,7)
    bg=bpy.context.scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.93,.95,1,1);bg.inputs[1].default_value=.42
def cam(S,loc,tgt,lens=60):
    c=D.cameras.new('c');o=D.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=loc;o.rotation_euler=(Vector(loc)-Vector(tgt)).to_track_quat('Z','Y').to_euler();c.lens=lens;return o
def cyc(S,w,h,spp):
    R=S.render;R.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=spp;C.use_adaptive_sampling=True;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;R.resolution_x=w;R.resolution_y=h;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
