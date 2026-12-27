// shared noise, small and safe
export const NOISE=/*glsl*/`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+1.7;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const SKY=/*glsl*/`
const float RP=6371e3,RA=6471e3;const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=21e-6;
vec2 rsi(vec3 o,vec3 d,float r){float b=dot(d,o),c=dot(o,o)-r*r,q=b*b-c;if(q<0.)return vec2(1e5,-1e5);q=sqrt(q);return vec2(-b-q,-b+q);}
vec3 atmo(vec3 d,vec3 s,float sun,float haze){d.y=max(d.y,.004);d=normalize(d);vec3 o=vec3(0,RP+60.,0);float t1=rsi(o,d,RA).y,ds=t1/18.,t=0.,oR=0.,oM=0.;vec3 R=vec3(0),M=vec3(0);float bm=BM*haze;
 for(int i=0;i<18;i++){vec3 p=o+d*(t+ds*.5);float h=length(p)-RP,dR=exp(-h/8000.)*ds,dM=exp(-h/1200.)*ds;oR+=dR;oM+=dM;float tl=rsi(p,s,RA).y/7.,l=0.,lR=0.,lM=0.;
  for(int j=0;j<7;j++){float hl=length(p+s*(l+tl*.5))-RP;hl=max(hl,-2500.);lR+=exp(-hl/8000.)*tl;lM+=exp(-hl/1200.)*tl;l+=tl;}
  vec3 oz=vec3(.65e-6,1.881e-6,.085e-6)*3.;vec3 a=exp(-(BR*(oR+lR)+oz*(oR+lR)*.6+bm*1.1*(oM+lM)));R+=dR*a;M+=dM*a;t+=ds;}
 float m=dot(d,s),m2=1.+m*m,g=.76;vec3 r=.0596831*m2*BR*R+.1193662*((1.-g*g)*m2)/(pow(1.+g*g-2.*g*m,1.5)*(2.+g*g))*bm*M;return r*sun;}
`;
export const AGX=/*glsl*/`
vec3 agxC(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
vec3 agx(vec3 c,float sat,float pw){const mat3 I=mat3(vec3(.856627153315983,.137318972929847,.11189821299995),vec3(.0951212405381588,.761241990602591,.0767994186031903),vec3(.0482516061458583,.101439036467562,.811302368396859));
 const mat3 O=mat3(vec3(1.1271005818144368,-.1413297634984383,-.14132976349843826),vec3(-.11060664309660323,1.157823702216272,-.11060664309660294),vec3(-.016493938717834573,-.016493938717834257,1.2519364065950405));
 c=mat3(.6274039,.0690973,.0163914,.3292830,.9195404,.0880133,.0433131,.0113623,.8955953)*c;c=I*max(c,0.);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);c=agxC(c);c=pow(max(c,0.),vec3(pw));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*sat;c=O*c;c=pow(max(c,0.),vec3(2.2));
 c=mat3(1.6604910,-.1245505,-.0181508,-.5876411,1.1328999,-.1005789,-.0728499,-.0083494,1.1187297)*c;return clamp(c,0.,1.);}
`;
