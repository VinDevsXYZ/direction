"""Everything the scan shows, made from the scanned jaw. One set of distance fields, so picture and slice always agree. mm."""
import numpy as np,trimesh,pickle
from geo import clean,mc,O
from geo2 import field,sm,noise,smax,samp
from load import get
from scipy import ndimage as nd
import fast_simplification as fs
T,NUM,NAMES,_=pickle.load(open('geo1.pkl','rb'));BY={n:clean(T[i]) for i,n in NUM.items()}
OUT={};H=.24
def settle(BY):
    # the raw scan has neighbours pressed into each other. ease both sides back until they only touch
    from trimesh.proximity import closest_point
    order=[list(range(2,16)),list(range(18,32))]
    for it in range(14):
        worst=0
        for row in order:
            for a,b in zip(row,row[1:]):
                A,B=BY[a],BY[b];mv={}
                for x,y,k in((A,B,a),(B,A,b)):
                    lo,hi=y.bounds[0]-.3,y.bounds[1]+.3;i=np.nonzero(((x.vertices>=lo)&(x.vertices<=hi)).all(1))[0]
                    if not len(i):continue
                    q,d,_=closest_point(y,x.vertices[i]);ins=y.contains(x.vertices[i]);sd=np.where(ins,-d,d);h=sd<.06
                    if h.any():worst=max(worst,-sd.min());u=np.zeros_like(x.vertices);dr=np.where(ins[:,None],q-x.vertices[i],x.vertices[i]-q);dr/=np.linalg.norm(dr,axis=1,keepdims=True)+1e-9;u[i[h]]=dr[h]*((.06-sd[h])*.62)[:,None];mv[k]=u
                for k,u in mv.items():
                    m=BY[k];e=m.edges_unique
                    for _ in range(3): # share the move with the skin around it so no dent shows
                        s=np.zeros_like(u);c=np.zeros(len(u));np.add.at(s,e[:,0],u[e[:,1]]);np.add.at(s,e[:,1],u[e[:,0]]);np.add.at(c,e.ravel(),1);s/=c[:,None];g=np.linalg.norm(s,axis=1)>np.linalg.norm(u,axis=1);u=np.where(g[:,None],s,u)
                    BY[k]=trimesh.Trimesh(m.vertices+u,m.faces,process=False)
        if worst<.0:break
    print('teeth settled, deepest left',round(worst,3))
settle(BY)
def shut(m):
    # every edge walked once each way: nothing leaks
    f=np.asarray(m.faces);e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]).astype(np.int64);n=len(m.vertices)
    return np.array_equal(np.sort(e[:,0]*n+e[:,1]),np.sort(e[:,1]*n+e[:,0]))
def dec(m,n,tries=0):
    v,f=m.vertices.astype(np.float32),m.faces.astype(np.int32)
    for agg in(3,5,7,9,10):
        if len(f)<=n*1.05:break
        v,f=fs.simplify(v,f,target_reduction=1-n/len(f),agg=agg)
    m2=trimesh.Trimesh(v,f,process=True)
    if not shut(m2) and tries<6:return dec(m,int(n*1.06)+37,tries+1)
    if not shut(m2):print('  open mesh',n)
    return m2
def mesh(vol,o,n,h=H):
    vol=np.pad(np.clip(vol,-2,2).astype(np.float32),2,constant_values=2.)
    if vol.min()>=0:return None
    m=mc(vol,np.asarray(o)-2*h,h,10**9);p=[q for q in m.split(only_watertight=False) if len(q.faces)>60];return dec(trimesh.util.concatenate(p),n) if p else None
CROWN=dict(central=(10.4,8.8),lateral=(9.4,9.),canine=(10.2,10.4),first_pre=(8.6,8.6),second_pre=(8.4,8.2),molar=(7.7,7.5))
def ck(n):
    q=NAMES[[i for i,k in NUM.items() if k==n][0]]
    k='central' if 'central' in q else 'lateral' if 'lateral' in q else 'canine' if 'canine' in q else 'first_pre' if 'first secondary pre' in q else 'second_pre' if 'pre' in q else 'molar'
    return k,CROWN[k][0 if n<17 else 1]
def nerve(x,y,z,d,s,k,top,neck,c,bot,h):
    """one chamber in the crown, and one canal per root that starts inside it and thins towards the tip"""
    ys=y*s;W={}
    for j in range(len(y)):
        if not(bot+.7<ys[j]<neck+.3):continue
        lab,q=nd.label(d[:,j]<-.25);P=[]
        for i in range(1,q+1):
            w=np.where(lab==i,np.clip(-d[:,j],0,9),0)
            if (w>0).sum()<6:continue
            w=w**3;P.append((np.array([(w.sum(1)*x).sum()/w.sum(),y[j],(w.sum(0)*z).sum()/w.sum()]),float(-d[:,j][lab==i].min())))
        if P:W[ys[j]]=P
    lv=sorted(W);cy=neck-(1.2 if k=='molar' else .6)
    # follow every root upward from its own tip
    tr=[]
    for yy in lv:
        for p,r in W[yy]:
            b=[t_ for t_ in tr if np.hypot(*(t_[-1][0]-p)[[0,2]])<1.1 and 0<yy-t_[-1][0][1]*s<.8]
            if b:min(b,key=lambda t_:np.hypot(*(t_[-1][0]-p)[[0,2]])).append((p,r))
            else:tr.append([(p,r)])
    tr=[t_ for t_ in tr if len(t_)*h>2.6 and t_[0][0][1]*s<neck-3.]
    X,Y,Z=np.meshgrid(x,y,z,indexing='ij');G=np.stack([X,Y,Z],-1)
    # chamber: a small room with a soft horn towards each cusp
    mid=min(W[min(lv,key=lambda v:abs(v-cy))],key=lambda q:np.hypot(*(q[0]-c)[[0,2]]))[0];rad={'molar':(2.0,1.35)}.get(k,(1.05,1.5) if 'pre' in k else (.85,2.2));dep=-d
    V=(np.sqrt(((X-mid[0])/rad[0])**2+((Y*s-cy-.5)/rad[1])**2+((Z-mid[2])/rad[0])**2)-1)*min(rad)
    V=np.minimum(V,9);hi=2 if k in('central','lateral') else 4 if k=='molar' else 1 if k=='canine' else 2;off=1.55 if k=='molar' else .75
    def cap(a,b,ra,rb):
        ab=b-a;tt=np.clip(((G-a)@ab)/(ab@ab),0,1);return np.linalg.norm(G-a-tt[...,None]*ab,axis=-1)-(ra+(rb-ra)*tt)
    def join(u,v,kk):q=np.clip(.5+.5*(v-u)/kk,0,1);return v*(1-q)+u*q-kk*q*(1-q)
    a0=np.pi/4 if hi==4 else (0 if k in('central','lateral') else np.arctan2(c[2]+22,c[0]))
    for i in range(hi):
        an=a0+i*2*np.pi/hi;e=np.array([np.cos(an)*off,0,np.sin(an)*off])*(0 if hi==1 else 1);A_=np.array([mid[0],s*(cy+.6),mid[2]])+e*.45;B_=np.array([mid[0],s*min(cy+rad[1]+1.5,top-3.1),mid[2]])+e*1.12;V=join(V,cap(A_,B_,.62,.24),.7)
    for t_ in tr:
        pts=np.array([p for p,_ in t_]);pts=pts[pts[:,1]*s<=cy-.6];
        if len(pts)<3:continue
        pts=np.stack([nd.gaussian_filter1d(pts[:,q],4,mode='nearest') for q in range(3)],1);up=pts[-1];gap=cy-.1-up[1]*s;tgt=np.array([mid[0]+np.clip(up[0]-mid[0],-1,1)*.75,s*(cy-.1),mid[2]+np.clip(up[2]-mid[2],-1,1)*.75])
        n=max(3,int(np.linalg.norm(tgt-up)/.6));u=np.linspace(0,1,n+1)[1:,None];dr=pts[-1]-pts[max(-6,-len(pts))];dr=dr/np.linalg.norm(dr);L_=np.linalg.norm(tgt-up);c1=up+dr*L_*.45;c2=tgt-np.array([0,s*L_*.35,0]);br=(1-u)**3*up+3*(1-u)**2*u*c1+3*(1-u)*u*u*c2+u**3*tgt
        full=np.concatenate([pts[::3],pts[-1:],br]);keep=[0]
        for i in range(1,len(full)):
            if np.linalg.norm(full[i]-full[keep[-1]])>.25:keep.append(i)
        full=full[keep];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(full,axis=0),axis=1))];l/=l[-1];r=.21+.46*l**.85
        T_=np.full(d.shape,9.)
        for i in range(len(full)-1):T_=np.minimum(T_,cap(full[i],full[i+1],r[i],r[i+1]))
        V=join(V,T_,.45)
    V=np.maximum(V,.62-dep) # always wrapped in tooth
    return nd.gaussian_filter(V.astype(np.float32),.5)
def one(m):return len([p for p in m.split(only_watertight=False)])
def inside(n,h=H):
    m=BY[n];x,y,z,d=field(m,h);s=-1 if n<17 else 1;X,Y,Z=np.meshgrid(x,y,z,indexing='ij');Y=Y*s;k,ch=ck(n);top=(m.vertices[:,1]*s).max();c=m.centroid
    # the enamel line dips on the cheek side and climbs between teeth
    r=np.hypot(X-c[0],Z-c[2])+1e-3;t=np.gradient(np.zeros(3)) if 0 else None;ang=np.array([c[2]+22,0,-c[0]]);ang=ang/np.linalg.norm(ang);pro=((X-c[0])*ang[0]+(Z-c[2])*ang[2])/r
    neck=top-ch+(1.5 if k in('central','lateral','canine') else .7)*(pro**2-.35)
    te=(.95+.95*sm(neck+1.5,top,Y))*sm(neck-.5,neck+2.6,Y)*(.8 if k in('central','lateral') else 1)
    dep=-d;den=nd.gaussian_filter(np.maximum(d+te,d+.02).astype(np.float32),.5);den=np.maximum(den,d+.05*sm(neck-1,neck-.5,Y))
    pul=nerve(x,y,z,d,s,k,top,top-ch,c,(m.vertices[:,1]*s).min(),h)
    return dict(x=x,y=y,z=z,d=d,den=den,pul=pul,X=X,Y=Y,Z=Z,top=top,neck=top-ch,s=s,c=c,o=np.array([x[0],y[0],z[0]]))
if __name__=='__main__':
    FO=(8,19,30);sd={}
    for n in BY:
        q=inside(n);sd[n]=(q['o'],q['d'].astype(np.float32))
        OUT['t%d'%n]=dict(e=dec(BY[n],3000 if n in FO else 2400),d=mesh(q['den'],q['o'],900 if n not in FO else 5000),p=mesh(q['pul'],q['o'],500 if n not in FO else 3000),neck=q['neck'],top=q['top'],c=q['c'])
        if one(OUT['t%d'%n]['p'])!=1:print('NERVE IN PIECES',n,one(OUT['t%d'%n]['p']))
        print(n,[len(OUT['t%d'%n][k].faces) if OUT['t%d'%n][k] is not None else None for k in 'edp'],flush=True)
        if n==19:
            U0=BY[20].centroid-BY[18].centroid;U0[1]=0;t=U0/np.linalg.norm(U0);w=np.array([t[2],0,-t[0]]);w*=np.sign(w[0]);X,Y,Z=q['X'],q['Y'],q['Z'];c=q['c'];U=(X-c[0])*t[0]+(Z-c[2])*t[2];W=(X-c[0])*w[0]+(Z-c[2])*w[2]
            v=BY[19].vertices;near=(abs((v-c)@t+.2)<.8)&(abs((v-c)@w)<.8);fis=v[near,1].max();dp=fis-Y;n1=noise(X.shape,3.2,1)
            n4=noise(X.shape,6,12)
            hole=(np.sqrt(((U+.2)/2.2)**2+((dp-1.95)/1.32)**2+(W/1.75)**2)-1)*1.5+n1*.13+n4*.12;nk=np.maximum(np.hypot(U+.2,W)-.52+n1*.06,dp-2);dec_=np.minimum(hole,nk)
            # the cleaned space is the hole itself, a little larger, with a soft mouth that follows the grooves. never a box
            arm=np.arctan2(W,U+.2);mouth=np.hypot((U+.2)/1.25,W)-(1.12+.20*np.cos(4*arm+.6)+.10*np.cos(3*arm))+n4*.10+.10*np.maximum(dp,-1);mouth=smax(mouth,dp-2.2,.5)
            u_,v_=hole-.42,mouth;kk=.8;qq=np.clip(.5+.5*(v_-u_)/kk,0,1);prep=v_*(1-qq)+u_*qq-kk*qq*(1-qq);prep=nd.gaussian_filter(prep.astype(np.float32),1.1)
            f=np.maximum(q['d']+.03,prep);OUT['t19']['p']=mesh(np.maximum(q['pul'],.55-np.minimum(prep,dec_)),q['o'],3000)
            OUT['19']=dict(ea=mesh(smax(q['d'],-dec_,.06),q['o'],9000),da=mesh(smax(q['den'],-dec_,.06),q['o'],6000),soft=mesh(np.maximum(dec_+.05,q['d']+.1),q['o'],3000),eb=mesh(smax(q['d'],-prep,.22),q['o'],8000),db=mesh(smax(q['den'],-prep,.10),q['o'],5000),f=mesh(f+.03,q['o'],4000),hot=np.array([*(c-.2*t)[[0]],fis-2.2,(c-.2*t)[2]]),t=t,w=w)
        if n==8:
            X,Y,Z=q['X'],q['Y'],q['Z'];xo=BY[8].vertices[:,0].min();lo=q['top'];n2=noise(X.shape,3.4,5);n3=noise(X.shape,9,6)
            wd=((X-xo)*.74+(lo-Y)*.67)-4.1-n2*.09-n3*.24;c=q['c'];wb=nd.gaussian_filter(((X-xo)*.74+(lo-Y)*.67)-4.55,1)
            OUT['t8']['p']=mesh(np.maximum(q['pul'],.8-wb),q['o'],3000)
            OUT['8']=dict(ea=mesh(smax(q['d'],-wd,.10),q['o'],8000),da=mesh(smax(q['den'],-wd,.08),q['o'],5000),eb=mesh(smax(q['d'],-wb,.3),q['o'],7000),db=mesh(smax(q['den'],-wb,.3),q['o'],5000),f=mesh(np.maximum(q['d'],wb+.04),q['o'],4000),hot=np.array([xo+2.6,-(lo-2.6),c[2]+.6]),t=np.array([1.,0,0]),w=np.array([0,0,1.]))
        if n==30:
            U0=BY[29].centroid-BY[31].centroid;U0[1]=0;t=U0/np.linalg.norm(U0);w=np.array([t[2],0,-t[0]]);w*=-np.sign(w[0]);X,Y,Z=q['X'],q['Y'],q['Z'];c=q['c'];U=(X-c[0])*t[0]+(Z-c[2])*t[2];W=(X-c[0])*w[0]+(Z-c[2])*w[2];n2=noise(X.shape,3,8);n3=noise(X.shape,9,9);top=q['top']
            brk=np.minimum(((U-.4)*.62+(W-.2)*.35+(Y-(top-4.0))*.70)-n2*.10-n3*.28,9);crk=smax(abs(U*.92+W*.15+n3*.4+.5)-.10,(top-Y)-5.0-n3*.5,.1);cut=np.minimum(-smax(-crk,-9,.1),9)
            def broke(v):return smax(smax(v,-(-brk),.08),-crk,.05)
            mar=q['neck']+.8;off=1.45*sm(mar-.15,mar+.4,Y);peg=np.maximum(q['d']+off+.5*sm(top-3.4,top,Y),Y-(top-2.));peg=nd.gaussian_filter(peg.astype(np.float32),1.2);peg=np.where(Y<mar-.8,q['d'],peg);peg=nd.gaussian_filter(peg,.6)
            cap=np.maximum(np.maximum(q['d'],-(peg-.10)),mar+.1-Y);cap=nd.gaussian_filter(cap.astype(np.float32),.5)
            OUT['t30']['p']=mesh(np.maximum(np.maximum(q['pul'],np.maximum(peg,q['den'])+.7),.5+np.maximum(-9,np.maximum(broke(q['d']),-9))),q['o'],3000)
            OUT['30']=dict(ea=mesh(broke(q['d']),q['o'],9000),da=mesh(broke(q['den']),q['o'],6000),eb=mesh(peg,q['o'],7000),db=mesh(np.maximum(q['den'],peg+.06),q['o'],5000),f=mesh(cap,q['o'],8000),hot=c*[1,0,1]+[0,top-5.4,0]-.5*t,t=t,w=w,mar=mar)
    for n in BY:
        if one(OUT['t%d'%n]['p'])!=1:print('NERVE IN PIECES',n)
    # jaw bones, with a socket cut for every tooth so nothing sits inside anything else
    h=.55
    for k,ids,lo in(('lower',['FJ3289'],True),('upper',['FJ3269','FJ3375'],False)):
        ms=[]
        for i in ids:P,F=get(i);ms.append(trimesh.Trimesh((P-O)*1000,F,process=True))
        D=None
        lo_=np.min([m.bounds[0] for m in ms],0)-2.5;hi_=np.max([m.bounds[1] for m in ms],0)+2.5
        if not lo:hi_[1]=52
        x,y,z=[np.arange(lo_[a],hi_[a],h) for a in range(3)];G=np.stack(np.meshgrid(x,y,z,indexing='ij'),-1)
        for m in ms:
            fx,fy,fz,fd=field(m,h,1.6);q=((G-[fx[0],fy[0],fz[0]])/h).reshape(-1,3).T;v=nd.map_coordinates(fd.astype(np.float32),q,order=1,mode='constant',cval=2.).reshape(G.shape[:3]);D=v if D is None else np.minimum(D,v)
        D=nd.gaussian_filter(np.clip(D,-3,3),1.0)
        if not lo:D=np.maximum(D,G[...,1]-46)
        for n in BY:
            if (n>16)!=lo:continue
            o,d=sd[n];q=((G-o)/H).reshape(-1,3).T;ok=((q>=0)&(q<=np.array(d.shape)[:,None]-1)).all(0);v=np.full(q.shape[1],3.,np.float32);v[ok]=nd.map_coordinates(d,q[:,ok],order=1);D=np.maximum(D,-(v.reshape(D.shape)-.52))
        # soft tissue: a layer over the bone round the necks of the teeth, never inside bone or tooth
        th=np.full(D.shape,9.,np.float32)
        for n in BY:
            if (n>16)!=lo:continue
            o,d=sd[n];q=((G-o)/H).reshape(-1,3).T;ok=((q>=0)&(q<=np.array(d.shape)[:,None]-1)).all(0);v=np.full(q.shape[1],9.,np.float32);v[ok]=nd.map_coordinates(d,q[:,ok],order=1);th=np.minimum(th,v.reshape(D.shape))
        s=1 if lo else -1;far=nd.distance_transform_edt(th>0)*h;nk=np.array([[*OUT['t%d'%n]['c'],OUT['t%d'%n]['neck']] for n in BY if (n>16)==lo])
        w8=np.exp(-((G[...,0][...,None]-nk[:,0])**2+(G[...,2][...,None]-nk[:,2])**2)/30.)+1e-9;line=(w8*nk[:,3]).sum(-1)/w8.sum(-1);yy=G[...,1]*s
        body=smax(np.minimum(D-2.1,far-1.9),yy-(line+.5),.5);body=smax(body,(line-11.5)-yy,.8);body=np.maximum(body,far-5.5);body=nd.gaussian_filter(body.astype(np.float32),1.1)
        gum=np.maximum(np.maximum(body,-(D-.3)),-(th-.42));mg=mesh(gum,[x[0],y[0],z[0]],12000,h);OUT['gum_'+k]=mg;print('gum',k,len(mg.faces),mg.bounds.round(0).tolist())
        OUT['mar_'+k]=mesh(D+1.75,[x[0],y[0],z[0]],9000,h)
        m=mesh(D,[x[0],y[0],z[0]],26000,h);OUT[k]=m;print(k,len(m.vertices),len(m.faces),m.is_watertight,m.bounds.round(0).tolist())
    OUT['nerve']=None
    pickle.dump(OUT,open('scan.pkl','wb'))
    for k in('8','19','30'):print(k,{a:(len(b.faces) if hasattr(b,'faces') else None) for a,b in OUT[k].items()})
