// Draws the engines, the flames and the gas inside. Plain WebGL 2, millimetres, z up, the viewer stands at -y.
import { MeshoptDecoder as MD } from 'meshoptimizer/decoder';
import INFO from './info.json';
const { sin, cos, tan, min, max, hypot, PI, exp } = Math;
type V3 = [number, number, number];
const mul = (a: Float32Array, b: Float32Array) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (f: number, a: number, n: number, z: number, sx: number, sy: number) => { const t = 1 / tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, sx, sy, (z + n) / (n - z), -1, 0, 0, (2 * z * n) / (n - z), 0]); };
const look = (e: V3, t: V3) => { let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], l = hypot(...z); z = z.map((v) => v / l); let x = [-z[1], z[0], 0]; l = hypot(...x); x = x.map((v) => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], d = (a: number[]) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); };

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 uEye;uniform float uSpace,uT;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}
vec3 tone(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.72;if(p>s){float d=1.-s,q=1.-d*d/(p+d-s);c*=q/p;c=mix(c,vec3(q),1.-1./(.16*(p-q)+1.));}return mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));}
`;
const VM = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in float e;layout(location=2) in float m;layout(location=3) in vec2 n;
uniform mat4 uVP;uniform vec3 uOff,uSc;out vec3 vp,vo,vn;out float ve;flat out int vm;
void main(){vo=p*.01*uSc;vp=vo+uOff;gl_Position=uVP*vec4(vp,1.);vec3 k=vec3(n/32767.,0.);k.z=1.-abs(k.x)-abs(k.y);if(k.z<0.)k.xy=(1.-abs(k.yx))*vec2(k.x>=0.?1.:-1.,k.y>=0.?1.:-1.);vn=normalize(k);ve=e;vm=int(m+.5);}`;
const FM = HEAD + `in vec3 vp,vo,vn;in float ve;flat in int vm;uniform sampler2D uEnv,uOrb;uniform vec4 uFl;uniform float uFade,uDim,uCoil,uIn;out vec4 o;
vec3 tl(sampler2D t,vec3 d,float k){float u=atan(d.y,d.x)/6.2831853+.5,v=clamp(acos(clamp(d.z,-1.,1.))/3.14159265,.5/128.,1.-.5/128.);u=clamp(u,.5/256.,1.-.5/256.);vec3 c=textureLod(t,vec2(u,(v+k)/6.),0.).rgb;return c*c*14.;}
vec3 lv(sampler2D t,vec3 d,float l){float a=min(floor(l),3.);return mix(tl(t,d,a),tl(t,d,a+1.),l-a);}
vec3 env(vec3 d,float l){vec3 c=vec3(0);if(uSpace<1.)c+=lv(uEnv,d,l)*(1.-uSpace);if(uSpace>0.)c+=lv(uOrb,d,l)*uSpace;return c;}
vec3 irr(vec3 d){return mix(tl(uEnv,d,5.),tl(uOrb,d,5.),uSpace);}
vec3 grad(vec3 p,float e){float a=ns(p);return vec3(ns(p+vec3(e,0,0))-a,ns(p+vec3(0,e,0))-a,ns(p+vec3(0,0,e))-a);}
vec3 blue(vec3 N,vec3 V,vec3 F0,vec3 al,float r,float dx,float I){vec3 L=vec3(vp.x-vo.x+dx,0.,-128.)-vp;float d=length(L);L/=d;float nl=max((dot(N,L)+.12)/1.12,0.),f=I*9000./(d*d+2600.);vec3 H=normalize(L+V);float a=max(r*r,.05),nh=max(dot(N,H),0.),q=nh*nh*(a*a-1.)+1.;return vec3(.16,.36,1.)*f*nl*(al+F0*min(a*a/(3.14*q*q),6.)*.55+F0*.22);}
void main(){if(uFade<1.&&hs(floor(gl_FragCoord.xyx))>uFade)discard;
vec3 N=normalize(vn),V=normalize(uEye-vp);if(dot(N,V)<-.15&&!gl_FrontFacing)N=-N;
float occ=ve*ve,fz=length(fwidth(vo)),near=1.-smoothstep(.12,.6,fz),mid=1.-smoothstep(.5,2.,fz),fine=1.-smoothstep(.07,.17,fz);vec3 F0=vec3(.045),al=vec3(0),em=vec3(0);float r=.4,rad=length(vo.xy);
if(vm==0){F0=vec3(.50,.465,.425)*(.80+.30*fb(vo*.07));r=.40+.17*ns(vo*.11)+.05*ns(vo*.9);
 float h=exp(-pow((vo.z+49.)/9.,2.)),k=exp(-pow((vo.z+66.)/9.,2.))+.8*exp(-pow((vo.z+33.)/5.,2.)),w=.75+.5*ns(vo*vec3(.12,.12,.35));F0*=mix(vec3(1),vec3(.62,.70,1.02),clamp(h*w*.75,0.,1.))*mix(vec3(1),vec3(1.10,.86,.56),clamp(k*w*.6,0.,1.));
 float ly=sin(vo.z*12.5)*fine;N=normalize(N-grad(vo*2.6,.5)*.42*near-grad(vo*.55,.4)*.12*mid+vec3(0,0,ly*.10));
 float ins=step(vo.z,-1.9)*smoothstep(.0,-.2,dot(normalize(vec3(vo.xy,0.)+1e-4),vn))*step(rad,24.);em=vec3(.35,.60,1.)*uFl.x*ins*(.25+1.6*exp(-pow((vo.z+38.)/20.,2.)))*(1.-uIn*.45);}
else if(vm==1){F0=vec3(.60,.60,.605)*(.92+.12*ns(vo*.25));r=.22+.09*ns(vo*.4);N=normalize(N+vec3(0,0,sin(vo.z*12.5)*.05*fine));}
else if(vm==2){al=vec3(.020,.021,.023);r=.38+.14*ns(vo*.5);N=normalize(N-grad(vo*2.2,.5)*.10*near);}
else if(vm==3){F0=vec3(.80,.44,.28);r=.30;if(abs(vo.y)<.05){vec2 q=vec2(fract(abs(vo.x)*0.+0.),0.);float cx=abs(vo.x)>25.?35.:15.5;q=vec2(abs(abs(vo.x)-cx)-3.7,vo.z-34.)/.7;float rw=floor(q.y);q.x+=mod(rw,2.)*.5;vec2 c=fract(q)-.5;float d=length(c),aa=fwidth(q.y)*1.2;float in_=1.-smoothstep(.40-aa,.40+aa,d);F0=mix(vec3(.02),vec3(.86,.48,.30),mix(in_,.55,smoothstep(.25,.7,aa)));N=normalize(vec3(c.x*1.3*in_,-1.,c.y*1.3*in_));}else N=normalize(N+vec3(0,0,cos(vo.z*8.98)*.5*mid));em=vec3(1.,.42,.12)*uCoil*.10;}
else if(vm==4){al=vec3(.74,.73,.70);r=.22;}
else if(vm==5){F0=vec3(.70,.71,.72)*(.88+.16*ns(vo*vec3(.02,.3,.3)));r=.30+.10*ns(vo*vec3(.03,.5,.5));N=normalize(N+vec3(0,(ns(vo*vec3(.05,3.,3.))-.5)*.10,(ns(vo*vec3(.05,3.,3.)+9.)-.5)*.10)*near);}
else if(vm==6){al=vec3(.60,.012,.026)*(.9+.14*ns(vo*.4));r=.42+.1*ns(vo*2.);N=normalize(N-grad(vo*3.,.5)*.06*near);}
else{F0=vec3(.74,.745,.755);r=.20+.05*ns(vo*.8);N=normalize(N+vec3(0,0,sin(vo.z*12.5)*.05*fine));}
float nv=max(dot(N,V),.03),g=pow(1.-nv,5.);vec3 R=reflect(-V,N),F=F0+(max(vec3(1.-r),F0)-F0)*g*.9;float l=r<.28?r/.28:r<.42?1.+(r-.28)/.14:r<.58?2.+(r-.42)/.16:3.+min((r-.58)/.22,1.);
float so=clamp(pow(nv+occ,exp2(-13.*r-1.))-1.+occ,0.,1.);so=mix(so,smoothstep(.02,.75,occ),.6);
vec3 I=irr(N)*(1.+uSpace*1.1);vec3 c=al*I*occ+env(R,l)*F*so+F0*I*occ*.16*(1.-so);
c+=(blue(N,V,F0,al,r,0.,uFl.x)+blue(N,V,F0,al,r,-130.,uFl.y)+blue(N,V,F0,al,r,130.,uFl.z))*mix(occ,1.,.25)*(1.-uSpace*.6)+em;o=vec4(tone(c*uDim),1.);}`;
// flat pieces: wall, foil, sky, gas, fire. aK says which
const VQ = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec4 q;uniform mat4 uVP;uniform vec3 uOff;out vec3 vp,vo;out vec4 vq;void main(){vo=p;vp=p+uOff;vq=q;gl_Position=uVP*vec4(vp,1.);}`;
const FW = HEAD + `in vec3 vp,vo;in vec4 vq;uniform sampler2D uTex;uniform vec4 uF[6];uniform float uDim;out vec4 o;
void main(){vec2 u=vec2(vp.x/2400.+.5,.5-(vp.z+250.)/1344.);u.y=min(u.y,.998);vec3 t=texture(uTex,u).rgb;vec3 c=t*t*4.*.8;float b=0.;for(int i=0;i<6;i++){vec3 d=vp-vec3(uF[i].x,0.,uF[i].y-140.);b+=uF[i].z*26000./(dot(d,d)+9000.);}
c+=vec3(.13,.33,1.)*b*(.030+min(c,vec3(.5))*.55);o=vec4(tone(c*uDim),1.);}`;
const FS = HEAD + `in vec3 vp,vo;in vec4 vq;uniform vec2 uRes;uniform float uHor;out vec4 o;
void main(){vec2 u=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 c=vec3(.0012,.0015,.0024);
 for(int k=0;k<3;k++){float s=70.+float(k)*55.;vec2 g=u*s+float(k)*31.7,i=floor(g),f=fract(g)-.5;float h=hs(vec3(i,float(k)));vec2 j=(vec2(hs(vec3(i,5.)),hs(vec3(i,9.)))-.5)*.7;float m=step(.955,h)*pow(fract(h*91.7),5.)*1.7+step(.93,h)*.05;c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.78),fract(h*37.))*m*exp(-dot(f-j,f-j)*(150.+90.*float(k)));}
 // the edge of a planet, out of focus, lit from the left
 vec2 C=vec2(.18,uHor-3.6);float d=length(u-C)-3.6,q=max(-d,0.);float lit=smoothstep(1.3,-.9,u.x);
 if(d<0.){vec3 w=vec3((u.x-.18)/(q+.10)*.9,1.6/(q+.09),1.);float cl=smoothstep(.40,.78,fb(vec3(w.xy*vec2(1.2,1.7),2.)))*.85+.25*smoothstep(.45,.8,fb(vec3(w.xy*vec2(.5,.9)+7.,5.)));vec3 sea=vec3(.012,.045,.115);c=mix(mix(sea,vec3(.60,.66,.72),cl*.8),vec3(.20,.42,.80),exp(-q*7.)*.85)*(.06+lit*.9);}
 float at=exp(-abs(d)*(d<0.?16.:38.));c+=vec3(.16,.42,1.)*at*(.10+lit*.95)+vec3(.65,.85,1.)*exp(-abs(d+.006)*150.)*lit*.6;o=vec4(tone(c),uSpace);}`;
const FG = HEAD + `in vec3 vp,vo;in vec4 vq;out vec4 o;uniform sampler2D uOrb;
vec3 tl(vec3 d,float k){float u=atan(d.y,d.x)/6.2831853+.5,v=clamp(acos(clamp(d.z,-1.,1.))/3.14159265,.5/128.,1.-.5/128.);u=clamp(u,.5/256.,1.-.5/256.);vec3 c=textureLod(uOrb,vec2(u,(v+k)/6.),0.).rgb;return c*c*14.;}
// crinkled film: folds inside folds, each one a sharp crease with flat faces either side
float ht(vec2 p){vec2 w=vec2(ns(vec3(p*.022,1.)),ns(vec3(p*.022,8.)))-.5;p+=w*30.;float h=0.,a=1.,f=.030;for(int i=0;i<5;i++){float t=1.3*float(i)+.5;mat2 m=mat2(cos(t),sin(t),-sin(t),cos(t));vec2 q=m*p*f;q.x*=1.55;h+=a*abs(ns(vec3(q,float(i)*3.7))-.5);a*=.50;f*=2.05;}return h;}
void main(){vec2 p=vo.xz;float e0=.35,h0=ht(p);vec2 n=vec2(ht(p+vec2(e0,0.))-h0,ht(p+vec2(0.,e0))-h0)/e0*24.;n/=1.+.35*length(n);vec3 N=normalize(vec3(n.x,-1.,n.y)),V=normalize(uEye-vp),R=reflect(-V,N);
 float sh=1.-.72*exp(-pow(max(abs(vo.x)-12.,0.)/16.,2.)-pow((vo.z-2.)/26.,2.));vec3 F=vec3(1.05,.62,.20);vec3 c=(tl(R,0.)*.55+tl(R,2.)*.55)*F*sh+F*.010;
 float e=min(min(vo.x+150.,150.-vo.x),vo.z+26.);c*=.35+.65*smoothstep(0.,7.,e);o=vec4(tone(c),uSpace);}`;
const FX = HEAD + `in vec3 vp,vo;in vec4 vq;uniform float uK,uI,uM,uTS,uL,uV;uniform vec3 uOff;uniform vec4 uA;out vec4 o;
float prof(float z){if(z>-28.)return 13.;if(z>-47.)return 13.-9.4*(1.-cos((-28.-z)/19.*3.14159))*.5;float s=clamp((-48.-z)/44.,0.,1.);return 3.6+20.*(1.42*s-.42*s*s);}
void main(){if(uK<.5){ // gas in a channel: vq = along, across, start of this piece, which gas
  float front=smoothstep(0.,5.,uA.x-vq.x);if(front<=0.)discard;float n=ns(vec3(vq.x*.22-uTS*uA.y*2.4,vq.y*1.6,vq.w*9.)),k=ns(vec3(vq.x*.7-uTS*uA.y*5.,vq.y*2.5,3.));vec3 c=vq.w<.5?vec3(.50,.86,1.):vec3(1.,.66,.13);float e=1.-pow(abs(vq.y),4.);
  c*=(.62+.55*n+.35*k*uA.y)*(.55+.45*e);o=vec4(tone(c*1.05*uM),front*.96*uM);return;}
 if(uK<1.5){ // inside the chamber
  float R=prof(vo.z),s=clamp((-48.-vo.z)/44.,0.,1.);if(abs(vo.x)>R||vo.z>-2.||vo.z<-91.8)discard;float T=uT*1.45,dn=-vo.z;
  // the gas lets go of the wall before the end of the bell, the way it does at sea level
  float Rf=mix(R,mix(R,15.5,smoothstep(.45,1.,s)),1.-uSpace),a=abs(vo.x)/R,ed=1.-smoothstep(.80,1.,a),v=7.;
  float swx=vo.x+(ns(vec3(dn*.07-T*v,vo.x*.06,T*2.))-.5)*7.*(.4+s),f1=fb(vec3(swx*.16,dn*.06-T*v,T*2.6)),f2=1.-abs(2.*ns(vec3(swx*.34,dn*.05-T*v*1.4,T*4.))-1.);
  float af=abs(swx)/Rf,den=smoothstep(1.12,.45,af+(f1-.5)*.7),ch=1.-smoothstep(-32.,-54.,vo.z),th=exp(-pow((vo.z+47.)/8.,2.)),cw=exp(-pow(swx/(mix(3.4,7.,s)),2.)*1.2);
  float hot=clamp(ch*(.30+.75*f1*f2)+th*.9+(1.-ch)*cw*(1.-s*.25),0.,1.4);
  ed*=1.-smoothstep(.72,1.,s)*(1.-uSpace*.4);vec3 c=mix(vec3(.05,.17,1.),vec3(.95,1.05,1.15),clamp(hot,0.,1.));float I=(ch*(.42+.75*f1+.25*f2)+th*1.0+(1.-ch)*(den*(.30+.55*f2*f1*1.6)+cw*.9))*uI*ed;
  // before it lights: whatever gas arrived, drifting
  float m1=uA.x*smoothstep(-2.-uA.x*60.,-2.,vo.z)*(.35+.8*fb(vec3(vo.x*.12-2.,vo.z*.09+uTS*1.6,1.+uTS*.4))),m2=uA.y*smoothstep(-2.-uA.y*60.,-2.,vo.z)*(.35+.8*fb(vec3(vo.x*.12+5.,vo.z*.09+uTS*1.6,4.+uTS*.4)));float un=1.-min(uI,1.);
  vec3 g=vec3(.50,.86,1.)*m1*smoothstep(.9,-.6,vo.x/13.)+vec3(1.,.66,.13)*m2*smoothstep(-.9,.6,vo.x/13.);
  vec3 z=c*I*1.25+g*un*.55*ed;float sp=length(vec2(vo.x,vo.z+4.6));z+=vec3(.8,.85,1.)*uA.z*(exp(-sp*1.1)*3.+exp(-sp*.28)*.55);float al=clamp(max(z.r,max(z.g,z.b))*.75,0.,.90);o=vec4(tone(z),al);return;}
 // the flame outside. vq.x across, vo.z down. Everything rides the gas downward, tears more the further it gets, and never repeats
 float d=-92.-vo.z,x=vq.x,sd=uOff.x*.37+uOff.z*.11;vec3 c=vec3(0);float n=fb(vec3(x*.05+sd,vo.z*.028+uT*14.,uT*3.)),at=1.-uSpace;
 if(at>0.){float T=uT*uV,g=smoothstep(0.,120.,d);
  // the whole flame breathes: long and short, fast and slow together
  float len=128.*(.80+.34*ns(vec3(sd,T*5.,1.))+.22*ns(vec3(sd,T*15.,4.))+.10*ns(vec3(sd,T*37.,8.))),s=d/len;
  // big slow rolls, then small fast ones, all moving with the gas
  vec2 q=vec2(x,d);vec2 r1=vec2(ns(vec3(d*.024-T*7.,x*.03+sd,T*1.7)),ns(vec3(d*.026-T*7.6+40.,x*.04+sd,T*1.9)))-.5,r2=vec2(ns(vec3(d*.064-T*17.,x*.09+sd,T*4.)),ns(vec3(d*.068-T*18.+9.,x*.1+sd,T*4.4)))-.5;
  q+=r1*vec2(17.,46.)*g+r2*vec2(8.,30.)*(.10+g);
  float up=uA.x;float side=q.x>0.?3.1:17.3,w=(15.5+5.*smoothstep(0.,26.,d)-9.*smoothstep(.35,1.1,s))*(1.+(ns(vec3(d*.05-T*11.,side,T*3.+sd))-.5)*(.22+.75*g)+(ns(vec3(d*.16-T*27.,side+5.,T*8.+sd))-.5)*(.10+.42*g));
  float a=abs(q.x)/max(w,3.);
  // threads of gas, pulled long by the speed
  float f1=fb(vec3(q.x*.115+sd,d*.020-T*8.5,T*2.2)),f2=1.-abs(2.*ns(vec3(q.x*.24+sd,d*.030-T*13.,T*3.1))-1.),f3=1.-abs(2.*ns(vec3(q.x*.52+sd,d*.062-T*24.,T*5.+3.))-1.);
  float body=1.-a+(f1-.52)*(.35+2.3*g)-max(s-.55,0.)*1.5;float den=smoothstep(0.,.62-.18*g,body);
  // pieces that tear off the end and die
  float wis=smoothstep(.60,.80,fb(vec3(q.x*.075+sd+7.,d*.026-T*7.2,T*2.6)))*smoothstep(1.75,.7,a)*smoothstep(.35,.75,s)*(1.-smoothstep(.95,1.55,s));
  float th=.34+.50*f2*f2+.42*f3*f3*(.4+f1);float lip=smoothstep(-2.5-up*20.,3.-up*5.,d);
  float fade=exp(-s*1.35)*(1.-smoothstep(.85,1.35,s));
  c+=mix(vec3(.030,.115,.95),vec3(.11,.36,1.),den*f2)*den*th*fade*1.25*lip;
  c+=vec3(.045,.13,.95)*wis*(.25+.9*f3)*.42;
  // the thin bright skin where the gas meets the air
  c+=vec3(.05,.22,1.)*exp(-pow((body-.10)*(6.5-2.5*g),2.))*(.25+.9*f3)*.40*fade*smoothstep(1.-up*20.,20.-up*20.,d);
  // white-hot middle: a ragged tongue, a different length every instant
  float cl=(40.+30.*ns(vec3(sd+3.,T*9.,2.))+16.*ns(vec3(sd+9.,T*28.,6.))),cs=d/cl,cx=q.x+(ns(vec3(d*.07-T*19.,sd,T*5.))-.5)*7.*cs;float cw=7.6*(1.-.55*cs)*(1.+(ns(vec3(d*.13-T*26.,cx>0.?1.:9.,sd))-.5)*.75);
  float core=exp(-pow(abs(cx)/max(cw,1.4),2.)*1.35)*(1.-smoothstep(.45,1.12,cs+(f3-.5)*.55))*lip;
  core*=1.-.55*up*(1.-smoothstep(-14.,8.,d));c+=vec3(1.15,1.30,1.45)*core*(.70+.65*f3)+vec3(.18,.46,1.)*exp(-pow(cx/(cw*2.1),2.))*(1.-smoothstep(.6,1.5,cs))*.55*lip;
  c+=vec3(.010,.032,.17)*exp(-(x*x)/420.)*exp(-pow((d-44.)/46.,2.))*smoothstep(6.,40.,d)*.6;c*=at;}
 if(uSpace>0.){float T=uT*1.45,w=(22.+d*.62)*(.93+.14*ns(vec3(d*.02-T*8.,x>0.?2.:9.,T*3.))),a=x/w,k=fb(vec3(a*6.5+sd,d*.012-T*7.5,T*2.4)),m=1.-abs(2.*ns(vec3(a*15.+sd,d*.016-T*12.,T*3.))-1.);c+=(vec3(.16,.34,1.)*exp(-a*a*2.4)*exp(-d*.0085)*.55+vec3(.5,.7,1.)*exp(-pow(x/(6.+d*.10),2.))*exp(-d*(.022+.014*ns(vec3(T*11.,2.,sd))))*.75)*smoothstep(-3.,3.,d)*(.30+1.05*k+.45*m*m)*uSpace;}
 c*=uI;float pf=uA.w;if(pf>0.){float w=20.+d*mix(.18,.62,uSpace);float a=x/w;c+=vec3(.62,.70,.78)*exp(-a*a*2.)*smoothstep(-2.,8.,d)*exp(-d*.012)*pf*(.06+.55*fb(vec3(x*.035,vo.z*.022+uT*2.6,uT*.5)));}
 float ed=1.-vq.y*vq.y;c*=ed*ed*(1.-smoothstep(.72,1.,d/uL));vec3 q=c/(1.+.42*max(c.r,max(c.g,c.b)));q=pow(max(q,vec3(0)),vec3(1./1.75));q*=smoothstep(0.,.20,max(q.r,max(q.g,q.b)));o=vec4(q,0.);}`;

export type Pose = { x: number; z: number; yaw: number; pitch: number; h: number; w: number; cx: number; cy: number };
export type Eng = { fire: number; puff: number; open: number[]; fill: number[]; flow: number[]; mist: [number, number]; spark: number; coil: number };
export type Scene = { pose: Pose; eng: Eng[]; pos: [number, number][]; rows: number; sel: number; cut: number; space: number; clock: number; slow: number; dim: number };
export const VX = [-35, -15.5, 15.5, 35];

export async function start(cv: HTMLCanvasElement, base: string, onStep: (f: number) => void) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })!; if (!gl) throw new Error('no webgl2');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const mk = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); (p as any)['s' + t] = h; } gl.linkProgram(p); return p; };
  const P = { mesh: mk(VM, FM), wall: mk(VQ, FW), sky: mk(VQ, FS), foil: mk(VQ, FG), fx: mk(VQ, FX) };
  const U = new Map<WebGLProgram, Record<string, WebGLUniformLocation>>();
  const img = async (u: string) => { const r = await fetch(base + u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); };
  const bin = async (u: string) => { const r = await fetch(base + u); if (!r.ok) throw new Error(u); return new Uint8Array(await r.arrayBuffer()); };
  const tex = (b: ImageBitmap, wrap: boolean) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, wrap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (wrap) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  type Mesh = { v: WebGLVertexArrayObject; m: number };
  const mesh: Record<string, Mesh> = {};
  const add = (k: string, d: Uint8Array) => { const h = (INFO as any)[k], v = new Uint8Array(h.n * h.s), i = new Uint8Array(h.m * 4); MD.decodeVertexBuffer(v, h.n, h.s, d.subarray(h.o, h.o + h.a)); MD.decodeIndexBuffer(i, h.m, 4, d.subarray(h.o + h.a, h.o + h.a + h.b)); const a = gl.createVertexArray()!; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); [[0, 3, gl.SHORT, false, 0], [1, 1, gl.UNSIGNED_BYTE, true, 6], [2, 1, gl.UNSIGNED_BYTE, false, 7], [3, 2, gl.SHORT, false, 8]].forEach(([l, n, t, z, o]: any) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, 12, o); }); mesh[k] = { v: a, m: h.m }; };
  const flat = (v: number[]) => { const a = gl.createVertexArray()!; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); return { v: a, m: v.length / 7 }; };
  const quad = (a: number[], b: number[], c: number[], d: number[]) => flat([...a, ...b, ...c, ...a, ...c, ...d]);
  const rect = (x0: number, x1: number, y: number, z0: number, z1: number) => quad([x0, y, z0, -1, -1, 0, 0], [x1, y, z0, 1, -1, 0, 0], [x1, y, z1, 1, 1, 0, 0], [x0, y, z1, -1, 1, 0, 0]);
  // gas channels: 0 before the outer valve, 1 between the two, 2 on to the chamber
  const Y = -0.05, chan = (s: number) => {
    const X = (x: number) => x * s, w = s < 0 ? 0 : 1, R = 1.72, out: number[][] = [[], [], []];
    const run = (k: number, at: number, pts: number[][]) => { let l = at; const o = out[k]; for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], d = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / d, uz = (z1 - z0) / d, ex = i + 2 < pts.length ? R : 0, sx = i ? R : 0; const A = [x0 - ux * sx, z0 - uz * sx], B = [x1 + ux * ex, z1 + uz * ex], n = [-uz * R, ux * R]; const q = (p: number[], e: number, t: number) => [X(p[0] + n[0] * e), Y - i * 0.004, p[1] + n[1] * e, t, e, 0, w]; const a = q(A, -1, l - sx), b = q(B, -1, l + d + ex), c = q(B, 1, l + d + ex), f = q(A, 1, l - sx); o.push(...a, ...b, ...c, ...a, ...c, ...f); l += d; } return l; };
    const pool = (k: number, x: number, l: number) => { const q = (px: number, pz: number, e: number) => [X(px), Y + 0.02, pz, l + (pz - 25) * 0.4, e, 0, w]; const a = q(x - 6.6, 25.05, -0.8), b = q(x + 6.6, 25.05, 0.8), c = q(x + 6.6, 33.9, 0.8), d = q(x - 6.6, 33.9, -0.8); out[k].push(...a, ...b, ...c, ...a, ...c, ...d); };
    run(0, 0, [[47, 14.5], [39.6, 14.5], [39.6, 25.1]]); pool(0, 35, 18); let l = run(1, 0, [[35, 25], [35, 7], [20.1, 7], [20.1, 25.1]]); pool(1, 15.5, l); run(2, 0, [[15.5, 25], [15.5, 3.4], [7.6, 3.4], [7.6, -2]]); return out.map(flat);
  };
  const G = { wall: rect(-3600, 3600, 300, -1000, 422), foil: rect(-150, 150, 38.2, -26, 420), sky: rect(-1, 1, 0, -1, 1), gas: [chan(-1), chan(1)], pot: rect(-24, 24, 0.12, -92, -2) };
  const flame = gl.createVertexArray()!, fbuf = gl.createBuffer(); gl.bindVertexArray(flame); gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferData(gl.ARRAY_BUFFER, 6 * 28, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);

  let done = 0; const tick = <T,>(p: Promise<T>) => p.then((r) => { onStep(++done / 5); return r; });
  const [a, env, wall] = await Promise.all([tick(bin(INFO.fa)), tick(img('env.webp')), tick(img('wall.webp')), MD.ready]);
  add('full', a); add('rack', a); const T: Record<string, WebGLTexture | null> = { env: tex(env, false), wall: tex(wall, true), orb: null }; T.orb = T.env;
  const ready = async (p: WebGLProgram) => { if (par) while (!gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 12)); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(String(gl.getShaderInfoLog((p as any)['s' + gl.FRAGMENT_SHADER]) || gl.getShaderInfoLog((p as any)['s' + gl.VERTEX_SHADER]) || gl.getProgramInfoLog(p))); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(p, i)!; u[q.name.replace('[0]', '')] = gl.getUniformLocation(p, q.name)!; } U.set(p, u); };
  await ready(P.mesh); await ready(P.wall); await ready(P.fx); tick(Promise.resolve());
  let deep = false; const more = (async () => { const [b, orb] = await Promise.all([bin(INFO.fb), img('orbit.webp')]); for (const k of ['cut', 'front', 'plug', 'spring']) add(k, b); T.orb = tex(orb, false); await ready(P.sky); await ready(P.foil); deep = true; onStep(1); })();

  let cur: WebGLProgram, u: Record<string, WebGLUniformLocation>, VP: Float32Array, eye: V3 = [0, 0, 0];
  const FOV = 0.42;
  const camera = (s: Scene) => { const p = s.pose, a = cv.width / cv.height, t = tan(FOV / 2); const d = max(p.h / (2 * t), p.w / (2 * t * a)); const e: V3 = [p.x + d * sin(p.yaw) * cos(p.pitch), -d * cos(p.yaw) * cos(p.pitch), p.z + d * sin(p.pitch)]; return { e, d, m: mul(persp(FOV, a, d * 0.2, d + 1600, -p.cx, -p.cy), look(e, [p.x, 0, p.z])) }; };
  /** Where a point lands on the page, 0 to 1. */
  const project = (s: Scene, x: number, y: number, z: number) => { const m = camera(s).m, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5, 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5]; };
  const flick = (s: Scene, i: number) => s.eng[i].fire * (1 + 0.10 * sin(s.clock * 41 + i * 2.1) + 0.08 * sin(s.clock * 67 + i * 4.7) + 0.05 * sin(s.clock * 113 + i));
  const draw = (s: Scene) => {
    const W = cv.width, H = cv.height, cam = camera(s); VP = cam.m; eye = cam.e; gl.viewport(0, 0, W, H); gl.clearColor(0.004, 0.005, 0.007, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (p: WebGLProgram) => { cur = p; u = U.get(p)!; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uSpace) gl.uniform1f(u.uSpace, s.space); if (u.uT) gl.uniform1f(u.uT, s.clock); };
    const at = (x: number, z: number, y = 0) => gl.uniform3f(u.uOff, x, y, z), show = (g: { v: WebGLVertexArrayObject; m: number }) => { gl.bindVertexArray(g.v); gl.drawArrays(gl.TRIANGLES, 0, g.m); }, body = (k: string) => { const g = mesh[k]; gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, g.m, gl.UNSIGNED_INT, 0); };
    const earth = 1 - s.space, n = s.pos.length; gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (earth > 0) { use(P.wall); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.wall); gl.uniform1i(u.uTex, 0); gl.uniform1f(u.uDim, s.dim); const f = new Float32Array(24); s.pos.forEach((p, i) => f.set([p[0], p[1], flick(s, i), 0], i * 4)); gl.uniform4fv(u.uF, f); at(0, 0); show(G.wall); }
    if (s.space > 0 && deep) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); use(P.sky); gl.uniformMatrix4fv(u.uVP, false, new Float32Array([1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1])); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uHor, s.pose.cy * 0.5 - (1 - s.pose.cy) * 0.27 - s.pose.pitch * 0.9); at(0, 0); show(G.sky); gl.enable(gl.DEPTH_TEST); use(P.foil); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.orb); gl.uniform1i(u.uOrb, 1); at(s.pos[s.sel][0], s.pos[s.sel][1]); show(G.foil); gl.disable(gl.BLEND); }
    use(P.mesh); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.env); gl.uniform1i(u.uEnv, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.orb); gl.uniform1i(u.uOrb, 1); gl.uniform1f(u.uDim, 1); gl.uniform3f(u.uSc, 1, 1, 1);
    const cols = n / s.rows, cut = deep ? s.cut : 0;
    for (let i = 0; i < n; i++) { const [x, z] = s.pos[i], c = i % cols, me = i === s.sel; if (!me && s.space >= 1) continue;
      gl.uniform4f(u.uFl, flick(s, i), c ? flick(s, i - 1) : 0, c < cols - 1 ? flick(s, i + 1) : 0, 0); gl.uniform1f(u.uCoil, 0); gl.uniform1f(u.uIn, 0); at(x, z); gl.uniform1f(u.uDim, me || !cut ? 1 : 1 - 0.55 * cut);
      gl.uniform1f(u.uFade, earth); if (earth > 0) { gl.uniform1f(u.uDim, 1); body('rack'); gl.uniform1f(u.uDim, me || !cut ? 1 : 1 - 0.55 * cut); }
      gl.uniform1f(u.uFade, me ? 1 : earth);
      if (me && cut > 0) { gl.uniform1f(u.uIn, 1); gl.uniform1f(u.uCoil, s.eng[i].coil); body('cut'); if (cut < 1) { gl.uniform1f(u.uIn, 0); gl.uniform1f(u.uFade, 1 - max(0, (cut - 0.35) / 0.65)); gl.uniform3f(u.uOff, x, -cut * cut * 95, z); body('front'); gl.uniform1f(u.uFade, 1); }
        for (let v = 0; v < 4; v++) { const up = s.eng[i].open[v] * 3; at(x + VX[v], z + up); body('plug'); gl.uniform3f(u.uSc, 1, 1, (4 - up) / 4); at(x + VX[v], z + 46 + up); body('spring'); gl.uniform3f(u.uSc, 1, 1, 1); } }
      else body('full'); }
    // gas and fire on top
    use(P.fx); gl.enable(gl.BLEND); gl.uniform1f(u.uTS, s.slow);
    if (cut > 0.3) { const e = s.eng[s.sel], [x, z] = s.pos[s.sel], a = min(1, (cut - 0.3) / 0.5); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uM, a); gl.uniform1f(u.uK, 0); at(x, z);
      G.gas.forEach((g, w) => g.forEach((c, k) => { const v = w ? [3, 2][k - 1] : [0, 1][k - 1]; const fill = k ? e.fill[w * 2 + k - 1] : 999; if (fill <= 0) return; gl.uniform4f(u.uA, fill, k ? e.flow[w * 2 + 1] : e.flow[w * 2], v || 0, 0); show(c); }));
      gl.uniform1f(u.uK, 1); gl.uniform1f(u.uI, e.fire * a); gl.uniform4f(u.uA, e.mist[0] * a, e.mist[1] * a, e.spark * a, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); show(G.pot); gl.depthMask(true); }
    gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniform1f(u.uK, 2); gl.uniform1f(u.uV, 1.45); gl.uniform1f(u.uL, s.space > 0 ? 420 : 230); const rx = cos(s.pose.yaw), ry = sin(s.pose.yaw), wd = s.space > 0 ? 260 : 62, ln = s.space > 0 ? 420 : 230;
    for (let i = 0; i < n; i++) { const e = s.eng[i]; if (e.fire <= 0.002 && e.puff <= 0.002) continue; if (i !== s.sel && s.space > 0) continue; const q = (x: number, z: number) => [x * wd * rx, x * wd * ry, z, x * wd, x, 0, 0]; const top = i === s.sel && cut > 0.3 ? -68 : -89, A = q(-1, top), B = q(1, top), C = q(1, -92 - ln), D = q(-1, -92 - ln); gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([...A, ...B, ...C, ...A, ...C, ...D])); gl.uniform1f(u.uI, e.fire); gl.uniform4f(u.uA, top > -80 ? 1 : 0, 0, 0, e.puff); at(s.pos[i][0], s.pos[i][1]); show({ v: flame, m: 6 }); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  };
  return { draw, project, more, gl, isDeep: () => deep, size: (w: number, h: number) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; } return false; } };
}
