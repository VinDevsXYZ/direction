exec(open('avo.py').read())
import pickle
C=carton();lights();cam()
def vis(row):
    for i,(o,s) in F.items():
        for q in(o,s):q.visible_camera=(row is not None and i//COLS==row)
def drop():
    for o,s in F.values():
        me=o.data;D.objects.remove(o);D.objects.remove(s);D.meshes.remove(me)
    F.clear()
bpy.ops.mesh.primitive_plane_add(size=3,location=(0,0,-.0006));pl=bpy.context.object;pl.is_shadow_catcher=True
render(f'v{var}_empty')
fruits(2);vis(None);render(f'v{var}_full')
pl.hide_render=True
for o in C:o.is_holdout=True
for a in(2,0,1,3):
    if a!=2:drop();fruits(a)
    for r in range(ROWS):vis(r);render(f'v{var}_a{a}_r{r}')
# which fruit is which
for i,(o,s) in F.items():
    m=D.materials.new('id');m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=((i%6+1)/8,)*3+(1,);u=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],u.inputs[0])
    for q in(o,s):q.data.materials.clear();q.data.materials.append(m)
S.view_settings.exposure=0
for r in range(ROWS):
    vis(r);R=S.render;S.cycles.samples=1;S.cycles.use_denoising=False;S.cycles.pixel_filter_type='BOX';S.cycles.filter_width=.01;S.view_settings.view_transform='Raw';S.view_settings.look='None';R.film_transparent=True;R.filepath=OUT+f'v{var}_id_r{r}.png';bpy.ops.render.render(write_still=True)
print('DONE all')
