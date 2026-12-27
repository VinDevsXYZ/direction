// Draws one bent steel part, live, inside a workshop that was rendered once. Light, soft shadows and the reflection in the
// table are traced through the exact shape of the part, so they stay right at any size, any angle and halfway through the bend.
const CAMP=[.27,-.90,.285],CAMT=[0,0,.098];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nor=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const FW=nor(sub(CAMT,CAMP)),RT=nor(cross(FW,[0,0,1])),UP=cross(RT,FW),TH=18/48,TV=TH/1.5;
export const PLATE=1.5;
const V=`#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const f3=a=>`vec3(${a.map(v=>v.toFixed(6)).join(',')})`;
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;`;
const TRACE=HEAD+`
uniform sampler2D tW,tS,tR,tE,tP;uniform vec2 res,crop;uniform vec4 dim;uniform vec4 leg;uniform vec3 cs;uniform float phi,holes,seed,blend;uniform int spp;
// dim: foot length, upright length (flat parts), half width, thickness. leg: hole offsets. cs: cos, sin of the turn, shift to the middle
const vec3 CP=${f3(CAMP)},CR=${f3(RT)},CU=${f3(UP)},CF=${f3(FW)};const float TH=${TH.toFixed(6)},TV=${TV.toFixed(6)};
const vec3 SUN=normalize(vec3(-.835,.50,.232));const float PI=3.14159265;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
vec3 dec(vec4 c){vec3 y=c.rgb*c.rgb;return y/max(1.004-y,.004);}
float R0(){return dim.w*1.5;}
// flat sheet with rounded corners, holes and slightly rounded edges
float plate(float x,float y,float w,float L,float ho){float hx=L*.5+0.;vec2 q=abs(vec2(x-hx,y))-vec2(hx,dim.z)+.006;float a=length(max(q,0.))+min(max(q.x,q.y),0.)-.006;
 vec2 c=vec2(abs(x-hx),abs(y));vec2 hc=holes<1.5?vec2(0.):holes<2.5?vec2(0.,leg.z):vec2(ho,leg.z);a=max(a,.0065-length(c-hc));
 vec2 e=vec2(a,abs(w)-dim.w*.5)+.0007;return min(max(e.x,e.y),0.)+length(max(e,0.))-.0007;}
// same sheet, but it carries on past the bend side so the join has no edge
float plateJ(float x,float y,float w,float L,float ho){vec2 q=vec2(x-L,abs(y)-dim.z)+.006;float a=length(max(q,0.))+min(max(q.x,q.y),0.)-.006;vec2 c=vec2(abs(x-L*.5),abs(y));vec2 hc=holes<1.5?vec2(0.):holes<2.5?vec2(0.,leg.z):vec2(ho,leg.z);a=max(a,.0065-length(c-hc));vec2 e=vec2(a,abs(w)-dim.w*.5)+.0007;return min(max(e.x,e.y),0.)+length(max(e,0.))-.0007;}
float mapL(vec3 p,out vec3 s){ // s: place along the sheet, across it, through it
 p.x+=cs.z;float R=R0(),t=dim.w;float c=cos(phi),n=sin(phi);vec2 O=vec2(0.,R+t*.5);vec2 q=p.xz-O;float d=1e3;s=vec3(0.);
 if(p.x>=0.){float w=p.z-t*.5;d=plateJ(p.x,p.y,w,dim.x,leg.x);s=vec3(-p.x,p.y,w);}
 vec2 e=vec2(-c,n),m=vec2(n,c),P1=O-m*R;vec2 r=p.xz-P1;float ux=dot(r,e);
 if(ux>=0.&&(phi>.001||p.x<0.)){float w=dot(r,m),k=plateJ(ux,p.y,w,dim.y,leg.y);if(k<d){d=k;s=vec3(R*phi+ux,p.y,w);}}
 if(p.x<0.&&ux<0.&&phi>.001){float th=atan(-q.x,-q.y);if(th>0.&&th<phi+.001){float w=R-length(q);vec2 z=vec2(abs(p.y)-dim.z,abs(w)-t*.5)+.0007;float k=min(max(z.x,z.y),0.)+length(max(z,0.))-.0007;if(k<d){d=k;s=vec3(R*th,p.y,w);}}}
 return d;}
vec3 toL(vec3 p){return vec3(p.x*cs.x+p.y*cs.y,-p.x*cs.y+p.y*cs.x,p.z);}vec3 toW(vec3 p){return vec3(p.x*cs.x-p.y*cs.y,p.x*cs.y+p.y*cs.x,p.z);}
uniform vec3 bLo,bHi;
vec2 bx(vec3 o,vec3 d){vec3 i=1./(d+sign(d)*1e-7+1e-9),a=(bLo-o)*i,b=(bHi-o)*i,mn=min(a,b),mx=max(a,b);return vec2(max(max(mn.x,mn.y),mn.z),min(min(mx.x,mx.y),mx.z));}
bool hit(vec3 o,vec3 d,int N,out float t){vec2 b=bx(o,d);t=max(b.x,0.);if(b.y<t)return false;vec3 s;for(int i=0;i<N;i++){float k=mapL(o+d*t,s);if(k<.00006+t*.00006)return true;t+=k*.92;if(t>b.y)return false;}return false;}
vec3 nrm(vec3 p){vec3 s;vec2 e=vec2(1,-1)*.00018;return normalize(e.xyy*mapL(p+e.xyy,s)+e.yyx*mapL(p+e.yyx,s)+e.yxy*mapL(p+e.yxy,s)+e.xxx*mapL(p+e.xxx,s));}
vec3 env(vec3 d,float l){return max(textureLod(tE,vec2(atan(d.x,d.y)/(2.*PI)+.5,.5-asin(clamp(d.z,-1.,1.))/PI),l).rgb,0.);}
vec2 plateUV(vec3 p){vec3 r=p-CP;float z=dot(r,CF);return z<.02?vec2(-1.):vec2(dot(r,CR)/z/TH,dot(r,CU)/z/TV)*.5+.5;}
// is the sun let in at this point, or is a window bar in the way
float pane(vec3 p){float t=(-3.05-p.x)/SUN.x;vec3 q=p+SUN*t;float y=mod(q.y+.1,1.2);y=min(y,1.2-y);float z=min(abs(q.z-1.5),min(abs(q.z-.03),abs(q.z-2.32)));return smoothstep(.028,.045,y)*smoothstep(.024,.042,z)*step(.0,q.z);}
vec3 tableCol(vec3 p,float l){vec2 v=plateUV(p);if(v.x<0.||v.x>1.||v.y<0.||v.y>1.)return env(vec3(0.,0.,-1.),4.);v.y=1.-v.y;return dec(textureLod(tW,v,l))+dec(textureLod(tS,v,l))+dec(textureLod(tR,v,l));}
struct M{vec3 f0;float r;vec3 n;float df;};
M surf(vec3 p,vec3 n,vec3 s){M m;m.n=n;float face=smoothstep(.0011,.0003,dim.w*.5-abs(s.z));vec2 q=s.xy+vec2(3.1,1.7)+step(0.,s.z)*5.;
 // mill scale: the dark blue skin that hot rolled plate comes with
 float a=fb(q*17.),b=fb(q*62.+a*2.),sp=smoothstep(.60,.78,fb(q*150.));vec3 sc=mix(vec3(.150,.165,.198),vec3(.255,.262,.285),smoothstep(.30,.68,a));sc=mix(sc,vec3(.27,.225,.19),smoothstep(.52,.78,b)*.24);sc=mix(sc,vec3(.40,.40,.41),sp*.45);
 float roll=vn(vec2(q.x*9.,q.y*900.))*.5+vn(vec2(q.x*22.,q.y*2100.))*.5;
 float L0=dim.x,L1=dim.y,bl=R0()*phi;float eu=min(min(s.x+L0,1e3),(R0()*phi+L1)-s.x);float ed=min(eu,dim.z-abs(s.y));vec2 c0=vec2(abs(s.x+L0*.5),abs(s.y)),c1=vec2(abs(s.x-bl-L1*.5),abs(s.y));vec2 h0=holes<1.5?vec2(0.):holes<2.5?vec2(0.,leg.z):vec2(leg.x,leg.z),hh=holes<1.5?vec2(0.):holes<2.5?vec2(0.,leg.z):vec2(leg.y,leg.z);float dh=min(length(c0-h0),length(c1-hh))-.0065;ed=min(ed,dh);
 // the laser leaves a thin tinted line beside each cut
 vec3 tint=mix(vec3(.27,.225,.17),vec3(.16,.185,.29),smoothstep(.0008,.0022,ed+(a-.5)*.0012));sc=mix(tint,sc,smoothstep(.0012,.0046,ed+(b-.5)*.0016));
 // cut faces: bright metal with fine lines from the beam, straight at the top and dragging behind lower down
 float al=(abs(n.y)>.7||dh<.002?s.x:s.y);if(dh<.002)al=atan(s.y,s.x)*.02+dh;float ln=vn(vec2((al+s.z*s.z*9.)*1500.,s.z*50.))*.6+vn(vec2(al*420.,s.z*160.))*.4;vec3 ct=mix(vec3(.46,.455,.445),vec3(.62,.615,.605),ln)*mix(.78,1.,smoothstep(-.5,.5,s.z/dim.w));
 m.f0=mix(ct,sc,face);m.r=mix(.30+.12*ln,.34+.22*a+.10*b-.08*sp,face);m.df=mix(.10,.42,face)*.5;
 float w=mix(.05,.026,face);float g=mix(ln,roll,face)-.5;vec3 tg=normalize(cross(n,abs(n.z)<.9?vec3(0,0,1):vec3(1,0,0)));m.n=normalize(n+tg*g*w+(vec3(vn(q*320.),vn(q*320.+9.),vn(q*320.+17.))-.5)*.035*face);return m;}
vec3 lite(vec3 o,vec3 d,float l){ // what a ray from the part sees: itself, the table or the room
 float t;if(hit(o,d,26,t)){vec3 s,q=o+d*t;vec3 n=nrm(q);return env(toW(n),6.)*vec3(.20,.21,.23);}
 vec3 w=toW(d);if(w.z<-.02){vec3 p=toW(o);float k=-p.z/w.z;vec3 q=p+w*k;if(abs(q.x)<.78&&abs(q.y)<.58){vec2 v=toL(q).xy;float g=length(max(abs(v-(bLo.xy+bHi.xy)*.5)-(bHi.xy-bLo.xy)*.5,0.));return tableCol(q,min(l+1.5,7.))*mix(.22,1.,smoothstep(-.004,.09,g));}}
 return env(w,l);}
vec3 basis(vec3 n,vec3 v){vec3 a=normalize(cross(n,abs(n.z)<.9?vec3(0,0,1):vec3(1,0,0)));return normalize(a*v.x+cross(n,a)*v.y+n*v.z);}
vec3 shade(vec3 o,vec3 d,float t,vec4 r,vec2 r2){vec3 p=o+d*t,s;mapL(p,s);vec3 n=nrm(p);M m=surf(p,n,s);vec3 q=p+n*.0005,V=-d;float nv=max(dot(m.n,V),.03);
 float a=m.r*m.r;float ct=sqrt((1.-r.x)/(1.+(a*a-1.)*r.x)),st=sqrt(max(1.-ct*ct,0.));vec3 H=basis(m.n,vec3(st*cos(r.y*2.*PI),st*sin(r.y*2.*PI),ct));vec3 L=reflect(d,H);if(dot(L,n)<.01)L=normalize(L+n*(.02-dot(L,n)));
 vec3 F=m.f0+(1.-m.f0)*pow(1.-max(dot(H,V),0.),5.);float k=a*.5+.02,G=max(dot(m.n,L),.0);G=G/(G*(1.-k)+k);vec3 c=lite(q,L,1.4+m.r*5.)*F*G;
 float cz=sqrt(1.-r.z),sz=sqrt(r.z);vec3 D=basis(m.n,vec3(sz*cos(r.w*2.*PI),sz*sin(r.w*2.*PI),cz));if(dot(D,n)<.01)D=n;c+=lite(q,D,5.)*m.f0*m.df;
 vec3 sl=toL(normalize(SUN+(vec3(r2,fract(r2.x+r2.y*7.))-.5)*.022));float nl=dot(m.n,sl);if(nl>0.&&dot(n,sl)>0.){float z;if(!hit(q,sl,34,z)){vec3 h=normalize(sl+V);float nh=max(dot(m.n,h),0.),dd=nh*nh*(a*a-1.)+1.;float sp=a*a/(PI*dd*dd)/(4.*mix(nv*max(nl,.05),1.,.12));c+=vec3(1.,.80,.56)*15.*pane(toW(q))*nl*(m.f0*min(sp,14.)+m.f0*m.df*.32);}}
 return min(c,vec3(14.));}
void main(){vec3 sum=vec3(0.);float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 for(int i=0;i<spp;i++){float k=seed*float(spp)+float(i);vec4 r=fract(vec4(h2(gl_FragCoord.xy+.5),h2(gl_FragCoord.yx+31.7))+k*vec4(.7548776662,.5698402910,.8191725134,.6710436067));vec2 r2=fract(vec2(ig,h1(gl_FragCoord.xy*1.7))+k*vec2(.6180339887,.3247179572));
  vec2 j=fract(vec2(.5)+k*vec2(.7548776662,.5698402910));vec2 v=(gl_FragCoord.xy+j-.5)/res*2.-1.;v*=crop;vec3 rd=normalize(CF+CR*v.x*TH+CU*v.y*TV);vec3 o=toL(CP),d=toL(rd);float t;vec3 c;
  if(hit(o,d,90,t))c=shade(o,d,t,r,r2);
  else{vec2 pv=vec2(v.x,-v.y)*.5+.5;vec3 W=dec(textureLod(tW,pv,0.)),S=dec(textureLod(tS,pv,0.)),R=dec(textureLod(tR,pv,0.));c=W+S+R;float z=-CP.z/rd.z;vec3 p=CP+rd*z;
   if(rd.z<0.&&abs(p.x)<.8&&abs(p.y)<.6&&dot(p.xy,p.xy)<.36){vec3 q=toL(p)+vec3(0,0,.0004);float zz;
    float vs=hit(q,toL(normalize(SUN+(vec3(r2,fract(r2.x+r2.y*7.))-.5)*.022)),40,zz)?0.:1.;
    float a=.075,ct=sqrt((1.-r.x)/(1.+(a*a-1.)*r.x)),st=sqrt(max(1.-ct*ct,0.));vec3 H=vec3(st*cos(r.y*2.*PI),st*sin(r.y*2.*PI)*1.5,ct);H=normalize(H);vec3 L=reflect(rd,H);L.z=abs(L.z)+.001;
    float rf=1.;vec3 ad=vec3(0.);vec3 ld=toL(normalize(L));if(hit(q,ld,40,zz)){vec3 h=q+ld*zz,s;mapL(h,s);vec3 n=nrm(h);rf=.13;vec3 f=abs(s.z)>dim.w*.5-.001?vec3(.23,.24,.265):vec3(.52,.50,.48);float nl=max(dot(n,toL(SUN)),0.);ad=(env(toW(reflect(ld,n)),4.5)*f+env(toW(n),6.)*f*.25+vec3(1.,.8,.56)*nl*f*1.2)*.46;}
    float cz=sqrt(1.-r.z),sz=sqrt(r.z);float df=hit(q,toL(vec3(sz*cos(r.w*2.*PI),sz*sin(r.w*2.*PI),cz)),22,zz)?.12:1.;float kk=mix(rf,df,.34);c=S*vs*mix(1.,df,.25)+(W+R)*kk+ad;}}
  sum+=c;}
 sum/=float(spp);if(any(isnan(sum))||any(isinf(sum)))sum=vec3(0.);o=vec4(mix(texelFetch(tP,ivec2(gl_FragCoord.xy),0).rgb,sum,blend),1.);}`;
const SHOW=HEAD+`uniform sampler2D tC,tW,tR;uniform vec2 crop,px;uniform float t;
vec3 dec(vec4 c){vec3 y=c.rgb*c.rgb;return y/max(1.004-y,.004);}
vec3 agx(vec3 c){const mat3 I=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),U=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=clamp((log2(max(I*c,1e-10))+12.47393)/16.499999,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;const vec3 l=vec3(.2126,.7152,.0722);c=pow(max(c,0.),vec3(1.25));c=mix(vec3(dot(c,l)),c,1.28);return clamp(U*c,0.,1.);}
void main(){vec3 c=texture(tC,u).rgb;vec3 n=(texture(tC,u+vec2(px.x,0)).rgb+texture(tC,u-vec2(px.x,0)).rgb+texture(tC,u+vec2(0,px.y)).rgb+texture(tC,u-vec2(0,px.y)).rgb)*.25;c=clamp(c+(c-n)*.3,min(c,n)*.8,max(c,n)*1.25);
 vec2 v=(u*2.-1.)*crop;v=vec2(v.x,-v.y)*.5+.5;vec3 g=max(dec(textureLod(tW,v,5.))-1.1,0.)*.6+max(dec(textureLod(tW,v,6.5))-.8,0.)*.4;c+=g*.10; // the window is the only thing that glows
 vec2 q=u-.5;c*=1.12*(1.-dot(q,q)*.34);c=agx(c);c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)*.012;o=vec4(c,1.);}`;
export async function make(cv,base,say=()=>{}){
 const g=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__still});if(!g||!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw new Error('nogl');g.getExtension('OES_texture_float_linear');
 const par=g.getExtension('KHR_parallel_shader_compile');
 const sh=(ty,s)=>{const x=g.createShader(ty);g.shaderSource(x,s);g.compileShader(x);return x};
 const start=fs=>{const p=g.createProgram();p.a=sh(g.VERTEX_SHADER,V);p.b=sh(g.FRAGMENT_SHADER,fs);g.attachShader(p,p.a);g.attachShader(p,p.b);g.bindAttribLocation(p,0,'p');g.linkProgram(p);return p};
 const wait=async p=>{if(par)while(!g.getProgramParameter(p,par.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,16));if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('shader '+g.getShaderInfoLog(p.b)+g.getProgramInfoLog(p));const U={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i);U[a.name]=g.getUniformLocation(p,a.name)}p.U=U;return p};
 const pT=start(TRACE),pS=start(SHOW);let done=0;const step=()=>say(.1+.6*(++done/5));
 const img=async n=>{let e;for(let k=0;k<3;k++){try{const r=await fetch(base+n);if(!r.ok)throw new Error(n+r.status);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});step();return b}catch(x){e=x;await new Promise(r=>setTimeout(r,500*(k+1)))}}throw e};
 const I=await Promise.all(['win.webp','sun.webp','rest.webp','env.png'].map(img));
 const tex=(b,mip)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,b);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
 const tW=tex(I[0]),tS=tex(I[1]),tR=tex(I[2]);
 // room around the part, as real light values
 const c2=document.createElement('canvas');c2.width=I[3].width;c2.height=I[3].height;const x2=c2.getContext('2d',{willReadFrequently:true});x2.drawImage(I[3],0,0);const D=x2.getImageData(0,0,c2.width,c2.height).data,F=new Float32Array(D.length);for(let i=0;i<D.length;i++){if(i%4==3){F[i]=1;continue}const y=(D[i]/255)**2;F[i]=y/Math.max(1.004-y,.004)}
 const tE=g.createTexture();g.bindTexture(g.TEXTURE_2D,tE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,c2.width,c2.height,0,g.RGBA,g.FLOAT,F);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);
 await wait(pT);say(.8);await wait(pS);say(.88);
 const vb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 let w=0,h=0,A,B,cx=1,cy=1,n=0,sd=0;const rt=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,w,h,0,g.RGBA,g.HALF_FLOAT,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}};
 const bind=(u,t,k)=>{g.activeTexture(g.TEXTURE0+k);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(u,k)};
 const api={g,size(W,H,view){if(W!==w||H!==h){w=W;h=H;cv.width=W;cv.height=H;for(const r of[A,B])if(r){g.deleteTexture(r.t);g.deleteFramebuffer(r.f)}A=rt();B=rt();n=0}const a=W/H;cx=1;cy=1;if(a<PLATE)cx=a/PLATE;else cy=PLATE/a;cx*=view;cy*=view},
  shape(p){const m=1e-3,t=p.t*m,Lf=(p.a-2*p.t)*m,Lu=(p.b-2*p.t)*m,W=p.w*m/2,ph=p.phi,R=t*1.5;const c=Math.cos(ph),s=Math.sin(ph);const ex=[-R*s,t/2+R-R*c];const pts=[[Lf,0],[Lf,t],[0,0],[0,t]];for(const k of[0,Lu])for(const q of[-t/2,t/2])pts.push([ex[0]-c*k+s*q,ex[1]+s*k+c*q]);for(let i=1;i<4;i++){const a=ph*i/4;pts.push([-(R+t/2)*Math.sin(a),t/2+R-(R+t/2)*Math.cos(a)])}const X=pts.map(q=>q[0]),Z=pts.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),z1=Math.max(...Z),mid=(x0+x1)/2;
   api.s={Lf,Lu,W,t,ph,mid,yaw:p.yaw,R,ex,x0:x0-mid,x1:x1-mid,z1,h:p.h,oa:Lf/2-.018,ob:Lu/2-.018,ow:W-.020};n=0},
  frame(moving,spp){const s=api.s;g.disable(g.BLEND);g.viewport(0,0,w,h);g.useProgram(pT);const U=pT.U;bind(U.tW,tW,0);bind(U.tS,tS,1);bind(U.tR,tR,2);bind(U.tE,tE,3);bind(U.tP,B.t,4);g.uniform2f(U.res,w,h);g.uniform2f(U.crop,cx,cy);g.uniform4f(U.dim,s.Lf,s.Lu,s.W,s.t);g.uniform4f(U.leg,s.oa,s.ob,s.ow,0);g.uniform3f(U.cs,Math.cos(s.yaw),Math.sin(s.yaw),s.mid);g.uniform1f(U.phi,s.ph);g.uniform1f(U.holes,s.h/2);g.uniform1f(U.seed,sd++%4096);g.uniform1i(U.spp,spp);const e=.0012;g.uniform3f(U.bLo,s.x0-e,-s.W-e,-e);g.uniform3f(U.bHi,s.x1+e,s.W+e,s.z1+e);n++;g.uniform1f(U.blend,moving?(api.warm?.72:1):1/n);api.warm=true;
   g.bindFramebuffer(g.FRAMEBUFFER,A.f);g.drawArrays(g.TRIANGLES,0,3);g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(pS);const Q=pS.U;bind(Q.tC,A.t,0);bind(Q.tW,tW,1);g.uniform2f(Q.crop,cx,cy);g.uniform2f(Q.px,1/w,1/h);g.uniform1f(Q.t,sd%64);g.drawArrays(g.TRIANGLES,0,3);[A,B]=[B,A];return n},
  get n(){return n},done:()=>new Promise(r=>{const s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();const t=performance.now(),f=()=>{const k=g.clientWaitSync(s,0,0);if(k===g.ALREADY_SIGNALED||k===g.CONDITION_SATISFIED||performance.now()-t>4000){g.deleteSync(s);r()}else setTimeout(f,8)};f()}),
  // where a point of the part lands on screen, 0 to 1
  at(x,y,z){const s=api.s,c=Math.cos(s.yaw),n=Math.sin(s.yaw),X=x-s.mid,p=[X*c-y*n,X*n+y*c,z],r=sub(p,CAMP),d=dot(r,FW);return[dot(r,RT)/d/TH/cx*.5+.5,.5-dot(r,UP)/d/TV/cy*.5]}};
 return api}
