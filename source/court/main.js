import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// the court faces this compass direction, seen from your end
const FACING=238,LAT=59.34,LON=18.06,DAY=Date.UTC(2027,7,28),ZONE=2;
const rad=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

export function sunAt(h){
  const d=(DAY+(h-ZONE)*36e5)/864e5-10957.5,g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d;
  const L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=(23.439-3.6e-7*d)*rad;
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
  const st=(18.697374558+24.06570982441908*d)*15*rad+LON*rad,H=st-ra,p=LAT*rad;
  const alt=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/rad+180;
  return{alt:alt/rad,az:(az%360+360)%360};
}
export const rel=s=>((s.az-FACING+540)%360)-180;
const dirOf=s=>{const r=rel(s)*rad,a=s.alt*rad;return new T.Vector3(Math.sin(r)*Math.cos(a),Math.sin(a),-Math.cos(r)*Math.cos(a))};
export const cloudAt=h=>ss(11.6,13,h)*(1-ss(15.1,16.3,h)),rainAt=h=>ss(12.9,13.1,h)*(1-ss(14.85,15,h)),wetAt=h=>ss(12.95,13.3,h)*(1-ss(15.2,16.05,h)),lampsAt=h=>ss(19.15,19.3,h);

/* scene */
const box=document.getElementById('scene'),R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.ACESFilmicToneMapping;box.prepend(R.domElement);
R.domElement.setAttribute('aria-hidden','true');
const S=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.1,400);S.fog=new T.Fog(0xffffff,60,190);
const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:220});S.add(sun,sun.target);
const hemi=new T.HemisphereLight(0xbcd6ff,0x5b5238,1);S.add(hemi);
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o});
const add=(g,m,x=0,y=0,z=0,cast=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;S.add(o);return o};

/* sky */
const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:{top:{value:new T.Color},low:{value:new T.Color},sd:{value:new T.Vector3},glow:{value:new T.Color},cl:{value:0},disc:{value:1},t:{value:0}},
vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 d;uniform vec3 top,low,sd,glow;uniform float cl,disc,t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));float a=max(dot(v,sd),0.);
c+=glow*(pow(a,9.)*.2+pow(a,90.)*.55)*disc;vec2 q=v.xz/(y+.16)*1.25+vec2(t*.02,t*.008);float f=fb(q);float w=smoothstep(mix(.6,.18,cl),mix(.86,.62,cl),f)*smoothstep(.015,.2,y);
vec3 cc=mix(mix(low*1.04,vec3(1.),.45*disc),low*.86,cl);c=mix(c,cc,w*mix(.62,.95,cl));c+=glow*smoothstep(.99955,.9998,a)*3.*disc*(1.-cl);
c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`});
const dome=new T.Mesh(new T.SphereGeometry(300,48,24),sky);S.add(dome);

/* ground, clay and lines are one drawing so nothing overlaps */
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return t};
const GW=18.3,GH=36.6,PX=56;
const clayT=cv(GW*PX|0,GH*PX|0,(c,w,h)=>{c.fillStyle='#b9592f';c.fillRect(0,0,w,h);
  for(let i=0;i<60;i++){const x=rnd()*w,y=rnd()*h,r=90+rnd()*260,g=c.createRadialGradient(x,y,0,x,y,r),k=rnd()>.5?'rgba(222,134,86,':'rgba(120,48,22,';g.addColorStop(0,k+'.16)');g.addColorStop(1,k+'0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  c.lineWidth=1.200;for(let y=0;y<h;y+=5){c.strokeStyle=`rgba(${rnd()>.5?'236,160,116':'110,44,20'},${.04+rnd()*.08})`;c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=40)c.lineTo(x,y+Math.sin(x*.006+y*.01)*7);c.stroke()}
  for(let i=0;i<52000;i++){c.fillStyle=rnd()>.5?'rgba(238,164,120,.22)':'rgba(92,36,16,.2)';c.fillRect(rnd()*w,rnd()*h,1.6,1.6)}
  const sc=PX,ox=w/2,oy=h/2,L=(x1,y1,x2,y2,t=.05)=>{c.fillStyle='rgba(250,246,238,.95)';c.fillRect(ox+Math.min(x1,x2)*sc-t*sc/2,oy+Math.min(y1,y2)*sc-t*sc/2,Math.abs(x2-x1)*sc+t*sc,Math.abs(y2-y1)*sc+t*sc)};
  const A=5.485,B=4.115,E=11.885,V=6.4;L(-A,-E,-A,E);L(A,-E,A,E);L(-B,-E,-B,E);L(B,-E,B,E);L(-A,-E,A,-E,.1);L(-A,E,A,E,.1);L(-B,-V,B,-V);L(-B,V,B,V);L(0,-V,0,V);L(0,-E,0,-E+.12);L(0,E-.12,0,E);
  for(let i=0;i<9000;i++){c.fillStyle='rgba(185,89,47,.35)';c.fillRect(rnd()*w,rnd()*h,2,2)}});
const clay=M(0xffffff,{map:clayT,roughness:.95});const ct=add(new T.PlaneGeometry(GW,GH),clay,0,.02,0,false);ct.rotation.x=-Math.PI/2;
const grassT=cv(1024,1024,(c,w,h)=>{c.fillStyle='#5d7a38';c.fillRect(0,0,w,h);for(let i=0;i<70000;i++){c.fillStyle=['rgba(120,150,70,.35)','rgba(50,74,30,.35)','rgba(150,160,90,.2)'][rnd()*3|0];c.fillRect(rnd()*w,rnd()*h,1.500,4)}});grassT.wrapS=grassT.wrapT=T.RepeatWrapping;grassT.repeat.set(34,34);
const gm=M(0xffffff,{map:grassT,roughness:1});const shape=new T.Shape([[-200,-200],[200,-200],[200,200],[-200,200]].map(p=>new T.Vector2(...p)));shape.holes.push(new T.Path([[-GW/2,-GH/2],[-GW/2,GH/2],[GW/2,GH/2],[GW/2,-GH/2]].map(p=>new T.Vector2(...p))));
const gg=new T.ShapeGeometry(shape);gg.attributes.uv.array.forEach((v,i,a)=>a[i]=v/400);const gr=add(gg,gm,0,0,0,false);gr.rotation.x=-Math.PI/2;
const wood=M(0x8a6844),dark=M(0x1f2a26,{roughness:.6}),white=M(0xf4f1ea,{roughness:.7}),steel=M(0x2d3a35,{roughness:.5,metalness:.3});

/* net */
const netT=cv(1024,96,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='rgba(20,24,22,.92)';c.lineWidth=1.500;for(let x=0;x<=w;x+=8){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}for(let y=0;y<=h;y+=8){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}});
const sag=(g,top)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i))/6.4,s=mix(.914,1.07,x*x);p.setY(i,p.getY(i)>0||top?p.getY(i)+(s-1.07):p.getY(i))}g.computeVertexNormals();return g};
{const n=new T.PlaneGeometry(12.7,.93,40,1);n.translate(0,0,0);const m=add(sag(n),new T.MeshStandardMaterial({map:netT,transparent:true,side:2,roughness:1}),0,.525,0,false);m.castShadow=false;
 const b=new T.BoxGeometry(12.7,.07,.03,40,1,1);add(sag(b,1),white,0,1.03,0);add(new T.BoxGeometry(.05,.84,.012),white,0,.44,.03);
 for(const x of[-6.42,6.42])add(new T.CylinderGeometry(.045,.045,1.12,16),dark,x,.58,0)}

/* fence round the far end and sides */
const meshT=cv(128,128,(c,w)=>{c.clearRect(0,0,w,w);c.strokeStyle='rgba(28,44,38,.9)';c.lineWidth=3;for(let i=-w;i<=2*w;i+=32){c.beginPath();c.moveTo(i,0);c.lineTo(i+w,w);c.moveTo(i,0);c.lineTo(i-w,w);c.stroke()}});meshT.wrapS=meshT.wrapT=T.RepeatWrapping;
const fence=(x,z,len,ry)=>{const t=meshT.clone();t.needsUpdate=true;t.repeat.set(len*2.6,7.8);const f=add(new T.PlaneGeometry(len,2.96),new T.MeshStandardMaterial({map:t,transparent:true,side:2,roughness:.8,depthWrite:false}),x,1.58,z,false);f.rotation.y=ry;f.receiveShadow=false;
 const n=Math.round(len/3),dx=Math.cos(ry),dz=-Math.sin(ry);for(let i=0;i<=n;i++){const k=(i/n-.5)*len;add(new T.CylinderGeometry(.035,.035,3.1,10),steel,x+dx*k,1.55,z+dz*k)}
 const rail=add(new T.CylinderGeometry(.03,.03,len,8),steel,x,3.13,z);rail.rotation.set(0,ry,Math.PI/2,'YXZ')};
fence(0,-GH/2-.35,GW+.1,0);fence(-GW/2-.35,-3,30.300,Math.PI/2);fence(GW/2+.35,-3,30.3,Math.PI/2);

/* umpire chair, bench, bag, balls */
{const g=new T.Group(),P=(w,h,d,x,y,z,m=white,rx=0,rz=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=o.receiveShadow=true;g.add(o)};
 for(const sx of[-1,1]){P(.06,1.9,.06,sx*.34,.95,.42,white,.16);P(.06,1.84,.06,sx*.34,.92,-.34)}for(let i=0;i<5;i++)P(.62,.045,.07,0,.3+i*.32,.545-i*.052);
 P(.78,.06,.62,0,1.9,-.02,wood);P(.78,.62,.05,0,2.24,-.36,wood);P(.06,.06,.6,-.4,2.16,-.02);P(.06,.06,.6,.4,2.16,-.02);g.position.set(-7.5,.02,0);g.rotation.y=Math.PI/2;S.add(g)}
{const g=new T.Group(),P=(w,h,d,x,y,z,m,ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o)};
 for(let i=0;i<3;i++)P(.13,.04,2.2,-.15+i*.15,.46,0,wood);for(let i=0;i<2;i++)P(.035,.14,2.2,.27,.66+i*.19,0,wood);for(const z of[-.85,.85]){P(.44,.05,.06,0,.41,z,steel);P(.05,.385,.05,-.18,.192,z,steel);P(.05,.9,.05,.315,.45,z,steel)}
 P(.34,.27,.7,-.02,.617,.4,M(0x23577a));P(.3,.025,.42,-.02,.495,-.45,white,.2);g.position.set(7.7,.02,3.4);S.add(g)}
{const bm=M(0xd8ee4e,{roughness:.9});for(const[x,z]of[[5.9,9.2],[6.15,9.42],[-3.1,-8.7],[2.2,4.1]])add(new T.SphereGeometry(.05,16,12),bm,x,.07,z)}

/* floodlights */
const lamps=[],bulb=new T.MeshBasicMaterial({color:0x555b58,toneMapped:false});
for(const x of[-9.95,9.95])for(const z of[-8.5,7.5]){add(new T.CylinderGeometry(.07,.11,9,12),steel,x,4.5,z);const k=-Math.sign(x);add(new T.BoxGeometry(.9,.08,.08),steel,x+k*.4,9.05,z);const hd=add(new T.BoxGeometry(.62,.12,1.1),steel,x+k*.95,8.93,z);hd.rotation.z=k*.22;
 const b=add(new T.PlaneGeometry(.5,.95),bulb,x+k*.945,8.855,z,false);b.rotation.set(Math.PI/2,k*.22,0);
 const l=new T.SpotLight(0xfff1d8,0,40,1.05,.65,1.2);l.position.set(x+k*1,8.7,z);l.target.position.set(k*-.5+x*.18,0,z*.75);if(z<0){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.001}S.add(l,l.target);lamps.push(l)}

/* clubhouse */
const win=new T.MeshStandardMaterial({color:0x26343a,roughness:.2,emissive:0xffc47a,emissiveIntensity:0});
{const g=new T.Group(),P=(geo,x,y,z,m)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};const red=M(0x8c3a2b,{roughness:.9});
 P(new T.BoxGeometry(6,3,13),0,1.5,0,red);const rs=new T.Shape([[-3.5,0],[0,2.1],[3.5,0]].map(p=>new T.Vector2(...p)));P(new T.ExtrudeGeometry(rs,{depth:13.8,bevelEnabled:false}),0,3.01,-6.9,M(0x34383a));
 for(const z of[-4.4,-1.7,3.9]){P(new T.BoxGeometry(.06,1.35,1.55),-3.035,1.75,z,white);P(new T.BoxGeometry(.04,1.15,1.35),-3.087,1.75,z,win);P(new T.BoxGeometry(.03,1.150,.06),-3.124,1.75,z,white)}
 P(new T.BoxGeometry(.06,2.2,1.1),-3.035,1.12,1.3,white);P(new T.BoxGeometry(.04,2,.9),-3.087,1.1,1.3,M(0x24453b));P(new T.BoxGeometry(2.4,.14,13),-4.3,.08,0,wood);g.position.set(18.5,0,-14.5);S.add(g)}

/* trees: leaves are small cards that take their light from the crown's shape */
const leaf=(n,rx,ry,blobs)=>{const p=[],nn=[],c=[],A=new T.Vector3,B=new T.Vector3,N=new T.Vector3,q=new T.Vector3;for(let i=0;i<n;i++){const b=blobs[rnd()*blobs.length|0];N.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize();const r=.72+.28*Math.cbrt(rnd());q.set(b[0]+N.x*b[3]*r,b[1]+N.y*b[3]*r*.92,b[2]+N.z*b[3]*r);
  A.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize();B.crossVectors(A,N.clone().add(new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5))).normalize();A.crossVectors(B,N).normalize();const s=.13+rnd()*.14,k=.62+.38*cl((q.y-ry)/(rx*1.6)+.5)+(rnd()-.5)*.24,w=rnd();
  const v=[[0,1.500],[.62,0],[0,-1.500],[-.62,0]].map(([a,e])=>[q.x+(A.x*a+B.x*e)*s,q.y+(A.y*a+B.y*e)*s,q.z+(A.z*a+B.z*e)*s]);for(const j of[0,1,2,0,2,3]){p.push(...v[j]);nn.push(N.x*.8,N.y*.8+.35,N.z*.8);c.push(k*(.13+w*.09),k*(.23+w*.07),k*.055)}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
const leafM=new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.75}),bark=M(0x5a4836,{roughness:1});
leafM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
const kinds=[0,1,2].map(()=>{const bl=[[0,5.6,0,1.75]];for(let i=0;i<8;i++){const a=i/8*6.283+rnd(),r=1.05+rnd()*.35;bl.push([Math.cos(a)*r,4+rnd()*2.7,Math.sin(a)*r,1.05+rnd()*.35])}bl.push([0,7.3,0,1.05]);
  const br=[new T.CylinderGeometry(.13,.24,4.6,9).translate(0,2.3,0)];return{g:leaf(5200,2.4,5.5,bl),b:br[0]}});
const spots=[];const plant=(x,z,s)=>{if(spots.every(p=>Math.hypot(p[0]-x,p[1]-z)>2.75*(p[2]+s)))spots.push([x,z,s])};
for(let i=0;i<5;i++)plant(-17+i*6.300,-25.5-rnd()*1.5,.95+rnd()*.28);for(let i=0;i<8;i++)plant(-15.8-rnd()*1.5,-19+i*6.4,.95+rnd()*.25);
for(let i=0;i<700;i++){const a=rnd()*6.283,r=27+rnd()*62,x=Math.cos(a)*r,z=Math.sin(a)*r-6;if(z<24&&!(x>11&&x<26&&z>-27&&z<-3)&&!(Math.abs(x)<14&&z>-24))plant(x,z,.95+rnd()*.6)}
kinds.forEach((k,j)=>{const L=spots.filter((_,i)=>i%3===j),m1=new T.InstancedMesh(k.g,leafM,L.length),m2=new T.InstancedMesh(k.b,bark,L.length),o=new T.Object3D;L.forEach(([x,z,s],i)=>{o.position.set(x,0,z);o.scale.setScalar(s);o.rotation.y=(x*7+z*3)%6.28;o.updateMatrix();m1.setMatrixAt(i,o.matrix);m2.setMatrixAt(i,o.matrix);m1.setColorAt(i,new T.Color().setHSL(.0,0,.86+.14*Math.abs(Math.sin(x*3+z))))});
 for(const m of[m1,m2]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;S.add(m)}});
/* how much of the court is shaded, by tracing towards the sun through the crowns */
const crowns=spots.flatMap(([x,z,s])=>[[x,5.4*s,z,2.35*s]]);
export function shadeAt(h){const s=sunAt(h);if(s.alt<1)return 1;const d=dirOf(s);let n=0,k=0;for(let x=-4;x<=4;x+=2)for(let z=-11;z<=11;z+=2){n++;for(const[a,b,c,r]of crowns){const px=a-x,py=b-1,pz=c-z,t=px*d.x+py*d.y+pz*d.z;if(t>0&&px*px+py*py+pz*pz-t*t<r*r){k++;break}}}return k/n}

/* rain */
const RN=2600,rp=new Float32Array(RN*6),rs=[];for(let i=0;i<RN;i++)rs.push([rnd()*30-15,rnd()*13,rnd()*28-16,13+rnd()*5]);const rg=new T.BufferGeometry;rg.setAttribute('position',new T.BufferAttribute(rp,3));
const rm=new T.LineBasicMaterial({color:0xdfe8ee,transparent:true,opacity:0,toneMapped:false,fog:false}),rain=new T.LineSegments(rg,rm);rain.frustumCulled=false;S.add(rain);

/* light for the hour */
const C=(...a)=>a.map(x=>new T.Color().setStyle(x,T.LinearSRGBColorSpace)),[DT,DL,GT,GL,NT,NL,CT,CLW]=C('#3a78bd','#c9dfec','#4d6f9f','#f4b777','#070c1c','#1c2740','#7e8a94','#b4bdc2'),tmp=new T.Color,tmp2=new T.Color,W=new T.Color(1,1,1);
const glare=document.getElementById('glare');let hour=-1,shadowKey='';
export function setHour(h){hour=h;const s=sunAt(h),d=dirOf(s),c=cloudAt(h),day=ss(-5,7,s.alt),gold=ss(-6,1,s.alt)*(1-ss(7,24,s.alt)),lamp=lampsAt(h),u=sky.uniforms;
  u.top.value.copy(NT).lerp(tmp.copy(DT).lerp(GT,gold),day).lerp(tmp2.copy(CT).multiplyScalar(mix(.2,1,day)),c*.92);u.low.value.copy(NL).lerp(tmp.copy(DL).lerp(GL,gold*.85),day).lerp(tmp2.copy(CLW).multiplyScalar(mix(.25,1,day)),c*.92);
  u.sd.value.copy(d);u.glow.value.setRGB(1,mix(.93,.62,gold),mix(.8,.3,gold));u.cl.value=c;u.disc.value=ss(-3,1,s.alt)*(1-c);
  S.fog.color.setRGB(u.low.value.r,u.low.value.g,u.low.value.b,T.SRGBColorSpace);S.fog.near=mix(70,34,c);S.fog.far=mix(230,120,c);
  sun.position.copy(d).multiplyScalar(110);sun.intensity=4.300*ss(-.5,9,s.alt)*(1-c*.93);sun.color.setRGB(1,mix(.95,.7,gold),mix(.87,.42,gold));
  hemi.intensity=mix(.16,mix(1.25,1.7,c),day);hemi.color.setStyle(c>.5?'#cdd6dc':gold>.5?'#c9c4d8':'#bcd6ff');
  for(const l of lamps)l.intensity=lamp*72;bulb.color.setRGB(...(lamp>.5?[1,.97,.88]:[.33,.36,.35]));win.emissiveIntensity=1.5*ss(8,-1,s.alt)||0;win.emissiveIntensity=1.5*(1-ss(-1,8,s.alt));
  const w=wetAt(h);clay.roughness=mix(.95,.34,w);clay.color.setScalar(mix(1,.56,w));R.toneMappingExposure=mix(1.15,.92,day);
  rm.opacity=.42*rainAt(h);rain.visible=rm.opacity>.01;
  const k=(h*40|0)+'';if(k!==shadowKey){shadowKey=k;R.shadowMap.needsUpdate=true}}

/* camera */
let mx=0,my=0,cx=0,cy=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1});
const size=()=>{const w=box.clientWidth,h=box.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<900?1.75:2));R.setSize(w,h);cam.aspect=w/h;cam.fov=w/h>1.25?44:w/h>.85?52:62;cam.updateProjectionMatrix();R.shadowMap.needsUpdate=true};
new ResizeObserver(size).observe(box);size();
const pv=new T.Vector3,quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=0;export const hooks={};
export function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;hooks.tick&&hooks.tick(dt);cx=mix(cx,quiet?0:mx,.04);cy=mix(cy,quiet?0:my,.04);cam.position.set(cx*1.1,2.75-cy*.3,17.6);cam.lookAt(cx*.35,2.45,-6);
  if(!quiet)sky.uniforms.t.value+=dt;
  if(rain.visible){for(let i=0;i<RN;i++){const r=rs[i];if(!quiet){r[1]-=r[3]*dt;if(r[1]<0)r[1]+=13}const j=i*6;rp[j]=r[0];rp[j+1]=r[1]+.42;rp[j+2]=r[2];rp[j+3]=r[0]+.02;rp[j+4]=r[1];rp[j+5]=r[2]}rg.attributes.position.needsUpdate=true}
  const s=sunAt(hour);pv.copy(dirOf(s)).multiplyScalar(200).add(cam.position).project(cam);const on=pv.z<1&&Math.abs(pv.x)<1.15&&pv.y<1.5&&pv.y>-.2,g=on?ss(0,5,s.alt)*(1-ss(28,42,s.alt))*(1-cloudAt(hour)):0;
  glare.style.opacity=g*.95;glare.style.setProperty('--x',(pv.x*.5+.5)*100+'%');glare.style.setProperty('--y',(.5-pv.y*.5)*100+'%');R.render(S,cam)}
const loop=n=>{frame(n);requestAnimationFrame(loop)};
export const start=()=>{if(!window.__still)requestAnimationFrame(loop)};
window.__court={setHour,frame,sunAt,shadeAt,rel,spots};
