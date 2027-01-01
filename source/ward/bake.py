import sys,time,json,os;sys.path.insert(0,'/home/claude/build/ward')
from corr import *
import numpy as np
QUICK=len(sys.argv)>1 and sys.argv[1]=='q';SPP=24 if QUICK else int(os.environ.get('SPP','220'))
s=reset()
from her import her
HER=her((-W+.1,cy(0),0)) if not QUICK else None
s.frame_set(1);s.cycles.use_denoising=False;O=corridor();shade();lights();T0=time.time()
# wood below the rail is a wipe-clean panel in a soft green-blue: painted in the page, but its bounce belongs here
wh=mat('white',(.85,.85,.83),.35)
dress={}
for k in range(M):
    m=k*L+L/2;a=k*L;p=[]
    p+=[box('pf',(-W+.016,m+d*.5,1.64),(.032,.03,.72),mat('beech',(.55,.36,.2)),.003) for d in(-1,1)]+[box('pf',(-W+.016,m,1.64+d*.345),(.032,1.0,.03),mat('beech',(.55,.36,.2)),.003) for d in(-1,1)]
    p+=[box('gel',(-W+.055,a+.06,1.22),(.11,.11,.24),wh,.018,3),box('gt',(-W+.07,a+.06,1.07),(.13,.10,.012),wh,.004)]
    p+=[box('rod',(x,a+.42,2.62),(.008,.008,.17),mat('steel',(.6,.6,.6),.3,0),0) for x in(-.36,.36)]
    dress[k]=join(p,'dress'+str(k))
    dress['s'+str(k)]=join([box('sign',(0,a+.42,2.42),(.98,.05,.24),mat('navy',(.02,.05,.16),.4),.008,3)],'sign'+str(k))
    dress['p'+str(k)]=quad('pic'+str(k),(-W+.02,m-.49,1.31),(-W+.02,m+.49,1.31),(-W+.02,m+.49,1.97),(-W+.02,m-.49,1.97),mat('pic',(.5,.5,.45),.5))
P0=chair(0,(-W+.1,cy(0),0));chairs=[P0]
if HER:
    for o in HER:bpy.ops.object.select_all(action='DESELECT')
for i in range(1,28):
    r=[]
    for o in P0:
        q=link(bpy.data.objects.new(o.name[:-1]+str(i),o.data.copy()));q.location=(-W+.1,cy(i),0);r.append(q)
    chairs.append(r)
back=quad('behind',(W,-L,0),(-W,-L,0),(-W,-L,H),(W,-L,H),mat('wall',(.8,.8,.76)))
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=.0
s.render.bake.use_pass_color=False;s.render.bake.margin=6
def vbake(o):
    me=o.data
    if 'L' not in me.color_attributes:me.color_attributes.new('L','FLOAT_COLOR','POINT')
    me.color_attributes.active_color=me.color_attributes['L'];s.render.bake.target='VERTEX_COLORS';s.cycles.samples=SPP
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    s.render.bake.use_pass_direct=True;s.render.bake.use_pass_indirect=True;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})
    a=np.zeros(len(me.vertices)*4,'f');me.color_attributes['L'].data.foreach_get('color',a);return a.reshape(-1,4)[:,:3]
def tbake(o,n,pas,spp):
    im=bpy.data.images.new('b',n,n,float_buffer=True,alpha=False);m=o.data.materials[0]
    if m.users>1:m=m.copy();o.data.materials[0]=m
    t=m.node_tree;q=t.nodes.new('ShaderNodeTexImage');q.image=im;t.nodes.active=q;s.render.bake.target='IMAGE_TEXTURES';s.cycles.samples=spp
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={pas})
    a=np.zeros(n*n*4,'f');im.pixels.foreach_get(a);t.nodes.remove(q);bpy.data.images.remove(im);return a.reshape(n,n,4)[...,:3]
def geo(o):
    me=o.data;me.calc_loop_triangles();v=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v);nn=np.zeros_like(v);me.vertices.foreach_get('normal',nn);f=np.zeros(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('vertices',f)
    return v.reshape(-1,3),nn.reshape(-1,3),f.reshape(-1,3)
D={}
def put(n,o,light):
    v,nn,f=geo(o);mi=np.zeros(len(o.data.polygons),'i');o.data.polygons.foreach_get('material_index',mi);tp=np.zeros(len(o.data.loop_triangles),'i');o.data.loop_triangles.foreach_get('polygon_index',tp);vm=np.zeros(len(v),'i');vm[f.reshape(-1)]=np.repeat(mi[tp],3)
    D[n+'_v']=v;D[n+'_n']=nn;D[n+'_f']=f;D[n+'_m']=vm;D[n+'_l']=light;D[n+'_mn']=np.array([m.name.split('.')[0] for m in o.data.materials])
mods=range(-1,M) if not QUICK else [0]
only=os.environ.get('ONLY','')
for o in list(O.values()):pass
def splitn(o):  # flat faces keep their own corners so that light doesn't smear round an edge
    pass
if only=='door':
    D=dict(np.load('/home/claude/build/ward/mesh.npz',allow_pickle=True))
if only in('','mesh','door'):
    for k in (mods if only!='door' else ()):
        put('props'+str(k),O['props'+str(k)],vbake(O['props'+str(k)]))
        if k>=0:
            for p in('dress','sign'):
                o=dress[k if p=='dress' else 's'+str(k)];put(p+str(k),o,vbake(o))
            o=dress['p'+str(k)];put('pic'+str(k),o,vbake(o))
        print('props',k,time.time()-T0,flush=True)
    if HER and only!='door':
        for n,o in zip(('scarf','stick'),HER):put(n,o,vbake(o))
    for i,(a,b) in enumerate(chairs if not QUICK and only!='door' else chairs[:4] if QUICK else []):
        la,lb=vbake(a),vbake(b)
        if i==0:put('pads',a,la);put('frame',b,lb)
        D[f'pads_l{i}']=la;D[f'frame_l{i}']=lb
        print('chair',i,time.time()-T0,flush=True)
    for e in((5,7) if not QUICK else ()):
        # everything past the doors goes away for this one
        gone=[o for o in bpy.data.objects if o.type in('MESH','LIGHT') and not o.name.startswith('chairx') and any(o.name==p+str(k) for k in range(e,M) for p in('floor','ceil','left','right','props','led','dress','sign','pic','sky','sun'))]+[o for i in range(e*4,28) for o in chairs[i]]
        for o in gone:o.hide_render=True
        bb=[quad('bk',(-W,e*L+2.2,0),(W,e*L+2.2,0),(W,e*L+2.2,H),(-W,e*L+2.2,H),mat('wall',(.8,.8,.76))),quad('bk2',(-W,e*L,H),(W,e*L,H),(W,e*L+2.2,H),(-W,e*L+2.2,H),mat('wall',(.8,.8,.76)))]
        dq=quad('dq',(-.95,e*L-.03,0),(.95,e*L-.03,0),(.95,e*L-.03,2.25),(-.95,e*L-.03,2.25),mat('dq',(.3,.5,.5)));D[f'door{e}_d']=tbake(dq,256,'DIRECT',SPP);D[f'door{e}_i']=tbake(dq,96,'INDIRECT',SPP);bpy.data.objects.remove(dq)
        t=theatre(e*L)
        put(f'dframe{e}',t['dframe'],vbake(t['dframe']))
        for (a,b),c in zip(t['leaves'],'LR'):put(f'leaf{c}{e}',a,vbake(a));put(f'trim{c}{e}',b,vbake(b))
        D[f'end{e}_d']=tbake(t['end'],256,'DIRECT',SPP);D[f'end{e}_i']=tbake(t['end'],128,'INDIRECT',SPP);put(f'end{e}',t['end'],np.zeros((8,3)))
        u=np.zeros(len(t['end'].data.loops)*2,'f');t['end'].data.uv_layers[0].data.foreach_get('uv',u)
        for o in [t['dframe'],t['end'],t['glow']]+[x for y in t['leaves'] for x in y]+bb:bpy.data.objects.remove(o)
        for o in gone:o.hide_render=False
        print('end',e,time.time()-T0,flush=True)
    np.savez('/home/claude/build/ward/mesh.npz',**D)
if only in('','maps'):
    T={}
    for k in mods:
        for n,a,b in(('floor',512,160),('left',512,160),('ceil',160,96),('right',256,128)):
            T[f'{n}{k}_d']=tbake(O[n+str(k)],a if not QUICK else a//2,'DIRECT',SPP if not QUICK else 16);T[f'{n}{k}_i']=tbake(O[n+str(k)],b,'INDIRECT',SPP*2 if not QUICK else 16)
        print('maps',k,time.time()-T0,flush=True)
    np.savez('/home/claude/build/ward/maps.npz',**T)
