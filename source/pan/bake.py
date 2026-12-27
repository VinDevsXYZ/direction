# Path traced light for each pan standing on the scale: one value per point of the pan, plus the shadow it throws on the plate and the table
from scene import *
import time
Z=.0762          # top of the plate
K=sys.argv[1]
def white(n='w'):return mat(n,(.8,.8,.8),1.0)
def rbox(n,c,s,r,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.name=n;o.scale=s;bpy.ops.object.transform_apply(location=False,scale=True);b=o.modifiers.new('b','BEVEL');b.width=r;b.segments=4;o.data.materials.append(m);return o
def plane(n,z,w,h,px,py):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,z));o=bpy.context.object;o.name=n;o.scale=(w,h,1);bpy.ops.object.transform_apply(location=False,scale=True)
    m=mat(n,(.8,.8,.8),1.0);im=D.images.new(n,px,py,float_buffer=True);t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;m.node_tree.nodes.active=t;o.data.materials.append(m);return o,im
def bake(o,tgt):
    for q in bpy.context.selected_objects:q.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target=tgt,margin=2)
def verts(o):
    a=np.empty(len(o.data.vertices)*4,np.float32);o.data.color_attributes['bake'].data.foreach_get('color',a);return a.reshape(-1,4)[:,:3].copy()
def px(im):
    a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);return a.reshape(im.size[1],im.size[0],4)[:,:,:3].copy()
S=reset();lights();cyc(S,64,64,192);S.cycles.use_denoising=False
body=mat('base',(.10,.11,.12),.5);plate=mat('plate',(.62,.63,.64),.3,1)
g,gi=plane('ground',0,2.4,2.4,384,384)
out={};t0=time.time()
if K=='sphere':
    # light without anything in the way, by direction
    S.cycles.samples=1024;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=.01,location=(0,0,.17));o=bpy.context.object;o.data.materials.append(white());c=o.data.color_attributes.new('bake','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=c
    bake(o,'VERTEX_COLORS');n=np.array([v.normal[:] for v in o.data.vertices]);out={'n':n,'e':verts(o)};D.objects.remove(o);bake(g,'IMAGE_TEXTURES');out['ground0']=px(gi)
    p,pi=plane('pl',Z,.50,.38,250,190);D.objects.remove(D.objects['pl']) if False else None
    g.hide_render=False;bake(p,'IMAGE_TEXTURES');out['plate0']=px(pi)
elif K=='pano':
    D.objects.remove(g);bpy.ops.mesh.primitive_plane_add(size=6);bpy.context.object.data.materials.append(mat('gg',(.80,.81,.82),.4))
    rbox('b',(0,-.0,.036),(.52,.40,.052),.012,body)
    c=cam(S,(0,0,.17),(0,1,.17));c.data.type='PANO';c.data.panorama_type='EQUIRECTANGULAR';c.rotation_euler=(math.pi/2,0,0);S.cycles.samples=256;S.cycles.use_denoising=True
    S.render.resolution_x,S.render.resolution_y=1024,512;S.view_settings.view_transform='Raw';S.view_settings.look='None';S.render.image_settings.file_format='OPEN_EXR';S.render.filepath='/home/claude/build/pan/out/pano.exr';bpy.ops.render.render(write_still=True);sys.exit()
else:
    rbox('b',(0,-.0,.036),(.52,.40,.052),.012,body);p,pi=plane('pl',Z,.50,.38,250,190)
    for q in MATS:MATS[q]=(MATS[q][0],.6,0)
    r=pan(K,Z+(.005 if K!='steel' else -.004));D.meshes  # stands on its ribs, or on its flat floor
    for o in r:o.location.x=.018
    for o,n in zip(r,pickle.load(open(f'out/{K}.pkl','rb')).keys()):
        c=o.data.color_attributes.new('bake','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=c;bake(o,'VERTEX_COLORS');out[n]=verts(o);print(K,n,out[n].mean().round(3),out[n].max().round(2),round(time.time()-t0),flush=True)
    S.cycles.samples=400;bake(p,'IMAGE_TEXTURES');out['plate']=px(pi);bake(g,'IMAGE_TEXTURES');out['ground']=px(gi);print('maps',round(time.time()-t0),flush=True)
pickle.dump(out,open(f'out/{K}.bake','wb'))
