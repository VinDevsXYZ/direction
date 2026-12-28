# how much open sky each point sees (0 dark corner, 1 open), then pack for the browser
import numpy as np,pickle,trimesh,time,sys
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
P=pickle.load(open('out/parts.pkl','rb'));rg=np.random.default_rng(1)
def soup(l,off=(0,0,0)): return np.concatenate([v[f]+np.array(off) for _,(v,f),_ in l]).astype(np.float32)
def split(v,f,L):                                                        # cut long edges so light doesn't smear
    for _ in range(9):
        e=np.linalg.norm(v[f]-v[np.roll(f,-1,1)],axis=2);k=e.max(1)>L
        if not k.any():break
        # split every too-long edge at its middle, shared between neighbours
        E=np.sort(np.stack([f,np.roll(f,-1,1)],2),2);key=E[...,0].astype(np.int64)*len(v)+E[...,1];lg=e>L;u,inv=np.unique(key[lg],return_inverse=True);mid=(v[u//len(v)]+v[u%len(v)])/2;I=np.full(f.shape,-1);I[lg]=len(v)+inv;v=np.concatenate([v,mid]);o=[]
        n=lg.sum(1);o.append(f[n==0])
        for r in range(3):
            g=(n==1)&lg[:,r];q=np.roll(f[g],-r,1);m=np.roll(I[g],-r,1)[:,0];o+=[np.stack([q[:,0],m,q[:,2]],1),np.stack([m,q[:,1],q[:,2]],1)]
            g=(n==2)&~lg[:,r];q=np.roll(f[g],-r,1);w=np.roll(I[g],-r,1);b,c=w[:,1],w[:,2];o+=[np.stack([q[:,2],c,b],1),np.stack([q[:,0],q[:,1],b],1),np.stack([q[:,0],b,c],1)]
        g=n==3;q=f[g];m=I[g];o+=[np.stack([q[:,0],m[:,0],m[:,2]],1),np.stack([q[:,1],m[:,1],m[:,0]],1),np.stack([q[:,2],m[:,2],m[:,1]],1),m];f=np.concatenate(o)
    return v,f
def normals(v,f,ang=32):                                                 # smooth inside a face group, sharp across real edges
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);A=np.linalg.norm(n,axis=1);u=n/np.maximum(A,1e-12)[:,None];from scipy.sparse import coo_matrix
    c=f.ravel();order=np.argsort(c,kind='stable');st=np.searchsorted(c[order],np.arange(len(v)+1));cs=np.cos(np.radians(ang));out=np.zeros((len(c),3));tri=np.repeat(np.arange(len(f)),3)
    # corner weights by angle
    P=v[f];w=np.zeros(f.shape)
    for i in range(3):
        a=P[:,(i+1)%3]-P[:,i];b=P[:,(i+2)%3]-P[:,i];w[:,i]=np.arccos(np.clip((a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-12),-1,1))
    w=w.ravel()
    for k in range(len(v)):
        q=order[st[k]:st[k+1]];t=tri[q];U=u[t];M=(U@U.T)>cs;out[q]=(M*w[q][None])@U
    return out/np.maximum(np.linalg.norm(out,axis=1),1e-12)[:,None]
def prep(l,L=5.):
    V=[];N=[];M=[];F=[];b=0
    for name,(v,f),mt in l:
        v,f=split(v.astype(float),f,L);n=normals(v,f);c=f.ravel();p=v[c];m=np.full(len(c),mt)
        if mt!=4:
            fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1),1e-12)[:,None]
            cutf=(np.abs(v[f][:,:,1]).max(1)<1e-3)&(np.abs(fn[:,1])>.99);
            if cutf.any() and name[:4] in('body','valv'):m[np.repeat(cutf,3)]=6
        key=np.concatenate([np.round(p,3),np.round(n,2),m[:,None]],1);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
        V.append(p[ix]);N.append(n[ix]);M.append(m[ix]);F.append(inv.reshape(-1,3)+b);b+=len(ix)
    return np.concatenate(V),np.concatenate(N),np.concatenate(M),np.concatenate(F)
def ao(v,n,tri,rays=420,far=160):
    S=rs.EmbreeScene();TriangleMesh(S,tri.astype(np.float32));o=np.zeros(len(v));ga=np.pi*(3-5**.5)
    k=np.arange(rays);r=np.sqrt((k+.5)/rays);z=np.sqrt(1-r*r)
    a=np.where(np.abs(n[:,2:])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]]));t=np.cross(a,n);t/=np.linalg.norm(t,axis=1)[:,None];b=np.cross(n,t);ph0=np.zeros(len(v))
    for i in k:
        ph=i*ga+ph0;d=(r[i]*np.cos(ph))[:,None]*t+(r[i]*np.sin(ph))[:,None]*b+z[i]*n
        h=S.run((v+n*.06+d*.02).astype(np.float32),d.astype(np.float32),query='DISTANCE',dists=np.full(len(v),far,np.float32));o+=np.where(h>=far*.999,1,np.clip(h/far,0,1)**1.5*.8)
    return o/rays
if __name__=='__main__':
    R=[soup(P['rack'],(x,0,0)) for x in(-130,0,130)];nb=[soup(P['full'],(x,0,0)) for x in(-130,130)]
    O={'full':np.concatenate([soup(P['full'])]+R+nb),'cut':np.concatenate([soup(P['cut'])]+R+nb),'rack':np.concatenate([soup(P['full'])]+R+nb),'front':np.concatenate([soup(P['full'])]+R),'plug':None,'spring':None}
    o={}
    for k,l in P.items():
        t=time.time();v,n,m,f=prep(l,9. if k=='rack' else 5.);a=ao(v,n,O[k]) if O[k] is not None else np.full(len(v),.42);o[k]=(v,n,m,a,f);print(k,len(v),'points',len(f),'triangles',round(a.min(),2),round(a.mean(),2),round(time.time()-t,1),'s')
    pickle.dump(o,open('out/baked.pkl','wb'))
