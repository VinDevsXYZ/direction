# flowers for the field, each on its own clear square, lit like the desert. 4 x 4 sheet
import bpy,sys,math,numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,'/home/claude/build/life');import plants as PL
PL.G0,PL.G1=np.array([.040,.075,.022]),np.array([.120,.190,.050])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data;S.world=D.worlds.new('w');S.world.use_nodes=True
def link(o):S.collection.objects.link(o);return o
def pmat(nm,tr,ro,sp):
    M=D.materials.new(nm);M.use_nodes=True;T=M.node_tree;b=T.nodes['Principled BSDF'];o=T.nodes['Material Output'];at=T.nodes.new('ShaderNodeAttribute');at.attribute_name='c';T.links.new(at.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=ro;b.inputs['Specular IOR Level'].default_value=sp
    if tr:tl=T.nodes.new('ShaderNodeBsdfTranslucent');T.links.new(at.outputs['Color'],tl.inputs[0]);mx=T.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=tr;T.links.new(b.outputs[0],mx.inputs[1]);T.links.new(tl.outputs[0],mx.inputs[2]);T.links.new(mx.outputs[0],o.inputs['Surface'])
    return M
MM=[pmat('leaf',.34,.46,.4),pmat('petal',.36,.6,.2),pmat('stem',.12,.5,.3),pmat('disc',0,.7,.2)]
def mesh(kind,s):
    v,f,c,mi=PL.plant(kind,s,1.0);me=D.meshes.new('x');me.vertices.add(len(v));me.vertices.foreach_set('co',v.astype('f4').ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4));me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));a=me.attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([np.clip(c,0,1),np.ones((len(c),1))],1).astype('f4').ravel())
    for M in MM:me.materials.append(M)
    me.polygons.foreach_set('material_index',mi.astype('i4'));me.update();return me
q=np.random.default_rng(3);C=.075;kinds=['clover']*4+['white']*6+['lilac']*3+['yellow']+['white']*2
for i,k in enumerate(kinds):
    cx,cy=(i%4)*C,-(i//4)*C;n=dict(clover=9,white=3,lilac=2,yellow=2)[k]
    for j in range(n):
        o=link(D.objects.new('o',mesh(k,i*7+j)));a=j*2.4+q.uniform(0,6);r=(.020 if k=='clover' else .010)*math.sqrt(j/max(1,n-1)) if n>1 else 0;s=(1.15 if k=='clover' else 1.02)*q.uniform(.85,1.1);o.matrix_world=Matrix.Translation((cx+math.cos(a)*r,cy+math.sin(a)*r*.8-.004,0))@Matrix.Rotation(q.uniform(-.8,.8),4,'Z')@Matrix.Scale(s,4)
su=D.lights.new('s','SUN');su.energy=4.6;su.angle=.06;su.color=(1,.86,.68);o=link(D.objects.new('s',su));o.rotation_euler=Vector((-.55,.62,.62)).to_track_quat('Z','Y').to_euler();bg=S.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.75,.78,.95,1);bg.inputs[1].default_value=.55
c=D.cameras.new('c');c.type='ORTHO';c.ortho_scale=C*4;o=link(D.objects.new('c',c));S.camera=o;t=math.radians(74);d=Vector((0,-math.cos(t),math.sin(t)));o.location=Vector((1.5*C,-1.5*C,0))+Vector((0,.004,.0))+d*2;o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
R=S.render;R.engine='CYCLES';C_=S.cycles;C_.device='CPU';C_.samples=96;C_.use_denoising=True;C_.denoiser='OPENIMAGEDENOISE';R.film_transparent=True;R.resolution_x=R.resolution_y=1280;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.25;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';R.filepath='/home/claude/build/mirage/out/spr.png';bpy.ops.render.render(write_still=True)
