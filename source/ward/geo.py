# Hospital corridor. Sizes: 2.7 m wide, 2.7 m high, 600 mm ceiling tiles, chair seat 0.45 m, handrail 0.9 m, window sill 0.95 m.
# Seven stretches of 3.2 m, four chairs (weeks) and one window (month) each.
import bpy,math,random
from mathutils import Vector
M=7;L=3.2;W=1.35;H=2.7;CW=.58
SILL=.98;TOP=2.34;WW=1.9
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=True
    s.cycles.max_bounces=8;s.cycles.diffuse_bounces=6;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
    s.cycles.sample_clamp_indirect=6;s.view_settings.view_transform='AgX';return s
def mat(n,col,rough=.6,metal=0,emit=0,spec=.5):
    m=bpy.data.materials.get(n)
    if m:return m
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Specular IOR Level'].default_value=spec
    if emit:b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=emit
    return m
def link(o):bpy.context.scene.collection.objects.link(o);return o
def mesh(n,v,f,m=None,uv=None):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
    if uv:
        l=me.uv_layers.new(name='UVMap')
        for i,x in enumerate(uv):l.data[i].uv=x
    o=link(bpy.data.objects.new(n,me))
    if m:me.materials.append(m)
    return o
def box(n,c,s,m,bev=.004,seg=2):
    x,y,z=[a/2 for a in s]
    v=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh(n,v,f,m);o.location=c
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=min(bev,min(s)*.45);b.segments=seg;b.limit_method='NONE'
        for p in o.data.polygons:p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def quad(n,a,b,c,d,m):return mesh(n,[a,b,c,d],[(0,1,2,3)],m,[(0,0),(1,0),(1,1),(0,1)])
def tube(n,pts,r,m,res=8,cyc=False):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res//4;cu.use_fill_caps=True
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts):p.co=(*q,1)
    o=link(bpy.data.objects.new(n,cu));cu.materials.append(m);return o
def apply(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.view_layer.objects.active
def join(obs,n):
    obs=[apply(o) for o in obs];bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if len(obs)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=n;return o
def cut(o,step):
    import bmesh
    bm=bmesh.new();bm.from_mesh(o.data)
    for ax in range(3):
        lo=min(v.co[ax] for v in bm.verts);hi=max(v.co[ax] for v in bm.verts);n=int((hi-lo)/step)
        for i in range(1,n+1):
            no=[0,0,0];no[ax]=1;co=[0,0,0];co[ax]=lo+(hi-lo)*i/(n+1)+.0007
            bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    bm.to_mesh(o.data);bm.free();return o
def cushion(n,c,s,m,puff,tilt=0):
    """padded vinyl: rounded box that bulges in the middle and is pulled in at the seam"""
    import bmesh
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=6,use_grid_fill=True)
    for v in bm.verts:
        p=v.co*2;e=.16
        q=Vector([max(-1+e,min(1-e,a)) for a in p]);d=p-q
        if d.length>0:d=d.normalized()*e*min(1,d.length/e)
        p=q+d
        fx,fy=1-abs(p.x)**3,1-abs(p.y)**3
        z=p.z*(1+puff*max(0,fx)*max(0,fy))
        v.co=(p.x*s[0]/2,p.y*s[1]/2,z*s[2]/2)
    me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    o=link(bpy.data.objects.new(n,me));me.materials.append(m);o.location=c;o.rotation_euler=(0,tilt,0);return o
def chair(i=0,at=(0,0,0)):
    """Waiting room chair, beech frame and wipe-clean pads. Back against -x, facing +x. Returns (pads, frame)"""
    v=mat('pad',(.09,.2,.42),.42);w=mat('beech',(.55,.36,.2),.45)
    pads=join([cushion('s',(.335,0,.43),(.50,.47,.1),v,.28,math.radians(3)),cushion('b',(.105,0,.79),(.5,.47,.085),v,.25,math.radians(-102))],f'pads{i}')
    fr=[]
    for y in(-.262,.262):
        fr+=[box('fl',(.545,y,.315),(.042,.03,.63),w,.008),box('bl',(.075,y,.33),(.042,.03,.66),w,.008),box('arm',(.315,y,.645),(.53,.05,.03),w,.012,3),box('sr',(.31,y,.34),(.44,.024,.05),w,.006)]
        k=box('up',(.055,y,.84),(.036,.03,.42),w,.008);k.rotation_euler=(0,math.radians(-12),0);k.location=(.045,y,.83);fr.append(k)
    fr+=[box('f1',(.545,0,.335),(.026,.5,.05),w,.006),box('f2',(.085,0,.36),(.026,.5,.05),w,.006)]
    fr=cut(join(fr,f'frame{i}'),.13)
    for o in(pads,fr):o.location=at
    return pads,fr
def cy(i):return (i//4)*L+L/2+(i%4-1.5)*CW
SEAS=['sep','oct','nov','dec','jan','feb','mar']
# sun: colour, power / sky: colour, power
DAY=dict(sep=((1,.83,.6),1500,(.75,.86,1),9),oct=((1,.68,.38),1500,(.85,.87,.95),7),nov=((1,.9,.8),0,(.78,.84,.92),5),dec=((1,.74,.52),800,(.7,.82,1),6),jan=((1,.95,.9),0,(.8,.9,1),11),feb=((1,.9,.8),0,(.74,.81,.9),4.5),mar=((1,.9,.74),1700,(.74,.87,1),11))
