export const common=`
#define PI 3.14159265
uniform float uTime,uMood,uDur,uTex;uniform vec3 uSun,uSunC,uEye;uniform sampler2D uLife;uniform vec4 uHand;
float sat(float x){return clamp(x,0.,1.);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 vnd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),e=h21(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y,d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
const vec4 LB=vec4(-14.,-56.,28.,66.);const ivec2 LS=ivec2(168,396);        // where life can be written
float lifeT(vec2 p){vec2 u=(p-LB.xy)/LB.zw*vec2(LS)-.5;ivec2 i=ivec2(floor(u));vec2 f=fract(u);ivec2 m=LS-1;float n=uTime+uDur*.7;
 float a=min(texelFetch(uLife,clamp(i,ivec2(0),m),0).r,n),b=min(texelFetch(uLife,clamp(i+ivec2(1,0),ivec2(0),m),0).r,n),c=min(texelFetch(uLife,clamp(i+ivec2(0,1),ivec2(0),m),0).r,n),d=min(texelFetch(uLife,clamp(i+ivec2(1,1),ivec2(0),m),0).r,n);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float lifeAt(vec2 p){return sat((uTime-lifeT(p))/uDur);}
// air
vec3 airC(vec3 d){float s=max(dot(normalize(vec3(d.x,max(d.y,.0),d.z)),uSun),0.);float y=max(d.y,0.);
 vec3 dead=mix(vec3(.66,.60,.53),vec3(.27,.33,.40),1.-exp(-y*3.2))*.9+vec3(1.,.86,.66)*(.18*pow(s,6.)+.5*pow(s,60.));
 vec3 live=mix(vec3(1.10,.60,.30),vec3(.075,.215,.46),1.-exp(-y*4.6));live=mix(live,vec3(.95,.46,.42),.42*exp(-pow((y-.10)*9.,2.)));live+=vec3(1.9,.66,.10)*(.42*pow(s,5.))+vec3(2.3,1.10,.32)*(.95*pow(s,30.));
 return mix(dead,live,uMood);}
vec3 skyC(vec3 d){vec3 c=airC(d);float s=max(dot(d,uSun),0.);float az=atan(d.x,-d.z);
 float cl=fbm(vec2(az*2.2+uTime*.004,d.y*13.+2.));c=mix(c,c*1.12+vec3(.35,.20,.12)*uMood,smoothstep(.52,.85,cl)*smoothstep(.02,.16,d.y)*(1.-smoothstep(.30,.6,d.y))*.7);
 c+=mix(vec3(6.,5.2,4.2),vec3(26.,17.,8.5),uMood)*smoothstep(.99945,.99975,s);
 for(int i=0;i<3;i++){float f=float(i);float h=(.135-.036*f)*(.18+1.25*fbm(vec2(az*(2.3+f*1.7)+f*9.7,f*3.1)))+.006*(vn(vec2(az*60.,f))-.5);float m=smoothstep(h+.0016,h-.0008,d.y);vec3 rock=mix(vec3(.26,.22,.20),vec3(.15,.10,.19),uMood);c=mix(c,mix(airC(vec3(d.x,.03,d.z)),rock,.24+.20*f),m);}
 return c;}
vec3 fog(vec3 c,vec3 w){vec3 v=w-uEye;float d=length(v);vec3 dir=v/d;float k=1.-exp(-pow(d*.0195,2.1));k=max(k,(1.-exp(-max(d-5.,0.)*.030))*exp(-max(w.y,0.)*1.6)*.62);return mix(c,airC(vec3(dir.x,.02,dir.z)),sat(k));}
`
export const shadowFn=`
uniform highp sampler2DShadow uShadow;uniform mat4 uShM;
float shadow(vec3 w,float bias,float r){vec4 q=uShM*vec4(w,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(.002)))||any(greaterThan(p,vec3(.998))))return 1.;p.z-=bias;float a=h21(gl_FragCoord.xy)*6.283,s=0.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));const vec2 K[6]=vec2[6](vec2(.2,.1),vec2(-.5,.4),vec2(.3,-.7),vec2(.8,.4),vec2(-.8,-.5),vec2(-.1,.95));for(int i=0;i<6;i++)s+=texture(uShadow,vec3(p.xy+R*K[i]*r,p.z));vec2 e=smoothstep(.0,.08,p.xy)*smoothstep(1.,.92,p.xy);return mix(1.,s/6.,e.x*e.y);}
`
export const groundFn=`
uniform sampler2D uH,uNX,uNY,uAO,uTone,uName;const vec2 TS=vec2(11.2,8.444);
float nameSd(vec2 p){vec2 u=vec2((p.x+5.6)/11.2,(p.y+3.2)/6.4);if(any(lessThan(u,vec2(.004)))||any(greaterThan(u,vec2(.996))))return -.4;return(textureLod(uName,u,0.).r-.5)*.8;}
float dentOf(float sd){return smoothstep(-.030,.022,sd);}
float hRaw(vec2 p,float l){return textureLod(uH,vec2(p.x/TS.x+.5,p.y/TS.y+.5),l).r*.42-.30;}
float gH(vec2 p,float l){float d=dentOf(nameSd(p));return hRaw(p,l)*(1.-.55*d)-.185*d;}
`
export const groundVS=`
in vec3 position;uniform vec2 uTile;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW;
void main(){vec2 p=position.xz*TS+uTile;vec3 w=vec3(p.x,gH(p,0.),p.y);w.y-=.0016*pow(max(length(p-uEye.xz)-14.,0.),1.5);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`
export const groundFS=`
in vec3 vW;out vec4 o;
void main(){vec2 p=vW.xz;vec2 uv=vec2(p.x/TS.x+.5,p.y/TS.y+.5);vec3 V=normalize(uEye-vW);float dist=length(uEye-vW);float px=dist*uTex;
 float sd=nameSd(p),dn=dentOf(sd);float h=gH(p,0.);
 vec2 n2=vec2(texture(uNX,uv).r,texture(uNY,uv).r)*2.-1.;n2*=1.15*(1.-.4*dn);
 float e=.012;vec2 gd=vec2(dentOf(nameSd(p+vec2(e,0)))-dentOf(nameSd(p-vec2(e,0))),dentOf(nameSd(p+vec2(0,e)))-dentOf(nameSd(p-vec2(0,e))))/(2.*e);
 vec3 g1=vnd(p*34.),g2=vnd(p*95.+4.),g3=vnd(p*260.+9.);float f1=sat(1.4-px*16.),f2=sat(1.4-px*46.),f3=sat(1.4-px*130.);vec2 gr=g1.yz*.17*f1+g2.yz*.20*f2+g3.yz*.16*f3;
 float ao=min(texture(uAO,uv).r*1.1,1.);float tone=texture(uTone,uv).r;
 float crack=smoothstep(-.045,-.13,hRaw(p,0.))*(1.-.5*dn);
 float life=lifeAt(p+(vec2(vn(p*3.),vn(p*3.+9.))-.5)*.5);
 // water comes first: it rises in the cracks, then sinks in
 float wl=mix(-.34,mix(-.052,-.078,dn),smoothstep(.0,.10,life))-.27*smoothstep(.16,.42,life);
 float dep=wl-h;float edge=.0022+px*.6;float water=smoothstep(-edge,edge,dep)*step(.001,life);
 float wetL=smoothstep(.015,.10,life+(vn(p*5.)-.5)*.06+(g1.x-.5)*.03);
 float damp=max(wetL,smoothstep(-.05,-.005,dep)*step(.001,life));
 vec3 dry=vec3(.52,.43,.335)*(.62+.76*tone);dry*=1.+.10*(g1.x-.5)*f1+.14*(g2.x-.5)*f2;dry*=mix(vec3(1),vec3(.74,.70,.68),dn);
 dry=mix(dry,vec3(.20,.145,.10),crack*.85);
 vec3 soil=vec3(.105,.064,.040)*(.65+.7*tone);vec3 alb=mix(dry,soil,damp*.93);
 float green=smoothstep(.25,.75,life);float cov=mix(.30+.45*smoothstep(.35,.65,vn(p*1.3+3.)),.97,smoothstep(9.,26.,dist));cov*=1.-.75*smoothstep(-.10,-.01,sd)*step(-.3,sd);
 float tuft=vn(p*vec2(7.,5.))*.6+vn(p*19.)*.4;vec3 moss=mix(vec3(.030,.055,.010),vec3(.105,.170,.026),tuft);
 float far=smoothstep(8.,20.,dist);float fl=smoothstep(.62,.80,vn(p*vec2(3.1,2.2)+31.))*far;vec3 bl=mix(vec3(.60,.56,.52),mix(vec3(.42,.20,.55),vec3(.70,.42,.03),step(.55,vn(p*.33+5.))),step(.42,vn(p*.41)));moss=mix(moss,bl,fl*.62*smoothstep(.6,1.,life));
 alb=mix(alb,moss,green*cov);
 vec3 N=normalize(vec3(n2.x+gd.x*.185-gr.x*(1.-.6*damp),1.,n2.y+gd.y*.185-gr.y*(1.-.6*damp)));
 // the ground shades itself: walk towards the sun through the heights
 float sh=1.;if(dist<20.){float hh=max(h,mix(h,wl,water))+.004;float j=h21(gl_FragCoord.xy);float ty=uSun.y/length(uSun.xz);vec2 dr=normalize(uSun.xz);for(int i=0;i<12;i++){float t=.012+(float(i)+j)*(float(i)+1.)*.0062;float q=gH(p+dr*t,0.);sh=min(sh,sat(.5+(hh+ty*t-q)/(t*.11+.004)));}}
 sh*=shadow(vW+vec3(0,.01,0),.0009,.0011);
 float nl=max(dot(N,uSun),0.);vec3 amb=mix(airC(vec3(0,1,0))*.55+airC(vec3(-uSun.x,.15,-uSun.z))*.30,vec3(.6),.0);
 float occ=ao*mix(1.,.60,dn*(1.-smoothstep(.0,.16,sd)));vec3 c=alb*(uSunC*nl*sh+amb*occ*(.75+.25*N.y));
 vec3 H=normalize(uSun+V);float ro=mix(.9,.42,damp*(1.-green*cov));float a2=ro*ro*ro*ro;float nh=max(dot(N,H),0.),D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));c+=uSunC*nl*sh*min(D,30.)*.04*.25/max(max(dot(N,V),0.)*.9+.1,.1)*mix(.12,1.,damp);
 if(water>.001){vec3 r1=vnd(p*3.2+uTime*vec2(.30,.55)),r2=vnd(p*11.-uTime*vec2(.7,.5));vec3 W=normalize(vec3((r1.y+r2.y*.5)*.050,1.,(r1.z+r2.z*.5)*.050));vec3 R=reflect(-V,W);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(W,V),0.),5.);
  vec3 bed=alb*(uSunC*nl*sh*.55+amb*.7)*exp(-max(dep,0.)*vec3(7.,10.,16.));vec3 rc=skyC(R)*1.0;float sp=pow(max(dot(R,uSun),0.),900.)*40.;vec3 gl=mix(vec3(.62,.72,.80),vec3(.95,.72,.55),uMood)*(.55+.9*smoothstep(-.2,.9,R.x*-.6+W.x*7.+W.z*5.));c=mix(c,mix(bed,rc*.55+gl*.62,min(F*2.+.34,1.))+uSunC*(sp+pow(max(dot(R,uSun),0.),60.)*.5)*mix(sh,1.,.4),water);
  float foam=smoothstep(.012,.0,abs(dep-.004))*water*(1.-smoothstep(.10,.2,life))*.25;c+=foam*amb*.6;}
 o=vec4(fog(c,vW),1.);}`
export const plantVS=`
in float vid;in vec4 aC;in vec4 iA;in vec4 iB;                               // x z turn size | start, tilt, kind lift, random
uniform highp sampler2D uP,uN;uniform float uBase,uNV,uFr;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW,vN,vC;out float vM,vY,vL;
vec3 fetch(sampler2D t,float f){float k=uBase+f*uNV+vid;return texelFetch(t,ivec2(int(mod(k,2048.)),int(k/2048.)),0).xyz;}
void main(){vec2 c=iA.xy;float l=lifeAt(c);float g;
#ifdef DRY
 g=1.-smoothstep(.10,.34,l+iB.x*.1);
#else
 g=sat((l-iB.x)/iB.y);
#endif
 vM=aC.w;vC=aC.rgb;vL=l;if(g<=.0005){gl_Position=vec4(2.,2.,2.,1.);return;}
#ifdef DRY
 vec3 p=fetch(uP,0.)*vec3(1.,.25+.75*g,1.),n=fetch(uN,0.);p*=.3+.7*g;
#else
 float f=g*(uFr-1.),f0=floor(min(f,uFr-1.001));vec3 p=mix(fetch(uP,f0),fetch(uP,f0+1.),f-f0),n=mix(fetch(uN,f0),fetch(uN,f0+1.),f-f0);
#endif
 float cs=cos(iA.z),sn=sin(iA.z);mat2 R=mat2(cs,sn,-sn,cs);p.xz=R*p.xz;n.xz=R*n.xz;p*=iA.w;vY=p.y;
 float b=p.y*p.y*2.6/(.30+p.y);float w=sin(uTime*1.3+c.x*.7+c.y*.9)*.35+sin(uTime*2.9+c.x*2.1-c.y*1.7+iB.w*6.)*.22+sin(uTime*7.+iB.w*40.+p.x*9.)*.05;vec2 bend=vec2(.75,.35)*(w+.25)*b*.42;
 vec2 d=c-uHand.xy;float q=exp(-dot(d,d)/(uHand.w*uHand.w))*uHand.z;bend+=normalize(d+1e-4)*q*b*1.6;p.xz+=bend;p.y-=dot(bend,bend)*.9;
 vec3 v=vec3(c.x,gH(c,1.)-.006,c.y)+p;vW=v;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
export const plantFS=`
in vec3 vW,vN,vC;in float vM,vY,vL;out vec4 o;
void main(){vec3 V=normalize(uEye-vW);vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;float pet=step(.2,vM)*step(vM,.5),disc=step(.9,vM),leaf=step(vM,.2);
 vec3 a=vC;if(disc>.5){float s=vn(vW.xz*260.)*.6+vn(vW.xz*120.+vW.y*200.)*.4;a*=.55+.9*s;}
 float sh=shadow(vW+N*.006,.0010,.0009);float nl=dot(N,uSun);float wrap=sat((nl+.25)/1.25);float tr=sat(-nl*.8+.25)*(pet*.95+leaf*.85);
 vec3 tc=pet>.5?a*vec3(1.10,.96,.86):a*vec3(1.30,1.15,.36);float fwd=pow(sat(dot(-V,uSun)),3.);
 vec3 amb=airC(vec3(0,1,0))*(.42+.30*N.y)+airC(vec3(-uSun.x,.1,-uSun.z))*.26+mix(vec3(.05),vec3(.22,.19,.14),uMood)*sat(dot(N,normalize(vec3(.25,.35,.9))));float ao=mix(.16,1.,smoothstep(.0,.21,vY));
 vec3 c=a*(uSunC*wrap*.95*sh+amb*ao)+tc*uSunC*tr*(1.+1.5*fwd)*mix(sh,1.,.12)*mix(.5,1.,ao);
 vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.),48.)*(leaf*.55+.10);c+=uSunC*sp*sh*.5;c+=airC(reflect(-V,N))*pow(1.-max(dot(N,V),0.),5.)*.18*leaf;
 o=vec4(fog(c,vW),1.);}`
export const fruitVS=`
in vec3 aP0,aN0,aP1,aN1,aD;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform float uLate;out vec3 vW,vN,vD,vA,vB;out float vT,vR;
void main(){vec2 c=modelMatrix[3].xz;float l=lifeAt(c);float r=smoothstep(.16+uLate,.62+uLate,l);vR=r;vD=aD;vA=aA.rgb;vB=aB.rgb;vT=aA.w;vec3 p=mix(aP1,aP0,r);vec3 n=normalize(mix(aN1,aN0,r));vec4 w=modelMatrix*vec4(p,1.);w.y-=.055*(1.-r);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`
export const fruitFS=`
in vec3 vW,vN,vD,vA,vB;in float vT,vR;out vec4 o;uniform mat4 modelMatrix;
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,c);s+=w.x*w.y*w.z*h33(i+c).x;}return s;}
vec4 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;vec3 ga=vec3(0),gb=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z);vec3 d=c+h33(i+c)-f;float q=dot(d,d);if(q<a){b=a;gb=ga;a=q;ga=d;}else if(q<b){b=q;gb=d;}}a=sqrt(a);b=sqrt(b);return vec4(normalize(ga)-normalize(gb),b-a);}
void main(){vec3 V=normalize(uEye-vW);vec3 N=normalize(vN);if(dot(N,V)<0.&&vT<.5)N=-N;float px=length(uEye-vW)*uTex;float r=vR;float n1=v3(vD*4.+3.),n2=v3(vD*11.),n3=v3(vD*46.);r=smoothstep(0.,1.,sat(r*1.7-.35+(n1-.5)*.75*(1.-abs(r*2.-1.))+(r-.5)*.7));
 vec3 a;float ro,ao=1.,co=0.;mat3 M=mat3(modelMatrix);
 if(vT<.25){vec4 q=cell(vD*vec3(21.,21.,17.));float e=smoothstep(.0,.42,q.w);vec3 g=q.xyz*(1.-e)*e*4.*.30;float fd=sat(1.5-px*30.);N=normalize(N+M*(g-dot(g,normalize(vD))*normalize(vD))*fd*(.75+.4*(1.-r)));e=mix(.62,e,fd);
  vec3 fr=mix(vec3(.040,.090,.012),vec3(.125,.240,.028),e*.45+.7*(n1-.25)+.3*(n2-.4));fr=mix(fr,vec3(.27,.38,.08),smoothstep(.72,.80,n3)*.45*fd);vec3 dd=mix(vec3(.010,.007,.006),vec3(.050,.036,.026),e*.7+.3*n2);dd=mix(dd,vec3(.24,.235,.20),smoothstep(.55,.70,n1*.6+n2*.4)*.75);a=mix(dd,fr,r);ro=mix(.80,.30,r);co=.55*r;ao=.72+.28*e;}
 else if(vT<.75){a=mix(vB*(.7+.6*n2),vA*(.95+.1*n3),r);ro=mix(.75,.30,r);co=.4*r;N=normalize(N+(vec3(n3,v3(vD*46.+9.),v3(vD*46.+5.))-.5)*mix(.35,.05,r));}
 else{a=mix(vB,vA,r)*(.55+.9*(.6*n2+.4*v3(vD*vec3(9.,9.,30.))));ro=.42;co=.25*r;}
 float sh=shadow(vW+N*.012,.0012,.0011);float nl=dot(N,uSun);float soft=vT>.25&&vT<.75?.62*r:.04;vec3 am=airC(vec3(0,1,0))*(.42+.36*N.y)+airC(vec3(-uSun.x,.1,-uSun.z))*.30+mix(vec3(.16,.13,.10),vec3(.06,.09,.02),lifeAt(vW.xz))*max(-N.y,0.)+mix(vec3(.20,.17,.14),vec3(.50,.40,.30),uMood)*sat(dot(N,normalize(vec3(.25,.35,.9))))*.62;
 float low=smoothstep(-.02,.28,vW.y);vec3 c=a*(uSunC*(max(nl,0.)*(1.-soft)+soft*sat((nl+.85)/1.6))*mix(sh,1.,soft*.6)+am*ao*mix(.35,1.,low));
 vec3 H=normalize(uSun+V);float a2=ro*ro*ro*ro,nh=max(dot(N,H),0.),D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)),F=.04+.96*pow(1.-max(dot(H,V),0.),5.);c+=uSunC*max(nl,0.)*sh*min(D,40.)*F*.25*ao;
 vec3 R=reflect(-V,N);float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);c+=airC(vec3(R.x,abs(R.y),R.z))*fr*(.35+co)*(1.-ro)*ao*low;if(co>.0){float d2=pow(max(dot(N,H),0.),420.)*18.;c+=uSunC*d2*co*sh*max(nl,0.)*.2;}
 o=vec4(fog(c,vW),1.);}`
export const post={
 down:`in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);float w=0.;for(int x=-1;x<3;x++)for(int y=-1;y<3;y++){vec3 c=min(texture(t,v+(vec2(x,y)-.5)*px).rgb,vec3(24.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;float l=max(s.r,max(s.g,s.b));s*=th>0.?smoothstep(th,th*2.2,l):1.;o=vec4(s,1.);}`,
 up:`in vec2 v;out vec4 o;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 s=texture(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);s+=texture(t,v+d*px).rgb*1.+texture(t,v+vec2(d.x,0.)*px).rgb*1.+texture(t,v+vec2(0.,d.y)*px).rgb*1.;}o=vec4(s/16.+texture(b,v).rgb,1.);}`,
 // blur that grows with distance from what the eye is on
 dof:`in vec2 v;out vec4 o;uniform sampler2D t,z;uniform vec2 px;uniform vec4 uF;uniform vec2 uNF;float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}float coc(float d){return clamp((d-uF.x)/d*uF.y*(d<uF.x?1.15:1.),-uF.z,uF.z);}
 void main(){float cz=lin(texture(z,v).r),cc=coc(cz);vec3 s=min(texture(t,v).rgb,vec3(30.));float w=1.,m=abs(cc);float R=uF.z;for(int i=1;i<44;i++){float r=sqrt(float(i)/43.)*R,a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*px;float d=lin(texture(z,q).r),c=coc(d);float k=d>cz+.05?min(abs(c),abs(cc)*1.6):abs(c);float f=smoothstep(r-1.3,r+1.3,k);vec3 cl=min(texture(t,q).rgb,vec3(30.));f*=1.+.5*smoothstep(1.,5.,max(cl.r,cl.g));s+=cl*f;w+=f;m+=f*abs(c);}o=vec4(s/w,m/w);}`,
 final:`in vec2 v;out vec4 o;uniform sampler2D t,d,b,z;uniform vec2 px,uSS;uniform float uTime,uRay,uMood,uBloom,uExp;uniform vec4 uF;uniform vec2 uNF;
 float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
 vec3 cv(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
 vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=clamp((log2(max(c,1e-9))+12.47393)/16.5,0.,1.);c=cv(c);c=pow(max(c,0.),vec3(1.48));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.34;return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;}
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){vec4 D=texture(d,v);vec3 c=texture(t,v).rgb;c=mix(c,D.rgb,smoothstep(.45,1.6,D.a));c+=(texture(b,v).rgb)*uBloom;
 if(uRay>0.){vec2 q=v,s=(uSS-v)/22.*.85;float w=1.,j=h(gl_FragCoord.xy);vec3 r=vec3(0);q+=s*j;for(int i=0;i<22;i++){r+=min(texture(b,q).rgb,vec3(3.))*w;w*=.94;q+=s;}c+=r/22.*uRay*mix(vec3(1.),vec3(1.1,.8,.5),uMood);}
 vec2 u=v-.5;c*=1.-dot(u,u)*.42;c=agx(c*uExp);c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.013;o=vec4(clamp(c,0.,1.),1.);}`}

export const flyVS=`
in vec3 position;in vec4 aC;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uP,uQ;out vec3 vW,vC,vN;void main(){vec3 p=position;float sd=sign(aC.w);float a=uQ.y;float c=cos(a),s=sin(a);if(abs(aC.w)>.5){p=vec3(sd*(p.x*c),p.y+p.x*s,p.z);}
 float y=cos(uP.w),x=sin(uP.w);p*=uQ.x;p.yz=mat2(.93,-.36,.36,.93)*p.yz;p.xz=mat2(y,-x,x,y)*p.xz;vec3 n=vec3(-sd*s,c,0.);n.xz=mat2(y,-x,x,y)*n.xz;vN=n;vC=aC.rgb;vW=p+uP.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
export const flyFS=`
in vec3 vW,vC,vN;out vec4 o;void main(){vec3 N=normalize(vN);vec3 V=normalize(uEye-vW);if(dot(N,V)<0.)N=-N;float nl=dot(N,uSun);vec3 c=vC*(uSunC*(max(nl,0.)+.8*max(-nl,0.))*shadow(vW,.001,.001)+airC(vec3(0,1,0))*.5+vec3(.25,.2,.15));o=vec4(fog(c,vW),1.);}`
