import {MeshoptDecoder as MD} from 'meshoptimizer/decoder';
import INFO from '../out/info.json';
const {PI,sin,cos,min,max,hypot,abs,tan}=Math;
const ZP=.0762,LIFT={plastic:.005,alu:.005,steel:-.004},PX=.018;
/* tiny maths, column major */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,a,n,z)=>{const t=1/tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const look=(e,t)=>{let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]],l=hypot(...z);z=z.map(v=>v/l);let x=[-z[1],z[0],0];l=hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])};
const COMMON=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D uEnv;uniform float uSH[9];uniform vec3 uEye;
float sh0(vec3 n){return max(uSH[0]+uSH[1]*n.x+uSH[2]*n.y+uSH[3]*n.z+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*n.z*n.x+uSH[7]*(n.x*n.x-n.y*n.y)+uSH[8]*(3.*n.z*n.z-1.),.05);}
vec3 tile(vec3 d,float k){float u=atan(d.y,d.x)/6.2831853+.5,v=clamp(acos(clamp(d.z,-1.,1.))/3.14159265,.5/128.,1.-.5/128.);u=clamp(u,.5/256.,1.-.5/256.);vec3 c=textureLod(uEnv,vec2(u,(v+k)/5.),0.).rgb;return c*c*14.;}
vec3 env(vec3 d,float r){float l=r<.28?r/.28:r<.42?1.+(r-.28)/.14:r<.58?2.+(r-.42)/.16:3.+min((r-.58)/.22,1.);float a=min(floor(l),3.);return mix(tile(d,a),tile(d,a+1.),l-a);}
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 grad(vec3 p,float e){float a=ns(p);return vec3(ns(p+vec3(e,0,0))-a,ns(p+vec3(0,e,0))-a,ns(p+vec3(0,0,e))-a);}
vec3 tone(vec3 c){c*=.60;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));const float s=.76;if(p>s){float d=1.-s,np=1.-d*d/(p+d-s);c*=np/p;float g=1.-1./(.15*(p-np)+1.);c=mix(c,vec3(np),g);}return mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));}
`;
const VP=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in float e;layout(location=2) in float m;layout(location=3) in vec2 n;
uniform mat4 uVP;uniform vec3 uOff;uniform float uMir;out vec3 vp,vo,vn;out float ve;flat out int vm;
void main(){vo=p*.01;vec3 w=vo*.001+uOff;vp=w;vec3 q=w;if(uMir>0.)q.z=2.*${ZP}-q.z;gl_Position=uVP*vec4(q,1.);vec3 k=vec3(n/32767.,0.);k.z=1.-abs(k.x)-abs(k.y);if(k.z<0.)k.xy=(1.-abs(k.yx))*vec2(k.x>=0.?1.:-1.,k.y>=0.?1.:-1.);vn=normalize(k);ve=e;vm=int(m+.5);}`;
const FP=COMMON+`in vec3 vp,vo,vn;in float ve;flat in int vm;uniform float uCut,uSide,uGlow,uMir;out vec4 o;
void main(){float s=(vp.x-uCut)*uSide;if(s<0.)discard;
vec3 N=normalize(vn),V=normalize((uMir>0.?vec3(uEye.xy,2.*${ZP}-uEye.z):uEye)-vp);if(dot(N,V)<-.12&&!gl_FrontFacing)N=-N;
float E=ve*ve*2.2,occ=clamp(E/sh0(N),0.,1.);vec3 F0,al=vec3(0);float r,fz=length(fwidth(vo));
float near=1.-smoothstep(.35,1.4,fz);
if(vm==0){al=vec3(.017,.018,.019)*(.85+.3*ns(vo*.09));F0=vec3(.045);r=.40+.10*ns(vo*.06+7.);N=normalize(N-grad(vo*1.7,.5)*.10*near);}
else if(vm==1){F0=vec3(.735,.745,.755)*(.88+.14*ns(vo*.05));float top=smoothstep(149.55,149.8,vo.z)*step(.96,N.z);r=mix(.36+.10*ns(vo*.08),.25,top);N=normalize(N-mix(grad(vo*1.05,.5)*.34*near+grad(vo*.12,.3)*.05,vec3(sin(length(vo.xy-vec2(-40.,-260.))*2.6)*.035*(1.-smoothstep(.2,.7,fz)),0.,0.),top));}
else if(vm==2){float b=ns(vo*.035);F0=vec3(.50,.51,.525)*(.86+.2*b);r=.27+.13*ns(vo*.05+3.)+.05*b;N=normalize(N-grad(vo*.5,.5)*.03*near);}
else{F0=vec3(.62,.62,.61);r=.27+.08*ns(vo*.3);}
float nv=max(dot(N,V),.02);vec3 R=reflect(-V,N);float g=pow(1.-nv,5.);vec3 F=F0+(max(vec3(1.-r),F0)-F0)*g*.9;
float so=vm==0?mix(occ*occ,occ,.5):smoothstep(.12,.98,occ);vec3 c=al*E*4.6+env(R,r)*F*so;if(vm>0)c+=F0*E*.20*(1.-so*.6);
float L=exp(-s*900.)*uGlow;c=c*(1.-.6*L)+vec3(.18,1.,.42)*L*2.2;o=vec4(tone(c),1.);}`;
const VS=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 t;uniform mat4 uVP;out vec3 vp,vn;out vec2 vt;void main(){vp=p;vn=n;vt=t;gl_Position=uVP*vec4(p,1.);}`;
// the scale: 0 painted body, 1 steel plate, 2 display, 3 rubber
const FS=COMMON+`in vec3 vp,vn;in vec2 vt;uniform int uK;uniform sampler2D uA,uB,uLcd,uRef;uniform float uMixCut;uniform vec2 uRes;out vec4 o;
float shade(vec2 uv){float s=smoothstep(-.02,.02,vp.x-uMixCut);return mix(texture(uB,uv).r,texture(uA,uv).r,s)*1.2;}
void main(){vec3 N=normalize(vn),V=normalize(uEye-vp),c;float nv=max(dot(N,V),.02),g=pow(1.-nv,5.);vec3 R=reflect(-V,N);vec3 q=vp*1000.;float fz=length(fwidth(q));
if(uK==1&&N.z>.9){vec2 uv=(vec2(384.,0.)+vec2((vp.x+.25)/.50*250.,(vp.y+.19)/.38*190.))/vec2(640.,384.);float a=shade(uv);
 float br=ns(vec3(q.x*.06,q.y*2.4,1.))*(1.-smoothstep(.3,1.2,fz));float r=.30+.08*ns(q*.03);vec3 F0=vec3(.60,.61,.62)*(.93+.10*br);
 vec2 sc=gl_FragCoord.xy/uRes,j=vec2(.008*uRes.y/uRes.x,.008);vec4 m=(textureLod(uRef,sc+j,3.)+textureLod(uRef,sc-j,3.)+textureLod(uRef,sc+vec2(j.x,-j.y),3.)+textureLod(uRef,sc+vec2(-j.x,j.y),3.))*.16+textureLod(uRef,sc,4.)*.36;vec3 e=env(R,r);m.rgb=pow(max(m.rgb/max(m.a,.02),vec3(0.)),vec3(2.2))/.60;
 c=mix(e,m.rgb,m.a*.72)*(F0+(1.-F0)*g*.5)*mix(.35,1.,smoothstep(.05,.95,a))+F0*sh0(N)*a*.16;}
else if(uK==1){c=env(R,.32)*vec3(.60,.61,.62)*clamp(sh0(N)/.9,.35,1.);}
else if(uK==2){vec3 l=texture(uLcd,vt).rgb;c=l*l*(.95+.45*sh0(N))+tile(R,0.)*(.035+.6*g);}
else if(uK==3){c=vec3(.012)*sh0(N)*3.+env(R,.7)*.03;}
else{float ao=mix(.35,1.,smoothstep(.0,.03,vp.z));vec3 al=vec3(.085,.090,.096)*(.92+.16*ns(q*.05));N=normalize(N-grad(q*1.3,.5)*.10*(1.-smoothstep(.4,1.4,fz)));R=reflect(-V,N);c=(al*sh0(N)*3.0+env(R,.46+.08*ns(q*.04))*(.04+.7*g))*ao;}
o=vec4(tone(c),1.);}`;
const BG=`vec3 bgc(vec2 s){float a=length((s-vec2(.20,.86))*vec2(1.,.85));vec3 c=mix(vec3(.985,.988,.990),vec3(.835,.850,.862),smoothstep(.0,1.05,a));return c;}`;
const FB=`#version 300 es
precision highp float;in vec2 v;out vec4 o;${BG}float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){o=vec4(bgc(v)+(r(gl_FragCoord.xy)-.5)/255.,1.);}`;
const FG=`#version 300 es
precision highp float;in vec3 vp,vn;in vec2 vt;uniform sampler2D uA,uB;uniform float uMixCut;out vec4 o;void main(){vec2 u=clamp((vp.xy+1.2)/2.4,.002,.998)*vec2(384./640.,1.);float s=mix(texture(uB,u).r,texture(uA,u).r,smoothstep(-.05,.05,vp.x-uMixCut))*1.2;float f=1.-smoothstep(.85,1.15,length(vp.xy));float k=mix(1.,min(s,1.),f);o=vec4(vec3(k*.985+.015,k*.99+.01,k),1.);}`;
/* rounded box: position, normal, uv on the +n face */
function rbox(cx,cy,cz,sx,sy,sz,r,tx=0,seg=5){
  const P=[],I=[],h=[sx/2-r,sy/2-r,sz/2-r],c=cos(tx),s=sin(tx);
  const put=(d,u,v)=>{const l=hypot(...d),n=d.map(q=>q/l),b=d.map((q,i)=>0);const base=[0,1,2].map(i=>max(-h[i],min(h[i],u[i])));let p=base.map((q,i)=>q+n[i]*r);const rot=a=>[a[0],a[1]*c-a[2]*s,a[1]*s+a[2]*c];p=rot(p);const m=rot(n);P.push(p[0]+cx,p[1]+cy,p[2]+cz,...m,...v)};
  const ax=[[0,1,2],[1,2,0],[2,0,1]];
  for(const [a,b,k] of ax)for(const sg of[-1,1]){const g=[];for(let i=0;i<=seg;i++)g.push([-h[a]-0,-1+i/seg]);for(let i=0;i<=seg;i++)g.push([h[a],i/seg]);const q=[];for(let i=0;i<=seg;i++)q.push([-h[b],-1+i/seg]);for(let i=0;i<=seg;i++)q.push([h[b],i/seg]);
    const o=P.length/8,W=g.length;for(const [vb,nb] of q)for(const [va,na] of g){const d=[0,0,0],u=[0,0,0];d[a]=tan(na*PI/4);d[b]=tan(nb*PI/4);d[k]=sg;u[a]=va;u[b]=vb;u[k]=sg*h[k];put(d,u,[va/(2*h[a])+.5,vb/(2*h[b])+.5])}
    for(let j=0;j<q.length-1;j++)for(let i=0;i<W-1;i++){const A=o+j*W+i;sg>0?I.push(A,A+1,A+W,A+1,A+W+1,A+W):I.push(A,A+W,A+1,A+1,A+W,A+W+1)}}
  return{P,I}}
const join=a=>{const P=[],I=[];for(const g of a){const o=P.length/8;for(const v of g.P)P.push(v);for(const i of g.I)I.push(i+o)}return{P,I}};
const quad=(a,b,c,d,n)=>({P:[...a,...n,0,0,...b,...n,1,0,...c,...n,1,1,...d,...n,0,1],I:[0,1,2,0,2,3]});

export function stage(cv,lcd,base){
  const G=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!G)throw Error('webgl');
  const comp=(t,s)=>{const o=G.createShader(t);G.shaderSource(o,s);G.compileShader(o);return o};
  const prog=(v,f)=>{const p=G.createProgram(),a=comp(G.VERTEX_SHADER,v),b=comp(G.FRAGMENT_SHADER,f);G.attachShader(p,a);G.attachShader(p,b);G.linkProgram(p);return{p,a,b,u:{},ok(){if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error((G.getShaderInfoLog(a)||'')+(G.getShaderInfoLog(b)||'')+(G.getProgramInfoLog(p)||''));const n=G.getProgramParameter(p,G.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const q=G.getActiveUniform(p,i),k=q.name.replace('[0]','');this.u[k]=G.getUniformLocation(p,q.name)}}}};
  const pc=G.getExtension('KHR_parallel_shader_compile');
  const A=prog(VP,FP),B=prog(VS,FS),C=prog(`#version 300 es
layout(location=0) in vec3 p;out vec2 v;void main(){v=p.xy*.5+.5;gl_Position=vec4(p.xy,.9999,1.);}`,FB),D=prog(VS,FG),all=[A,B,C,D];
  const compiled=async()=>{if(pc)while(!all.every(q=>G.getProgramParameter(q.p,pc.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,12));for(const q of all)q.ok()};
  const tex=(w,mip,px)=>{const t=G.createTexture();G.bindTexture(G.TEXTURE_2D,t);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,mip?G.LINEAR_MIPMAP_LINEAR:G.LINEAR);return t};
  const img=async(u,fl)=>{const r=await fetch(base+u);if(!r.ok)throw Error(u);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const t=tex();G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,!!fl);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,b);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);return t};
  const geo=g=>{const v=G.createVertexArray();G.bindVertexArray(v);G.bindBuffer(G.ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ARRAY_BUFFER,new Float32Array(g.P),G.STATIC_DRAW);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.I),G.STATIC_DRAW);[[0,3,0],[1,3,12],[2,2,24]].forEach(([l,n,o])=>{G.enableVertexAttribArray(l);G.vertexAttribPointer(l,n,G.FLOAT,false,32,o)});G.bindVertexArray(null);return{v,n:g.I.length}};
  const TX=.62,cy=-.226,cz=.043;                                    // the display leans back so you can read it
  const parts=[[0,geo(join([rbox(0,0,.036,.52,.40,.052,.012),rbox(0,cy,cz-.005,.250,.030,.072,.010,-TX)]))],[1,geo(rbox(0,0,.0692,.50,.38,.014,.0035))],
    [2,geo((()=>{const c=cos(-TX),s=sin(-TX),w=.094,h=.0225,y0=-.0152,n=[0,-c,-s],pt=(x,z)=>[x,cy+y0*c-z*s,cz-.005+y0*s+z*c];return quad(pt(-w,-h),pt(w,-h),pt(w,h),pt(-w,h),n)})())],
    [3,geo(join([[-.22,-.16],[.22,-.16],[-.22,.16],[.22,.16]].map(([x,y])=>rbox(x,y,.005,.036,.036,.0102,.0025))))]];
  const ground=geo(quad([-1.2,-1.2,0],[1.2,-1.2,0],[1.2,1.2,0],[-1.2,1.2,0],[0,0,1])),full=geo(quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[0,0,1]));
  const lt=tex(1);const M={},SH={};let ENV,W=1,HH=1,fb,ft,fd,fw,fh;
  const load=async k=>{if(M[k])return;const i=INFO[k];const [bin]=await Promise.all([fetch(base+i.f).then(r=>{if(!r.ok)throw Error(i.f);return r.arrayBuffer()}),img(k+'.webp',0).then(t=>SH[k]=t),MD.ready]);
    const b=new Uint8Array(bin),v=new Uint8Array(i.n*i.s),x=new Uint8Array(i.m*4);MD.decodeVertexBuffer(v,i.n,i.s,b.subarray(0,i.a));MD.decodeIndexBuffer(x,i.m,4,b.subarray(i.a,i.a+i.b));
    const a=G.createVertexArray();G.bindVertexArray(a);G.bindBuffer(G.ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ARRAY_BUFFER,v,G.STATIC_DRAW);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ELEMENT_ARRAY_BUFFER,x,G.STATIC_DRAW);
    G.enableVertexAttribArray(0);G.vertexAttribPointer(0,3,G.SHORT,false,12,0);G.enableVertexAttribArray(1);G.vertexAttribPointer(1,1,G.UNSIGNED_BYTE,true,12,6);G.enableVertexAttribArray(2);G.vertexAttribPointer(2,1,G.UNSIGNED_BYTE,false,12,7);G.enableVertexAttribArray(3);G.vertexAttribPointer(3,2,G.SHORT,false,12,8);G.bindVertexArray(null);M[k]={v:a,n:i.m}};
  const size=(w,h)=>{w=max(2,w|0);h=max(2,h|0);if(w===W&&h===HH)return;W=cv.width=w;HH=cv.height=h;fw=max(2,w>>1);fh=max(2,h>>1);G.deleteTexture(ft);G.deleteRenderbuffer(fd);G.deleteFramebuffer(fb);ft=tex(1);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,fw,fh,0,G.RGBA,G.UNSIGNED_BYTE,null);fd=G.createRenderbuffer();G.bindRenderbuffer(G.RENDERBUFFER,fd);G.renderbufferStorage(G.RENDERBUFFER,G.DEPTH_COMPONENT24,fw,fh);fb=G.createFramebuffer();G.bindFramebuffer(G.FRAMEBUFFER,fb);G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,G.TEXTURE_2D,ft,0);G.framebufferRenderbuffer(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.RENDERBUFFER,fd);G.bindFramebuffer(G.FRAMEBUFFER,null)};
  const lcdUp=()=>{G.bindTexture(G.TEXTURE_2D,lt);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,true);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,lcd);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);G.generateMipmap(G.TEXTURE_2D)};
  const bind=(n,t)=>{G.activeTexture(G.TEXTURE0+n);G.bindTexture(G.TEXTURE_2D,t);G.activeTexture(G.TEXTURE0)};
  /* s: metal, t 0..1 how far the plastic has come, yaw, pitch, dist, shift */
  const draw=s=>{
    const cp=cos(s.pitch),tg=[s.tx||0,0,s.tz],e=[tg[0]+s.dist*cp*sin(s.yaw),tg[1]-s.dist*cp*cos(s.yaw),tg[2]+s.dist*sin(s.pitch)],P=persp(s.fov,W/HH,.05,8);P[8]=-(s.sx||0);P[9]=-(s.sy||0);const vp=mul(P,look(e,tg));
    const cut=s.t<=0?-9:s.t>=1?9:-.262+PX+s.t*.505,mix=s.t<=0?-9:s.t>=1?9:cut,glow=s.t>0&&s.t<1?1:0,both=glow>0;
    const setP=mir=>{G.useProgram(A.p);G.uniformMatrix4fv(A.u.uVP,false,vp);G.uniform3fv(A.u.uEye,e);G.uniform1fv(A.u.uSH,INFO.sh);bind(0,ENV);G.uniform1i(A.u.uEnv,0);G.uniform1f(A.u.uMir,mir);G.uniform1f(A.u.uGlow,glow);G.uniform1f(A.u.uCut,cut);
      for(const [k,sd] of[['plastic',-1],[s.metal,1]]){if(sd<0?s.t<=0:s.t>=1)continue;const m=M[k];if(!m)continue;G.uniform3f(A.u.uOff,PX,0,ZP+LIFT[k]);G.uniform1f(A.u.uSide,sd);G.bindVertexArray(m.v);G.drawElements(G.TRIANGLES,m.n,G.UNSIGNED_INT,0)}};
    G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.disable(G.CULL_FACE);G.disable(G.BLEND);
    G.bindFramebuffer(G.FRAMEBUFFER,fb);G.viewport(0,0,fw,fh);G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);setP(1);G.bindFramebuffer(G.FRAMEBUFFER,null);G.bindTexture(G.TEXTURE_2D,ft);G.generateMipmap(G.TEXTURE_2D);
    G.viewport(0,0,W,HH);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
    setP(0);
    G.useProgram(B.p);G.uniformMatrix4fv(B.u.uVP,false,vp);G.uniform3fv(B.u.uEye,e);G.uniform1fv(B.u.uSH,INFO.sh);G.uniform1f(B.u.uMixCut,mix);G.uniform2f(B.u.uRes,W,HH);bind(0,ENV);bind(1,SH[s.metal]||SH.plastic);bind(2,SH.plastic||SH[s.metal]);bind(3,lt);bind(4,ft);['uEnv','uA','uB','uLcd','uRef'].forEach((n,i)=>G.uniform1i(B.u[n],i));
    for(const [k,g] of parts){G.uniform1i(B.u.uK,k);G.bindVertexArray(g.v);G.drawElements(G.TRIANGLES,g.n,G.UNSIGNED_INT,0)}
    G.useProgram(C.p);G.bindVertexArray(full.v);G.drawElements(G.TRIANGLES,6,G.UNSIGNED_INT,0);
    G.enable(G.BLEND);G.blendFunc(G.DST_COLOR,G.ZERO);G.depthMask(false);G.useProgram(D.p);G.uniformMatrix4fv(D.u.uVP,false,vp);G.uniform1f(D.u.uMixCut,mix);bind(0,SH[s.metal]||SH.plastic);bind(1,SH.plastic||SH[s.metal]);G.uniform1i(D.u.uA,0);G.uniform1i(D.u.uB,1);G.bindVertexArray(ground.v);G.drawElements(G.TRIANGLES,6,G.UNSIGNED_INT,0);G.depthMask(true);G.disable(G.BLEND);G.bindVertexArray(null)};
  return{G,load,size,draw,lcdUp,has:k=>!!M[k],ready:async()=>{ENV=await img('env.webp',0);await compiled()}}}
