import sys;sys.path.insert(0,'/home/claude/build/ward')
from geo import *
def corridor(n=M,ends=True):
    wall=mat('wall',(.80,.80,.76),.62);low=mat('low',(.62,.70,.70),.5);fl=mat('floor',(.50,.52,.50),.16);ce=mat('ceil',(.84,.84,.82),.9)
    wh=mat('white',(.85,.85,.83),.35);oak=mat('beech',(.55,.36,.2),.45);al=mat('alu',(.55,.56,.57),.35,.9);led=mat('led',(1,.97,.92),.5,0,7)
    O={}
    y0,y1=-3.2,n*L+(0 if ends else 0)
    for k in range(-1,n):
        a,b=k*L,(k+1)*L;m=(a+b)/2;t=str(k)
        O['floor'+t]=quad('floor'+t,(-W,a,0),(W,a,0),(W,b,0),(-W,b,0),fl)
        O['ceil'+t]=quad('ceil'+t,(-W,a,H),(-W,b,H),(W,b,H),(W,a,H),ce)
        O['left'+t]=quad('left'+t,(-W,a,0),(-W,b,0),(-W,b,H),(-W,a,H),wall)
        # right wall with a hole
        p,q=m-WW/2,m+WW/2
        v=[(W,a,0),(W,b,0),(W,b,H),(W,a,H),(W,p,SILL),(W,q,SILL),(W,q,TOP),(W,p,TOP)]
        f=[(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)]
        uvv=[((y-a)/L,z/H) for _,y,z in v];O['right'+t]=mesh('right'+t,v,f,wall,[uvv[i] for g in f for i in g])
        # LED panel 600x1200, sits 8 mm under the tiles
        led_=box('led'+t,(0,m,H-.012),(.58,1.18,.012),led,.0);fr=[box('lf',(x,m,H-.01),(.025,1.24,.022),wh,.003) for x in(-.3,.3)]+[box('lf',(0,m+d,H-.01),(.625,.025,.022),wh,.003) for d in(-.6,.6)]
        pr=fr
        # window reveal, frame, board
        D=.22
        pr+=[box('rv',(W+D/2+.003,p-.008,(SILL+TOP)/2),(D,.02,TOP-SILL+.04),wh,.002),box('rv',(W+D/2+.003,q+.008,(SILL+TOP)/2),(D,.02,TOP-SILL+.04),wh,.002),box('rv',(W+D/2+.003,m,TOP+.008),(D,WW,.02),wh,.002),box('sill',(W+D/2-.03,m,SILL-.014),(D+.06,WW+.08,.028),wh,.008,3)]
        for c,s in(((W+D-.04,p+.03,(SILL+TOP)/2),(.06,.06,TOP-SILL)),((W+D-.04,q-.03,(SILL+TOP)/2),(.06,.06,TOP-SILL)),((W+D-.04,m,(SILL+TOP)/2),(.052,.055,TOP-SILL-.02)),((W+D-.043,m,SILL+.032),(.06,WW-.01,.06)),((W+D-.043,m,TOP-.034),(.06,WW-.01,.06))):pr.append(box('wf',c,s,wh,.005))
        # handrails: oak rail on brackets, both sides, and coved skirting
        for s in(-1,1):
            x=s*(W-.065);pr.append(box('rail',(x,m,.90),(.036,L+.002,.11),oak,.014,3))
            pr.append(box('back',(s*(W-.014),m,.90),(.028,L+.002,.07),wh,.003))
            pr.append(box('sk',(s*(W-.007),m,.055),(.014,L+.002,.11),low,.004))
        O['props'+t]=cut(join(pr,'props'+t),.2);O['led'+t]=led_
    return O
def lights(n=M):
    for k in range(-1,n):
        s=SEAS[max(0,min(k,6))];sc,sp,kc,kp=DAY[s];m=k*L+L/2
        a=bpy.data.lights.new('sky'+str(k),'AREA');a.shape='RECTANGLE';a.size=TOP-SILL;a.size_y=WW;a.energy=kp*9;a.color=kc;o=link(bpy.data.objects.new('sky'+str(k),a));o.location=(W+.26,m,(SILL+TOP)/2);o.rotation_euler=(0,math.radians(90),0);o.visible_camera=False
        if sp:
            q=bpy.data.lights.new('sun'+str(k),'SPOT');q.energy=sp*190;q.color=sc;q.shadow_soft_size=.10;d=Vector((-1,.55,-.62)).normalized();t=Vector((W+.1,m,(SILL+TOP)/2));p=t-d*14
            q.spot_size=2*math.atan(1.25/14);q.spot_blend=.02;o=link(bpy.data.objects.new('sun'+str(k),q));o.location=p;o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
def shade(n=M):  # the outside wall, so that each sun only comes through its own window
    b=mat('block',(.3,.3,.3),.9)
    for k in range(-1,n):
        a,c=k*L,(k+1)*L;m=(a+c)/2;x=W+.215
        for p in(((x,a,0),(x,c,0),(x,c,SILL-.03),(x,a,SILL-.03)),((x,a,TOP+.02),(x,c,TOP+.02),(x,c,H+.5),(x,a,H+.5)),((x,a,0),(x,m-WW/2-.02,0),(x,m-WW/2-.02,H),(x,a,H)),((x,m+WW/2+.02,0),(x,c,0),(x,c,H),(x,m+WW/2+.02,H))):quad('blk',*p,b)
def theatre(y):
    wall=mat('wall',(.80,.80,.76),.62);wh=mat('white',(.85,.85,.83),.35);st=mat('steel',(.62,.64,.65),.3,0);tl=mat('door',(.10,.36,.38),.4);gl=mat('glow',(1,.96,.88),.5,0,14);rub=mat('rub',(.05,.05,.05),.6);oak=mat('beech',(.55,.36,.2),.45)
    dw,dh=1.66,2.12;t=[]
    v=[(-W,y,0),(W,y,0),(W,y,H),(-W,y,H),(-dw/2,y,0),(dw/2,y,0),(dw/2,y,dh),(-dw/2,y,dh)];f=[(0,4,7,3),(5,1,2,6),(3,7,6,2)]
    uvv=[((x+W)/(2*W),z/H) for x,_,z in v];O={'end':mesh('end',v,f,wall,[uvv[i] for g in f for i in g])}
    t+=[box('fj',(s*(dw/2+.03),y,dh/2),(.06,.16,dh+.06),st,.006) for s in(-1,1)]+[box('fh',(0,y,dh+.03),(dw+.12,.16,.06),st,.006)]
    O['dframe']=cut(join(t,'dframe'),.25);ds=[]
    for s in(-1,1):
        cx=s*(dw/4+.0);w=dw/2-.006;vx=s*(.16);vw,vz,vh=.2,1.48,.62
        # leaf with a porthole slot, built from four blocks so that light really comes through
        x0,x1=cx-w/2,cx+w/2;g0,g1=vx+ (0 if s>0 else -vw)+s*.05,0;g1=g0+vw
        L_=[box('d',((x0+g0)/2,y,dh/2),(g0-x0,.044,dh-.01),tl,.002),box('d',((g1+x1)/2,y,dh/2),(x1-g1,.044,dh-.01),tl,.002),box('d',((g0+g1)/2,y,(vz-vh/2)/2+.003),(vw,.044,vz-vh/2-.005),tl,.002),box('d',((g0+g1)/2,y,(vz+vh/2+dh-.005)/2),(vw,.044,dh-.005-vz-vh/2),tl,.002)]
        tr=[box('k',(cx,y-.0235,.17),(w-.05,.003,.3),st,.001),box('p',(s*.09 if s>0 else -.09,y-.0235,1.02),(.1,.003,.34),st,.001)]
        tr+=[box('vf',(g,y,vz),(.014,.056,vh+.02),st,.003) for g in(g0,g1)]+[box('vf',((g0+g1)/2,y,z),(vw+.014,.056,.014),st,.003) for z in(vz-vh/2,vz+vh/2)]
        ds.append((cut(join(L_,'leaf'+('L' if s<0 else 'R')),.16),join(tr,'trim'+('L' if s<0 else 'R'))))
    O['leaves']=ds
    O['glow']=quad('glow',(-1.3,y+.9,0),(1.3,y+.9,0),(1.3,y+.9,2.6),(-1.3,y+.9,2.6),gl)
    return O
