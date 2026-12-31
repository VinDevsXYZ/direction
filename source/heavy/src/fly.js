// The same flight model as fly.py, step for step. check.py compares them.
const G=9.81,RHO=1.225,FRAME=1.2,ARM=.225,PROP_R=.127,MOTOR_MAX=12.5,MOTOR_LAG=.055,YAW_K=.016,EFF=.55,WH_KG=200,USABLE=.8,CELL=2050,DRAG_LIN=.10,CDA=.028,MAX_TILT=35*Math.PI/180,ROOM=.92;
export const STOCK=.6,V_MAX=8,DT=1/500,TOP=MOTOR_MAX;
const {sqrt,sin,cos,PI,max,min}=Math;
export const pack=mb=>{const t=(mb-STOCK)/3.6,l=.150+.085*t,w=.062+.016*t;return[l,mb/CELL/(l*w),w]};
const body=mb=>{const[l,h,w]=pack(mb),up=.032+h/2;return[FRAME+mb,[.0105+mb*((h*h+w*w)/12+up*up),.0190+mb*(l*l+w*w)/12,.0105+mb*((h*h+l*l)/12+up*up)]]};
export const power=f=>Math.pow(max(f,0),1.5)/sqrt(2*RHO*PI*PROP_R**2)/EFF;
export const minutes=mb=>{const e=(FRAME+mb)*G/4;return e*4>MOTOR_MAX*4*ROOM?null:mb*WH_KG*USABLE/(4*power(e))*60};
export const make=(mb,h=2.2)=>{const[m,I]=body(mb),f=h>0?min(m*G/4,MOTOR_MAX):0;return{mb,m,I,p:[0,h,0],v:[0,0,0],q:[1,0,0,0],w:[0,0,0],f:[f,f,f,f],wh:0}};
export const load=(s,mb)=>{const[m,I]=body(mb);s.mb=mb;s.m=m;s.I=I};
export function step(s,wx,wz,height,heading=0,wind=[0,0,0]){
 const{p,v,w,f,m}=s,I=s.I,[a,b,c,d]=s.q;
 const r00=1-2*(c*c+d*d),r01=2*(b*c-a*d),r02=2*(b*d+a*c),r10=2*(b*c+a*d),r11=1-2*(b*b+d*d),r12=2*(c*d-a*b),r20=2*(b*d-a*c),r21=2*(c*d+a*b),r22=1-2*(b*b+c*c);
 const ay=max(-4,min(5,5*(height-p[1])-3.6*v[1])),ax=2.6*(wx-v[0]),az=2.6*(wz-v[2]),most=4*MOTOR_MAX*ROOM,fy=min(m*(G+ay),most),side=m*sqrt(ax*ax+az*az),room=min(fy*sin(MAX_TILT)/cos(MAX_TILT),sqrt(max(most*most-fy*fy,0))),k=side>room?room/side:1,fx=m*ax*k,fz=m*az*k,tot=sqrt(fx*fx+fy*fy+fz*fz),zx=fx/tot,zy=fy/tot,zz=fz/tot;
 const ex=r11*zz-r21*zy,ey=r21*zx-r01*zz,ez=r01*zy-r11*zx,e0=r00*ex+r10*ey+r20*ez,e2=r02*ex+r12*ey+r22*ez,yaw=-(r00*sin(heading)+r20*cos(heading));
 const tx=1.9*e0-.25*w[0],tz=1.9*e2-.25*w[2],ty=-.30*yaw-.16*w[1];let L=max(fx*r01+fy*r11+fz*r21,0);
 const A=ARM/sqrt(2),sx=tx/(4*A),sz=tz/(4*A),sy=ty/(4*YAW_K),q=L/4,ask=[q-sx+sz+sy,q+sx+sz-sy,q+sx-sz+sy,q-sx-sz-sy];
 for(let i=0;i<4;i++)f[i]+=(max(0,min(MOTOR_MAX,ask[i]))-f[i])*DT/MOTOR_LAG;
 L=f[0]+f[1]+f[2]+f[3];const t0=(-f[0]+f[1]+f[2]-f[3])*A,t1=(f[0]-f[1]+f[2]-f[3])*YAW_K,t2=(f[0]+f[1]-f[2]-f[3])*A;
 const u=v[0]-wind[0],y=v[1]-wind[1],z=v[2]-wind[2],dr=DRAG_LIN+.5*RHO*CDA*sqrt(u*u+y*y+z*z);
 v[0]+=(L*r01-dr*u)/m*DT;v[1]+=((L*r11-dr*y)/m-G)*DT;v[2]+=(L*r21-dr*z)/m*DT;p[0]+=v[0]*DT;p[1]+=v[1]*DT;p[2]+=v[2]*DT;
 const down=p[1]<=0;if(down){p[1]=0;v[0]=v[2]=0;v[1]=max(v[1],0)}
 w[0]+=(t0-(I[2]-I[1])*w[1]*w[2])/I[0]*DT;w[1]+=(t1-(I[0]-I[2])*w[2]*w[0])/I[1]*DT;w[2]+=(t2-(I[1]-I[0])*w[0]*w[1])/I[2]*DT;
 if(down){w[0]=w[1]=w[2]=0;s.q=[1,0,0,0]}
 const[a0,b0,c0,d0]=s.q,h=DT/2,n=[a0+h*(-b0*w[0]-c0*w[1]-d0*w[2]),b0+h*(a0*w[0]+c0*w[2]-d0*w[1]),c0+h*(a0*w[1]-b0*w[2]+d0*w[0]),d0+h*(a0*w[2]+b0*w[1]-c0*w[0])],r=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]+n[3]*n[3]);s.q=n.map(x=>x/r);
 s.wh+=(power(f[0])+power(f[1])+power(f[2])+power(f[3]))*DT/3600}
export const CRUISE=28/3.6,H0=.95,runup=m=>CRUISE+(DRAG_LIN+.5*RHO*CDA*CRUISE)*CRUISE/(2.6*m);
export const stop=(mb,secs=8)=>{if(minutes(mb)===null)return null;const s=make(mb,H0);for(let i=0;i<Math.round(secs/DT);i++)step(s,runup(s.m),0,H0);const x=s.p[0];let far=0,t=null;for(let i=0;i<Math.round(14/DT);i++){step(s,0,0,H0);far=max(far,s.p[0]-x);if(t===null&&s.v[0]<.3)t=i*DT}return[far,t]};
