import sys;sys.argv=['room.py','--','60','40','1','none']
exec(open('room.py').read().split("if __name__=='__main__':")[0])
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get()
G=lambda n:{'mc':'machine','rk':'rack','pal':'pallet','mug':'mug','coffee':'mug','sq':'square','table':'table','leg':'table','left':'shell','back':'shell','right':'shell','near':'shell','roof':'shell','floor':'shell','mull':'shell','bar.w':'shell','window':'shell','truss':'shell','column':'column','lamp':'lamp'}.get(n.split('.')[0].split(' ')[0],None)
items=[]
for o in S.objects:
    if o.type!='MESH' or o.name.startswith(('tree','snow')):continue
    n=o.name;g=G(n) or n
    if n.startswith('bar') and o.dimensions.y>3:g='shell'
    if n.startswith('lamp'):g='lamp'+str(round(o.location.x,1))+str(round(o.location.y,1))
    e=o.evaluated_get(dg);me=e.to_mesh();v=[o.matrix_world@q.co for q in me.vertices];p=[tuple(f.vertices) for f in me.polygons];lo=[min(q[i] for q in v) for i in range(3)];hi=[max(q[i] for q in v) for i in range(3)];items.append((n,g,BVHTree.FromPolygons(v,p),lo,hi,v))
bad=0;pairs=0
for i in range(len(items)):
    for j in range(i+1,len(items)):
        a,b=items[i],items[j]
        if a[1]==b[1]:continue
        pairs+=1;pen=[min(a[4][k],b[4][k])-max(a[3][k],b[3][k]) for k in range(3)]
        if min(pen)<.0005:continue
        if a[2].overlap(b[2]):bad+=1;print('OVERLAP',a[0],b[0],[round(x*1000,1) for x in pen])
print(pairs,'pairs of separate things,',bad,'overlaps')
R=min((min(math.hypot(q[0],q[1]) for q in it[5]),it[0]) for it in items if it[1] in('mug','square','cloth'));print('nearest thing to the part:',round(R[0]*1000),'mm',R[1],'- widest the part ever reaches:',round(math.hypot(.22,.1)*1000),'mm')
