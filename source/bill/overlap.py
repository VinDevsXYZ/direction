import pickle,trimesh,numpy as np,itertools
from posej import low
g=pickle.load(open('scan.pkl','rb'));M={}
def a(k,m,l,grp):v=np.asarray(m.vertices);M[k]=(trimesh.Trimesh(low(v) if l else v,m.faces,process=False),grp)
for n in list(range(2,16))+list(range(18,32)):a('tooth%d'%n,g['t%d'%n]['e'],n>16,'')
for k in('lower','upper'):a('bone_'+k,g[k],k=='lower','');a('gum_'+k,g['gum_'+k],k=='lower','')
def depth(A,B):
    lo,hi=np.maximum(A.bounds[0],B.bounds[0]),np.minimum(A.bounds[1],B.bounds[1])
    if (hi<=lo).any():return None
    d=0;c=0
    for x,y in((A,B),(B,A)):
        p=np.concatenate([x.vertices,x.triangles_center]);p=p[((p>=lo)&(p<=hi)).all(1)]
        if len(p):
            i=y.contains(p);
            if i.any():q=trimesh.proximity.closest_point(y,p[i])[1];d=max(d,q.max());c+=int((q>.05).sum())
    return d,c
n=0;bad=[]
for (i,(A,_)),(j,(B,_)) in itertools.combinations(M.items(),2):
    r=depth(A,B);n+=1
    if r and r[1]:bad.append((i,j,round(r[0],2),r[1]))
for t in(8,19,30):
    q=g[str(t)];r=depth(q['f'],q['eb']);n+=1
    if r[1]:bad.append(('repair',t,round(r[0],2),r[1]))
    for a_,b_ in((q['f'],g['t%d'%t]['p']),)+(((q['soft'],g['t%d'%t]['p']),) if 'soft' in q else ()):
        r=depth(a_,b_);n+=1
        if r and r[1]:bad.append(('repair into nerve',t,round(r[0],2),r[1]))
print(n,'pairs, overlapping deeper than 0.05 mm:',len(bad));print(bad)
