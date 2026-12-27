# does anything in the ward sit inside anything else?
import sys;sys.argv=['x','100','60','1','none','200']
exec(open('ward.py').read())
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get();G={}
SKIP={'grass','soil','slab','ground'}
for o in OBJ:
    if o['g'] in SKIP or o.name.split('.')[0] in('slab','ground','catcher'):continue
    e=o.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles();v=[o.matrix_world@q.co for q in m.vertices];t=[tuple(q.vertices) for q in m.loop_triangles];G.setdefault(o['g'],[]).append((o.name,v,t));e.to_mesh_clear()
K=list(G);T={}
for k in K:
    v=[];t=[]
    for n,a,b in G[k]:q=len(v);v+=a;t+=[tuple(i+q for i in x) for x in b]
    lo=[min(p[i] for p in v) for i in range(3)];hi=[max(p[i] for p in v) for i in range(3)];T[k]=(BVHTree.FromPolygons(v,t,epsilon=0),v,t,lo,hi)
bad=0;pairs=0
for i,a in enumerate(K):
    for b in K[i+1:]:
        A,B=T[a],T[b];pairs+=1
        if any(A[3][q]>B[4][q]-.001 or B[3][q]>A[4][q]-.001 for q in range(3)):continue
        ov=A[0].overlap(B[0])
        if ov:
            P=[sum((A[1][q] for q in A[2][x]),Vector())/3 for x,_ in ov];s=[max(p[q] for p in P)-min(p[q] for p in P) for q in range(3)];c=sum(P,Vector())/len(P)
            bad+=1;print('OVER',a,b,len(ov),'at',[round(z,2) for z in c],'size',[round(z,3) for z in s])
print('PAIRS',pairs,'OVERLAPS',bad)
