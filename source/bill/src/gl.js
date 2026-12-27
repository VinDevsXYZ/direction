// The scan. Every soft part is a closed shape with a density. Adding up (way out - way in) x density along each line of sight
// gives the same picture an x-ray machine makes, so the view and the flat slice are always the same model.
const VS=`#version 300 es
layout(location=0)in vec4 aP;layout(location=1)in vec2 aN;layout(location=2)in vec3 aC;
uniform mat4 VP;out vec3 wp,nn,bk;
void main(){wp=aP.xyz*${(32767/8191*7).toFixed(6)};vec3 n=vec3(aN,1.-abs(aN.x)-abs(aN.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);nn=n;bk=aC*aC*1.6;gl_Position=VP*vec4(wp,1.);}`;
const H=`#version 300 es
precision highp float;precision highp int;in vec3 wp,nn,bk;out vec4 o;uniform vec3 eye;uniform vec4 pl;uniform vec2 res;uniform float sd,t0;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
const vec3 LP[4]=vec3[4](vec3(-13,12,15),vec3(16,3,9),vec3(0,9,-15),vec3(0,-12,12)),LT[4]=vec3[4](vec3(0),vec3(0),vec3(0),vec3(0,-1,0)),LC[4]=vec3[4](vec3(1,.97,.93)*13.,vec3(.72,.88,1)*8.,vec3(.62,.82,1)*9.,vec3(.8,.9,1)*2.6);
const vec2 LS[4]=vec2[4](vec2(5.5,4),vec2(2,7),vec2(8,2.5),vec2(6,3));
vec3 wet(vec3 p,vec3 n,vec3 v,float r){vec3 d=reflect(-v,n),c=vec3(.012,.03,.055)+vec3(.03,.06,.1)*max(d.y,0.);
 for(int i=0;i<4;i++){vec3 z=normalize(LT[i]-LP[i]),x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x);float k=dot(d,-z);if(k<.02)continue;float t=dot(LP[i]-p,-z)/k;vec3 q=p+d*t-LP[i];if(t<0.)continue;vec2 a=abs(vec2(dot(q,x),dot(q,y)))-LS[i];float b=r*t+.05;vec2 e=smoothstep(b,-b,a);c+=LC[i]*e.x*e.y;}
 return c*(.04+.96*pow(1.-max(dot(n,v),0.),5.));}`;
const SOLID=H+`uniform float al;
void main(){if(h1(vec3(gl_FragCoord.xy,sd*61.7))>al)discard;vec3 v=normalize(eye-wp),n=normalize(nn);
 // fine growth lines and pits of real enamel, only in the wet highlight
 vec3 q=wp*9.;float a=ns(q),e=.06;vec3 g=vec3(ns(q+vec3(e,0,0))-a,ns(q+vec3(0,e,0))-a,ns(q+vec3(0,0,e))-a)/e;q=wp*vec3(3.,34.,3.);float a2=ns(q);vec3 g2=vec3(0,ns(q+vec3(0,e*4.,0))-a2,0)/(e*4.);vec3 m=normalize(n-(g-n*dot(g,n))*.05-(g2-n*dot(g2,n))*.03);
 float lum=dot(bk,vec3(.3,.6,.1)),oc=smoothstep(.02,.30,lum);vec3 c=bk*(.93+.14*ns(wp*5.));
 c+=wet(wp,m,v,.05)*oc*.85+wet(wp,n,v,.30)*oc*.35;float s=abs(dot(wp,pl.xyz)-pl.w);c+=vec3(.10,.75,1.)*exp(-s*s*1600.)*.9*step(0.,pl.w+90.);o=vec4(c,1.);}`;
const GLASS=H+`uniform sampler2D tD;uniform float zn,zf;uniform vec4 rho;uniform vec3 hot;uniform float fal;
void main(){vec2 u=gl_FragCoord.xy/res;float fd=rho.x!=0.?smoothstep(4.35,1.9,wp.y)*smoothstep(-6.6,-3.4,wp.z):1.;float z=texture(tD,u).r;z=z*2.-1.;float ez=2.*zn*zf/(zf+zn-z*(zf-zn));vec3 r=wp-eye;float d=length(r),cz=1./gl_FragCoord.w,sdist=ez*d/cz;float hid=step(sdist,d);float t=min(d,sdist)-t0;
 vec3 n=normalize(nn),v=-r/d;float s=gl_FrontFacing?-1.:1.,f=1.-abs(dot(n,v));vec4 c=vec4(rho.x*s*t*fd,rho.y*s*t,0.,rho.w*s*t*(fal>0.?exp(-dot(wp-hot,wp-hot)/(fal*fal)):1.));
 if(rho.z>0.&&hid<.5){vec3 nf=s<0.?n:-n;float w=dot(wet(wp,nf,v,rho.x!=0.?(s<0.?.10:.22):.42),vec3(.3,.6,.1));float q=abs(dot(wp,pl.xyz)-pl.w);c.z=fd*rho.z*(.012+.55*f*f*f+(s<0.?w*.9:w*.12)+exp(-q*q*1300.)*1.1);}
 o=c;}`;
const SLICE=`#version 300 es
precision highp float;in vec3 wp,nn,bk;out vec4 o;uniform vec4 rho;uniform vec4 pl;void main(){if(dot(wp,pl.xyz)>pl.w)discard;o=vec4(rho.x+rho.y,rho.w,0,0)*(gl_FrontFacing?-1.:1.);}`;
const FV=`#version 300 es
layout(location=0)in vec4 aP;out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}`;
const COMP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D tS,tG,tO;uniform vec2 res;uniform vec4 hs[3];uniform vec2 hr;uniform float xr,wt,tm;uniform vec4 bx;uniform vec2 sc;uniform float sw;
float h2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=(u-sc)*vec2(res.x/res.y,1.);vec4 s=texture(tS,u),g=texture(tG,u);
 vec3 bg=mix(vec3(.0035,.0125,.026),vec3(.0008,.0028,.0065),smoothstep(.1,1.05,length(p)))+vec3(.002,.012,.022)*exp(-dot(p,p)*3.);
 vec3 c=bg*(1.-s.a)+s.rgb;float bone=max(g.r,0.),x=max(g.g,0.),w=max(g.b,0.);
 c*=exp(-bone*.55*(1.-xr*.5));float b=1.-exp(-bone*1.15);c+=vec3(.045,.105,.155)*b*(1.-.35*b)*mix(1.,.55,xr)+vec3(.42,.78,1.)*w*.55;
 float d=1.-exp(-pow(x,.80)*.62);vec3 xc=mix(vec3(.05,.13,.20)*d*2.2,vec3(.86,.94,1.)*1.25,smoothstep(.10,.95,d))*d;c=mix(c,c*(1.-d*.75)+xc,step(.0001,x));
 float nv=max(g.a,0.);for(int i=0;i<3;i++){vec2 q=(u-hs[i].xy)*vec2(res.x/res.y,1.);float r=length(q),k=abs(hs[i].w),z=hs[i].z;vec3 hc=hs[i].w>0.?vec3(1.,.19,.045):vec3(.10,.62,1.);c+=hc*k*(mix(1.5,.34,xr)*exp(-r*r/(z*z*.16))+mix(.42,.50,xr)*exp(-r*r/(z*z))+.10*exp(-r/(z*1.6)));}
 vec3 nc=mix(vec3(.12,.66,1.),vec3(1.,.24,.06),hr.x);c+=nc*(1.-exp(-nv*3.))*hr.y;
 o=vec4(c,wt);}`;
const SHOW=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D tA,tO;uniform vec2 res;uniform float t,mode;uniform vec4 sl;uniform vec3 hx;
float h2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 agx(vec3 c){const mat3 I=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),U=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=clamp((log2(max(I*c,1e-10))+12.47393)/16.499999,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;const vec3 l=vec3(.2126,.7152,.0722);c=pow(max(c,0.),vec3(1.32));c=mix(vec3(dot(c,l)),c,1.35);return clamp(U*c,0.,1.);}
float sm(vec2 p){vec2 e=1./vec2(textureSize(tO,0));float a=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){float k=exp(-float(x*x+y*y)*.45);a+=texture(tO,p+vec2(x,y)*e*1.25).r*k;w+=k;}return a/w;}
float cn(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){vec2 f=fract(p),q=floor(p);f=f*f*(3.-2.*f);a+=w*mix(mix(h2(q),h2(q+vec2(1,0)),f.x),mix(h2(q+vec2(0,1)),h2(q+vec2(1,1)),f.x),f.y);p*=2.03;w*=.5;}return a;}
void main(){if(mode>.5){vec2 p=u;float v=sm(p);vec2 px=p*vec2(textureSize(tO,0));v=pow(max(v,0.),.8)*(.90+.20*cn(px*.09+sl.xy))+(cn(px*.35)-.47)*.075+.018;float gr=h2(px+t)-.5;v+=gr*.035;vec2 q=p-.5;v*=1.-dot(q,q)*.5;vec3 c=vec3(v)*vec3(.95,1.,1.03);
  vec2 d=p-hx.xy;float r=dot(d,d)/(sl.w*sl.w);vec3 hc=hx.z>0.?vec3(1.,.27,.12):vec3(.2,.75,1.);float k=abs(hx.z);c+=hc*k*(.95*exp(-r)+.25*exp(-r*.25));vec2 l=smoothstep(vec2(1.6)/sl.z,vec2(.4)/sl.z,abs(d));float gap=smoothstep(sl.w*1.1,sl.w*1.6,length(d));c+=vec3(.35,.8,.95)*max(l.x,l.y)*gap*.42*min(k*3.,1.);o=vec4(clamp(c,0.,1.),1.);return;}
 vec4 a=texture(tA,u);vec3 c=a.rgb/a.a;c=agx(c*1.7);c+=(h2(gl_FragCoord.xy+t)-.5)*.012;o=vec4(c,1.);}`;
export const M4={mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=a[i]*b[j*4]+a[i+4]*b[j*4+1]+a[i+8]*b[j*4+2]+a[i+12]*b[j*4+3];return o},
 look(e,c,u){const z=nrm(sub(e,c)),x=nrm(crs(u,z)),y=crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}};
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export async function load(url,c,say){let e;for(let k=0;k<4;k++){try{const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const rd=r.body.getReader(),ch=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;say&&say(.06+.74*Math.min(got/c.bytes,1))}
  const z=new Uint8Array(got);let p=0;for(const q of ch){z.set(q,p);p+=q.length}return await decode(z,c)}catch(x){e=x;await new Promise(r=>setTimeout(r,500*(k+1)))}}throw e}
async function decode(z,c){let raw=z;if(z[0]==31&&z[1]==139)raw=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const tick=()=>new Promise(r=>setTimeout(r,0)),n=c.nv;let q=0;const P=new Int16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4),I=new Uint32Array(c.ni);
 for(let k=0;k<3;k++){let a=0;const l=q,h=q+n;q+=2*n;for(let i=0;i<n;i++){const z=raw[l+i]|raw[h+i]<<8;a=a+((z>>>1)^-(z&1))|0;P[i*4+k]=a}}await tick();
 for(let k=0;k<2;k++){let a=0;for(let i=0;i<n;i++){a=a+raw[q++]&255;N[i*4+k]=a<<24>>24}}for(let k=0;k<3&&c.ns;k++){let a=0;for(let i=0;i<c.ns;i++){a=a+raw[q++]&255;C[i*4+k]=a}}await tick();
 let hw=0;const m=c.ni;for(let i=0;i<m;i++){const v=hw-(raw[q+i]|raw[q+m+i]<<8|raw[q+2*m+i]<<16);I[i]=v+c.v0;if(v==hw)hw++;if(i%200000==199999)await tick()}
 return{P,N,C,I}}
export async function make(cv,J,D,say=()=>{}){
 const g=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__still});if(!g||!g.getExtension('EXT_color_buffer_float'))throw new Error('nogl');
 const f32=!!g.getExtension('EXT_float_blend'),par=g.getExtension('KHR_parallel_shader_compile');
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x},start=(v,f)=>{const p=g.createProgram();p.b=sh(g.FRAGMENT_SHADER,f);g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,p.b);g.linkProgram(p);return p};
 const wait=async p=>{if(par)while(!g.getProgramParameter(p,par.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,12));if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('shader '+g.getShaderInfoLog(p.b)+g.getProgramInfoLog(p));const U={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i);U[a.name.replace('[0]','')]=g.getUniformLocation(p,a.name)}p.U=U;return p};
 const ps=[start(VS,SOLID),start(VS,GLASS),start(VS,SLICE),start(FV,COMP),start(FV,SHOW)];for(const p of ps){await wait(p);say(1/5)}const[pS,pG,pC,pM,pW]=ps;
 const vao=g.createVertexArray();g.bindVertexArray(vao);const buf=(l,s,t,w)=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,J.nv*w,g.STATIC_DRAW);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,t,true,w,0);return b};
 const bs=[buf(0,3,g.SHORT,8),buf(1,2,g.BYTE,4),buf(2,3,g.UNSIGNED_BYTE,4)],ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,J.ni*4,g.STATIC_DRAW);let have=0;
 const put=(d,c)=>{g.bindVertexArray(vao);[d.P,d.N,d.C].forEach((a,i)=>{g.bindBuffer(g.ARRAY_BUFFER,bs[i]);g.bufferSubData(g.ARRAY_BUFFER,c.v0*(i?4:8),a)});g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,c.i0*4,d.I);have=c.i0+c.ni;g.bindVertexArray(null)};put(D,J.chunks[0]);
 const ev=g.createVertexArray();
 const tex=(w,h,i,f,t,fl)=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texStorage2D(g.TEXTURE_2D,1,i,w,h);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,fl||g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return x};
 const fbo=(c,d)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);if(c)g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,c,0);if(d)g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,d,0);return f};
 let W=0,Hh=0,R=null;const NS=512,tO=tex(NS,NS,g.RGBA16F,0,0,g.LINEAR),fO=fbo(tO);
 const size=(w,h)=>{if(w==W&&h==Hh)return;W=w;Hh=h;if(R){for(const t of R.t)g.deleteTexture(t);for(const f of R.f)g.deleteFramebuffer(f)}
  const tS=tex(w,h,g.RGBA16F),tD=tex(w,h,g.DEPTH_COMPONENT24),tG=tex(w,h,f32?g.RGBA32F:g.RGBA16F),tA=tex(w,h,f32?g.RGBA32F:g.RGBA16F);R={tS,tD,tG,tA,fS:fbo(tS,tD),fG:fbo(tG),fA:fbo(tA)};R.t=[tS,tD,tG,tA];R.f=[R.fS,R.fG,R.fA]};
 const PT=J.parts.map(([name,kind,tooth,state,at,n])=>({name,kind,tooth,state,at:at*4,n}));let cnt=0;
 {const cen=k=>{const q=PT.find(p=>p.kind=='solid'&&p.tooth==k),m=[0,0,0];let c=0;for(let i=q.at/4;i<q.at/4+q.n;i+=9){const v=D.I[i]*4;m[0]+=D.P[v];m[1]+=D.P[v+1];m[2]+=D.P[v+2];c++}return m.map(x=>x/c/8191*7)},ce={};for(const p of PT)if(p.kind=='solid')ce[p.tooth]=cen(p.tooth);for(const p of PT)if(ce[p.tooth]&&p.kind!='bone'&&p.kind!='gum'&&p.kind!='mar'){p.far={};for(const f of[8,19,30]){const d=Math.hypot(...sub(ce[p.tooth],ce[f]));p.far[f]=d*d/3.2}}}
 const bind=(u,t,n)=>{g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(u,n)};
 // density of each part in this view: [bone and gum, tooth, surface light, nerve glow]
 const rho=(p,s)=>{const f=p.tooth==s.f?1:0,x=s.x,E=2.6,DN=.80,PU=.02;
  if(p.kind=='mar')return[-.34*(1-.5*x),0,.10*(1-.6*x),0];if(p.kind=='bone')return[.74*(1-.5*x),0,1*(1-.72*x),0];if(p.kind=='gum')return[.17*(1-.6*x),0,.16*(1-.8*x),0];
  const w=f?1:p.far==null?.3:.07+.33*Math.exp(-p.far[s.f]);if(p.kind=='solid'){const k=f?s.w[0]:1;return[0,E*w*k*x,(f?1.3:.22)*x*k,0]}if(p.kind=='den'){const k=f?s.w[0]:1;return[0,(DN-E)*w*k*x,0,0]}
  if(p.kind=='pul')return[0,(PU-DN)*w*x,f?.35*x:0,f?1.6*x:0];if(!f)return[0,0,0,0];const k=p.state==1?s.w[1]:s.w[2];
  if(p.kind=='enx')return[0,E*k*x,1.3*k*x,0];if(p.kind=='dnx')return[0,(DN-E)*k*x,0,0];if(p.kind=='soft')return[0,.05*s.w[1]*x,.7*s.w[1]*x,0];return[0,(p.tooth==30?3.1:2.95)*s.fill*x,(p.tooth==30?1.1:.45)*s.fill*x,0]};
 const SR={bone:.56,mar:-.24,gum:.13,solid:1,den:-.42,pul:-.40,enx:1,dnx:-.42,soft:.16,fill:1.25};
 const srho=(p,s)=>{const x=s.sx;let k=1;if('solid den'.includes(p.kind)&&p.tooth==s.f)k=1-x+x*s.w[0];else if(p.kind=='enx'||p.kind=='dnx')k=p.tooth==s.f?x*s.w[p.state]:0;else if(p.kind=='soft')k=p.tooth==s.f?x*s.w[1]:0;else if(p.kind=='fill')k=p.tooth==s.f?x*s.fill:0;return SR[p.kind]*k};
 const draw=p=>p.at/4<have&&g.drawElements(g.TRIANGLES,p.n,g.UNSIGNED_INT,p.at);
 function frame(s,k,n){ // k = how many pictures are already added together
  size(cv.width,cv.height);const a=W/Hh,jt=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=i/b|0}return r},jx=n>1?jt(k+1,2)-.5:0,jy=n>1?jt(k+1,3)-.5:0;
  const zn=4,zf=90,f=1/Math.tan(s.fov/2),fwd=nrm(sub(s.at,s.eye)),rx=nrm(crs(fwd,[0,1,0])),uy=crs(rx,fwd),la=k*2.399963,lr=Math.sqrt((k+.5)/n)*s.ap*(n>1?1:0),eye=add(add(s.eye,rx,Math.cos(la)*lr),uy,Math.sin(la)*lr);
  const V=M4.look(eye,s.at,[0,1,0]),P=new Float32Array([f/a,0,0,0,0,f,0,0,s.off[0]+jx*2/W,s.off[1]+jy*2/Hh,(zf+zn)/(zn-zf),-1,0,0,2*zf*zn/(zn-zf),0]),VP=M4.mul(P,V),dist=Math.hypot(...sub(s.at,s.eye));
  const com=p=>{g.useProgram(p);g.uniformMatrix4fv(p.U.VP,false,VP);g.uniform3fv(p.U.eye,eye);if(p.U.pl)g.uniform4fv(p.U.pl,s.line>.01?s.plane:[0,1,0,-99]);if(p.U.res)g.uniform2f(p.U.res,W,Hh);if(p.U.sd)g.uniform1f(p.U.sd,k+1)};
  g.viewport(0,0,W,Hh);g.bindVertexArray(vao);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.bindFramebuffer(g.FRAMEBUFFER,R.fS);g.clearColor(0,0,0,0);g.clearDepth(1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  if(s.x<.995){com(pS);g.uniform1f(pS.U.al,1-s.x);for(const p of PT)if(p.kind=='solid')draw(p)}
  g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.bindFramebuffer(g.FRAMEBUFFER,R.fG);g.clear(g.COLOR_BUFFER_BIT);com(pG);bind(pG.U.tD,R.tD,0);g.uniform1f(pG.U.zn,zn);g.uniform1f(pG.U.zf,zf);g.uniform1f(pG.U.t0,dist+(f32?0:jt(k+1,5)-.5));g.uniform3fv(pG.U.hot,s.hot);
  for(const p of PT){const r=rho(p,s);if(Math.abs(r[0])+Math.abs(r[1])+r[2]+r[3]<.002)continue;g.uniform4fv(pG.U.rho,r);g.uniform1f(pG.U.fal,p.kind=='pul'?s.reach:0);draw(p)}
  g.bindVertexArray(ev);g.bindFramebuffer(g.FRAMEBUFFER,R.fA);if(k==0)g.clear(g.COLOR_BUFFER_BIT);g.useProgram(pM);bind(pM.U.tS,R.tS,0);bind(pM.U.tG,R.tG,1);g.uniform2f(pM.U.res,W,Hh);g.uniform1f(pM.U.xr,s.x);g.uniform1f(pM.U.wt,1);g.uniform2f(pM.U.sc,.5-s.off[0]/2,.5-s.off[1]/2);
  g.uniform4fv(pM.U.hs,s.spots.flatMap(h=>{const c=proj(VP,h.p),d=Math.hypot(...sub(h.p,eye));return[c[0],c[1],h.r*f/d/2,h.k]}));g.uniform2f(pM.U.hr,s.warm,s.nerve);g.drawArrays(g.TRIANGLES,0,3);g.disable(g.BLEND);return VP}
 function slice(s,rect,t){ // one flat cut through the same model
  const pl=s.plane,w=[pl[0],pl[1],pl[2]],r=s.sr,up=crs(w,r),c=s.sc,h=s.sf/2;const VP=new Float32Array([r[0]/h,up[0]/h,-w[0]/40,0,r[1]/h,up[1]/h,-w[1]/40,0,r[2]/h,up[2]/h,-w[2]/40,0,-dot(r,c)/h,-dot(up,c)/h,dot(w,c)/40,1]);
  g.bindVertexArray(vao);g.bindFramebuffer(g.FRAMEBUFFER,fO);g.viewport(0,0,NS,NS);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.useProgram(pC);g.uniformMatrix4fv(pC.U.VP,false,VP);g.uniform4fv(pC.U.pl,pl);
  for(const p of PT){const v=srho(p,s);if(Math.abs(v)<.002)continue;g.uniform4f(pC.U.rho,v,0,0,0);draw(p)}g.disable(g.BLEND);
  const hp=proj(VP,s.hot);g.bindVertexArray(ev);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(...rect);g.useProgram(pW);bind(pW.U.tO,tO,1);bind(pW.U.tA,R.tA,0);g.uniform1f(pW.U.mode,1);g.uniform1f(pW.U.t,t%97);g.uniform4f(pW.U.sl,0,pl[3]*3,rect[2],.35/s.sf*1.1);g.uniform3f(pW.U.hx,hp[0],hp[1],s.shot);g.drawArrays(g.TRIANGLES,0,3)}
 function show(t){g.bindVertexArray(ev);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,Hh);g.useProgram(pW);bind(pW.U.tA,R.tA,0);bind(pW.U.tO,tO,1);g.uniform1f(pW.U.mode,0);g.uniform1f(pW.U.t,t%97);g.uniform2f(pW.U.res,W,Hh);g.drawArrays(g.TRIANGLES,0,3)}
 return{g,frame,slice,show,f32,put}}
export const proj=(m,p)=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5,(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5]};
