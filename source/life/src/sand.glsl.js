export const common=`
#define PI 3.14159265
uniform float uTime,uDur,uTex;uniform vec3 uSun,uSunC,uEye,uAmb;uniform vec4 uLB,uHand,uNB;uniform ivec2 uLS;uniform sampler2D uLife,uName;
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float lifeAt(vec2 p){vec2 u=(p-uLB.xy)/uLB.zw*vec2(uLS)-.5;ivec2 i=ivec2(floor(u));vec2 f=fract(u);ivec2 m=uLS-1;float n=uTime+uDur*.7;
 float a=min(texelFetch(uLife,clamp(i,ivec2(0),m),0).r,n),b=min(texelFetch(uLife,clamp(i+ivec2(1,0),ivec2(0),m),0).r,n),c=min(texelFetch(uLife,clamp(i+ivec2(0,1),ivec2(0),m),0).r,n),d=min(texelFetch(uLife,clamp(i+ivec2(1,1),ivec2(0),m),0).r,n);return sat((uTime-mix(mix(a,b,f.x),mix(c,d,f.x),f.y))/uDur);}
float nameSd(vec2 p){vec2 u=p/uNB.xy+.5;if(any(lessThan(u,vec2(.004)))||any(greaterThan(u,vec2(.996))))return -.3;return(textureLod(uName,u,0.).r-.5)*.6;}
// soft sand: long swells, ripples left by the wind, a name pressed in by hand
float sandH(vec2 p){float d=vn(p*.105+2.)*1.15+vn(p*.24+7.)*.34;float sd=nameSd(p);float calm=smoothstep(-.30,-.02,sd);
 float ph=p.y*5.6+p.x*1.9+vn(p*.30+3.)*6.5+vn(p*.85+1.)*1.7;float w=.5+.5*sin(ph+.62*sin(ph+.4));float amp=.050*smoothstep(.22,.80,vn(p*.17+vec2(11.,4.)))*(1.-.80*calm);
 float e=(vn(p*5.)-.5)*.014*calm;return d+w*amp-.112*smoothstep(-.050,.072,sd+e)+.020*exp(-pow((sd+.105)/.075,2.));}
float swell(vec2 p){return vn(p*.105+2.)*1.15+vn(p*.24+7.)*.34;}uniform sampler2D uB;uniform vec4 uBB;vec4 baked(vec2 p){return textureLod(uB,(p-uBB.xy)/uBB.zw,0.);}float sandT(vec2 p){return swell(p)+baked(p).r;}
uniform highp sampler2DShadow uShadow;uniform mat4 uShM;
float shadow(vec3 w,float bias,float r){vec4 q=uShM*vec4(w,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(.002)))||any(greaterThan(p,vec3(.998))))return 1.;p.z-=bias;
#ifndef VERT
 float a=h21(gl_FragCoord.xy)*6.283;
#else
 float a=0.;
#endif
 float s=0.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<14;i++){float q=float(i)+.5;s+=texture(uShadow,vec3(p.xy+R*vec2(cos(q*2.4),sin(q*2.4))*sqrt(q/14.)*r,p.z));}return s/14.;}
vec3 sandC(vec2 p,float px){float t=vn(p*.6+5.)*.5+vn(p*2.3)*.5;vec3 c=vec3(.640,.603,.560)*(.93+.12*t);float f=sat(1.6-px*150.);float g=h21(floor(p*170.));c*=1.+f*((g-.5)*.085-(g>.985?.14:0.));return c;}
`
export const bakeFS=`
in vec2 v;out vec4 o;void main(){vec2 p=uBB.xy+v*uBB.zw;float e=.008,h=sandH(p);vec2 g=vec2(sandH(p+vec2(e,0))-sandH(p-vec2(e,0)),sandH(p+vec2(0,e))-sandH(p-vec2(0,e)))/(2.*e);
 float sh=1.,ty=uSun.y/length(uSun.xz);vec2 d=normalize(uSun.xz);for(int i=0;i<40;i++){float t=.012+float(i)*(float(i)+3.)*.00034;sh=min(sh,smoothstep(0.,1.,sat(.62+(h+.004+ty*t-sandH(p+d*t))/(t*.42+.012))));}o=vec4(h-swell(p),g,mix(.10,1.,sh));}`
export const sandVS=`
in vec3 position;uniform vec4 uTile;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW;void main(){vec2 p=position.xz*uTile.zw+uTile.xy;vW=vec3(p.x,sandT(p),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
export const sandFS=`
in vec3 vW;out vec4 o;void main(){vec2 p=vW.xz;float px=length(uEye-vW)*uTex;vec4 b=texture(uB,(p-uBB.xy)/uBB.zw);vec2 g=b.yz;
 float f=sat(1.5-px*70.);vec2 q=p*62.;g+=(vec2(vn(q+.7),vn(q+31.))-.5)*.075*f;q=p*150.;g+=(vec2(vn(q+.7),vn(q+31.))-.5)*.07*sat(1.5-px*160.);vec3 N=normalize(vec3(-g.x,1.,-g.y));
 float s2=shadow(vW+vec3(0,.012,0),.0010,.0046);vec3 c=sandC(p,px);float sd=nameSd(p),occ=1.-.26*smoothstep(-.02,.05,sd)*(1.-smoothstep(.02,.16,sd));occ*=1.-.22*(1.-s2);
 c*=uSunC*max(dot(N,uSun),0.)*b.w*s2+uAmb*occ*(.80+.20*N.y);o=vec4(c,1.);}`
export const plantVS=`
in float vid;in vec4 aC;in vec4 iA;in vec4 iB;uniform highp sampler2D uP,uN;uniform float uBase,uNV,uFr;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW,vN,vC;out float vM,vY;
vec3 fetch(sampler2D t,float f){float k=uBase+f*uNV+vid;return texelFetch(t,ivec2(int(mod(k,2048.)),int(k/2048.)),0).xyz;}
void main(){vec2 c=iA.xy;float g=sat((lifeAt(c)-iB.x)/iB.y);g=g*g*(3.-2.*g);vM=aC.w;vC=aC.rgb;if(g<=.0005){gl_Position=vec4(2.,2.,2.,1.);return;}
 float f=g*(uFr-1.),f0=floor(min(f,uFr-1.001));vec3 p=mix(fetch(uP,f0),fetch(uP,f0+1.),f-f0),n=mix(fetch(uN,f0),fetch(uN,f0+1.),f-f0);
 float cs=cos(iA.z),sn=sin(iA.z);mat2 R=mat2(cs,sn,-sn,cs);p.xz=R*p.xz;n.xz=R*n.xz;p*=iA.w;vY=p.y;float b=p.y*p.y*1.5/(.40+p.y);
 float w=sin(uTime*.9+c.x*.5+c.y*.7)*.30+sin(uTime*2.1+c.x*1.7-c.y*1.3+iB.w*6.)*.14;vec2 bend=vec2(.8,.3)*(w+.2)*b*.42;vec2 d=c-uHand.xy;bend+=normalize(d+1e-4)*exp(-dot(d,d)*1.1)*uHand.z*b*.8;p.xz+=bend;p.y-=dot(bend,bend)*.7;
 vec3 v=vec3(c.x,sandT(c)-.008,c.y)+p;vW=v;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
export const plantFS=`
in vec3 vW,vN,vC;in float vM,vY;out vec4 o;void main(){vec3 V=normalize(uEye-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;float pet=step(.2,vM)*step(vM,.5),disc=step(.9,vM),leaf=step(vM,.2);vec3 a=vC;if(disc>.5)a*=.6+.8*(vn(vW.xz*170.)*.6+vn(vW.xz*80.+vW.y*130.)*.4);
 float sh=shadow(vW+N*.012,.0010,.0010),nl=dot(N,uSun);float ao=mix(.45,1.,smoothstep(.0,.25,vY));vec3 c=a*(uSunC*(sat((nl+.3)/1.3)*sh+sat(-nl+.2)*.55*(pet+leaf*.7)*mix(sh,1.,.2))+uAmb*ao*(.86+.14*N.y)+uSunC*.10*sat(-N.y+.4)*ao);o=vec4(c,1.);}`
const solid=`
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,c);s+=w.x*w.y*w.z*h33(i+c).x;}return s;}
vec4 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;vec3 ga=vec3(0),gb=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z);vec3 d=c+h33(i+c)-f;float q=dot(d,d);if(q<a){b=a;gb=ga;a=q;ga=d;}else if(q<b){b=q;gb=d;}}a=sqrt(a);b=sqrt(b);return vec4(normalize(ga)-normalize(gb),b-a);}`
// the skin, worked out once and wrapped around
export const skinFS=`
in vec2 v;out vec4 o;uniform float uK;`+solid+`void main(){float t=(v.x-.5)*6.2831853,p=v.y*3.14159265;vec3 d=vec3(sin(p)*cos(t),sin(p)*sin(t),cos(p));if(uK<.5){vec4 q=cell(d*vec3(21.,21.,17.));float e=smoothstep(.0,.42,q.w);vec3 g=q.xyz*(1.-e)*e*1.2;o=vec4(g-dot(g,d)*d,e);}else o=vec4(v3(d*3.+3.),v3(d*9.),v3(d*46.),.6*v3(d*11.)+.4*v3(d*vec3(9.,9.,30.)));}`
export const fruitVS=`
in vec3 aP0,aN0,aP1,aN1,aD;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec3 vW,vN,vD,vA;out float vT,vL;
void main(){float l=lifeAt(modelMatrix[3].xz);vL=l;float r=smoothstep(.10,.75,l);vD=aD;vA=aA.rgb;vT=aA.w;vec3 n=normalize(mix(aN1,aN0,r));vec4 w=modelMatrix*vec4(mix(aP1,aP0,r),1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`
export const fruitFS=`
in vec3 vW,vN,vD,vA;in float vT,vL;out vec4 o;uniform mat4 modelMatrix;uniform sampler2D uS0,uS1;
void main(){vec3 V=normalize(uEye-vW),N=normalize(vN);if(dot(N,V)<0.&&vT<.5)N=-N;bool fl=vT>.25&&vT<.75;vec3 dd=normalize(vD);vec2 uv=vec2(atan(dd.y,dd.x)/6.2831853+.5,acos(clamp(dd.z,-1.,1.))/3.14159265);vec4 k=textureLod(uS1,uv,0.);if(fl)k=vec4(vn(vD.xz*1.3+3.),vn(vD.xz*3.1),vn(vD.xz*16.),0.);
 float sz=length(modelMatrix[0].xyz);float sweep=dot(vW.xz-modelMatrix[3].xz,vec2(.55,-.35))/sz*.16+(k.x-.5)*.42;float r=smoothstep(.0,.55,vL*1.55-.42-sweep);r*=step(.0001,vL);
 vec2 q=vW.xz*21.+vW.y*13.;vec3 Ns=normalize(N+(vec3(vn(q),vn(q+17.),vn(q+31.))-.5)*.13);vec3 a=vec3(0);float ro=.4,ao=1.,co=0.;vec3 Nr=N;
 if(vT<.25){vec4 c=textureLod(uS0,uv,0.);Nr=normalize(N+mat3(modelMatrix)/sz*c.xyz*.62);a=mix(vec3(.060,.105,.030),vec3(.150,.225,.060),c.w*.45+.7*(k.x-.25)+.3*(k.y-.4));a=mix(a,vec3(.27,.34,.13),smoothstep(.72,.80,k.z)*.45);ro=.32;co=.5;ao=.72+.28*c.w;}
 else if(fl){a=vA*(.95+.1*k.z);ro=.34;co=.3;}else{a=vA*(.55+.9*k.w);ro=.42;co=.2;}
 vec3 s=sandC(vW.xz+vW.y*.7,length(uEye-vW)*uTex);a=mix(s,a,r);N=normalize(mix(Ns,Nr,r));ro=mix(.95,ro,r);co*=r;ao=mix(1.,ao,r);
 float sh=shadow(vW+N*.02,.0014,.0016),nl=max(dot(N,uSun),0.);float low=mix(.55,1.,smoothstep(.0,.55,vW.y-sandT(vW.xz)));vec3 bounce=uSunC*vec3(.62,.58,.53)*.17*sat(.6-N.y);
 float so=fl?.22*r:0.;vec3 c=a*(uSunC*(nl*(1.-so)+so*sat((dot(N,uSun)+.7)/1.5))*sh+uAmb*ao*low*(.78+.22*N.y)+bounce*low);
 vec3 H=normalize(uSun+V);float a2=ro*ro*ro*ro,nh=max(dot(N,H),0.),D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));c+=uSunC*nl*sh*min(D,20.)*.045*.25*ao*r;vec3 R=reflect(-V,N);c+=uAmb*(.04+.96*pow(1.-max(dot(N,V),0.),5.))*(.4+co)*sat(R.y+.3)*ao*r;o=vec4(c,1.);}`
export const finalFS=`in vec2 v;out vec4 o;uniform sampler2D t;uniform float uTime,uExp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(t,v).rgb*uExp;vec2 u=v-.5;c*=1.-dot(u,u)*.22;c=c*(1.+c*.045)/(1.+c*.32)*1.16;c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.28);c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.010;o=vec4(clamp(c,0.,1.),1.);}`
