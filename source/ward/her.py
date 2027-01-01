# what she left on the first chair: a knitted scarf over the arm and a walking stick leaning on it
import sys;sys.path.insert(0,'/home/claude/build/ward')
from geo import *
def her(at):
    import bmesh
    ch=chair(90,(0,0,0));s=bpy.context.scene
    for o in ch:
        o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.006;o.collision.cloth_friction=25
    fl=quad('fl',(-1,-2,0),(2,-2,0),(2,2,0),(-1,2,0),mat('x',(1,1,1)));fl.modifiers.new('c','COLLISION')
    NX,NY=17,121;wx,ly=.20,1.5
    v=[(.30+wx*(i/(NX-1)-.5)+.05*(j/(NY-1)-.5),-.30+ly*(j/(NY-1)-.47),.70+.0006*((i*7+j*3)%5)) for j in range(NY) for i in range(NX)]
    f=[(j*NX+i,j*NX+i+1,(j+1)*NX+i+1,(j+1)*NX+i) for j in range(NY-1) for i in range(NX-1)]
    o=mesh('scarf',v,f,mat('scarf',(.55,.12,.08),.95),[(i/(NX-1),j/(NY-1)) for q in f for i,j in ((k%NX,k//NX) for k in q)])
    c=o.modifiers.new('cl','CLOTH');S=c.settings;S.quality=10;S.mass=.35;S.tension_stiffness=18;S.compression_stiffness=18;S.shear_stiffness=6;S.bending_stiffness=.25;S.air_damping=2;c.collision_settings.distance_min=.006;c.collision_settings.use_self_collision=True;c.collision_settings.self_distance_min=.006;c.collision_settings.collision_quality=4
    c.point_cache.frame_end=130
    for k in range(1,131):s.frame_set(k)
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
    o=link(bpy.data.objects.new('scarf',me));so=o.modifiers.new('s','SOLIDIFY');so.thickness=.009;so.offset=0;sb=o.modifiers.new('u','SUBSURF');sb.levels=0;sb.render_levels=0
    for p in me.polygons:p.use_smooth=True
    o=apply(o);o.name='scarf'
    P=[]
    for i in range(15):t=i/14;z=.012+.80*t;P.append((.47+.03*t,-.452+.2335*(z/.645)*.655,z))
    # crook: half circle towards +x
    x,y,z=P[-1];r=.05;dy=(P[-1][1]-P[-2][1])/(P[-1][2]-P[-2][2])
    for i in range(1,17):
        a=math.pi*i/16*1.06;P.append((x+r-r*math.cos(a),y+dy*r*math.sin(a),z+.02+r*math.sin(a)))
    st=apply(tube('stick',P,.0115,mat('stick',(.16,.07,.03),.35),8));fe=apply(tube('ferr',[(P[0][0],P[0][1],.001),(P[1][0]*.5+P[0][0]*.5,P[0][1]*.5+P[1][1]*.5,P[1][2]*.5)],.0145,mat('rub',(.04,.04,.04),.7)))
    st=cut(join([st,fe],'stick'),.08)
    for q in(*ch,fl):bpy.data.objects.remove(q)
    for q in(o,st):q.location=at
    print('scarf z',min(v.co.z for v in o.data.vertices),max(v.co.z for v in o.data.vertices),len(o.data.vertices),'stick',len(st.data.vertices))
    return o,st
if __name__=='__main__':
    s=reset();a=her((0,0,0));chair(1);quad('fl',(-1,-2,0),(2,-2,0),(2,2,0),(-1,2,0),mat('x',(.6,.6,.6)))
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
    l=bpy.data.lights.new('l','AREA');l.energy=60;l.size=1;o=link(bpy.data.objects.new('l',l));o.location=(2,-1,2.4);o.rotation_euler=Vector((-1.6,1,-2)).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c');c.lens=40;o=link(bpy.data.objects.new('c',c));o.location=(1.3,-1.7,1.25);o.rotation_euler=(Vector((.3,0,.5))-o.location).to_track_quat('-Z','Y').to_euler();s.camera=o
    s.render.resolution_x,s.render.resolution_y=800,700;s.cycles.samples=32;s.render.filepath='/home/claude/build/ward/her.png';bpy.ops.render.render(write_still=True)
