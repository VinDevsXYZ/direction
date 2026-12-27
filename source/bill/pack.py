import numpy as np,pickle,json,gzip,sys
from posej import low,lowd
g=pickle.load(open('scan.pkl','rb'));bk=pickle.load(open('bake.pkl','rb')) if len(sys.argv)<2 else None
V=[];N=[];C=[];I=[];parts=[];nv=0;R=70.
def order(F,n):
    # walk the surface so neighbours are stored together: smaller file, faster draw
    F=np.asarray(F);import collections
    adj=[[] for _ in range(n)]
    for i,f in enumerate(F.tolist()):
        for a in f:adj[a].append(i)
    done=np.zeros(len(F),bool);out=[];dq=collections.deque()
    for s in range(len(F)):
        if done[s]:continue
        dq.append(s);done[s]=1
        while dq:
            t=dq.popleft();out.append(t)
            for a in F[t]:
                for u in adj[a]:
                    if not done[u]:done[u]=1;dq.append(u)
    F=F[out];mp=np.full(n,-1);k=0
    for a in F.ravel():
        if mp[a]<0:mp[a]=k;k+=1
    inv=np.empty(k,int);inv[mp[mp>=0]]=np.nonzero(mp>=0)[0];return mp[F],inv
def put(name,m,lower,kind,tooth=0,state=0,col=None):
    global nv
    if m is None:return
    v=np.asarray(m.vertices);F,inv=order(m.faces,len(v));nn=np.asarray(m.vertex_normals)[inv];v=v[inv]
    if lower:v=low(v);nn=lowd(nn)
    c=np.zeros((len(v),3)) if col is None else col[inv]
    V.append(v);N.append(nn);C.append(c);parts.append([name,kind,tooth,state,sum(len(i)*3 for i in I),len(F)*3]);I.append(F+nv);nv+=len(v)
if bk:
    from scipy.spatial import cKDTree
    old=pickle.load(open('scan_bake.pkl','rb'))
    for n in list(range(2,16))+list(range(18,32)):d,i=cKDTree(np.asarray(old['t%d'%n]['e'].vertices)).query(np.asarray(g['t%d'%n]['e'].vertices),k=3);w=1/(d+.02);bk['t%d'%n]=(bk['t%d'%n][i]*w[...,None]).sum(1)/w.sum(1)[:,None]
T=list(range(2,16))+list(range(18,32));W=np.empty((0,3))
for n in T:put('t%d'%n,g['t%d'%n]['e'],n>16,'solid',n,0,bk['t%d'%n] if bk else np.full((len(g['t%d'%n]['e'].vertices),3),.6))
put('guml',g['gum_lower'],True,'gum',1);put('gumu',g['gum_upper'],False,'gum',2);put('lower',g['lower'],True,'bone',1);put('upper',g['upper'],False,'bone',2)
for n in T:
    put('d%d'%n,g['t%d'%n]['d'],n>16,'den',n);put('p%d'%n,g['t%d'%n]['p'],n>16,'pul',n)
for n in(8,19,30):
    q=g[str(n)]
    for s,(e,d) in enumerate((('ea','da'),('eb','db'))):put(e+str(n),q[e],n>16,'enx',n,s+1);put(d+str(n),q[d],n>16,'dnx',n,s+1)
    put('f%d'%n,q['f'],n>16,'fill',n,3)
    if 'soft' in q:put('soft%d'%n,q['soft'],1,'soft',n,1)
put('marl',g['mar_lower'],True,'mar',1);put('maru',g['mar_upper'],False,'mar',2)
V=np.concatenate(V);N=np.concatenate(N);C=np.concatenate(C);I=np.concatenate(I)
print('points',len(V),'triangles',len(I),'max',abs(V).max())
N[np.linalg.norm(N,axis=1)<1e-6]=[0,1,0];N[~np.isfinite(N).all(1)]=[0,1,0];P=np.round(V/R*8191).astype(np.int16);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
a=N/abs(N).sum(1,keepdims=True);o=a[:,:2].copy();m=a[:,2]<0;o[m]=(1-abs(a[m][:,[1,0]]))*np.where(a[m][:,:2]>=0,1,-1);O=np.round(np.clip(o,-1,1)*127).astype(np.int8)
ns=int(sum(len(g['t%d'%n]['e'].vertices) for n in T));K=np.round(np.sqrt(np.clip(C[:ns]/1.6,0,1))*127).astype(np.uint8)*2
def planes(a,w):
    d=np.diff(a.astype(np.int64),axis=0,prepend=0)
    if w==2:d=d&0xffff;d=np.where(d>32767,d-65536,d);z=((d<<1)^(d>>63))&0xffff;return b''.join((z[:,k]&255).astype(np.uint8).tobytes()+(z[:,k]>>8).astype(np.uint8).tobytes() for k in range(a.shape[1]))
    return b''.join((d[:,k]&255).astype(np.uint8).tobytes() for k in range(a.shape[1]))
import hashlib,glob,os
for f in glob.glob('out/m*.bin'):os.remove(f)
# the jaw arrives first, the insides of the teeth follow
cut=next(i for i,q in enumerate(parts) if q[1] not in('solid','bone','gum'));ci=parts[cut][4]//3;cv_=int(I[ci:].min());assert I[:ci].max()<cv_
chunks=[];tot=0
for v0,v1,i0,i1,s in((0,cv_,0,ci,ns),(cv_,len(P),ci,len(I),0)):
    idx=(I[i0:i1]-v0).ravel();hw=np.maximum.accumulate(np.concatenate([[-1],idx]))[:-1]+1;z=(hw-idx).astype(np.uint32);assert (z>=0).all()
    raw=planes(P[v0:v1],2)+planes(O[v0:v1].astype(np.int16),1)+(planes(K.astype(np.int16),1) if s else b'')+b''.join(((z>>(8*k))&255).astype(np.uint8).tobytes() for k in range(3))
    gz=gzip.compress(raw,9);f='m%d.%s.bin'%(len(chunks)+1,hashlib.md5(gz).hexdigest()[:8]);open('out/'+f,'wb').write(gz);chunks.append(dict(f=f,bytes=len(gz),v0=int(v0),nv=int(v1-v0),i0=int(i0*3),ni=int((i1-i0)*3),ns=s));print(f,len(gz)//1024,'KB')
def pt(v,l):return [round(float(x),3) for x in (low(np.asarray(v,float)) if l else np.asarray(v,float))]
foc={}
def un(v):return v/np.linalg.norm(v)
for n in(8,19,30):
    q=g[str(n)];l=n>16;e=g['t%d'%n]['e'];v=np.asarray(e.vertices);c=v.mean(0);ax=np.linalg.svd(v-c,full_matrices=False)[2][0];ax*=np.sign(ax[1]);w=np.asarray(q['w'],float);w=un(w-ax*(w@ax));top=(1 if l else -1)*g['t%d'%n]['top']
    if l:c=low(c);ax=lowd(ax);w=lowd(w)
    hot=pt(q['hot'],l);r=np.cross(ax,w);tp=low(np.array([0,top,0])+np.asarray(v.mean(0))*[1,0,1]) if l else np.array([v[:,0].mean(),top,v[:,2].mean()])
    mid=(np.asarray(hot)*.55+c*.45);f4=lambda a:[round(float(x),4) for x in a];pin=tp+np.array([np.sign(tp[0])*15.,7.,4.]) if l else tp+np.array([1.5,-8.5,4.])
    foc[n]=dict(hot=hot,w=f4(w),sr=f4(r),sc=f4(c+ax*(1.5 if l else -1.5)),c=f4(mid),pin=f4(pin))
json.dump(dict(nv=len(V),ns=ns,ni=int(I.size),chunks=chunks,R=R,parts=parts,foc=foc),open('out/m.json','w'),separators=(',',':'));