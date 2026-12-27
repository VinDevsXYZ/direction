# how much of the studio's light reaches each point of the pan, by sending rays out from it
import sys,numpy as np,pickle,time,trimesh
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
import scipy.sparse as sp
K=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 256
P=pickle.load(open(f'out/{K}.pkl','rb'));OB=pickle.load(open(f'out_old/{K}.bake','rb'));E=np.load('out/E.npy').mean(-1);H,W=E.shape
Z=.0762;off=np.array([.018,0,Z+(.005 if K!='steel' else -.004)]);V=[];F=[];G=[];A=[];o=0;S={}
for n,(v,f,g) in P.items():V.append(v*.001+off);F.append(f+o);G.append(g);A.append(np.full(len(f),.025 if n=='body' else .6));S[n]=(o,o+len(v));o+=len(v)
V=np.concatenate(V).astype(np.float32);F=np.concatenate(F);G=np.concatenate(G).astype(np.float32);A=np.concatenate(A);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-20
bad=~(np.linalg.norm(G,axis=1)>.5)
if bad.any():
    q=np.zeros_like(G)
    for c in range(3):np.add.at(q,F[:,c],fn)
    G[bad]=(q/(np.linalg.norm(q,axis=1,keepdims=True)+1e-9))[bad];G[~(np.linalg.norm(G,axis=1)>.5)]=(0,0,1);print('mended',bad.sum(),'normals')
    for n,(a,b) in S.items():P[n]=(P[n][0],P[n][1],G[a:b])
    pickle.dump(P,open(f'out/{K}.pkl','wb'))
sc=rs.EmbreeScene();TriangleMesh(sc,(V*1000).astype(np.float32),F.astype(np.int32))      # millimetres, so nothing is too small
pl=OB['plate'].mean(-1);gr=OB['ground'].mean(-1)
def far(o,d):
    x=((np.arctan2(d[:,1],d[:,0])/(2*np.pi)+.5)*W).astype(int)%W;y=np.clip((np.arccos(np.clip(d[:,2],-1,1))/np.pi*H).astype(int),0,H-1);L=E[y,x].copy();dn=d[:,2]<-1e-3
    for z,hx,hy,T,al in((0,1.2,1.2,gr,.8),(Z,.25,.19,pl,.55)):
        t=(z-o[:,2])/np.where(dn,d[:,2],-1);h=o+d*t[:,None];ok=dn&(t>0)&(np.abs(h[:,0])<hx)&(np.abs(h[:,1])<hy);i=np.clip(((h[ok,1]+hy)/(2*hy)*T.shape[0]).astype(int),0,T.shape[0]-1);j=np.clip(((h[ok,0]+hx)/(2*hx)*T.shape[1]).astype(int),0,T.shape[1]-1);L[ok]=T[i,j]*al
    return np.minimum(L,14)
rng=np.random.default_rng(1);i=np.arange(N);u1=(i+.5)/N;u2=(i*.6180339887)%1;rr=np.sqrt(u1);n=len(V);acc=np.zeros(n);cnt=np.zeros(n);hit=np.full((n,N),-1,np.int32);t0=time.time()
T=np.where(np.abs(G[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]);T=np.cross(T,G);T/=np.linalg.norm(T,axis=1,keepdims=True);B=np.cross(G,T);O=V+G*.0009
for a in range(0,n,4000):
    b=min(n,a+4000);ph=rng.random((b-a,1))*2*np.pi+u2*2*np.pi;D=(T[a:b,None]*(rr*np.cos(ph))[...,None]+B[a:b,None]*(rr*np.sin(ph))[...,None]+G[a:b,None]*np.sqrt(1-u1)[None,:,None]).reshape(-1,3).astype(np.float32);Q=np.repeat(O[a:b],N,0).astype(np.float32)
    h=sc.run(Q*1000,D,output=1)['primID'].astype(np.int64);miss=(h<0)|(h>=len(F));L=np.zeros(len(h));L[miss]=far(Q[miss],D[miss]);back=~miss.copy();back[back]=(fn[h[~miss]]*D[~miss]).sum(1)>0
    acc[a:b]=L.reshape(-1,N).sum(1);cnt[a:b]=(~back).reshape(-1,N).sum(1);hit[a:b]=np.where(miss|back,-1,h).reshape(-1,N)
print(K,n,'points',round(time.time()-t0),'s, seen from behind',round(float((cnt<N*.5).mean())*100,2),'%',flush=True)
# spread a little between neighbours that face the same way, and fill in the few points that were buried
e=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0);d=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1);w=np.clip(((G[e[:,0]]*G[e[:,1]]).sum(1)-.80)/.2,0,1)*np.exp(-(d/.0035)**2)+1e-6;M=sp.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr()
conf=np.clip(cnt/N,0,1)**4+1e-9
def soft(v,k=3):
    c=conf
    for _ in range(k):
        q=M@(v*c)+v*c*.8;s=M@c+c*.8;v=q/np.maximum(s,1e-12);c=np.minimum(s/(M.sum(1).A1+.8),1)+1e-9
    return v
r=soft(acc/np.maximum(cnt,1))
for _ in range(4):
    Lt=A*np.pi/np.pi*r[F].mean(1);r=soft((acc+np.where(hit>=0,Lt[np.maximum(hit,0)],0).sum(1))/np.maximum(cnt,1))
out=dict(plate=OB['plate'],ground=OB['ground'])
for k,(a,b) in S.items():out[k]=np.repeat(r[a:b,None],3,1).astype(np.float32);print(' ',k,r[a:b].mean().round(3),'was',OB[k].mean().round(3))
pickle.dump(out,open(f'out/{K}.bake','wb'))
