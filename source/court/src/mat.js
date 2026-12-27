import * as T from 'three';import {NOISE} from './glsl.js';
export const G={uT:{value:0},uWet:{value:0},uRain:{value:0},uSunE:{value:new T.Color()},uSunD:{value:new T.Vector3(0,1,0)},uMir:{value:null},uMirOn:{value:0},uRes:{value:new T.Vector2(1,1)},uClayC:{value:null},uClayH:{value:null},uWin:{value:0},uNight:{value:0}};
const WV='\nvec4 _w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n_w=instanceMatrix*_w;\n#endif\nvW=(modelMatrix*_w).xyz;\n';
// soft shadows: the further the thing is from its shadow, the wider the edge, using the real size of the sun
export const SHADOW_W=62,SHADOW_R=190;
T.ShaderChunk.shadowmap_pars_fragment=(()=>{const s=T.ShaderChunk.shadowmap_pars_fragment,i=s.indexOf('float getShadow(');let d=0,j=s.indexOf('{',i),k=j;for(;k<s.length;k++){if(s[k]==='{')d++;if(s[k]==='}'&&--d===0)break}
 return s.slice(0,i)+`
#ifdef SH_LOW
#define SHB 4
#define SHP 6
#else
#define SHB 9
#define SHP 14
#endif
float getShadow(sampler2D m,vec2 size,float inten,float bias,float rad,vec4 c){c.xyz/=c.w;vec3 qx=dFdx(c.xyz),qy=dFdy(c.xyz);float qd=qx.x*qy.y-qx.y*qy.x;vec2 gz=rad<0.&&abs(qd)>1e-12?clamp(vec2(qy.y*qx.z-qx.y*qy.z,qx.x*qy.z-qy.x*qx.z)/qd,-3.,3.):vec2(0.);c.z+=bias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;vec2 cs=vec2(cos(a),sin(a));mat2 R=mat2(cs.x,cs.y,-cs.y,cs.x);float r;
 if(rad<0.){const float SR=.0034;float s=0.,n=0.;for(int i=0;i<SHB;i++){float q=sqrt((float(i)+.5)/float(SHB)),t=float(i)*2.39996323;vec2 of=R*vec2(cos(t),sin(t))*q*SR;float d=unpackRGBAToDepth(texture2D(m,c.xy+of));if(d<c.z+dot(of,gz)-.00003){s+=d;n+=1.;}}if(n<.5)return 1.;r=clamp((c.z-s/n)*${SHADOW_R.toFixed(1)}*.0058/${SHADOW_W.toFixed(1)},.55/size.x,SR);}else r=rad/size.x;
 float s=0.;for(int i=0;i<SHP;i++){float q=sqrt((float(i)+.5)/float(SHP)),t=float(i)*2.39996323;vec2 of=R*vec2(cos(t),sin(t))*q*r;s+=step(c.z+dot(of,gz),unpackRGBAToDepth(texture2D(m,c.xy+of)));}return mix(1.,s/float(SHP),inten);}`+s.slice(k+1)})();
export function patch(m,{u={},vp='',v=[],fp='',f=[],key='x'}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,u);s.vertexShader='varying vec3 vW;uniform float uT;\n'+vp+'\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>'+WV);for(const[a,b]of v){if(!s.vertexShader.includes(a))console.error('patch v',key,a);s.vertexShader=s.vertexShader.replace(a,b)}
  s.fragmentShader='varying vec3 vW;uniform float uT,uWet,uRain,uNight;uniform vec3 uSunE,uSunD;\n'+NOISE+fp+'\n'+s.fragmentShader;for(const[a,b]of f){if(!s.fragmentShader.includes(a))console.error('patch f',key,a);s.fragmentShader=s.fragmentShader.replace(a,b)}};m.customProgramCacheKey=()=>key;if(['leaf','blade','bark','gnd','hill','surf0','surf00','surf01','link','net','tile','win'].includes(key))m.defines={...m.defines,SH_LOW:1};return m}
const NM='#include <normal_fragment_maps>',RM='#include <roughnessmap_fragment>',CM='#include <color_fragment>';
export {NM,RM,CM};
// every close surface varies three ways: colour, shine and height
export function surf(c1,c2,{f=[4,4,4],bump=.4,rough=.6,rv=.25,metal=0,fine=60,fb=.25,grime=.25,sss=0,key='s',env=1,side=T.FrontSide,vc=false}={}){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:rough,metalness:metal,side,vertexColors:vc,envMapIntensity:env});
 const u={c1:{value:new T.Color(c1)},c2:{value:new T.Color(c2)},uF:{value:new T.Vector3(...f)},uP:{value:new T.Vector4(bump,rv,fine,fb)},uQ:{value:new T.Vector2(grime,sss)}};
 return patch(m,{u,key:'surf'+(sss?1:0)+(vc?1:0),fp:`uniform vec3 c1,c2,uF;uniform vec4 uP;uniform vec2 uQ;float sH(vec3 p){return fbm3(p*uF)*uP.x+vn3(p*uP.z)*uP.w*.12;}`,f:[
  [CM,CM+`\nfloat sn=fbm3(vW*uF),sg=fbm3(vW*vec3(1.7,.9,1.7)+9.);float sd=smoothstep(.45,.0,vW.y)*.5+smoothstep(.5,.8,sg)*.6;diffuseColor.rgb*=mix(c1,c2,smoothstep(.25,.75,sn))*(1.-uQ.x*sd)*mix(1.,.72,uWet);`],
  [RM,RM+`\nroughnessFactor=clamp(roughnessFactor+(sn-.5)*2.*uP.y+sd*.12,.05,1.);roughnessFactor*=mix(1.,.5,uWet);`],
  [NM,NM+`\n{float e=.0025;vec3 g=vec3(sH(vW+vec3(e,0,0)),sH(vW+vec3(0,e,0)),sH(vW+vec3(0,0,e)))-sH(vW);g=(viewMatrix*vec4(g/e,0.)).xyz;float fade=exp(-length(vViewPosition)*.09);normal=normalize(normal-(g-dot(g,normal)*normal)*.0062*fade);}`],
  ...(sss?[['#include <opaque_fragment>',`{float bk=pow(max(dot(normalize(vViewPosition),-normalize((viewMatrix*vec4(uSunD,0.)).xyz)),0.),2.);outgoingLight+=diffuseColor.rgb*uSunE*uQ.y*(.25+bk);}\n#include <opaque_fragment>`]]:[])]})}
