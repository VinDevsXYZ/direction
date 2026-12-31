import * as T from 'three';
import {MeshoptDecoder as D} from 'meshoptimizer/decoder';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import I from './drone.json';
import {pack} from './fly.js';
const mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
export const PER=240;                                           // the field repeats every 240 m, so nobody runs out of runway
export async function world(box,tell){
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}),touch=matchMedia('(pointer:coarse)').matches;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.domElement.setAttribute('aria-hidden','true');box.prepend(R.domElement);
const S=new T.Scene,cam=new T.PerspectiveCamera(34,1,.05,900),SD=new T.Vector3(.42,.44,.80).normalize(),HAZE=new T.Color('#b4c8e2');S.fog=new T.Fog(HAZE,50,420);
/* sky */
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{sd:{value:SD}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 d;uniform vec3 sd;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.52,.66,.86),vec3(.06,.19,.50),pow(smoothstep(0.,.55,y),.55));float a=max(dot(v,sd),0.);c+=vec3(1.,.74,.46)*(pow(a,6.)*.18+pow(a,60.)*.5);
vec2 q=v.xz/(y+.13);float f=fb(q*vec2(.55,1.5)+4.);c=mix(c,vec3(.92,.90,.89)+vec3(.2,.1,0.)*pow(a,5.),smoothstep(.50,.86,f)*smoothstep(.02,.22,y)*.6);c+=vec3(1.,.9,.72)*smoothstep(.9992,.9997,a)*24.;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const dome=new T.Mesh(new T.SphereGeometry(700,40,24),skyM);dome.frustumCulled=false;S.add(dome);
{const e=new T.Scene,m=skyM.clone();m.uniforms.sd.value=SD;m.toneMapped=false;e.add(new T.Mesh(dome.geometry,m));const g=new T.Mesh(new T.CircleGeometry(600,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(.62,.68,.78)}));g.position.y=-6;e.add(g);const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,.02,.1,1200).texture;S.environmentIntensity=.62;p.dispose()}
const sun=new T.DirectionalLight(new T.Color(1,.83,.64),4.4);sun.castShadow=true;sun.shadow.mapSize.set(touch?2048:4096,touch?2048:4096);sun.shadow.bias=-.00025;sun.shadow.normalBias=.018;sun.shadow.radius=2.2;S.add(sun,sun.target);
tell(.1);
/* noise pictures that tile */
const tile=(N,oct,f0,seedv)=>{const o=new Float32Array(N*N),g=k=>{const t=new Float32Array(k*k);for(let i=0;i<k*k;i++)t[i]=rnd();return t};let amp=1;for(let q=0;q<oct;q++){const k=f0<<q,t=g(k);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*k,v=y/N*k,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),r=b*b*(3-2*b),w=(m,n)=>t[(n%k)*k+m%k];o[y*N+x]+=amp*mix(mix(w(i,j),w(i+1,j),s),mix(w(i,j+1),w(i+1,j+1),s),r)}amp*=.55}let lo=9,hi=-9;for(const v of o){lo=Math.min(lo,v);hi=Math.max(hi,v)}return o.map(v=>(v-lo)/(hi-lo))};
const N=512,A=tile(N,6,6),B=tile(N,4,64),px=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,r=y*N+(x+1)%N,d=((y+1)%N)*N+x;px[i*4]=A[i]*255;px[i*4+1]=B[i]*255;px[i*4+2]=cl(.5+(A[i]-A[r])*9+(B[i]-B[r])*.7)*255;px[i*4+3]=cl(.5+(A[i]-A[d])*9+(B[i]-B[d])*.7)*255}
const nt=new T.DataTexture(px,N,N);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.generateMipmaps=true;nt.minFilter=T.LinearMipmapLinearFilter;nt.magFilter=T.LinearFilter;nt.anisotropy=8;nt.needsUpdate=true;
const at=(x,z)=>{const u=((x%1+1)%1)*N,v=((z%1+1)%1)*N,i=u|0,j=v|0,a=u-i,b=v-j,w=(m,n)=>A[(n%N)*N+m%N];return mix(mix(w(i,j),w(i+1,j),a),mix(w(i,j+1),w(i+1,j+1),a),b)};
/* the ground: a cleared strip between real drifts */
const HALF=4.1;const lift=(x,z)=>{const e=Math.abs(z)-HALF-(at(x/60,z>0?.2:.7)-.5)*1.1,k=ss(0,1.1,e);return k*(.16+.34*Math.exp(-((e-1.15)**2)/.5)*(.55+.9*at(x/20,z/20))+(at(x/120,z/120)-.42)*1.5*ss(2,22,e)+(at(x/30,z/30)-.5)*.3*ss(.5,5,e)+ss(24,90,e)*2.2)};
const zs=[];for(let z=0;z<3.6;z+=1.2)zs.push(z);for(let z=3.6;z<8;z+=.16)zs.push(z);for(let z=8;z<20;z+=.7)zs.push(z);for(let z=20;z<150;z+=5)zs.push(z);const Z=[...zs.slice(1).map(z=>-z).reverse(),...zs],NX=touch?300:480,nz=Z.length,gp=new Float32Array((NX+1)*nz*3),gi=[];
for(let i=0;i<=NX;i++)for(let j=0;j<nz;j++){const x=i/NX*PER,k=(i*nz+j)*3;gp[k]=x;gp[k+1]=lift(x,Z[j]);gp[k+2]=Z[j];if(i<NX&&j<nz-1){const a=i*nz+j;gi.push(a,a+1,a+nz,a+1,a+nz+1,a+nz)}}
const gg=new T.BufferGeometry;gg.setAttribute('position',new T.BufferAttribute(gp,3));gg.setIndex(gi);gg.computeVertexNormals();{const n=gg.attributes.normal;for(let j=0;j<nz;j++){const a=new T.Vector3().fromBufferAttribute(n,j).add(new T.Vector3().fromBufferAttribute(n,NX*nz+j)).normalize();n.setXYZ(j,a.x,a.y,a.z);n.setXYZ(NX*nz+j,a.x,a.y,a.z)}}
const shU={value:null};const gm=new T.MeshStandardMaterial({color:0xffffff,roughness:1,envMapIntensity:1});gm.onBeforeCompile=s=>{s.uniforms.nt={value:nt};s.uniforms.sh=shU;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 W;').replace('#include <begin_vertex>','#include <begin_vertex>\nW=position;');
s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 W;uniform sampler2D nt,sh;float SN;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`)
.replace('#include <color_fragment>',`vec4 n0=texture2D(nt,W.xz/60.),n1=texture2D(nt,W.xz/7.5),n2=texture2D(nt,W.xz/1.2);float e=abs(W.z)-${HALF.toFixed(2)}-(texture2D(nt,vec2(W.x/60.,W.z>0.?.2:.7)).r-.5)*1.1;
float dust=smoothstep(.50,.78,texture2D(nt,vec2(W.x/30.,W.z/7.5)).r*.6+n1.r*.35+n2.g*.12-.10*smoothstep(1.6,.2,abs(abs(W.z)-1.5))+.34*smoothstep(-1.5,.05,e));SN=max(smoothstep(-.12,.12,e+(n1.r-.5)*.5),dust);
vec3 tar=mix(vec3(.040,.042,.047),vec3(.085,.087,.092),n2.g*.55+n1.r*.45);tar*=.82+.4*step(.80,n2.g);
float dash=smoothstep(.06,.045,abs(abs(W.z)-3.1))*step(.3,fract(W.x/8.))*(.55+.45*smoothstep(.35,.5,n2.r+n1.g*.3));tar=mix(tar,vec3(.62,.62,.60),dash);
float tick=smoothstep(.03,.02,abs(mod(W.x+2.5,5.)-2.5))*smoothstep(3.1,3.05,abs(W.z))*smoothstep(2.65,2.7,abs(W.z));tar=mix(tar,vec3(.6),tick*.8);
vec3 sno=mix(vec3(.80,.84,.90),vec3(.93,.94,.96),n0.r*.5+n1.r*.5);diffuseColor.rgb=mix(tar,sno,SN);`)
.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.62+.3*n2.g,.78,SN);')
.replace('#include <normal_fragment_maps>',`float far=smoothstep(60.,8.,length(vViewPosition));vec2 b=((n1.ba-.5)*.55+(n2.ba-.5)*.5*far)*mix(.35,1.,SN);normal=normalize(normal+(viewMatrix*vec4(b.x,0.,b.y,0.)).xyz);`)
.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\nfloat ts=texture2D(sh,vec2(W.x/${PER}.,(W.z+60.)/120.)).r*step(abs(W.z),60.);reflectedLight.directDiffuse*=1.-ts*.94;reflectedLight.directSpecular*=1.-ts;`)
.replace('#include <opaque_fragment>',`vec2 cell=floor(W.xz*110.);float g=hh(cell);vec3 vd=normalize(vViewPosition);float tw=fract(g*91.+dot(vd,vec3(13.,7.,19.)));outgoingLight+=vec3(1.,.93,.84)*step(.9972,g)*smoothstep(.75,1.,tw)*SN*smoothstep(16.,3.,length(vViewPosition))*1.8*step(.02,dot(reflectedLight.directDiffuse,vec3(1.)));\n#include <opaque_fragment>`)};
const land=new T.Group;for(const k of[-1,0,1]){const m=new T.Mesh(gg,gm);m.position.x=k*PER;m.receiveShadow=true;land.add(m)}S.add(land);
tell(.3);
/* spruces: pictures rendered with this same sun, turned to face you */
const tex=await new T.TextureLoader().loadAsync('/heavy/a/spruce.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
const spots=[];for(let i=0;i<2600&&spots.length<(touch?300:460);i++){const x=rnd()*PER,s=rnd()<.5?-1:1,d=17+Math.pow(rnd(),1.5)*101,z=s*d;if(at(x/90,z/90)<.40&&d<38)continue;if(spots.every(p=>Math.hypot(Math.min(Math.abs(p[0]-x),PER-Math.abs(p[0]-x)),p[1]-z)>2.3+d*.02))spots.push([x,z,.72+rnd()*.5,rnd()*4|0])}
const q=new T.PlaneGeometry(8,13).translate(0,6.5,0),tg=new T.InstancedBufferGeometry;tg.index=q.index;tg.attributes.position=q.attributes.position;tg.attributes.uv=q.attributes.uv;tg.instanceCount=spots.length*3;const ia=new Float32Array(spots.length*3*4),ib=new Float32Array(spots.length*3*2);let c=0;for(const k of[-1,0,1])for(const[x,z,s,v]of spots){ia.set([x+k*PER,lift(x,z)-.12,z,s],c*4);ib.set([v,rnd()],c*2);c++}
tg.setAttribute('a',new T.InstancedBufferAttribute(ia,4));tg.setAttribute('b',new T.InstancedBufferAttribute(ib,2));
const tv=`attribute vec4 a;attribute vec2 b;uniform vec2 face;varying vec2 u;varying float k;`,tp=`vec3 P=a.xyz+vec3(-face.y,0.,face.x)*position.x*a.w+vec3(0.,position.y*a.w,0.);u=vec2((b.x+uv.x)/4.,uv.y);k=b.y;`;
const treeM=new T.ShaderMaterial({side:2,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),t:{value:tex},face:{value:new T.Vector2(1,0)},flip:{value:0}},fog:true,vertexShader:`#include <fog_pars_vertex>\n${tv}uniform float flip;void main(){${tp}if(flip>.5)u.x=(b.x+1.-uv.x)/4.;vec4 mvPosition=modelViewMatrix*vec4(P,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D t;varying vec2 u;varying float k;void main(){vec4 c=texture2D(t,u);if(c.a<.42)discard;gl_FragColor=vec4(pow(c.rgb,vec3(1.04))*(.9+k*.25)*1.02,1.);
#include <fog_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});treeM.alphaToCoverage=false;
const forest=new T.Mesh(tg,treeM);forest.frustumCulled=false;
/* their shadows never move, so they are drawn once onto a picture of the field */
{const img=tex.image,c4=document.createElement('canvas');c4.width=img.width;c4.height=img.height;const y=c4.getContext('2d');y.drawImage(img,0,0);y.globalCompositeOperation='source-in';y.fillStyle='#fff';y.fillRect(0,0,c4.width,c4.height);
const w=touch?2048:4096,h=touch?1024:2048,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);const kx=w/PER,kz=h/120,H=Math.hypot(SD.x,SD.z),dx=-SD.x/H,dz=-SD.z/H,L=H/SD.y,cw=img.width/4,ch=img.height;x.globalAlpha=.95;
for(const[tx,tz,s,v]of spots)for(const k of[-1,0,1]){const ux=-dz*8*s/cw,uz=dx*8*s/cw,vx=-dx*L*13*s/ch,vz=-dz*L*13*s/ch,ox=tx+k*PER-ux*cw/2+dx*L*13*s,oz=tz-uz*cw/2+dz*L*13*s;x.setTransform(ux*kx,uz*kz,vx*kx,vz*kz,ox*kx,(oz+60)*kz);x.drawImage(c4,v*cw,0,cw,ch,0,0,cw,ch)}
const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;shU.value=t}
land.add(forest);
/* windsock, one every field length */
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o}),pole=new T.Mesh(new T.CylinderGeometry(.035,.05,5.4,14).translate(0,2.7,0),M(0xd8dbe0));const sockG=new T.CylinderGeometry(.13,.27,1.9,24,20,true).rotateZ(Math.PI/2).translate(.95,0,0),sc=[];for(let i=0;i<sockG.attributes.position.count;i++){const s=(sockG.attributes.position.getX(i)/1.9*5|0)%2;sc.push(...(s?[.9,.9,.9]:[.85,.17,.04]))}sockG.setAttribute('color',new T.Float32BufferAttribute(sc,3));const sock=new T.Mesh(sockG,M(0xffffff,{vertexColors:true,side:2,roughness:.85}));sock.position.set(0,5.25,0);const base=sockG.attributes.position.array.slice();
const ws=new T.Group;ws.add(pole,sock);ws.position.set(-19,lift(221,-8.4)-.05,-8.4);ws.traverse(o=>{o.castShadow=o.receiveShadow=true});land.add(ws);
tell(.45);
/* the drones */
const raw=await(await fetch('/heavy/a/'+I.file)).arrayBuffer();await D.ready;
const LOOK=[['#15171a',.36,0,1],['#141518',.5,0,0],['#b9bcc2',.3,1,0],['#1f7fc4',.32,.85,0],['#b8622f',.38,1,0],['#0d3a2a',.5,0,0],['#05060f',.06,0,0],['#fff',.5,0,0],['#0c0d0f',.85,0,0],['#b51717',.45,0,0],['#d8d8d8',.6,0,0],['#191b1f',.4,0,2],['#0d0e10',.95,0,0],['#d9a63a',.45,0,0]];
const geo=k=>{const h=I[k],v=new Uint8Array(h.n*h.s),i=new Uint8Array(h.m*4);D.decodeVertexBuffer(v,h.n,h.s,new Uint8Array(raw,h.o,h.a));D.decodeIndexBuffer(i,h.m,4,new Uint8Array(raw,h.o+h.a,h.b));const d=new DataView(v.buffer),p=new Float32Array(h.n*3),n=new Float32Array(h.n*3),c=new Float32Array(h.n*4),m=new Float32Array(h.n*3);
 for(let j=0;j<h.n;j++){const o=j*h.s,l=LOOK[d.getUint8(o+7)/16|0],k=new T.Color(l[0]);for(let a=0;a<3;a++){p[j*3+a]=d.getInt16(o+a*2,true)/50000;n[j*3+a]=d.getInt8(o+8+a)/127}c.set([k.r,k.g,k.b,(d.getUint8(o+6)/255)**2],j*4);m.set([l[1],l[2],l[3]],j*3)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('cA',new T.BufferAttribute(c,4));g.setAttribute('mA',new T.BufferAttribute(m,3));g.setIndex(new T.BufferAttribute(new Uint32Array(i.buffer),1));return g};
const dm=new T.MeshStandardMaterial({envMapIntensity:1.5});dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 cA;attribute vec3 mA;varying vec4 vC;varying vec3 vM,vO,vNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC=cA;vM=mA;vO=position;vNo=normal;');
s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec4 vC;varying vec3 vM,vO,vNo;float ao;float weave(vec2 p){p*=420.;vec2 c=floor(p),f=fract(p);float o=mod(c.x+c.y*2.,4.);float w=o<2.?abs(f.y-.5):abs(f.x-.5);return (o<2.?1.:.35)*(1.-w*1.1);}`)
.replace('#include <color_fragment>',`ao=vC.a;float sm=fract(sin(dot(floor(vO.xz*900.),vec2(12.98,78.2)))*43758.);diffuseColor.rgb=vC.rgb*(.94+.12*sm);vec3 an=abs(vNo);float wv=0.;if(vM.z>.5&&vM.z<1.5){vec2 q=an.y>.6?vO.xz:(an.x>an.z?vO.zy:vO.xy);float fade=smoothstep(2.2,.5,length(vViewPosition));wv=weave(q)*fade;diffuseColor.rgb*=1.+wv*1.5;}diffuseColor.rgb*=mix(.45,1.,ao);`)
.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vM.x+(sm-.5)*.08-wv*.12,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;')
.replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(ao,1.,.15);')};
const bg=geo('body'),mg=geo('motor'),pg=[geo('pa'),geo('pb')],AR=.225/Math.SQRT2;
const discT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),d=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=(i-127.5)/127.5,v=(j-127.5)/127.5,r=Math.hypot(u,v),a=Math.atan2(v,u),k=(j*256+i)*4,s=.55+.45*Math.pow(Math.abs(Math.cos(a)),1.6);d.data[k]=d.data[k+1]=d.data[k+2]=255;d.data[k+3]=255*(r<.07?0:ss(.07,.13,r)*(1-ss(.975,.995,r))*s*(.40-.22*r+.22*ss(.93,.97,r)))}x.putImageData(d,0,0);return new T.CanvasTexture(c)})();
const wrapT=blue=>{const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);if(blue){g.addColorStop(0,'#6cc0f2');g.addColorStop(1,'#3f9ddb')}else{g.addColorStop(0,'#e9ebee');g.addColorStop(1,'#c4c8ce')}x.fillStyle=g;x.fillRect(0,0,1024,256);for(let i=0;i<160;i++){x.fillStyle=`rgba(${rnd()>.5?'255,255,255':'0,20,40'},${rnd()*.035})`;x.fillRect(rnd()*1024,0,2+rnd()*22,256)}for(let i=1;i<6;i++){const y=i*1024/6;x.fillStyle='rgba(0,20,40,.10)';x.fillRect(y-5,0,4,256);x.fillStyle='rgba(255,255,255,.16)';x.fillRect(y,0,5,256)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const quads=[[1,1],[1,-1],[-1,-1],[-1,1]];                      // front right, front left, back left, back right
const drone=(blue)=>{const g=new T.Group,b=new T.Mesh(bg,dm);g.add(b);const mo=[],bl=[],di=[];quads.forEach(([x,z],i)=>{const m=new T.Mesh(mg,dm),p=new T.Mesh(pg[i%2],dm),d=new T.Mesh(new T.CircleGeometry(.127,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x0c0e11,map:discT,transparent:true,depthWrite:false,side:2,roughness:.5}));m.position.set(x*AR,0,z*AR);p.position.copy(m.position);d.position.set(x*AR,.0198,z*AR);g.add(m,p,d);mo.push(m);bl.push(p);di.push(d)});
 const k=new T.Group,cell=new T.Mesh(new T.BufferGeometry,new T.MeshPhysicalMaterial({map:wrapT(blue),roughness:.36,clearcoat:.5,clearcoatRoughness:.25})),st=[0,1].map(()=>new T.Mesh(new T.BufferGeometry,new T.MeshStandardMaterial({color:0x0e0f12,roughness:.9})));k.add(cell,...st);g.add(k);
 const strap=(h,w)=>{const s=new T.Shape,r=.006,a=w/2+.0014,H=h+.0014,o=new T.Path;const rr=(p,a,y0,y1,r)=>{p.moveTo(-a,y0);p.lineTo(-a,y1-r);p.quadraticCurveTo(-a,y1,-a+r,y1);p.lineTo(a-r,y1);p.quadraticCurveTo(a,y1,a,y1-r);p.lineTo(a,y0);p.closePath()};rr(s,a,0,H,r);rr(o,w/2+.0002,0,h+.0002,r-.001);s.holes.push(o);return new T.ExtrudeGeometry(s,{depth:.020,bevelEnabled:false,curveSegments:6}).translate(0,0,-.010).rotateY(Math.PI/2)};
 const size=mb=>{const[l,h,w]=pack(mb);cell.geometry.dispose();cell.geometry=new RoundedBoxGeometry(l,h,w,4,.0055);cell.position.y=.0318+h/2;st.forEach((s,i)=>{s.geometry.dispose();s.geometry=strap(h,w);s.position.set((i?-1:1)*Math.min(l*.27,.05),.0318,0)})};
 g.traverse(o=>{o.castShadow=o.receiveShadow=true});di.forEach(d=>{d.castShadow=d.receiveShadow=false});S.add(g);let an=[0,1,2,3].map(()=>rnd()*6);
 return{g,size,set(s,off,dt){g.position.set(s.p[0]-off,s.p[1]+.0567,s.p[2]);g.quaternion.set(s.q[1],s.q[2],s.q[3],s.q[0]);for(let i=0;i<4;i++){const f=Math.sqrt(Math.max(s.f[i],0)/12.5),sp=f*760;an[i]+=(i%2?-1:1)*Math.min(sp,46+f*20)*dt;mo[i].rotation.y=an[i];bl[i].rotation.y=an[i];const v=ss(.10,.26,f);bl[i].visible=v<.98;di[i].visible=v>.02;di[i].material.opacity=v;di[i].rotation.y=an[i]*.13}}}};
const d1=drone(false),d2=drone(true);
/* paint on the tarmac: where you let go, and where each one stopped */
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const flat=(g,m)=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.renderOrder=1;o.visible=false;S.add(o);return o},pm=(c,t)=>new T.MeshStandardMaterial({color:c,map:t||null,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const unit=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),line=flat(unit,pm(0xf4f4f2));line.scale.set(.09,1,3.4);const lanes=[flat(unit,pm(0xf4f4f2)),flat(unit,pm(0x52b4f0))],ends=[flat(unit,pm(0xf4f4f2)),flat(unit,pm(0x52b4f0))];
const nums=[0,1].map(i=>{const c=document.createElement('canvas');c.width=448;c.height=192;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const o=flat(new T.PlaneGeometry(.88,.95).rotateX(-Math.PI/2),pm(0xffffff,t));let last='';return{o,put(s){if(s===last)return;last=s;const x=c.getContext('2d');x.clearRect(0,0,448,192);x.font='600 150px CP,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=i?'#62bdf4':'#f4f4f2';x.fillText(s,224,104);t.needsUpdate=true}}});
/* a little snow in the air shows how fast you're going */
const SN=touch?260:520,fp=new Float32Array(SN*3);for(let i=0;i<SN;i++){fp[i*3]=rnd()*24;fp[i*3+1]=rnd()*7;fp[i*3+2]=rnd()*20-10}const fg=new T.BufferGeometry;fg.setAttribute('position',new T.BufferAttribute(fp,3));const dot=paint(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32)});
const flakes=new T.Points(fg,new T.PointsMaterial({map:dot,size:.022,transparent:true,opacity:.75,depthWrite:false,color:0xffffff}));flakes.frustumCulled=false;S.add(flakes);
tell(.7);
const V=new T.Vector3,pos=new T.Vector3,F=new T.Vector3,RT=new T.Vector3,U=new T.Vector3;const see=new T.Vector3;let first=true,time=0;
const api={R,S,cam,d1,d2,lift,
 marks(m,off){const on=!!m;line.visible=on;if(!on){for(const o of[...lanes,...ends,nums[0].o,nums[1].o])o.visible=false;return}line.position.set(m.x-off,.012,m.z);m.at.forEach((d,i)=>{const z=m.z+(i?1:-1)*.55*(m.gap||1),L=Math.max(d,.01);lanes[i].visible=d>.15;lanes[i].scale.set(L,1,.055);lanes[i].position.set(m.x-off+L/2,.011,z);ends[i].visible=nums[i].o.visible=m.done[i];ends[i].scale.set(.07,1,.7);ends[i].position.set(m.x-off+L,.013,z);nums[i].o.rotation.y=Math.PI/2-m.az*.6;nums[i].o.position.set(m.x-off+L+.52,.013,z);if(m.done[i])nums[i].put(d.toFixed(d<9.95?1:0)+' m')})},
 frame(dt,o){time+=dt;const{off,a,b,az,el,near,pad,fast}=o;
  // the closest place the camera can stand and still fit everything in the free part of the picture, worked out exactly
  const ax=a.p[0]-off,bx=b.p[0]-off,cx=(ax+bx)/2,cz=(a.p[2]+b.p[2])/2;F.set(-Math.cos(el)*Math.cos(az),-Math.sin(el),-Math.cos(el)*Math.sin(az));RT.set(-F.z,0,F.x).normalize();U.crossVectors(RT,F);
  const tv=Math.tan(cam.fov*Math.PI/360),th=tv*cam.aspect,xL=(-1+2*pad.l)*th,xR=(1-2*pad.r)*th,yB=(-1+2*pad.b)*tv,yT=(1-2*pad.t)*tv;let A=1e9,B2=-1e9,C=1e9,E=-1e9,zn=1e9;
  for(const[x,y,z,r,u]of o.pts){V.set(x-off,y,z);const X=V.dot(RT),Y=V.dot(U),Zz=V.dot(F);A=Math.min(A,X-r-xL*Zz);B2=Math.max(B2,X+r-xR*Zz);C=Math.min(C,Y-u-yB*Zz);E=Math.max(E,Y+u-yT*Zz);zn=Math.min(zn,Zz)}
  const z=Math.min((A-B2)/(xR-xL),(C-E)/(yT-yB),zn-near),X=(A+xL*z+B2+xR*z)/2,Y=(C+yB*z+E+yT*z)/2,k=first?1:1-Math.exp(-dt*fast);see.x+=(X-see.x)*k;see.y+=(Y-see.y)*k;see.z+=(z-see.z)*k;first=false;
  pos.set(0,0,0).addScaledVector(RT,see.x).addScaledVector(U,see.y).addScaledVector(F,see.z);pos.y=Math.max(pos.y,.32+Math.max(0,lift(pos.x+off,pos.z)));cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(V.copy(pos).add(F));
  dome.position.copy(pos);treeM.uniforms.face.value.set(-F.x,-F.z).normalize();treeM.uniforms.flip.value=F.x>0?1:0;land.position.x=-(((off%PER)+PER)%PER);
  d1.set(a,off,dt);d2.set(b,off,dt);const r=Math.max(5,Math.abs(ax-bx)*.7+5);V.set(cx,0,cz);sun.target.position.copy(V);sun.position.copy(V).addScaledVector(SD,70);const sc=sun.shadow.camera;if(Math.abs(sc.right-r)>.6){Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,near:1,far:120});sc.updateProjectionMatrix()}
  const P=sockG.attributes.position;if(o.sway){for(let i=0;i<P.count;i++){const x=base[i*3],t=x/1.9;P.setY(i,base[i*3+1]-t*t*.62+Math.sin(time*5-x*3)*.05*t);P.setZ(i,base[i*3+2]+Math.sin(time*3.3-x*2.4)*.13*t)}P.needsUpdate=true;sock.rotation.y=.5+Math.sin(time*.4)*.2}
  if(o.sway)for(let i=0;i<SN;i++){fp[i*3+1]-=dt*(.35+(i%7)*.05);fp[i*3+2]-=dt*.5;if(fp[i*3+1]<0)fp[i*3+1]+=7}const ox=off+cx;for(let i=0;i<SN;i++){const w=((fp[i*3]-ox)%24+24)%24;fp[i*3]=ox-12+w-0;const z=((fp[i*3+2]-cz+10)%20+20)%20;fp[i*3+2]=cz-10+z}flakes.position.x=-off;fg.attributes.position.needsUpdate=true;
  R.render(S,cam)},
 size(){const w=box.clientWidth,h=box.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,touch?1.6:1.75));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h>1?32:40;cam.updateProjectionMatrix()},reset(){first=true}};
api.size();await R.compileAsync(S,cam);tell(1);return api}
