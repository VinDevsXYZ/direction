// The picture was rendered once per light. The browser mixes the lights and draws the water, so nothing heavy runs here.
const VS = `attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const COMMON = `precision highp float;varying vec2 u;uniform float T;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*max(v,vec3(1e-10));v=clamp(log2(v),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;v=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;return clamp(v,0.,1.);}
vec3 dec(vec4 c,float m){return pow(c.rgb,vec3(2.4))*m;}
// how far a spot on the ceiling is from the middle of the patch, in metres. The edge is uneven, like a real one
const vec2 PC=vec2(1.74,2.32);
float field(vec2 c,float rough){vec2 d=c-PC;d.y*=1.12;float a=atan(d.y,d.x),r=length(d);r*=1.+.16*sin(a*2.+.6)+.07*sin(a*3.+2.1)+rough*((fbm(c*7.+2.)-.5)*.62+(fbm(c*26.)-.5)*.16);return r;}
float grow(vec2 c,float g){vec2 d=c-PC;float a=atan(d.y,d.x);return .235+g*(.018+.135*pow(max(0.,cos(a-.35)),1.6));}
// a water stain: a brown rim where it stopped, damp in the middle
vec3 stain(vec3 col,vec2 c,float g,float wet,out float e){float r=field(c,1.),R=grow(c,g);e=R-r;float in_=smoothstep(-.004,.012,e);float rim=exp(-pow((e-.010)/.013,2.))+.55*exp(-pow((e-.055)/.012,2.))*vn(c*9.)+.35*exp(-pow((e-.10)/.010,2.));vec3 t=mix(vec3(1.),vec3(.80,.72,.585),in_*(.62+.3*fbm(c*11.)));t*=mix(vec3(1.),vec3(.76,.62,.44),clamp(rim,0.,1.)*in_*.75);t*=mix(1.,.86,wet*in_*smoothstep(.02,.16,e));return col*t;}`;
const HOUSE = `uniform sampler2D n,m,j,s,k;uniform vec4 w,mx;uniform float flow,path,g,show;
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 q=p-a,d=b-a;t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t);}
void main(){vec2 P=vec2(-.56+u.x*7.,-.62+u.y*9.);vec2 uv=vec2(u.x,1.-u.y);
 vec3 c=dec(texture2D(n,uv),mx.x)*w.x+dec(texture2D(m,uv),mx.y)*w.y+dec(texture2D(j,uv),mx.z)*w.z+dec(texture2D(s,uv),mx.w)*w.w;vec3 K=texture2D(k,uv).rgb;
 // the wet patch on Maja's ceiling, in perspective
 if(K.r>.02&&show>0.){float f=(P.y-1.35)/1.41;float y=13./max(f,.2)-13.;vec2 q=vec2(2.94+(P.x-2.94)*(13.+y)/13.,y);float e;vec3 a=stain(c,q,g,1.,e);c=mix(c,a*mix(1.,.8,smoothstep(0.,.05,e)),K.r*show);}
 // the water itself: a slow run along the beam, wood darker around it
 float t0,t1,t2,t3;vec2 A=vec2(1.268,3.225),B=vec2(1.268,3.055),C=vec2(1.885,2.905),D=vec2(1.922,2.765),E=vec2(1.922,2.56);
 float wob=(vn(vec2(P.x*3.2,P.y*2.))-.5)*.045;vec2 Q=P+vec2(wob*.4,wob);float d1=seg(Q,B,C,t1),d2=seg(Q,C,D,t2),d3=seg(P,D,E,t3),d0=seg(P,vec2(A.x,3.10),B,t0);
 float L=min(d0,min(d1,min(d2,d3)));float along=d0==L?t0*.08:d1==L?.08+t1*.62:d2==L?.70+t2*.15:.85+t3*.15;float on=smoothstep(along-.02,along+.03,path);
 float slab=K.g;c=mix(c,c*vec3(.42,.40,.42),on*slab*exp(-L*L/.0035)*.9);
 float run=.55+.45*sin(along*70.-T*3.4+vn(P*30.)*3.);float core=exp(-L*L/.00009)*(.30+.70*pow(run,2.2)),halo=exp(-L/.05)*.13;vec3 mint=vec3(.42,.80,.86);
 float region=max(slab,K.r*.55);c+=mint*(core*1.15+halo)*on*flow*region;
 // drops under the pipe
 float dy=A.y-P.y;for(int i=0;i<2;i++){float ph=fract(T*.72+float(i)*.5);float fall=ph<.45?0.:pow((ph-.45)/.55,2.)*.16;float sz=ph<.45?.006+.010*ph/.45:.0135;vec2 o=P-vec2(A.x,A.y-.012-fall);o.y*=.72;float dr=smoothstep(sz,sz*.45,length(o));if(P.y>3.10)c=mix(c,mint*1.5+.35,dr*flow);}
 c+=mint*.10*exp(-dot(P-A,P-A)/.012)*flow*step(3.10,P.y);
 vec3 o=agx(c*1.52);o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,1.12);o+=(h1(u*917.+T*.01)-.5)/255.;gl_FragColor=vec4(o,1.);}`;
const PHOTO = `uniform sampler2D n,k;uniform vec4 mx;uniform float g,line,flash,wet;
const vec3 O=vec3(1.98,1.02,1.18);
float pencil(vec2 c){vec2 d=c-PC;float a=atan(d.y,d.x);float R=.262+.006*sin(a*5.+1.)+.004*sin(a*9.+.4)+.003*sin(a*17.);float r=field(c,.10);float q=r-R;float s=exp(-pow(q/.0034,2.))+.55*exp(-pow((q-.0085-.004*sin(a*3.))/.0026,2.))*step(-1.2,a)*step(a,.9);return s*(.55+.45*vn(c*420.))*(.75+.25*vn(c*60.));}
void main(){vec2 uv=vec2(u.x,1.-u.y);vec3 c=dec(texture2D(n,uv),mx.x);float K=texture2D(k,uv).r;vec3 F=normalize(vec3(1.72,2.62,2.76)-O),R=normalize(cross(F,vec3(0,0,1))),U=cross(R,F);vec3 V=F+R*((u.x-.5)*2.*.5)+U*((u.y-.5)*2.*.66667);float t=(2.76-O.z)/V.z;vec2 q=(O+V*t).xy;
 if(V.z>0.){float e;vec3 a=stain(c,q,g,wet,e);float gl=smoothstep(.02,.12,e)*wet;float sp=pow(max(0.,1.-length(q-vec2(1.90,1.75))/.95),3.);a+=vec3(.95,.97,1.)*sp*gl*(.05+.10*fbm(q*30.));a=mix(a,a*.20+vec3(.006),clamp(pencil(q)*line,0.,.93));c=mix(c,a,K);}
 vec3 o=agx(c*mix(1.6,2.35,flash));o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,1.12);vec2 z=u-.5;o*=1.-.28*dot(z,z)*1.6;o+=(h1(u*811.)-.5)*.022;gl_FragColor=vec4(o,1.);}`;

function program(gl, fs) {
  const p = gl.createProgram();
  for (const [ty, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, COMMON + fs]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const loc = {}; return { p, u: (n, ...v) => { const l = loc[n] ??= gl.getUniformLocation(p, n); gl['uniform' + v.length + 'f'](l, ...v); }, i: (n, v) => gl.uniform1i(gl.getUniformLocation(p, n), v) };
}
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src; });
async function textures(gl, pr, list) {
  const im = await Promise.all(list.map(([, s]) => load(s)));
  im.forEach((m, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); pr.i(list[k][0], k); });
}
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function house(canvas, V, meta) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw Error('no webgl');
  const pr = program(gl, HOUSE); await textures(gl, pr, [['n', `a/night.webp?${V}`], ['m', `a/maja.webp?${V}`], ['j', `a/jonas.webp?${V}`], ['s', `a/stairs.webp?${V}`], ['k', `a/mask.png?${V}`]]);
  pr.u('mx', ...meta.house);
  const now = { night: 1, maja: 1, jonas: 0, stairs: .25, flow: 0, path: 0, g: 0, show: 1 }, to = { ...now }; let T = 0, last = 0, raf = 0, seen = true;
  const rate = { night: 1.6, maja: 3, jonas: 7, stairs: 7, flow: 1.6, path: .42, g: .5, show: 3 };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.min(1260, Math.round(canvas.clientWidth * d * 1.85)), h = Math.round(w * 9 / 7); if (w && (canvas.width !== w)) { canvas.width = w; canvas.height = h; } };
  function draw() { size(); gl.viewport(0, 0, canvas.width, canvas.height); pr.u('T', T % 1000); pr.u('w', now.night, now.maja, now.jonas, now.stairs); for (const k of ['flow', 'path', 'g', 'show']) pr.u(k, now[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function frame(ms) {
    raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; let moving = false;
    for (const k in to) { const d = to[k] - now[k]; if (Math.abs(d) > .001) { moving = true; now[k] = k === 'path' && d > 0 ? Math.min(to[k], now[k] + dt * rate.path) : now[k] + d * (1 - Math.exp(-dt * rate[k])); if (Math.abs(to[k] - now[k]) <= .001) now[k] = to[k]; } }
    if (!still) T += dt; draw(); if (seen && !document.hidden && (moving || (now.flow > .01 && !still))) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(canvas); new ResizeObserver(wake).observe(canvas); document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.classList.remove('on'); });
  draw(); return { set(v, snap) { Object.assign(to, v); if (snap || still) Object.assign(now, to); wake(); }, now, draw, tick(t) { T = t; draw(); } };
}
export async function photo(V, meta) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 1600; const gl = c.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) throw Error('no webgl');
  const pr = program(gl, PHOTO); await textures(gl, pr, [['n', `a/photo.webp?${V}`], ['k', `a/photomask.png?${V}`]]); pr.u('mx', meta.photo, 0, 0, 0);
  return { shoot(target, { g = 0, line = 0, wet = 1, w = 720, z = 1 } = {}) { gl.viewport(0, 0, c.width, c.height); pr.u('T', 0); pr.u('g', g); pr.u('line', line); pr.u('wet', wet); pr.u('flash', 1); gl.drawArrays(gl.TRIANGLES, 0, 3); target.width = w; target.height = w * 4 / 3; target.getContext('2d').drawImage(c, c.width * .47 * (1 - 1 / z), c.height * .36 * (1 - 1 / z), c.width / z, c.height / z, 0, 0, target.width, target.height); } };
}
