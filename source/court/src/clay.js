import * as T from 'three';import {NOISE} from './glsl.js';import {patch,G,NM,RM,CM} from './mat.js';
export const GW=18.3,GH=36.6;
// draws the clay once on the graphics card: drag lines, slides, ball marks, footprints, dust and the taped lines
const FS=`precision highp float;varying vec2 vUv;uniform float mode;${NOISE}
float seg(vec2 p,vec2 a,vec2 b,float w){vec2 d=max(max(a-p,p-b),0.);return length(d)-w;}
float lines(vec2 p){vec2 q=abs(p);float d=1e3;d=min(d,max(abs(q.x-5.485)-.025,q.y-11.91));d=min(d,max(abs(q.x-4.115)-.025,q.y-11.91));d=min(d,max(abs(q.y-11.885)-.05,q.x-5.51));d=min(d,max(abs(q.y-6.4)-.025,q.x-4.14));d=min(d,max(q.x-.025,q.y-6.425));d=min(d,max(q.x-.025,abs(q.y-11.80)-.10));return d;}
void main(){vec2 p=(vUv-.5)*vec2(18.3,36.6);
 float big=fbm2(p*.33+4.),mid=fbm2(p*1.7+11.);float play=smoothstep(3.2,.2,abs(abs(p.y)-12.4))*smoothstep(6.5,2.,abs(p.x))+.35*smoothstep(3.,.5,abs(abs(p.y)-5.))*smoothstep(5.,1.,abs(p.x));
 float drag=0.;{vec2 q=p+vec2(vn2(p*.5)*.25,0.);float oval=length(vec2(q.x,max(abs(q.y)-9.,0.)*1.05));drag=(vn2(vec2(oval*46.,p.y*.35))-.5)*.0016+(vn2(vec2(oval*19.,p.y*.2+7.))-.5)*.0014;}
 float h=(big-.5)*.030+(mid-.5)*.006+drag*(1.-.7*play);float scr=0.,dust=0.;
 // slides: a long shallow scoop with a small ridge pushed up at the end
 vec2 c=floor(p/1.15);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 k=c+vec2(i,j),r=h22(k+3.7),r2=h22(k*1.7+9.1);vec2 o=(k+.5+(r-.5)*.9)*1.15;float pl=smoothstep(3.,.2,abs(abs(o.y)-12.4))*smoothstep(6.,2.,abs(o.x))+.3*smoothstep(2.5,.3,abs(abs(o.y)-5.));if(r2.x>.62*pl)continue;float an=(r.x-.5)*1.3+(r.y>.5?3.1416:0.)+1.5708;vec2 d=vec2(cos(an),sin(an)),q=vec2(dot(p-o,d),dot(p-o,vec2(-d.y,d.x)));float L=.28+.45*r2.y,w=.055;q.y+=vn2(q*9.)*.02;float s=smoothstep(w,w*.35,abs(q.y))*smoothstep(-L*.5,-L*.2,q.x)*smoothstep(L*.5,L*.46,q.x);float rd=exp(-pow((q.x-L*.53)/.035,2.))*smoothstep(w*1.5,w*.5,abs(q.y));h-=s*.0045*(.6+.4*vn2(q*60.));h+=rd*.007;scr=max(scr,s);dust=max(dust,rd);}
 // ball marks and shoe prints
 c=floor(p/.62);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 k=c+vec2(i,j),r=h22(k+31.3),r2=h22(k*2.3+1.9);vec2 o=(k+.5+(r-.5)*.85)*.62;float in_=step(abs(o.x),5.9)*smoothstep(13.5,10.,abs(o.y));if(r2.x<.16*in_){vec2 q=(p-o)*mat2(cos(r.x*.8),sin(r.x*.8),-sin(r.x*.8),cos(r.x*.8));float e=length(q/vec2(.026,.047));float s=smoothstep(1.,.6,e);h-=s*.0022;h+=exp(-pow((e-1.12)/.16,2.))*.0012;scr=max(scr,s*.8);}
  else if(r2.x>1.-.34*clamp(play,0.,1.)){float a=r.y*6.283;vec2 q=(p-o)*mat2(cos(a),sin(a),-sin(a),cos(a));q.x*=1.+.25*smoothstep(-.03,.03,q.y)-.15*smoothstep(.02,-.04,abs(q.y+.02));float e=max(abs(q.x)/.048,abs(q.y)/.142);float s=smoothstep(1.,.86,length(vec2(pow(abs(q.x)/.05,2.),pow(abs(q.y)/.145,2.))));float zz=smoothstep(.2,.6,abs(sin((q.y+abs(q.x)*.7)*150.)));h-=s*(.0010+.0014*zz);scr=max(scr,s*.35);}}
 float ln=lines(p+vec2(vn2(p*7.)-.5,vn2(p*7.+5.)-.5)*.003),tape=smoothstep(.003,-.004,ln);float over=smoothstep(.42,.72,fbm2(p*5.+2.)+play*.10)*.75+smoothstep(.55,.75,vn2(p*38.))*.35*smoothstep(.3,.6,fbm2(p*2.3));h+=tape*.0035;
 float gr=vn2(p*170.)*.6+vn2(p*70.)*.4;
 vec3 dry=vec3(.415,.150,.068),pale=vec3(.520,.235,.125),deep=vec3(.285,.082,.034);vec3 col=mix(dry,pale,smoothstep(.42,.70,big*.6+mid*.4)*.75);col=mix(col,deep,scr*.62);col=mix(col,pale*1.08,dust*.7);col*=.86+.28*gr;col=mix(col,col*vec3(.86,.80,.76),smoothstep(.55,.3,fbm2(p*.9+20.))*.6);
 vec3 tp=vec3(.70,.67,.62)*(.88+.2*vn2(p*24.));tp=mix(tp,pale*1.05,clamp(over,0.,.86));col=mix(col,tp,tape);float ro=mix(.90+.08*gr,.52,tape*(1.-over));
 if(mode<.5)gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),ro);else gl_FragColor=vec4(h,tape,big,1.);}`;
export function makeClay(R,small){const W=small?1024:1536,H=W*2,q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{mode:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false})),cam=new T.Camera,o=t=>({type:t,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:small?4:12,depthBuffer:false});
 const A=new T.WebGLRenderTarget(W,H,o(T.UnsignedByteType)),B=new T.WebGLRenderTarget(W,H,o(T.HalfFloatType));for(const[t,m]of[[A,0],[B,1]]){q.material.uniforms.mode.value=m;R.setRenderTarget(t);R.render(q,cam)}R.setRenderTarget(null);G.uClayC.value=A.texture;G.uClayH.value=B.texture;
 // the mesh is finest where you stand and coarser towards the far end
 const nx=small?56:96,nz=small?90:170,p=[],u=[],ix=[];for(let j=0;j<=nz;j++){const k=j/nz,z=GH/2-GH*(Math.pow(k,1.9)*.75+k*.25);for(let i=0;i<=nx;i++){const x=(i/nx-.5)*GW;p.push(x,0,z);u.push(x/GW+.5,z/GH+.5)}}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 const m=patch(new T.MeshStandardMaterial({roughness:.9}),{key:'clay',vp:'uniform sampler2D uClayH;varying vec2 vC;',v:[['#include <begin_vertex>','#include <begin_vertex>\nvC=uv;transformed.y+=textureLod(uClayH,uv,1.).r;']],
  fp:`varying vec2 vC;uniform sampler2D uClayC,uClayH,uMir;uniform float uMirOn;uniform vec2 uRes;
  float det(vec2 p){return vn2(p*390.)*.5+vn2(p*mat2(.8,.6,-.6,.8)*210.)*.4+smoothstep(.74,.96,vn2(p*mat2(.6,.8,-.8,.6)*150.))*.42;}
  vec2 ring(vec2 p,float t){vec2 s=vec2(0);for(int L=0;L<2;L++){float cs=L==0?.21:.13;vec2 c=floor(p/cs);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 k=c+vec2(i,j);float ph=h21(k+float(L)*17.),T=t*(1.1+ph*.5)+ph*7.,n=floor(T),f=fract(T);vec2 o=(k+h22(k+n*3.1))*cs,d=p-o;float r=length(d)+1e-4,w=r-f*cs*1.1;s+=d/r*sin(w*190.)*exp(-w*w*2600.)*(1.-f)*(1.-f);}p+=.37;}return s;}`,
  f:[[CM,CM+`\nvec4 cc=texture2D(uClayC,vC);vec3 hh=texture2D(uClayH,vC).rgb;float vd=length(vViewPosition),nr=exp(-vd*.16),dt=det(vW.xz);vec3 ca=cc.rgb*cc.rgb*(1.+(dt-.45)*.55*nr);
   float pud=smoothstep(.0265,.0292,(.5-hh.b)*.034+.0268*uWet-hh.r*.32)*(1.-hh.g*.85)*smoothstep(.02,.35,uWet);float damp=uWet*(1.-.35*smoothstep(.2,.6,hh.b)*(1.-uRain));ca*=mix(vec3(1.),vec3(.36,.27,.235),damp*(1.-hh.g*.6));ca=mix(ca,ca*.55,pud);diffuseColor.rgb*=ca;`],
   [RM,RM+`\nroughnessFactor=mix(cc.a,.52,damp*.85);roughnessFactor=mix(roughnessFactor,.04,pud);`],
   [NM,NM+`\nvec2 tx=vec2(1./1536.,1./3072.)*1.2;float h0=hh.r,hx=texture2D(uClayH,vC+vec2(tx.x,0.)).r-h0,hz=texture2D(uClayH,vC+vec2(0.,tx.y)).r-h0;vec2 sl=vec2(hx/(tx.x*${GW.toFixed(2)}),hz/(tx.y*${GH.toFixed(2)}))*1.15;{float e=.0022;sl+=vec2(det(vW.xz+vec2(e,0.))-dt,det(vW.xz+vec2(0.,e))-dt)/e*.00085*nr*(1.-damp*.5);}
   sl=mix(sl,vec2(0.),pud);vec2 rp=vec2(0.);if(pud>.01){rp=ring(vW.xz,uT)*.16*uRain*exp(-vd*.06);vec2 wq=vW.xz*7.+uT*.6;rp+=(vec2(vn2(wq),vn2(wq+9.))-.5)*.018;sl+=rp*pud;}
   normal=normalize((viewMatrix*vec4(normalize(vec3(-sl.x,1.,-sl.y)),0.)).xyz);`],
   ['#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(1.,.18,damp);'],
   ['#include <opaque_fragment>',`if(uMirOn>.01){vec3 V=normalize(vViewPosition);float fr=.02+.98*pow(1.-max(dot(normal,V),0.),5.);vec2 su=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes+rp*.22+sl*(1.-pud)*.12;vec3 mr=mix(textureLod(uMir,su,3.4).rgb,textureLod(uMir,su,0.).rgb,pud);float k=uMirOn*(fr*pud+fr*damp*.22*(1.-pud));outgoingLight=mix(outgoingLight,mr,clamp(k,0.,1.));}\n#include <opaque_fragment>`]]});
 const px=new Uint16Array(4),o3=new T.Mesh(g,m);o3.receiveShadow=true;
 // real height of the clay at a spot, so everything standing on it touches it
 o3.userData.hAt=(x,z)=>{let s=0;for(const[a,b]of[[0,0],[.02,0],[-.02,0],[0,.02],[0,-.02]]){R.readRenderTargetPixels(B,Math.round(((x+a)/GW+.5)*W),Math.round(((z+b)/GH+.5)*H),1,1,px);s+=T.DataUtils.fromHalfFloat(px[0])}return s/5};return o3}
