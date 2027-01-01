import * as THREE from 'three';
const M=7,L=3.2,W=1.35,H=2.7,CW=.58,SILL=.98,TOP=2.34,WW=1.9,LS=10;
const $=i=>document.getElementById(i),A='a/',still=matchMedia('(prefers-reduced-motion:reduce)').matches||/still/.test(location.hash);
const cy=i=>(i>>2)*L+L/2+(i%4-1.5)*CW,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=x=>(x=clamp(x,0,1),x*x*(3-2*x));
// --- the two ways it can go. Weeks are counted from 7 September.
const WAY={
 old:{weeks:28,lost:[6,14],ev:[[0,'Her letter goes to 3 Mill Lane.'],[2,'She moved out in spring.'],[6,'Her appointment. She isn’t there.'],[7,'They take her off the list.'],[9,'She rings. They send a new letter.'],[14,'She sees the surgeon.'],[28,'Her new knee.']]},
 new:{weeks:20,lost:[0,0],ev:[[0,'Her letter goes to 14 Elm Road.'],[1,'It’s on her fridge.'],[6,'She sees the surgeon.'],[20,'Her new knee.']]}};
const r=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
r.toneMapping=THREE.AgXToneMapping;r.toneMappingExposure=1;
const sc=new THREE.Scene();sc.background=new THREE.Color(.62,.62,.6);const cam=new THREE.PerspectiveCamera(50,1,.05,60);cam.up.set(0,0,1);
const TL=new THREE.TextureLoader(),tex=(n,rep,lin)=>new Promise((ok,no)=>TL.load(A+n,t=>{t.colorSpace=lin?THREE.NoColorSpace:THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;else t.generateMipmaps=n.startsWith('p_');t.minFilter=t.generateMipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=rep?r.capabilities.getMaxAnisotropy():4;ok(t)},undefined,no));
const U={uE:{value:28/4*L},uOpen:{value:0},uT:{value:0},uEx:{value:.6},uFl:{value:1}};
const COMMON=`
#define L_ ${L.toFixed(2)}
#define W_ ${W.toFixed(3)}
#define H_ ${H.toFixed(2)}
#define SILL_ ${SILL.toFixed(3)}
#define TOP_ ${TOP.toFixed(3)}
#define WW_ ${WW.toFixed(3)}
uniform float uE,uOpen,uT,uEx,uFl;
#define CP (cameraPosition*vec3(1.,1.,uFl))
vec3 dec(vec3 c){return c*c*${LS.toFixed(1)};}
vec3 sky(float k){k=clamp(floor(k),0.,6.);if(k<.5)return vec3(1.5,1.6,1.7);if(k<1.5)return vec3(1.6,1.4,1.2);if(k<2.5)return vec3(1.,1.06,1.14);if(k<3.5)return vec3(1.3,1.35,1.5);if(k<4.5)return vec3(1.9,2.,2.15);if(k<5.5)return vec3(.9,.97,1.05);return vec3(1.7,1.9,2.1);}
float rect(vec2 p,vec2 h,float s){vec2 d=abs(p)-h;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
// what a shiny surface sees: the ceiling panels, the windows, and pale walls
vec3 room(vec3 p,vec3 d,float s){vec3 c=vec3(.95,.95,.92);
 if(d.z>.02){float t=(H_-p.z)/d.z;vec2 q=p.xy+d.xy*t;float y=mod(q.y,L_)-L_*.5;c+=vec3(5.,4.9,4.7)*rect(vec2(q.x,y),vec2(.29,.59),s*(.1+.35*t));}
 if(d.x>.02){float t=(W_-p.x)/d.x;vec2 q=p.yz+d.yz*t;float k=floor(q.x/L_);c+=sky(k)*1.5*rect(vec2(q.x-(k+.5)*L_,q.y-${((SILL+TOP)/2).toFixed(3)}),vec2(WW_*.5,${((TOP-SILL)/2).toFixed(3)}),s*(.08+.3*t));}
 return c;}
float fres(float c,float f){return f+(1.-f)*pow(1.-clamp(c,0.,1.),5.);}
`;
const END=`c*=uEx;if(uFl>0.){float gy=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(gy),c,1.18);c=.42*pow(max(c,0.)/.42,vec3(1.28));}gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const mk=(vs,fs,un={},o={})=>new THREE.ShaderMaterial({uniforms:{...U,...un},vertexShader:'varying vec3 vP;varying vec2 vU;uniform float uFl;'+vs,fragmentShader:'varying vec3 vP;varying vec2 vU;'+COMMON+fs,...o});
const WP='vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz*vec3(1.,1.,uFl);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;';
const plane=(a,b,c,d,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o};
let bin,man,T={};const arr=(n,s)=>{const[o,l,t]=man[n];return new({uint16:Uint16Array,int8:Int8Array,uint8:Uint8Array,uint32:Uint32Array}[t])(bin,o,l)};
function geo(n){const g=new THREE.BufferGeometry(),m=man[n];g.setAttribute('position',new THREE.BufferAttribute(arr(n+'.p'),4,true));g.setAttribute('normal',new THREE.BufferAttribute(arr(n+'.n'),4,true));g.setAttribute('col',new THREE.BufferAttribute(arr(n+'.c'),4,true));g.setAttribute('lit',new THREE.BufferAttribute(arr(n+'.l'),4,true));g.setIndex(new THREE.BufferAttribute(arr(n+'.i'),1));g.userData=m;return g}
const SOLID_V=(inst)=>`attribute vec4 col;attribute vec4 lit;varying vec3 vN;varying vec4 vC;varying vec3 vL;varying vec3 vO;uniform vec3 lo,hi;${inst?'uniform sampler2D uL;attribute float id;attribute vec3 at;varying float vLost;uniform float uLost[28];':''}
void main(){vec3 p=lo+position.xyz*(hi-lo);vO=p;vC=col;vU=vec2(0.);vN=normalize(mat3(modelMatrix)*normal.xyz)*vec3(1.,1.,uFl);${inst?'vec4 t=texelFetch(uL,ivec2(gl_VertexID,int(id)),0);vL=t.rgb;vLost=uLost[int(id)];p+=at;':'vL=lit.rgb;'}vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz*vec3(1.,1.,uFl);gl_Position=projectionMatrix*viewMatrix*w;}`;
const SOLID_F=(inst,door)=>`varying vec3 vN;${door?'uniform sampler2D uD;':''}varying vec4 vC;varying vec3 vL;varying vec3 vO;uniform sampler2D oak;${inst?'varying float vLost;':''}
void main(){if(vP.y>uE+.001&&${inst?'true':'false'})discard;
 vec3 v=normalize(CP-vP),n=${door?'normalize(cross(dFdx(vP),dFdy(vP)))*uFl':'normalize(vN)'},LT=${door?'dec(texture2D(uD,vec2((vO.x+.95)/1.9,vO.z/2.25)).rgb)*mix(.55,1.,abs(n.y))':'dec(vL)'},a=vC.rgb*vC.rgb;float k=vC.a*4.,tid=floor(k+.02),gl=clamp((k-tid)*1.25,0.,1.);vec3 an=abs(n);
 if(tid>.5&&tid<1.5){vec2 u=an.y>.6?vO.zx*vec2(1.3,2.6):(an.z>.6?vO.yx:vO.yz)*vec2(1.1,2.6);if(vO.z<.62&&vO.z>.0&&an.z<.5&&${inst?'true':'false'})u=vec2(vO.z*1.2,(vO.x+vO.y)*2.6);vec3 o=texture2D(oak,u).rgb;a*=mix(vec3(1.),o/vec3(.33,.17,.075),.34);}
 if(tid>1.5){float s=sin((vO.y*.8+vO.z)*420.)*.5+.5,q=sin(vO.x*640.+sin(vO.z*420.)*1.5)*.5+.5;a*=.62+.55*s*q+.1*sin(vO.z*60.);}
 ${inst?'float pd=step(vC.b,.95)*step(.30,vC.b-vC.r);vec3 am=vec3(.78,.24,.02);a=mix(a,am,pd*vLost);float g2=fract(sin(dot(floor(vO.yz*900.),vec2(12.9,78.2)))*43758.5);a*=1.+pd*(g2-.5)*.10;':''}
 ${door?'if(dot(n,v)<0.)n=-n;':''}vec3 c=a*LT;
 if(gl>.01){vec3 d=reflect(-v,n);float mt=step(.95,gl);float f=mix(fres(dot(n,v),.04)*gl,.72,mt);float occ=clamp(dot(LT,vec3(.33))*1.5,.12,1.);c=mix(c,room(vP,d,mix(1.6,.5,gl))*mix(vec3(1.),a*1.6,mt),f*occ);}
 ${END}}`;
const txt=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
// --- floor mirror
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:0}),mc=new THREE.PerspectiveCamera();
const floorG=new THREE.Group(),glass=new THREE.Group(),ends={};let floorM;
function mirror(){mc.projectionMatrix.copy(cam.projectionMatrix);const S=new THREE.Matrix4().makeScale(1,1,-1);
 // flip the world instead of the camera so the picture lines up with the screen
 U.uFl.value=-1;sc.scale.z=-1;sc.updateMatrixWorld(true);floorG.visible=false;r.setRenderTarget(rt);r.clear();r.render(sc,cam);r.setRenderTarget(null);floorG.visible=true;sc.scale.z=1;U.uFl.value=1;sc.updateMatrixWorld(true)}
async function load(){
 await document.fonts.load('700 100px F');
 const S=['sep','oct','nov','dec','jan','feb','mar'];
 const[b,m,...t]=await Promise.all([fetch(A+'ward.bin').then(x=>x.arrayBuffer()),fetch(A+'ward.json').then(x=>x.json()),tex('floor.webp',1),tex('scuff.webp',1,1),tex('ceil.webp',1),tex('paint.webp',1,1),tex('oak.webp',1),tex('floorL.webp',0,1),tex('leftL.webp',0,1),tex('ceilL.webp',0,1),tex('rightL.webp',0,1),tex('end5L.webp',0,1),tex('end7L.webp',0,1),tex('pics.webp',0),tex('door5L.webp',0,1),tex('door7L.webp',0,1),...S.map(s=>tex('p_'+s+'.webp',0,1))]);
 bin=b;man=m;const[fl,sf,ce,pa,oak,fL,lL,cL,rL,e5,e7,pics,o5,o7,...P]=t;
 const Y0=-L,Y1=M*L,ATL='vec2 lu(float y,float v){float k=(y+L_)/L_;k=clamp(k,.002,7.998);float i=floor(k);return vec2((i+clamp(fract(k),.003,.997))/8.,v);}';
 const un=(l,x)=>({uL:{value:l},a:{value:x},b:{value:pa}});
 const wall=(l,f)=>mk(`void main(){${WP}}`,`uniform sampler2D uL,a,b;${ATL}void main(){if(vP.y>uE+.02)discard;${f}${END}}`,un(l,ce),{side:THREE.DoubleSide});
 // painted wall, darker wipe-clean panel under the rail, with trolley marks
 const PAINT=(u)=>`float pn=texture2D(b,${u}*.8).r,p2=texture2D(b,${u}*vec2(.13,.21)).r;float lowr=step(vP.z,.90);vec3 al=mix(vec3(.80,.795,.755),vec3(.40,.545,.56),lowr);al*=.9+.11*pn;al*=mix(1.,.86+.16*p2,lowr);`;
 // light atlases: v runs the way each face was drawn in the model
 sc.add(plane([-W,Y1,0],[-W,Y0,0],[-W,Y0,H],[-W,Y1,H],wall(lL,`vec2 q=lu(vP.y,vP.z/H_);${PAINT('vP.yz')}vec3 c=al*dec(texture2D(uL,q).rgb);vec3 v=normalize(CP-vP);c+=lowr*fres(abs(v.x),.03)*.35*room(vP,reflect(-v,vec3(1,0,0)),1.6)*.5;`)));
 const wr=wall(rL,`float yy=mod(vP.y,L_)-L_*.5;if(abs(yy)<WW_*.5&&vP.z>SILL_-.012&&vP.z<TOP_+.006)discard;${PAINT('vP.yz')}vec3 c=al*dec(texture2D(uL,lu(vP.y,vP.z/H_)).rgb);`);sc.add(plane([W,Y0,0],[W,Y1,0],[W,Y1,H],[W,Y0,H],wr));
 sc.add(plane([-W,Y0,H],[-W,Y1,H],[W,Y1,H],[W,Y0,H],wall(cL,`float k=clamp((vP.y+L_)/L_,.002,7.998),i=floor(k);vec2 q=vec2((i+clamp((vP.x+W_)/(2.*W_),.003,.997))/8.,clamp(fract(k),.003,.997));vec3 al=texture2D(a,vec2(vP.x/.6+.5,vP.y/.6)).rgb;vec3 c=al*.9*dec(texture2D(uL,q).rgb);float y=mod(vP.y,L_)-L_*.5;float lp=rect(vec2(vP.x,y),vec2(.29,.59),.002);c=mix(c,vec3(5.6,5.45,5.2),lp);`)));
 floorM=mk(`varying vec4 vS;void main(){${WP}vS=gl_Position;}`,`varying vec4 vS;uniform sampler2D uL,a,b,sf,rf;${ATL}
 void main(){if(vP.y>uE+2.6)discard;float k=clamp((vP.y+L_)/L_,.002,7.998),i=floor(k);vec2 q=vec2((i+clamp((vP.x+W_)/(2.*W_),.003,.997))/8.,clamp(fract(k),.003,.997));
 vec3 al=texture2D(a,vP.xy/1.35).rgb;float bd=step(W_-.13,abs(vP.x));al*=mix(vec3(1.),vec3(.50,.62,.66),bd);al*=1.-.5*smoothstep(.004,.0,abs(abs(vP.x)-(W_-.13)));
 vec3 lt=dec(texture2D(uL,q).rgb);if(vP.y>uE)lt=vec3(2.2)*uOpen;float gd=clamp(1.-(uE-vP.y)/3.4,0.,1.);lt+=vec3(3.,2.85,2.5)*uOpen*gd*gd*smoothstep(1.3,.2,abs(vP.x));vec3 c=al*lt;
 float s=texture2D(sf,vP.xy/2.7+.13).r,s2=texture2D(sf,vP.yx/1.1).r;vec3 v=normalize(CP-vP);float f=fres(v.z,.09);f=min(f,.7)*(1.1-.5*s);
 vec2 uv=vS.xy/vS.w*.5+.5;float d=distance(CP,vP);uv+=(vec2(s2,s)-.5)*vec2(.006,.02)/max(d*.35,.5);vec3 rr=vec3(0.);float w=0.;
 for(int j=-3;j<=3;j++){float o=float(j);float g=exp(-o*o*.16);rr+=texture2D(rf,uv+vec2(0.,o*.0085),2.2).rgb*g;w+=g;}rr/=w*uEx;
 c=c*(1.-f*.7)+rr*f;${END}}`,{uL:{value:fL},a:{value:fl},b:{value:pa},sf:{value:sf},rf:{value:rt.texture}});
 floorG.add(plane([-W,Y0,0],[W,Y0,0],[W,Y1+3,0],[-W,Y1+3,0],floorM));sc.add(floorG);
 sc.add(plane([W,Y0,0],[-W,Y0,0],[-W,Y0,H],[W,Y0,H],mk(`void main(){${WP}}`,`void main(){vec3 c=vec3(.5);${END}}`,{},{side:THREE.DoubleSide})));
 // outside: each month is a picture all the way round its window
 for(let k=-1;k<M;k++){const p=P[clamp(k,0,6)],m=(k+.5)*L,x=W+.19;const o=plane([x,m-WW/2-.02,SILL-.02],[x,m+WW/2+.02,SILL-.02],[x,m+WW/2+.02,TOP+.02],[x,m-WW/2-.02,TOP+.02],mk(`void main(){${WP}}`,`uniform sampler2D a;uniform float m,g;void main(){if(vP.y>uE+.001)discard;vec3 d=normalize(vP-CP),o=vP-vec3(W_,m,1.3);float b=dot(o,d),t=-b+sqrt(b*b-dot(o,o)+81.);vec3 e=normalize(o+d*t);
 float lo=atan(-e.y,e.x),la=asin(e.z);vec3 c=texture2D(a,vec2(lo/3.14159+.5,(la+.698)/1.571)).rgb;c=c*c*${(4).toFixed(1)}*g;float f=fres(abs(d.x),.04);c=c*(1.-f)+vec3(.5,.5,.48)*f*.6;${END}}`,{a:{value:p},m:{value:m},g:{value:[5.2,5.4,5,5,4.2,5,4.8][clamp(k,0,6)]}},{side:THREE.DoubleSide}));glass.add(o)}sc.add(glass);
 // fittings
 const solid=(n,inst,dl)=>{const g=geo(n);const u={lo:{value:new THREE.Vector3(...g.userData.lo)},hi:{value:new THREE.Vector3(...g.userData.hi)},oak:{value:oak}};if(dl)u.uD={value:dl};const mt=mk(SOLID_V(inst),SOLID_F(inst,!!dl),u);return[g,mt]};
 {const[g,mt]=solid('props');mt.fragmentShader=mt.fragmentShader.replace('&&false','');const o=new THREE.Mesh(g,mt);o.frustumCulled=false;sc.add(o)}
 {const[g,mt]=solid('her');const o=new THREE.Mesh(g,mt);o.position.set(-W+.1,cy(0),0);o.frustumCulled=false;HER=o;sc.add(o)}
 for(const n of['pads','frame']){const[g0,mt]=solid(n,true);const g=new THREE.InstancedBufferGeometry();for(const a in g0.attributes)g.setAttribute(a,g0.attributes[a]);g.setIndex(g0.index);g.instanceCount=28;const d=arr(n+'.L'),w=d.length/4/28;const t=new THREE.DataTexture(new Uint8Array(d),w,28);t.needsUpdate=true;mt.uniforms.uL={value:t};mt.uniforms.uLost={value:LOST};
  g.setAttribute('id',new THREE.InstancedBufferAttribute(new Float32Array([...Array(28).keys()]),1));g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array([...Array(28).keys()].flatMap(i=>[-W+.1,cy(i),0])),3));const o=new THREE.Mesh(g,mt);o.frustumCulled=false;sc.add(o)}
 // months on the hanging signs, prints on the wall
 ['September','October','November','December','January','February','March'].forEach((n,k)=>{const y=k*L+.42-.0262;
  const t=txt(980,240,g=>{g.fillStyle='#16245c';g.fillRect(0,0,980,240);g.fillStyle='#fff';g.font='700 118px F';g.textAlign='center';g.textBaseline='middle';g.fillText(n,490,128)});
  sc.add(plane([-.47,y,2.31],[.47,y,2.31],[.47,y,2.53],[-.47,y,2.53],mk(`void main(){${WP}}`,`uniform sampler2D a;void main(){if(vP.y>uE)discard;vec3 c=texture2D(a,vU).rgb*(.95+.25*(vU.y));${END}}`,{a:{value:t}})));
  const m=(k+.5)*L;
  sc.add(plane([-W+.021,m+.485,1.315],[-W+.021,m-.485,1.315],[-W+.021,m-.485,1.965],[-W+.021,m+.485,1.965],mk(`void main(){${WP}}`,`uniform sampler2D a,b;${ATL}void main(){if(vP.y>uE)discard;vec3 l=mix(dec(texture2D(b,lu(vP.y,1.20/H_)).rgb),dec(texture2D(b,lu(vP.y,2.10/H_)).rgb),vU.y);vec2 u=(vU-.5)*vec2(1.14,1.17)+.5;vec3 c=vec3(.86,.85,.82);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=texture2D(a,vec2((u.x+${k}.)/7.,u.y)).rgb;c*=l;vec3 v=normalize(CP-vP);c+=room(vP,reflect(-v,vec3(1,0,0)),.35)*fres(v.x,.04)*.8;${END}}`,{a:{value:pics},b:{value:lL}},{side:THREE.DoubleSide})))});
 for(const e of[5,7]){const G=new THREE.Group(),y=e*L,l=e==5?e5:e7;
  G.add(plane([-W-.02,y,-.0],[W+.02,y,-.0],[W+.02,y,H+.02],[-W-.02,y,H+.02],mk(`void main(){${WP}}`,`uniform sampler2D a,b;void main(){if(abs(vP.x)<.85&&vP.z<2.14)discard;float lowr=step(vP.z,.9);vec3 c=mix(vec3(.80,.795,.755),vec3(.40,.545,.56),lowr)*(.9+.11*texture2D(b,vP.xz*.8).r)*dec(texture2D(a,vU).rgb);${END}}`,{a:{value:l},b:{value:pa}})));
  const[fg,fm]=solid('dframe'+e,false,e==5?o5:o7);const fo=new THREE.Mesh(fg,fm);fo.frustumCulled=false;G.add(fo);G.userData.leaf=[];
  for(const[c,s]of[['L',-1],['R',1]]){const[lg,lm]=solid('leaf'+c+e,false,e==5?o5:o7);const lo=new THREE.Mesh(lg,lm);lo.frustumCulled=false;const pv=new THREE.Group();pv.position.set(s*.83,y,0);lo.position.set(-s*.83,-y,0);pv.add(lo);G.add(pv);G.userData.leaf.push([pv,s])}
  const gy=y+2.4;G.add(plane([-2.4,gy,-.2],[2.4,gy,-.2],[2.4,gy,5],[-2.4,gy,5],mk(`void main(){${WP}}`,`void main(){vec2 p=vP.xz-vec2(0.,1.55);float h=exp(-dot(p,p)*.9);vec3 c=mix(vec3(1.2,1.35,1.4),vec3(7.5,7.2,6.6),h)*mix(.55,1.5,uOpen);${END}}`)));
  ends[e]=G;sc.add(G)}
}
let HER;const LOST=new Float32Array(28);
// --- moving through it
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let way=null,seen=null,mode='ask',t0=0,Y=-1.75,ease=0,fade=0,wk=-1,port=false,last=0,dark=0;
const ASK=()=>port?[V(.62,-1.62,1.42),V(-.62,.42,.66),54]:[V(.52,-1.28,1.28),V(-.66,1.02,.80),46];
const HALL=y=>[V(.30,y,1.5),V(port?-.06:-.22,y+6,port?1.28:1.22),port?66:52];
const OVER=()=>port?[V(.52,.4,1.9),V(-.42,6,.9),66]:[V(.62,.55,1.86),V(-.52,6.2,.98),52];
const P=V(0,0,0),Q=V(0,0,0);let fov=44;
function look([p,q,f],k){P.lerp(p,k);Q.lerp(q,k);fov+=(f-fov)*k;cam.position.copy(P);cam.fov=fov;cam.lookAt(Q);cam.updateProjectionMatrix()}
const say=(a,b='')=>{if($('h').textContent!==a)$('h').textContent=a;if($('s').innerHTML!==b)$('s').innerHTML=b};
function setEnd(w){U.uE.value=w/4*L;for(const e in ends)ends[e].visible=+e===w/4}
function lost(a,b,n=99){for(let i=0;i<28;i++)LOST[i]=i>=a&&i<b&&i<a+n?1:0}
function go(w){way=w;const d=WAY[w];mode='lift';t0=now();document.body.className='walk';setBtn();lost(0,0);setEnd(28);$('f').style.opacity=0;
 if(still){finish();return}say('Week 0',d.ev[0][1]);if(d.weeks!==28||P.y<-2){$('f').style.opacity=1;setTimeout(()=>{setEnd(d.weeks);lost(0,0);if(mode==='lift'){t0=now();P.copy(ASK()[0]);Q.copy(ASK()[1]);fov=ASK()[2];doors(0)}$('f').style.opacity=0},320)}}
const now=()=>window.__t??performance.now()/1000;
function doors(o){U.uOpen.value=o;for(const e in ends)for(const[p,s]of ends[e].userData.leaf)p.rotation.z=-s*o*1.42}
function finish(){const d=WAY[way],o=WAY[way==='old'?'new':'old'];mode='end';const first=!seen;seen=seen&&seen!==way?'both':seen||way;document.body.className='end';setEnd(d.weeks);lost(d.lost[0],d.lost[1]);doors(1);P.copy(OVER()[0]);Q.copy(OVER()[1]);fov=OVER()[2];$('f').style.opacity=0;
 if(way==='old')say('She waited 28 weeks','<b>8 of them</b> were one wrong address');else say('She waited 20 weeks','At 3 Mill Lane it would have been <b>28</b>');setBtn()}
function setBtn(){const e=document.body.classList.contains('end');$('a1').hidden=$('a2').hidden=mode!=='ask';$('sk').hidden=mode!=='walk'&&mode!=='lift';$('o').hidden=mode!=='end';if(mode==='end')$('o').textContent=way==='old'?'Send it to 14 Elm Road':seen==='both'?'Start again':'Send it to 3 Mill Lane'}
function reset(){mode='ask';seen=null;way=null;document.body.className='ask';say('Where do you send her letter?','She needs a new knee. This is for her first appointment.');lost(0,0);doors(0);setEnd(28);$('f').style.opacity=1;setTimeout(()=>{P.copy(ASK()[0]);Q.copy(ASK()[1]);fov=ASK()[2];$('f').style.opacity=0},300);setBtn()}
const ST=-1.5;
// an even walk that slows down wherever something happens, so there's time to read it
function route(d){const e=d.weeks/4*L,y=d.ev.map(([w])=>w?w===d.weeks?e-1.1:(w-.15)*L/4-1.35:ST),t=[0],n=y.length;
 for(let i=1;i<n;i++){const q=y[i]-y[i-1];t.push(t[i-1]+Math.max(q/(q>6?2.5:1.5),i===1?1.5:2.1))}
 const s=y.map((_,i)=>i?(y[i]-y[i-1])/(t[i]-t[i-1]):0),m=y.map((_,i)=>i===0||i===n-1?0:Math.min(s[i],s[i+1])*1.0);m[n-1]=.5;
 return{t,at(x){x=clamp(x,0,t[n-1]);let i=1;while(i<n-1&&x>t[i])i++;const h=t[i]-t[i-1],u=(x-t[i-1])/h,a=u*u*(3-2*u),b=u*(1-u)*(1-u),c=u*u*(u-1);return y[i-1]+(y[i]-y[i-1])*a+h*(m[i-1]*b+m[i]*c)}}}
function step(t,dt){const b=still?0:Math.sin(t*.5)*.012;
 if(mode==='ask'){const a=ASK();a[0].x+=b*2;a[0].z+=b;look(a,1-Math.exp(-dt*3));return}
 if(mode==='lift'){look(HALL(ST),1-Math.exp(-dt*2.6));if(t-t0>2){mode='walk';t0=t;Y=ST;setBtn()}return}
 if(mode==='walk'){const d=WAY[way],e=d.weeks/4*L,R=d.run??=route(d),T=R.t[R.t.length-1],k=clamp((t-t0)/T,0,1);Y=R.at(t-t0);
  const w=clamp(Math.floor((Y+1.35)/L*4+.2),0,d.weeks);// the chair beside you
  let ev=d.ev[0];for(const x of d.ev)if(x[0]<=w)ev=x;if(Y>e-3.4)ev=d.ev[d.ev.length-1];
  const ww=ev[0]===d.weeks?d.weeks:Math.min(w,d.weeks-1);say('Week '+ww,ev[1]);if(d.lost[1]&&w>=6)lost(6,14,Math.floor((t-(step.l??=t))*9)+1);else step.l=undefined;
  const h=HALL(Y),c=1-sm((Y-(e-5))/3.4);h[0].x*=c;h[1].x*=c;h[0].z+=Math.abs(Math.sin(Y*4.1))*.014;h[0].x+=Math.sin(Y*2.05)*.012;look(h,1-Math.exp(-dt*9));
  const dr=sm((Y-(e-3.6))/2.2);doors(dr);if(k>=1){if(!dark){dark=t;$('f').style.opacity=1}if(t-dark>.8){dark=0;finish()}}return}
 if(mode==='end'){const a=OVER();a[0].x+=b*2;look(a,1-Math.exp(-dt*3))}}
const pan=()=>{const w=innerWidth,h=innerHeight,b=$('g').getBoundingClientRect();if(port)cam.setViewOffset(w,h,0,Math.round((h-b.top)*.5),w,h);else cam.setViewOffset(w,h,Math.round(w*.05),0,w,h)};
function size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,w<700?2:1.6);port=w/h<.85;r.setPixelRatio(d);r.setSize(w,h,false);rt.setSize(Math.round(w*d/2),Math.round(h*d/2));cam.aspect=w/h;pan()}
function draw(){mirror();r.render(sc,cam)}
function loop(){const t=now(),dt=Math.min(.05,t-last);last=t;U.uT.value=t;step(t,dt);draw();requestAnimationFrame(loop)}
size();addEventListener('resize',size);$('a1').onclick=()=>go('old');$('a2').onclick=()=>go('new');$('sk').onclick=()=>{dark=0;finish()};$('o').onclick=()=>{seen==='both'?reset():go(way==='old'?'new':'old')};
load().then(()=>{setEnd(28);doors(0);P.copy(ASK()[0]);Q.copy(ASK()[1]);fov=ASK()[2];setBtn();look(ASK(),1);draw();document.documentElement.classList.add('on');
 window.__w={show(m,y,w,o=0){way=w||'old';mode='x';setEnd(WAY[way].weeks);lost(...WAY[way].lost);doors(o);const v=m==='ask'?ASK():m==='over'?OVER():HALL(y);look(v,1);draw()},draw,go,calm(){lost(0,0);draw()},tick(dt){window.__t+=dt;step(window.__t,dt)},get m(){return mode}};
 if(!/hold/.test(location.hash)){last=now();loop()}window.__ok=1;if($('p').naturalWidth===0)$('p').remove()}).catch(e=>{console.error(e);document.documentElement.classList.add('flat')});
