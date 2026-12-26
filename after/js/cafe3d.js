// Fernhollow in real 3D. Light is worked out ahead of time and painted on, so the browser only moves things around.
// Plain WebGL2, no libraries. Nothing is drawn unless something moves.
const V4 = `#version 300 es
precision highp float;`;
const COMMON = `
uniform vec3 uEye; uniform sampler2D uEnv; uniform highp sampler3D uLut; uniform float uFade;
vec2 e2(vec3 d){ return vec2(.5+atan(d.x,d.y)/6.2831853, .5+asin(clamp(d.z,-1.,1.))/3.14159265); }
vec3 env(vec3 d, float lod){ return textureLod(uEnv, e2(d), lod).rgb; }
// reflections start from where the surface really is in the room, not from the middle of the picture
vec3 roomDir(vec3 p, vec3 r){ vec3 a=(vec3(-2.9,-5.4,0.)-p)/r, b=(vec3(2.9,6.5,3.15)-p)/r; vec3 m=max(a,b); float t=min(min(m.x,m.y),m.z); return normalize(p+r*max(t,.05)-vec3(1.51,1.32,1.22)); }
vec3 calm(vec3 c, float k){ return mix(c, vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.03,1.,.95), k); }
const vec3 KL=vec3(-.4767,.4577,.7505); uniform vec4 uCup;
// how much of the window light the cup blocks from here
float cupShade(vec3 p){ if(uCup.w<.5) return 1.; vec2 d=p.xy-uCup.xy; float t=max(0.,-dot(d,KL.xy)/dot(KL.xy,KL.xy)), z=p.z+KL.z*t-uCup.z, r=length(d+KL.xy*t), R=mix(.024,.042,clamp(z/.063,0.,1.)), w=.004+t*.10; float s=(1.-smoothstep(R-w,R+w,r))*(1.-smoothstep(.055-w,.066+w,z)); float e=length(d); s=max(s,.55*exp(-pow(e/.031,4.))*step(p.z,uCup.z+.006)); return 1.-s*.62; }
float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec4 film(vec3 c, float a){ vec3 t=clamp((log2(max(c,1e-5))+10.)/16.5,0.,1.); t=texture(uLut,t*(32./33.)+.5/33.).rgb; return vec4(t+(hash(gl_FragCoord.xy)-.5)/255.,1.)*a; }`;
const SH = {
  room: [`${V4}
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in uint m;
uniform mat4 uVP; uniform vec3 uLo,uHi; uniform vec4 uM[80]; uniform vec4 uT[80]; out vec3 P,N; out vec2 T; flat out vec4 M; flat out vec4 C;
void main(){ P=mix(uLo,uHi,p); N=n; T=t; M=uM[m]; C=uT[m]; gl_Position=uVP*vec4(P,1.); }`,
  `${V4}
in vec3 P,N; in vec2 T; flat in vec4 M; flat in vec4 C; out vec4 o; uniform sampler2D uAlb,uL0,uL1,uTer,uGone; uniform int uDis; uniform vec4 uTab[4]; uniform vec4 uBlob[3];${COMMON}
void main(){ if(M.z>1.5&&M.z<2.5){ o=film(C.rgb*C.a,1.); return; }
 vec3 n=normalize(N), v=normalize(uEye-P); vec3 l=texture(uL0,T).rgb; l*=l; 
 if(uDis==1){ vec3 e=texture(uL1,T).rgb; e*=e; float g=0.; for(int i=0;i<4;i++){ vec4 b=uTab[i]; vec2 q=(P.xy-b.xy)/b.zw+.5; bool lv=i<2||(i==2?P.z<1.06:P.z>=1.06); if(lv&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) g=texture(uGone,vec2(q.x,(clamp(q.y,.04,.96)+float(i))*.25)).r; } l=mix(l,e,g); }
 l*=4.; for(int i=0;i<3;i++){ vec4 b=uBlob[i]; if(b.w>0.&&abs(P.z-b.z)<.004&&n.z>.5){ float d=length(P.xy-b.xy)/abs(b.w); l*=1.-.62*exp(-d*d*2.2); } }
 if(P.z>.975&&P.z<.985&&n.z>.5) l*=mix(1.,cupShade(P),.8);
 float lum=dot(l,vec3(.33)), f=1.-max(dot(n,v),0.); f=f*f*f*f*f; vec3 r=roomDir(P,reflect(-v,n)); vec3 s=env(r,M.x*4.6); float oc=clamp(lum*1.9+.12,0.,1.15);
 if(M.z>.5&&M.z<1.5){ s=calm(s,.45); o=film(C.rgb*(s*1.15*mix(oc,1.,.4)+vec3(1.,.96,.88)*pow(max(dot(reflect(-v,n),KL),0.),mix(220.,14.,M.x))*.9*clamp(lum*2.,0.,1.))*(M.y+(1.-M.y)*f),1.); return; }
 vec3 a=M.z>2.5&&M.z<3.5?texture(uTer,P.xy/1.6).rgb:texture(uAlb,T).rgb;
 o=film(a*l+s*(M.y+(1.-M.y)*f*(1.-M.x)*(1.-M.x))*oc,1.); }`],
  glass: [`${V4}
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=3) in uint m; uniform mat4 uVP; uniform vec3 uLo,uHi; uniform vec4 uM[80]; uniform vec4 uT[80]; out vec3 P,N; flat out vec4 M; flat out vec4 C;
void main(){ P=mix(uLo,uHi,p); N=n; M=uM[m]; C=uT[m]; gl_Position=uVP*vec4(P,1.); }`,
  `${V4}
in vec3 P,N; flat in vec4 M; flat in vec4 C; out vec4 o;${COMMON}
void main(){ vec3 n=normalize(N), v=normalize(uEye-P); float c=abs(dot(n,v)), f=.04+.96*pow(1.-c,5.); vec3 r=env(roomDir(P,reflect(-v,faceforward(n,-v,n))),.3); float d=1.-dot(C.rgb,vec3(.333)); float a=clamp(f+.05+d*.55,0.,.92); o=film((r*f+C.rgb*.10*d)/a,a); }`],
  past: [`${V4}
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; uniform mat4 uVP,uW; uniform vec3 uLo,uHi; out vec3 P,N; out vec2 T;
void main(){ vec4 w=uW*vec4(mix(uLo,uHi,p),1.); P=w.xyz; N=mat3(uW)*n; T=t; gl_Position=uVP*w; }`,
  `${V4}
in vec3 P,N; in vec2 T; out vec4 o; uniform mat4 uW; uniform sampler2D uAlb,uNrm; uniform float uCoat,uAir;${COMMON}
void main(){ vec3 c=texture(uAlb,T).rgb; c*=c*2.; vec3 n=normalize(mix(normalize(N),normalize(mat3(uW)*(texture(uNrm,T).rgb*2.-1.)),.85)), v=normalize(uEye-P); float f=pow(1.-max(dot(n,v),0.),5.); vec3 s=env(roomDir(P,reflect(-v,n)),1.7);
 c*=mix(1.,.72+.75*dot(env(n,5.),vec3(.45)),uAir); float g=dot(c,vec3(.33)); s=calm(s,.2)*vec3(1.05,.98,.88)*clamp(.25+g*2.4,.25,1.); o=film(c*1.06+s*(.030+.30*f)*uCoat,uFade); }`],
  live: [`${V4}
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; uniform mat4 uVP,uW; uniform vec3 uLo,uHi; out vec3 P,N; out vec2 T; out vec3 Q;
void main(){ Q=mix(uLo,uHi,p); vec4 w=uW*vec4(Q,1.); P=w.xyz; N=mat3(uW)*n; T=t; gl_Position=uVP*w; }`,
  `${V4}
in vec3 P,N,Q; in vec2 T; out vec4 o; uniform vec4 uCol; uniform vec4 uPar; uniform sampler2D uCof; uniform vec4 uFr; uniform vec3 uGrid; uniform vec4 uAO;${COMMON}
void main(){ vec3 n=normalize(N), v=normalize(uEye-P); if(dot(n,v)<0.&&uPar.w<.5) n=-n; vec3 a=uCol.rgb;
 if(uFr.w>.5){ vec2 c=vec2(mod(uFr.x,uGrid.x),floor(uFr.x/uGrid.x)), d=vec2(mod(uFr.y,uGrid.x),floor(uFr.y/uGrid.x)); vec2 q=clamp(T,.006,.994); a=mix(texture(uCof,(c+q)/uGrid.xy).rgb,texture(uCof,(d+q)/uGrid.xy).rgb,uFr.z); }
 if(uPar.z>.5){ float g=sin(Q.x*52.+sin(Q.y*21.+Q.x*9.)*1.4)*.5+.5; float h=fract(sin(floor(Q.y*900.)*12.9898)*43758.5); a*=.80+.22*g+.07*h; }
 float kd=max((dot(n,KL)+.12)/1.12,0.), sh=uPar.w>.5||uAO.w>.5?cupShade(P):1.; if(uAO.w<.5) sh=1.; vec3 i=calm(env(n,5.),.5)*1.05+calm(env(normalize(n+KL),4.),.4)*.35+vec3(1.02,.96,.86)*kd*.95*sh; i*=mix(1.,sh,.35); float ao=mix(1.,clamp((Q.z-uAO.x)/uAO.y,0.,1.),uAO.z); float f=pow(1.-max(dot(n,v),0.),5.); vec3 s=env(roomDir(P,reflect(-v,n)),uPar.x*4.6);
 s=calm(s,.3)+vec3(1.,.97,.9)*pow(max(dot(reflect(-v,n),KL),0.),mix(420.,10.,uPar.x))*mix(9.,.9,uPar.x)*sh; o=film(a*i*(.35+.65*ao)+s*(uPar.y+(1.-uPar.y)*f*(1.-uPar.x)*(1.-uPar.x))*(.4+.6*ao),1.); }`],
  sky: [`${V4}
layout(location=0) in vec2 q; uniform mat4 uVP; out vec2 T; void main(){ T=q*.5+.5; gl_Position=uVP*vec4(q.x*15.36,14.,2.214+q.y*6.827,1.); }`,
  `${V4}
in vec2 T; out vec4 o; uniform sampler2D uAlb;${COMMON}
void main(){ vec3 c=texture(uAlb,T).rgb; o=film(c*c*8.,1.); }`],
  glow: [`${V4}
layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec3 uC,uR,uU; uniform float uS; out vec2 T; void main(){ T=q; gl_Position=uVP*vec4(uC+(uR*q.x+uU*q.y)*uS,1.); }`,
  `${V4}
in vec2 T; out vec4 o; uniform vec4 uCol; void main(){ float d=dot(T,T); if(d>1.) discard; float g=exp(-d*5.)*(1.-d); o=vec4(uCol.rgb*g*uCol.a,uCol.a<0.?-g*uCol.a:0.); }`],
};
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, m3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const trs = (p, z = 0, x = 0, s = 1) => { const c = Math.cos(z), d = Math.sin(z), e = Math.cos(x), f = Math.sin(x); return new Float32Array([c * s, d * s, 0, 0, -d * e * s, c * e * s, f * s, 0, d * f * s, -c * f * s, e * s, 0, p[0], p[1], p[2], 1]); };
const G = 9.81;
// where the film's cameras stood, plus the barista's side of the counter
const CAM = {
  wide: { k: 1, p: [.16, -3.30, 1.58], l: [.04, 6.5, 1.58], f: 28, sx: -.012, sy: -.060, par: [.34, .16] },
  nata: { k: 0, p: [-.66, -.33, 1.24], l: [-1.00, .45, .80], f: 36, sx: 0, sy: -.080, par: [.16, .09] },
  croissant: { k: 0, p: [-.74, 1.26, 1.27], l: [-1.12, 2.15, .82], f: 37, sx: 0, sy: -.095, par: [.16, .09] },
  sourdough: { k: 0, p: [-.66, 2.42, 1.44], l: [-1.25, 3.95, 1.06], f: 35, sx: 0, sy: -.062, par: [.16, .09] },
  machine: { k: 0, p: [1.865, .800, 1.500], l: [1.500, 1.128, 1.215], f: 46, sx: 0, sy: -.05, par: [.10, .06] },
  pour: { k: 0, p: [1.850, .690, 1.372], l: [1.552, .738, 1.056], f: 46, sx: 0, sy: -.075, par: [.07, .05] },
};
export async function mountCafe(host, { base = './media/cafe3d/', onProgress = () => {}, aspect = 1.947, dprCap = 1.5 } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !/soft=1/.test(location.search) }); if (!gl) throw new Error('no webgl2');
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) throw new Error('small gpu');
  let step = 0; const tick = n => { step += n; onProgress(Math.min(1, step)); };
  const small = (navigator.deviceMemory || 8) <= 4;
  const img = async (f, w = .1) => { const b = await fetch(base + f).then(r => { if (!r.ok) throw new Error(f); return r.blob(); }); const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let i = await createImageBitmap(b, o); if (small && i.width > 2048) i = await createImageBitmap(b, { ...o, resizeWidth: 2048, resizeQuality: 'high' }); tick(w); return i; };
  const [H, bin, alb0, alb1, ter, l0, lf, le, past, pn, cof, sky] = await Promise.all([fetch(base + 'cafe.json').then(r => r.json()), fetch(base + 'cafe.bin').then(r => r.arrayBuffer()).then(b => (tick(.2), b)), img('alb0.webp', .15), img('alb1.webp'), img('terrazzo.webp', .05), img('light_room.webp'), img('light_full.webp', .05), img('light_empty.webp', .05), img('pastry.webp', .1), img('pastry_n.webp', .05), img('coffee.webp', .05), img('outside.webp', .05)]);
  // --- programs, textures, meshes
  const prog = {}; const make = (k, [v, f]) => { const p = gl.createProgram(), sh = []; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); sh.push(q); } gl.linkProgram(p); prog[k] = { p, sh, u: {} }; };
  for (const k in SH) make(k, SH[k]);
  await new Promise(r => setTimeout(r, 0));
  for (const k in prog) { const q = prog[k]; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(k + ' ' + q.sh.map(s => gl.getShaderInfoLog(s)).join(' ')); const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i).name; q.u[a.replace('[0]', '')] = gl.getUniformLocation(q.p, a); } }
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (i, srgb, rep, an = 1) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (aniso && an > 1) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, an); i.close && i.close(); return t; };
  const pause = () => new Promise(r => { requestAnimationFrame(() => r()); setTimeout(r, 60); });          // one upload per frame, so the page never freezes
  const X = {}; for (const [k, ...a] of [['alb0', alb0, true, false, 8], ['alb1', alb1, true, false, 8], ['ter', ter, true, true, 8], ['l0', l0], ['lf', lf], ['le', le], ['past', past, false, false, 4], ['pn', pn], ['cof', cof, true], ['sky', sky]]) { X[k] = tex(...a); if (k === 'past' || k === 'pn') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); if (!/fast=1/.test(location.search)) await pause(); }
  X.env = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.env); { let o = H.env.o; for (let l = 0; l < H.env.n; l++) { const w = H.env.w >> l, h = H.env.h >> l; gl.texImage2D(gl.TEXTURE_2D, l, gl.RGB9_E5, w, h, 0, gl.RGB, gl.UNSIGNED_INT_5_9_9_9_REV, new Uint32Array(bin, o, w * h)); o += w * h * 4; } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, H.env.n - 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  X.lut = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, X.lut); { const s = new Uint8Array(bin, H.lut, 33 * 33 * 33 * 3), d = new Uint8Array(33 * 33 * 33 * 4); for (let i = 0; i < 35937; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255; } gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 33, 33, 33, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); } for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const mesh = d => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, d.v, d.nv * 16), gl.STATIC_DRAW); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(bin, d.i, d.ni), gl.STATIC_DRAW); for (const [l, n, t, o] of [[0, 3, gl.UNSIGNED_SHORT, 0], [1, 3, gl.BYTE, 8], [2, 2, gl.UNSIGNED_SHORT, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, true, 16, o); } gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_BYTE, 16, 11); return { a, n: d.ni, lo: d.lo, hi: d.hi }; };
  const st = H.static.map(mesh), glass = mesh(H.glass), dyn = {}; for (const k in H.dyn) dyn[k] = mesh(H.dyn[k]); const pmesh = H.past.map(d => ({ ...mesh(d), kind: d.kind, var: d.var }));
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // shapes that change every frame: the falling liquid, the coffee surface, the milk in the jug
  const soft = (nu, nv, closed) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const n = nu * nv, d = new Float32Array(n * 8), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); const I = []; for (let u = 0; u < (closed ? nu : nu - 1); u++) for (let v = 0; v < nv - 1; v++) { const p = u * nv + v, q = ((u + 1) % nu) * nv + v; I.push(p, q, q + 1, p, q + 1, p + 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); return { a, b, d, nu, nv, n: I.length, short: true, lo: [0, 0, 0], hi: [1, 1, 1] }; };
  const push = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d); };
  const jets = [soft(12, 40, true), soft(12, 40, true), soft(16, 48, true)], surf = soft(64, 14, true), milk = soft(48, 2, true);
  const PO = new Float32Array(bin, H.pour.pose, 170 * 10), MK = new Float32Array(bin, H.pour.milk, 170 * 49 * 3);
  const pose = f => { f = Math.min(168.99, Math.max(0, f)); const i = Math.floor(f), t = f - i, o = []; for (let k = 0; k < 10; k++) o.push(mix(PO[i * 10 + k], PO[i * 10 + 10 + k], t)); return o; };
  function column(m, P, R, flat) {
    const n = m.nv, d = m.d; for (let j = 0; j < n; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(n - 1, j + 1)], T = nrm(sub(b, a)); let B = nrm(cross(T, [1, 0, 0])); const N = cross(B, T), fl = flat ? flat[j] : 0; for (let i = 0; i < m.nu; i++) { const q = i / m.nu * 6.2831853, c = Math.cos(q), s = Math.sin(q), o = (i * n + j) * 8, e = [N[0] * c * (1 + .35 * fl) + B[0] * s * (1 - .5 * fl), N[1] * c * (1 + .35 * fl) + B[1] * s * (1 - .5 * fl), N[2] * c * (1 + .35 * fl) + B[2] * s * (1 - .5 * fl)], w = nrm(e); for (let k = 0; k < 3; k++) { d[o + k] = P[j][k] + e[k] * R[j]; d[o + 3 + k] = w[k]; } } } push(m);
  }
  const RZ = [.0095, .0195, .0405, .0615], RR = [.018, .0265, .035, .0388], inner = z => { let i = 0; while (i < 2 && z > RZ[i + 1]) i++; return mix(RR[i], RR[i + 1], Math.min(1, Math.max(0, (z - RZ[i]) / (RZ[i + 1] - RZ[i])))); };
  function surface(z, t, hits, amp, turn) {
    const R = inner(z) - .0001, d = surf.d, n = surf.nv, ht = (x, y, r) => { let h = .00055 * sst(.9, 1, r); for (const q of hits) { const e = Math.hypot(x - q[0], y - q[1]); h += amp * Math.cos(e * 1013.4 - t * 34.6) * Math.exp(-e / .0085) * (1 - sst(.8, 1, r)) - amp * 1.2 * Math.exp(-((e / .0022) ** 2)); } return h; }, ca = Math.cos(turn), sa = Math.sin(turn);
    for (let i = 0; i < surf.nu; i++) { const a = i / surf.nu * 6.2831853, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < n; j++) { const r = (j / (n - 1)) ** .85, x = r * c * R, y = r * s * R, o = (i * n + j) * 8, h = ht(x, y, r), e = .0006, gx = (ht(x + e, y, r) - h) / e, gy = (ht(x, y + e, r) - h) / e, w = nrm([-gx, -gy, 1]); d[o] = x; d[o + 1] = y; d[o + 2] = z + h; d[o + 3] = w[0]; d[o + 4] = w[1]; d[o + 5] = w[2]; const u = r * c, v = r * s; d[o + 6] = .5 + (u * ca - v * sa) * .485; d[o + 7] = .5 + (u * sa + v * ca) * .485; } } push(surf);
  }
  // --- stock and the light that belongs to it
  const stock = {}, left = {}; for (const k in H.stock) { stock[k] = H.stock[k].map(s => ({ base: new Float32Array(s.m), m: new Float32Array(s.m), v: s.v, on: true, fly: null, gone: 0 })); left[k] = stock[k].length; }
  // what goes first: the ones nearest the camera stay longest, so the tray empties from the back
  const order = {}; for (const k in stock) order[k] = stock[k].map((s, i) => i).sort((a, b) => k === 'sourdough' ? (stock[k][b].base[14] - stock[k][a].base[14]) || (stock[k][b].base[12] - stock[k][a].base[12]) : (stock[k][b].base[13] - stock[k][a].base[13]) || (stock[k][b].base[12] - stock[k][a].base[12]));
  const TB = { nata: [-1.02, .45], croissant: [-1.14, 2.15], sourdough: [-1.26, 3.95] }, tab = [[...TB.nata, 1.1, .74], [...TB.croissant, 1.1, .74], [...TB.sourdough, 1.1, .74], [...TB.sourdough, 1.1, .74]], GW = 56, GH = 40, gone = new Uint8Array(GW * GH * 4);
  X.gone = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.gone); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GW, GH * 4, 0, gl.RED, gl.UNSIGNED_BYTE, gone); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  let goneDirty = true;
  function relight() {
    const S = [stock.nata, stock.croissant, stock.sourdough.filter(s => s.base[14] < 1.06), stock.sourdough.filter(s => s.base[14] >= 1.06)], rad = [.05, .075, .095, .095];
    for (let k = 0; k < 4; k++) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const px = tab[k][0] + ((x + .5) / GW - .5) * tab[k][2], py = tab[k][1] + ((y + .5) / GH - .5) * tab[k][3]; let a = 0, w = 1e-6; for (const s of S[k]) { const d = ((px - s.base[12]) ** 2 + ((py - s.base[13]) * (k > 1 ? .5 : 1)) ** 2) / (rad[k] * rad[k]), e = Math.exp(-d); a += e * s.gone; w += e; } gone[(k * GH + y) * GW + x] = Math.round(a / w * 255); }
    gl.bindTexture(gl.TEXTURE_2D, X.gone); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH * 4, gl.RED, gl.UNSIGNED_BYTE, gone); goneDirty = false;
  }
  // --- the paper bag on the end of the counter, and the coffee corner
  const CH = .9804, BAG = [1.27, -.34, CH], BOARD = [1.555, .735, CH], TURN = 1.30, GROUP = [1.508, 1.13, 1.1364]; let bagIn = 0, bagS = 0, bump = 0;
  // --- camera
  let W = 1, Hh = 1, dpr = 1; const cam = { k: 1, p: [...CAM.wide.p], l: [...CAM.wide.l], f: 28, sx: -.012, sy: -.06, par: [...CAM.wide.par] }; let from = null, to = 'wide', ct = 1, cd = 1, via = null; const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const fly = (k, d) => { if (k === to && ct >= 1) return; const a = CAM[k]; from = { ...cam, p: [...cam.p], l: [...cam.l], par: [...cam.par] }; const across = (from.p[0] > 1.2) !== (a.p[0] > 1.2); via = across ? [1.62, -1.05, 2.06] : null; const D = Math.hypot(...sub(a.p, from.p)); cd = d || (across ? 2.3 : Math.min(1.7, .65 + D * .28)); to = k; ct = 0; wake(); };
  function camera(dt) {
    if (ct < 1) { ct = Math.min(1, ct + dt / cd); const e = ct < .5 ? 4 * ct ** 3 : 1 - (-2 * ct + 2) ** 3 / 2, a = CAM[to]; const p = via ? m3(m3(from.p, via, e), m3(via, a.p, e), e) : m3(from.p, a.p, e); cam.p = p;
      // turn at an even pace: blend the directions, not the far away points they look at
      const d0 = sub(from.l, from.p), d1 = sub(a.l, a.p), n0 = Math.min(3, Math.hypot(...d0)), n1 = Math.min(3, Math.hypot(...d1)), h0 = Math.atan2(d0[0], d0[1]); let h1 = Math.atan2(d1[0], d1[1]); if (via) { if (h1 > 0 && h0 < 1 && a.p[0] > 1.2) h1 -= 6.2831853; if (from.p[0] > 1.2 && h0 < 0) h1 = h1; } const v0 = Math.atan2(d0[2], Math.hypot(d0[0], d0[1])), v1 = Math.atan2(d1[2], Math.hypot(d1[0], d1[1])), h = mix(h0, h1, e), v = mix(v0, v1, e), r = mix(n0, n1, e); cam.l = [p[0] + Math.sin(h) * Math.cos(v) * r, p[1] + Math.cos(h) * Math.cos(v) * r, p[2] + Math.sin(v) * r]; for (const k of ['f', 'sx', 'sy', 'k']) cam[k] = mix(from[k], a[k], e); cam.par = [mix(from.par[0], a.par[0], e), mix(from.par[1], a.par[1], e)]; }
    const k = 1 - Math.exp(-dt * 5); ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k;
  }
  let VP, eye, right, up;
  function view() {
    const fw0 = nrm(sub(cam.l, cam.p)), r0 = nrm(cross(fw0, [0, 0, 1])), u0 = cross(r0, fw0); eye = [0, 1, 2].map(i => cam.p[i] + r0[i] * ptr.x * cam.par[0] - u0[i] * ptr.y * cam.par[1]); const D = Math.min(3.2, Math.hypot(...sub(cam.l, cam.p))), aim = [0, 1, 2].map(i => cam.p[i] + fw0[i] * D); const f = nrm(sub(aim, eye)); right = nrm(cross(f, [0, 0, 1])); up = cross(right, f);
    const fx = mix(.5, parseFloat(getComputedStyle(host).getPropertyValue('--fx')) || .5, cam.k), A = W / Hh, hx = 18 / cam.f, hy = hx / aspect, sx = cam.sx * 2 * hx, sy = cam.sy * 2 * hx; let hw = hx, hh = hy; if (A > aspect) hh = hx / A; else hw = hy * A; const ox = sx + (hx - hw) * (2 * fx - 1), n = .05, z = 40, l = (ox - hw) * n, r = (ox + hw) * n, b = (sy - hh) * n, t = (sy + hh) * n;
    const P = new Float32Array([2 * n / (r - l), 0, 0, 0, 0, 2 * n / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]), V = new Float32Array([right[0], up[0], -f[0], 0, right[1], up[1], -f[1], 0, right[2], up[2], -f[2], 0, -(right[0] * eye[0] + right[1] * eye[1] + right[2] * eye[2]), -(up[0] * eye[0] + up[1] * eye[1] + up[2] * eye[2]), f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1]); VP = mul(P, V);
  }
  // --- pastries leaving and coming back
  const toWorld = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  let now = 0;
  function send(k, i, dir, delay) { const s = stock[k][i]; s.fly = { t: -delay, dir, d: 1.35 }; if (dir > 0) s.on = true; else s.on = true; }
  function flights(dt) {
    let live = false; for (const k in stock) for (const s of stock[k]) { const f = s.fly; if (!f) continue; live = true; f.t += dt; const t = Math.max(0, Math.min(1, f.t / f.d)), q = f.dir > 0 ? t : 1 - t; const a = [s.base[12], s.base[13], s.base[14]], b = [BAG[0], BAG[1], BAG[2] + .07], lift = sst(0, .30, q), go = sst(.16, .92, q), drop = sst(.80, 1, q), top = BAG[2] + .36;
      const p = [mix(a[0], b[0], go), mix(a[1], b[1], go), a[2] + lift * .22 + Math.sin(Math.PI * go) * .30 + go * (top - a[2] - .22) * (1 - drop) + drop * (b[2] - a[2] - .22)]; const sp = go * 7.6 * (1 - drop * .3), tl = Math.sin(Math.PI * Math.min(1, q * 1.1)) * 1.15, c = Math.cos(sp), d = Math.sin(sp), e = Math.cos(tl), g = Math.sin(tl), R = [c, d * e, d * g, -d, c * e, c * g, 0, -g, e], B = s.base, m = s.m, sc = 1 - .10 * drop; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) m[x * 4 + y] = (R[y] * B[x * 4] + R[3 + y] * B[x * 4 + 1] + R[6 + y] * B[x * 4 + 2]) * sc; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; s.air = sst(0, .12, q); const gn = sst(0, .22, q); if (gn !== s.gone) { s.gone = gn; goneDirty = true; }
      if (t >= 1) { s.fly = null; if (f.dir > 0) { s.on = false; s.gone = 1; bump = 1; } else { s.on = true; s.m.set(s.base); s.gone = 0; s.air = 0; } goneDirty = true; } }
    if (bump > 0) { bump = Math.max(0, bump - dt * 3.2); live = true; } const want = bagIn > 0 ? 1 : 0; if (Math.abs(want - bagS) > .002) { bagS += (want - bagS) * (1 - Math.exp(-dt * 9)); live = true; } else bagS = want; return live;
  }
  // --- the coffee: espresso on the machine, the cup crosses to the board, then the milk
  let brew = -1, cupUp = 0; const T0 = 1.5, ESP = 3.7, MOVE = 1.25, LAST = T0 + ESP + MOVE + 168 / 24 * .92; const cofN = { esp: [], milk: [] }; H.coffee.frames.forEach((f, i) => { if (f[0] === 'e') cofN.esp.push([+f.slice(3), i]); else cofN.milk.push([+f.slice(1), i]); });
  const pick = (L, f) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= f) i++; return [L[i][1], L[i + 1][1], Math.min(1, Math.max(0, (f - L[i][0]) / (L[i + 1][0] - L[i][0])))]; };
  const cup = { pos: [...GROUP], rot: 0, lvl: 0, fr: [0, 0, 0], show: 0, sauc: 1, jug: null, jets: 0 };
  function coffee(dt) {
    if (brew < 0) return false; const was = brew; brew += dt; const t = brew - T0; cup.show = 1; cup.jets = 0; cup.jug = null;
    if (t < ESP) { const s = sst(0, .5, brew - .2); cup.pos = [GROUP[0] + (1 - s) * .22, GROUP[1], GROUP[2] + .0005]; cup.rot = .9;
      const a = t - .1; if (a > .2) { const lvl = .0098 + .0150 * Math.pow(sst(0, 1, Math.min(1, Math.max(0, (a - .42) / 3.0))), .8), vis = a > .42; cup.lvl = vis ? lvl : 0; const top = GROUP[2] + (.2743 - .1558) - .0003, stop = sst(3.05, 3.35, a); cup.jets = stop < 1 ? 1 : 0; for (let q = 0; q < 2; q++) { const w = q ? 1 : -1, fall = .5 * G * (a - .2 - q * .05) ** 2 + .12 * Math.max(0, a - .2), bot = Math.max(vis ? cup.pos[2] + lvl + .0002 : cup.pos[2] + .0088, top - Math.max(.001, fall)), hi = mix(top, bot, stop), P = [], R = [], n = jets[q].nv; for (let j = 0; j < n; j++) { const z = mix(hi, bot, j / (n - 1)), h = top - z, r = .0023 * Math.sqrt(.30 / Math.sqrt(.09 + 2 * G * h)) * (1 + .10 * Math.sin(h * 420 - a * 62 + w) * sst(.01, .06, h)) * (1 - .5 * stop); P.push([GROUP[0] + .0006 * Math.sin(a * 5.3 + w + h * 24) * sst(.01, .1, h), GROUP[1] + w * .0125 - w * .0035 * sst(0, .1, h) + .0007 * Math.sin(a * 7.1 + w * 2 + h * 30) * sst(.01, .1, h), z]); R.push(Math.max(.00015, r)); } column(jets[q], P, R); }
        if (vis) { const c = Math.cos(-cup.rot), s2 = Math.sin(-cup.rot); surface(lvl, a, [[0, .0095], [0, -.0095]].map(h => [h[0] * c - h[1] * s2, h[0] * s2 + h[1] * c]), .00016 * Math.min(1, (a - .42) * 4) * (1 - stop), 0); cup.fr = pick(cofN.esp, (a - .1) * 24); } } else cup.lvl = 0; }
    else { const u = t - ESP, s = sst(0, 1, u / MOVE), end = [BOARD[0], BOARD[1], BOARD[2] + .0180 + .0004 + .0048]; if (u < MOVE + .05) { cup.pos = [mix(GROUP[0], end[0], s) + Math.sin(Math.PI * s) * .13, mix(GROUP[1], end[1], s), mix(GROUP[2], end[2], s) + Math.sin(Math.PI * s) * .035]; cup.rot = mix(.9, TURN - .42, s); cup.lvl = mix(.0248, .0365, 0); surface(cup.lvl, u, [[0, 0]], .00025 * Math.sin(Math.PI * s), 0); cup.fr = [cofN.esp[cofN.esp.length - 1][1], cofN.milk[0][1], s]; }
      else { const f = Math.min(168, (u - MOVE) * 24 / .92), q = pose(f), lv = mix(.0248, .0365, sst(0, 34, f)) + Math.max(0, q[8] - .0365) * sst(0, 34, f), dz = lv - q[8]; cup.pos = end; cup.rot = TURN - .42; cup.lvl = lv; const tw = -.42; const c = Math.cos(-tw), s2 = Math.sin(-tw), hit = [q[0] * c - q[1] * s2, q[0] * s2 + q[1] * c]; surface(lv, f / 24, q[7] > .03 ? [hit] : [], .00022 * Math.min(1, q[7] * 1.6), tw); cup.fr = pick(cofN.milk, f); const lip = [q[3], q[4], q[5] + dz * .0]; cup.jug = { lip, th: q[6], f };
        if (q[7] > .03) { cup.jets = 2; const e0 = [lip[0], lip[1] - .0012, lip[2] + .0002], tp = [lip[0], lip[1] + .005, lip[2] + .0004], tg = [q[0], q[1], .0048 + lv], P = [], R = [], F = [], n = jets[2].nv; for (let j = 0; j < n; j++) { const w = j / (n - 1); let p; if (w < .14) p = m3(tp, e0, w / .14); else { const x = (w - .14) / .86, d = sub(tg, e0); p = [e0[0] + d[0] * x, e0[1] + d[1] * (1 - (1 - x) ** 1.5), e0[2] + d[2] * (.26 * x + .74 * x * x)]; } p[2] += .0002; const Hq = Math.max(0, e0[2] - p[2]), vel = Math.sqrt(.1024 + 2 * G * Hq); let r = .0044 * Math.sqrt(Math.min(1, q[7])) * Math.sqrt(.32 / vel); r *= (1 + .05 * Math.sin(Hq * 300 - f / 24 * 55) * sst(.005, .03, Hq)) * (1 + .45 * Math.exp(-(((1 - w) / .04) ** 2))); p[0] += .0006 * Math.sin(f / 24 * 21 + Hq * 60) * sst(.01, .06, Hq) * (1 - w); const fl = 1 - sst(0, .018, Hq); p[2] += r * .35 * fl; P.push(p); R.push(r); F.push(fl); } column(jets[2], P, R, F); }
        const i = Math.floor(f) * 49 * 3, d = milk.d; for (let a = 0; a < 48; a++) for (let v = 0; v < 2; v++) { const o = (a * 2 + v) * 8, k = i + (v ? (a + 1) * 3 : 0); d[o] = MK[k]; d[o + 1] = MK[k + 1]; d[o + 2] = MK[k + 2]; d[o + 3] = d[o + 4] = 0; d[o + 5] = 1; } push(milk); } }
    if (was < T0 + ESP * .95 && brew >= T0 + ESP * .95) fly('pour', 1.45);
    if (brew >= LAST) { brew = -1; api.onPour && api.onPour('ready'); clearTimeout(hold); hold = setTimeout(() => { fly(focusId || 'wide'); }, 3400); return true; } return true;
  }
  // --- drawing
  const M4 = new Float32Array(320), T4 = new Float32Array(320); H.mats.forEach((m, i) => { M4.set([m[0], m[1], m[2], 0], i * 4); T4.set([m[4], m[5], m[6], m[3]], i * 4); });
  let cur; const use = k => { cur = prog[k]; gl.useProgram(cur.p); const u = cur.u; if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uFade) gl.uniform1f(u.uFade, 1); if (u.uEnv) bind(0, 'uEnv', X.env); if (u.uLut) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, X.lut); gl.uniform1i(u.uLut, 1); } if (u.uCup) gl.uniform4f(u.uCup, cup.pos[0], cup.pos[1], cup.pos[2], cup.show); if (u.uM) { gl.uniform4fv(u.uM, M4); gl.uniform4fv(u.uT, T4); } return u; };
  const bind = (s, n, t) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(cur.u[n], s); }, draw = m => { gl.bindVertexArray(m.a); if (cur.u.uLo) { gl.uniform3fv(cur.u.uLo, m.lo); gl.uniform3fv(cur.u.uHi, m.hi); } gl.drawElements(gl.TRIANGLES, m.n, m.short ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 0); };
  let stats = { calls: 0 };
  function render() {
    if (goneDirty) relight(); view(); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(.93, .90, .85, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    let u = use('room'); bind(4, 'uTer', X.ter); bind(5, 'uGone', X.gone); gl.uniform4fv(u.uTab, tab.flat()); const sh = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; sh[0] = [BAG[0], BAG[1], CH, .15 * bagS]; sh[1] = [BOARD[0], BOARD[1], CH, .19]; gl.uniform4fv(u.uBlob, sh.flat()); bind(2, 'uAlb', X.alb0); bind(3, 'uL0', X.l0); bind(6, 'uL1', X.l0); gl.uniform1i(u.uDis, 0); draw(st[0]); bind(2, 'uAlb', X.alb1); bind(3, 'uL0', X.lf); bind(6, 'uL1', X.le); gl.uniform1i(u.uDis, 1); draw(st[1]);
    u = use('past'); bind(2, 'uAlb', X.past); bind(3, 'uNrm', X.pn); for (const m of pmesh) { gl.uniform1f(u.uCoat, m.kind === 'sourdough' ? .14 : m.kind === 'nata' ? .85 : .55); for (const s of stock[m.kind]) if (s.on && s.v === m.var) { gl.uniformMatrix4fv(u.uW, false, s.m); gl.uniform1f(u.uAir, s.air || 0); draw(m); } }
    u = use('live'); bind(2, 'uCof', X.cof); gl.uniform3f(u.uGrid, H.coffee.cols, H.coffee.rows, 0); const lit = (m, w, c, p, ao = [0, 1, 0, 0], fr = [0, 0, 0, 0]) => { gl.uniformMatrix4fv(u.uW, false, w); gl.uniform4f(u.uCol, c[0], c[1], c[2], 1); gl.uniform4fv(u.uPar, p); gl.uniform4fv(u.uAO, ao); gl.uniform4fv(u.uFr, fr); draw(m); };
    const B = trs(BOARD, TURN), CHINA = [.90, .87, .81]; lit(dyn.board, trs([BOARD[0], BOARD[1], BOARD[2] + .0092], TURN + .16), [.120, .062, .034], [.45, .04, 1, 1], [0, 1, 0, 1]); lit(dyn.saucer, trs([BOARD[0], BOARD[1], BOARD[2] + .0184], TURN), CHINA, [.13, .045, 0, 1], [-.006, .016, .4, 1]);
    if (cup.show) { const cw = trs(cup.pos, cup.rot); lit(dyn.cup, cw, CHINA, [.13, .045, 0, 1], [-.012, .05, .6, 0]); if (cup.lvl) lit(surf, cw, [1, 1, 1], [.17, .035, 0, 1], [0, 1, 0, 0], [...cup.fr, 1]); if (cup.jets === 1) for (let q = 0; q < 2; q++) lit(jets[q], trs([0, 0, 0]), [.115, .035, .010], [.12, .05, 0, 1]);
      if (cup.jug) { const bw = trs([BOARD[0], BOARD[1], BOARD[2] + .0184], TURN), j = mul(bw, trs(cup.jug.lip, 0, cup.jug.th)); lit(dyn.jug, j, [.020, .018, .017], [.46, .05, 0, 0]); lit(milk, mul(bw, trs(cup.jug.lip)), [.90, .85, .76], [.25, .04, 0, 1]); if (cup.jets === 2) lit(jets[2], bw, [.92, .87, .78], [.22, .045, 0, 1]); } }
    if (bagS > .004) { const q = 1 + .05 * Math.sin(bump * 9) * bump; lit(dyn.bag, (() => { const m = trs(BAG, .22); for (let i = 0; i < 3; i++) { m[i] *= (2 - q) * (.6 + .4 * bagS); m[4 + i] *= (2 - q) * (.6 + .4 * bagS); m[8 + i] *= q * bagS; } return m; })(), [.52, .33, .17], [.85, .012, 0, 0], [-.05, .25, .5, 0]); }
    u = use('sky'); bind(2, 'uAlb', X.sky); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use('glass'); draw(glass);
    u = use('glow'); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.uniform3fv(u.uR, right); gl.uniform3fv(u.uU, up); for (const k in TB) { gl.uniform3f(u.uC, TB[k][0], TB[k][1], 2.09); gl.uniform1f(u.uS, .30); gl.uniform4f(u.uCol, .62, .46, .27, 1); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.depthMask(true);
  }
  // --- the loop only runs while something is moving
  let raf = 0, last = 0, seen = true, slow = 0, cnt = 0, hold = 0, focusId = null, dead = false;
  function wake() { if (!raf && seen && !dead) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(t) {
    raf = 0; const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)), real = t - last; last = t; now += dt; camera(dt); const a = flights(dt), b = coffee(dt); render(); const busy = a || b || ct < 1 || Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > .0015;
    // slower computers get fewer pixels first, and the still pictures if that is not enough
    if (document.visibilityState === 'visible' && document.hasFocus()) { if (real > 26 && real < 400) slow++; else if (slow > 0) slow -= .25; if (slow > 24) { slow = 0; if (dpr > 1) { dpr = Math.max(1, dpr * .75); size(); } else if (dpr > .7) { dpr = .7; size(); } else if (++cnt > 1 && api.onSlow) { dead = true; api.onSlow(); return; } } }
    if (busy && seen) raf = requestAnimationFrame(loop);
  }
  function size() { const r = host.getBoundingClientRect(); W = Math.max(2, r.width); Hh = Math.max(2, r.height); const w = Math.round(W * dpr), h = Math.round(Hh * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } render(); }
  dpr = Math.min(devicePixelRatio || 1, dprCap);
  const project = p => { const m = VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5, .5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5, w]; };
  const HIT = { nata: [[-1.42, .16, .8], [-.62, .74, .92]], croissant: [[-1.62, 1.84, .8], [-.66, 2.46, .92]], sourdough: [[-1.78, 3.66, .8], [-.74, 4.24, 1.36]], flatwhite: [[1.10, .55, .98], [1.75, 1.75, 1.60]] };
  const api = {
    canvas: cv, onPour: null, onSlow: null, stats,
    set(k, n, instant) { if (!stock[k]) return; n = Math.max(0, Math.min(stock[k].length, n)); if (n === left[k]) return; const o = order[k], N = o.length, was = N - left[k], will = N - n; left[k] = n; let c = 0; if (will > was) for (let i = was; i < will; i++) { const s = stock[k][o[i]]; if (instant) { s.on = false; s.gone = 1; s.fly = null; } else { bagIn++; send(k, o[i], 1, c++ * .12); } } else for (let i = was - 1; i >= will; i--) { const s = stock[k][o[i]]; if (instant) { s.on = true; s.gone = 0; s.m.set(s.base); } else { bagIn = Math.max(0, bagIn - 1); send(k, o[i], -1, c++ * .12); } } goneDirty = true; wake(); },
    focus(id) { focusId = id === 'flatwhite' ? 'machine' : id; if (brew < 0) { clearTimeout(hold); fly(focusId || 'wide'); } },
    pour() { clearTimeout(hold); if (brew >= 0) return; brew = 0; api.onPour && api.onPour('start'); fly('machine', 1.9); wake(); },
    look(x, y) { ptr.tx = x; ptr.ty = y; wake(); },
    idAt(cx, cy) { if (focusId) return focusId === 'machine' ? 'flatwhite' : focusId; if (!VP) return null; const r = host.getBoundingClientRect(), x = (cx - r.left) / r.width, y = (cy - r.top) / r.height; for (const k in HIT) { let a = 9, b = 9, c = -9, d = -9; const [p, q] = HIT[k]; for (let i = 0; i < 8; i++) { const s = project([i & 1 ? q[0] : p[0], i & 2 ? q[1] : p[1], i & 4 ? q[2] : p[2]]); if (s[2] <= 0) continue; a = Math.min(a, s[0]); c = Math.max(c, s[0]); b = Math.min(b, s[1]); d = Math.max(d, s[1]); } if (x > a && x < c && y > b && y < d) return k; } return null; },
    visible(v) { seen = v; if (v) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    // for tests: jump to a view or a moment and draw it
    jump(o) { if (o.view) { const a = CAM[o.view]; cam.p = [...a.p]; cam.l = [...a.l]; cam.f = a.f; cam.sx = a.sx; cam.sy = a.sy; cam.par = [...a.par]; cam.k = a.k; to = o.view; ct = 1; } if (o.ptr) { ptr.x = ptr.tx = o.ptr[0]; ptr.y = ptr.ty = o.ptr[1]; } if (o.step) { for (let t = 0; t < o.step; t += 1 / 60) { camera(1 / 60); flights(1 / 60); coffee(1 / 60); } } render(); },
    destroy() { dead = true; if (raf) cancelAnimationFrame(raf); const e = gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); cv.remove(); },
  };
  const ld = host.querySelector('.loading'); ld ? host.insertBefore(cv, ld) : host.appendChild(cv); size(); new ResizeObserver(() => { if (!dead) size(); }).observe(host); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) { dead = true; api.onSlow && api.onSlow(); } });
  const err = gl.getError(); if (err) console.warn('gl', err); return api;
}
// one pastry on its own, turning in the hand: drag it, or let it sway. Lit live, because it turns under the lamp
export async function mountPastry(host, { base = './media/cafe3d/', dprCap = 1.5 } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true'); const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !/soft=1/.test(location.search) }); if (!gl) throw new Error('no webgl2');
  const im = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f); return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); const [H, bin, col, nm] = await Promise.all([fetch(base + 'hero.json').then(r => r.json()), fetch(base + 'hero.bin').then(r => r.arrayBuffer()), im('hero.webp'), im('hero_n.webp')]);
  const vs = `${V4}
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; uniform mat4 uVP,uW; uniform vec3 uLo,uHi; out vec3 P,N; out vec2 T; void main(){ vec4 w=uW*vec4(mix(uLo,uHi,p),1.); P=w.xyz; N=mat3(uW)*n; T=t; gl_Position=uVP*w; }`, fs = `${V4}
in vec3 P,N; in vec2 T; out vec4 o; uniform mat4 uW; uniform vec3 uEye; uniform sampler2D uAlb,uNrm,uEnv; uniform highp sampler3D uLut;
vec3 env(vec3 d,float l){ return textureLod(uEnv,vec2(.5+atan(d.x,d.y)/6.2831853,.5+asin(clamp(d.z,-1.,1.))/3.14159265),l).rgb; }
void main(){ vec4 a=texture(uAlb,T); vec4 q=texture(uNrm,T); vec3 n=normalize(mat3(uW)*(q.rgb*2.-1.)), v=normalize(uEye-P); float ao=a.a; vec3 K=normalize(vec3(-.52,.02,.50)), B=normalize(vec3(.30,.60,.42)), F=normalize(vec3(.25,-.8,.45));
 vec3 e=env(normalize(vec3(n.x,-n.y,n.z)),3.); e=mix(e,vec3(dot(e,vec3(.33))),.45); vec3 l=e*.95*ao+vec3(1.75,1.52,1.20)*max((dot(n,K)+.14)/1.14,0.)*mix(ao,1.,.35)+vec3(1.15,1.05,.90)*max(dot(n,B),0.)*mix(ao,1.,.3)+vec3(.85,.76,.62)*max((dot(n,F)+.2)/1.2,0.)*ao; a.rgb=pow(a.rgb,vec3(.93)); float lm=dot(a.rgb,vec3(.3,.59,.11)); a.rgb=max(mix(vec3(lm),a.rgb,1.22),0.); a.rgb*=mix(vec3(1.42,1.0,.80),vec3(1.),smoothstep(.02,.22,lm));
 l+=vec3(1.,.42,.16)*.22*(1.-abs(dot(n,K)));                                     // light soaking through the thin edges
 vec3 r=reflect(-v,n); float f=.034+.30*pow(1.-max(dot(n,v),0.),5.); vec3 s=(env(vec3(r.x,-r.y,r.z),1.6)*vec3(.62,.52,.42)+vec3(3.4,3.2,2.9)*pow(max(dot(r,K),0.),40.)+vec3(3.6,3.5,3.3)*pow(max(dot(r,B),0.),34.))*f*ao*ao;
 vec3 c=a.rgb*l+s; c=clamp((log2(max(c,1e-5))+10.)/16.5,0.,1.); o=vec4(texture(uLut,c*(32./33.)+.5/33.).rgb,1.); }`, vq = `${V4}
layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec4 uS; out vec2 T; void main(){ T=q; gl_Position=uVP*vec4(q*uS.xy*2.1,0.,1.); }`, fq = `${V4}
in vec2 T; out vec4 o; uniform float uA; uniform vec4 uS; void main(){ float c=cos(uA),s=sin(uA); vec2 p=mat2(c,-s,s,c)*(T*uS.xy*2.1); p.y+=.012*(1.-abs(p.x)*9.); vec2 q=p/vec2(.074,.034); float d=length(q); float a=.30*exp(-pow(d*.94,3.6))+.10*exp(-d*d*.42)*smoothstep(1.,.45,length(T)); o=vec4(vec3(.17,.085,.035)*a,a); }`;
  const mk = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); return n => gl.getUniformLocation(p, n), { p, u: n => gl.getUniformLocation(p, n) }; }, A = mk(vs, fs), S = mk(vq, fq);
  const tx = (i, s) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, s ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); e && gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }, tc = tx(col, true), tn = tx(nm, false);
  const te = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, te); let o = H.env.o; for (let l = 0; l < H.env.n; l++) { const w = H.env.w >> l, h = H.env.h >> l; gl.texImage2D(gl.TEXTURE_2D, l, gl.RGB9_E5, w, h, 0, gl.RGB, gl.UNSIGNED_INT_5_9_9_9_REV, new Uint32Array(bin, o, w * h)); o += w * h * 4; } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, H.env.n - 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const tl = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, tl); { const s = new Uint8Array(bin, H.lut, 107811), d = new Uint8Array(143748); for (let i = 0; i < 35937; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255; } gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 33, 33, 33, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); } for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, H.m.v, H.m.nv * 16), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(bin, H.m.i, H.m.ni), gl.STATIC_DRAW); for (const [l, n, t, f] of [[0, 3, gl.UNSIGNED_SHORT, 0], [1, 3, gl.BYTE, 8], [2, 2, gl.UNSIGNED_SHORT, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, true, 16, f); }
  const vb = gl.createVertexArray(); gl.bindVertexArray(vb); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const el0 = 27 * Math.PI / 180, L = [0, 0, .0215], D = .545, C = [(H.m.lo[0] + H.m.hi[0]) / 2, (H.m.lo[1] + H.m.hi[1]) / 2, H.m.lo[2]]; let a = 3.02 - .55, va_ = 0, tl_ = 0, drag = null, hop = 0, seen = false, raf = 0, last = 0, now = 0, idle = 0, dpr = Math.min(devicePixelRatio || 1, dprCap), dead = false;
  function draw() {
    const r = cv.getBoundingClientRect(), w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const el = el0 + tl_, eye = [0, -Math.cos(el) * D, L[2] + Math.sin(el) * D], f = nrm(sub(L, eye)), rt = nrm(cross(f, [0, 0, 1])), up = cross(rt, f), hx = 18 / 85, hy = hx * h / w, n = .1, z = 3, P = new Float32Array([1 / hx, 0, 0, 0, 0, 1 / hy, 0, 0, 0, 0, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]), dt = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], VP = mul(P, new Float32Array([rt[0], up[0], -f[0], 0, rt[1], up[1], -f[1], 0, rt[2], up[2], -f[2], 0, -dt(rt, eye), -dt(up, eye), dt(f, eye), 1])), lift = Math.sin(Math.PI * hop) * .016 * (hop > 0 ? 1 : 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.useProgram(S.p); gl.uniformMatrix4fv(S.u('uVP'), false, VP); gl.uniform4f(S.u('uS'), .1, .075, 0, 0); gl.uniform1f(S.u('uA'), a); gl.bindVertexArray(vb); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(A.p); const c = Math.cos(a), s = Math.sin(a), W = new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, -(c * C[0] - s * C[1]), -(s * C[0] + c * C[1]), -C[2] + lift, 1]); gl.uniformMatrix4fv(A.u('uVP'), false, VP); gl.uniformMatrix4fv(A.u('uW'), false, W); gl.uniform3fv(A.u('uEye'), eye); gl.uniform3fv(A.u('uLo'), H.m.lo); gl.uniform3fv(A.u('uHi'), H.m.hi); [[tc, 'uAlb'], [tn, 'uNrm'], [te, 'uEnv']].forEach(([t, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(A.u(k), i); }); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, tl); gl.uniform1i(A.u('uLut'), 3); gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, H.m.ni, gl.UNSIGNED_INT, 0);
  }
  const loop = t => { raf = 0; if (!seen || dead) return; const dt = Math.min(.05, (t - last) / 1000); last = t; now += dt; if (!drag) { a += va_ * dt; va_ *= Math.exp(-dt * 2.2); tl_ += (0 - tl_) * (1 - Math.exp(-dt * 2)); idle += dt; if (Math.abs(va_) < .12) va_ += (.20 * Math.min(1, idle / 2) - va_) * (1 - Math.exp(-dt * 1.2)); } if (hop > 0) hop = Math.max(0, hop - dt * 2.4); draw(); raf = requestAnimationFrame(loop); }, wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  cv.style.touchAction = 'pan-y'; cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; cv.setPointerCapture(e.pointerId); cv.classList.add('held'); va_ = 0; }); cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, n = performance.now(); a += dx * .010; tl_ = Math.max(-.32, Math.min(.75, tl_ + dy * .005)); va_ = dx * .010 / Math.max(.008, (n - drag.t) / 1000) * .6; drag = { x: e.clientX, y: e.clientY, t: n }; }); const end = () => { if (drag && performance.now() - drag.t > 90) va_ = 0; drag = null; idle = 0; cv.classList.remove('held'); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  host.appendChild(cv); draw(); new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(cv);
  return { canvas: cv, hop() { hop = 1; }, set(x) { a = x; draw(); }, draw, destroy() { dead = true; cv.remove(); } };
}
