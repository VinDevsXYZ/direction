# light on the solid teeth, path traced (light passes into enamel and out again). fixed lights, so it can be stored per point
import bpy,pickle,sys,numpy as np,mathutils,time
sys.path.insert(0,'.')
from posej import low
g=pickle.load(open('scan.pkl','rb'));bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;TEST=len(sys.argv)>1
def B(v):return np.stack([v[:,0],-v[:,2],v[:,1]],1)/10
m=bpy.data.materials.new('e');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.25;b.inputs['Subsurface Weight'].default_value=.75;b.inputs['Subsurface Radius'].default_value=(1,.72,.5);b.inputs['Subsurface Scale'].default_value=.14
a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='c';m.node_tree.links.new(a.outputs['Color'],b.inputs['Base Color'])
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def tint(v,q,n):
    s=-1 if n<17 else 1;y=v[:,1]*s;root=np.array([.80,.72,.58]);neck=np.array([.84,.77,.64]);body=np.array([.86,.82,.72]);tip=np.array([.74,.78,.80])
    k=sm(q['neck']-1.2,q['neck']+.6,y)[:,None];k2=sm(q['neck'],q['neck']+4,y)[:,None];k3=sm(q['top']-2.2,q['top']-.2,y)[:,None]*(.75 if n in(7,8,9,10,23,24,25,26,6,11,22,27) else .3)
    c=root+(neck-root)*k;c=c+(body-c)*k2;return c+(tip-c)*k3
obs=[]
for n in list(range(2,16))+list(range(18,32)):
    q=g['t%d'%n];v=np.asarray(q['e'].vertices);me=bpy.data.meshes.new('t%d'%n);me.from_pydata(B(low(v) if n>16 else v).tolist(),[],q['e'].faces.tolist());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new('t%d'%n,me);S.collection.objects.link(o)
    c=me.color_attributes.new('c','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.c_[tint(v,q,n),np.ones(len(v))].astype(np.float32).ravel());k=me.color_attributes.new('bake','FLOAT_COLOR','POINT');me.materials.append(m);me.color_attributes.active_color=k;obs.append(o)
def area(p,t,e,s,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size,l.size_y=s;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);o.location=B(np.array([p]))[0]*10/10;o.rotation_euler=(mathutils.Vector(B(np.array([t],float))[0])-o.location).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
exec(open('lights.py').read())
for p,t,e,s,c in LIGHTS:area(p,t,e,s,c)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.55,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.22
S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=True;S.view_settings.view_transform='AgX'
if TEST:
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;co.location=(9,-26,4);co.rotation_euler=(mathutils.Vector((0,-1,.3))-co.location).to_track_quat('-Z','Y').to_euler();cam.lens=85;S.render.resolution_x,S.render.resolution_y=900,700;S.render.filepath='/home/claude/build/bill/ref/bake.png';bpy.ops.render.render(write_still=True)
else:
    S.cycles.samples=320;S.render.bake.target='VERTEX_COLORS';S.render.bake.use_pass_glossy=False;out={};t0=time.time()
    for o in obs:
        for q in bpy.context.selected_objects:q.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='COMBINED',pass_filter={'EMIT','DIRECT','INDIRECT','COLOR','DIFFUSE','TRANSMISSION'},target='VERTEX_COLORS')
        a=np.empty(len(o.data.vertices)*4,np.float32);o.data.color_attributes['bake'].data.foreach_get('color',a);out[o.name]=a.reshape(-1,4)[:,:3].copy();print(o.name,out[o.name].mean(0).round(3),out[o.name].max().round(2),round(time.time()-t0),flush=True)
    pickle.dump(out,open('bake.pkl','wb'))
