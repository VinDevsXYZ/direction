import bpy
import pickle,numpy as np
from mathutils.bvhtree import BVHTree
for K,l in(('plastic',5),('alu',5),('steel',-4)):
    P=pickle.load(open(f'out/{K}.pkl','rb'));T={k:BVHTree.FromPolygons(v.tolist(),f.tolist(),epsilon=0) for k,(v,f,g) in P.items()};k=list(T);z=min(v[:,2].min() for v,_,_ in P.values());r=[]
    for i,a in enumerate(k):
        for b in k[i+1:]:
            o=T[a].overlap(T[b])
            if o:
                v,f,_=P[b];q=v[f[[y for _,y in o]]].reshape(-1,3);r.append((a,b,len(o),q.min(0).round(1).tolist(),q.max(0).round(1).tolist()))
    print(K,'lowest point above plate, mm',round(float(z+l),2),r)
