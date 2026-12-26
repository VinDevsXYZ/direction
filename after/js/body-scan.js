// Pierline: a glass body with skeleton and nerves. Choose where it hurts, watch the irritation
// travel along the nerve, then cool to calm. Meshes come from tools/build_body.py (SDF + marching cubes).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RIGHT = -1;   // patient's right is -x

export const AREAS = {
  back:     { center: V(-0.024, 1.035, -0.052), paths: [6], hot: V(-0.03, 1.04, -0.1),  local: 0.0,  ring: 0.24, view: { t: V(-0.03, 0.66, 0),     d: 2.6, ry: Math.PI + 0.32 } },
  neck:     { center: V(-0.014, 1.48, -0.035), paths: [1], hot: V(-0.035, 1.49, -0.06), local: 0.0,  ring: 0.11, view: { t: V(-0.11, 1.22, 0),   d: 1.35, ry: Math.PI - 0.55 } },
  shoulder: { center: V(-0.17, 1.4, -0.022),   paths: [],  hot: V(-0.2, 1.405, 0.0),    local: 0.065, ring: 0.1, view: { t: V(-0.16, 1.34, 0),   d: 0.78, ry: 0.85 } },
  knee:     { center: V(-0.1, 0.505, 0.03),    paths: [],  hot: V(-0.1, 0.512, 0.058),  local: 0.06, ring: 0.085, view: { t: V(-0.1, 0.5, 0),     d: 0.78, ry: 0.42 } },
  ankle:    { center: V(-0.1, 0.12, -0.032),   paths: [],  hot: V(-0.1, 0.11, -0.045),  local: 0.05, ring: 0.065, view: { t: V(-0.1, 0.16, -0.02), d: 0.72, ry: Math.PI - 0.5 } },
};
const IDLE = { t: V(0, 0.9, 0), d: 3.8, ry: 0.38 };

async function loadMeshes(base) {
  const [buf, meta] = await Promise.all([fetch(base + 'body.bin').then(r => r.arrayBuffer()), fetch(base + 'body.json').then(r => r.json())]);
  const hl = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const start = 4 + hl, out = {};
  for (const [name, h] of Object.entries(head)) {
    const q = new Uint16Array(buf, start + h.off, h.nv * 3);
    const pos = new Float32Array(h.nv * 3);
    for (let i = 0; i < h.nv * 3; i++) { const a = i % 3; pos[i] = h.min[a] + (q[i] / 65535) * (h.max[a] - h.min[a]); }
    const io = start + h.off + h.nv * 6;
    const idx = h.idx32 ? new Uint32Array(buf, io, h.ni) : new Uint16Array(buf, io, h.ni);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(h.idx32 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    if (h.col !== undefined) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, start + h.col, h.nv * 3).slice(), 3, true));
    g.computeVertexNormals();
    out[name] = g;
  }
  return { ...out, meta };
}

// ---------- nerve network ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296); }

function nervePaths(meta) {
  const vt = Object.fromEntries(meta.vert.map(v => [v.name, v]));
  const P = [];   // {pts:[Vector3], r0, r1, id, t0}
  const add = (pts, r0, r1, id, t0 = 0) => { const p = { pts: pts.map(a => a.isVector3 ? a : V(...a)), r0, r1, id, t0 }; P.push(p); return p; };
  // spinal cord, brain stem to conus, then cauda equina
  const cord = [[0, 1.6, -0.02], ...meta.vert.slice().reverse().filter(v => v.y > 1.16).map(v => [0, v.y, v.canal])];
  add(cord, 0.0052, 0.0042, 0);
  const root = (name, s) => { const v = vt[name]; return [V(0, v.y, v.canal), V(s * 0.016 * v.s, v.y - 0.004, v.canal + 0.004), V(s * 0.034, v.y - 0.012, v.canal + 0.012)]; };
  for (const s of [1, -1]) {
    const arm = s === RIGHT ? 1 : 2, leg = s === RIGHT ? 6 : 7, fem = s === RIGHT ? 4 : 5;
    const X = (x, y, z) => V(s * x, y, z);
    // brachial plexus
    const trunk = X(0.075, 1.425, -0.002), ax = X(0.172, 1.352, -0.006);
    for (const n of ['C5', 'C6', 'C7', 'C8', 'T1']) {
      const v = vt[n] || vt['C7'];
      const r = root(n === 'C8' ? 'C7' : n, s); if (n === 'C8') r.forEach(p => p.y -= 0.008);
      add([...r, X(0.06, (v.y + 1.425) / 2, 0), trunk], 0.0026, 0.0028, arm);
    }
    add([trunk, X(0.12, 1.418, 0.004), ax], 0.0032, 0.003, arm, 0.06);
    const median = add([ax, X(0.212, 1.25, 0.004), X(0.25, 1.118, 0.012), X(0.29, 1.0, 0.012), X(0.324, 0.87, 0.014), X(0.343, 0.81, 0.01)], 0.0028, 0.0018, arm, 0.17);
    const ulnar = add([ax, X(0.226, 1.2, -0.018), X(0.245, 1.11, -0.03), X(0.285, 0.99, -0.02), X(0.318, 0.875, -0.012), X(0.345, 0.8, -0.018)], 0.0024, 0.0016, arm, 0.17);
    add([ax, X(0.2, 1.27, -0.035), X(0.25, 1.17, -0.03), X(0.275, 1.1, -0.004), X(0.3, 0.97, 0.016), X(0.332, 0.86, 0.026), X(0.34, 0.8, 0.036)], 0.0024, 0.0015, arm, 0.17);
    for (const [dz, ln] of [[0.03, 0.05], [0.012, 0.06], [-0.006, 0.062], [-0.024, 0.055]]) add([X(0.343, 0.805, dz * 0.4), X(0.35, 0.765, dz), X(0.358, 0.77 - ln, dz * 1.08)], 0.0014, 0.0008, arm, 0.7);
    add([X(0.34, 0.81, 0.02), X(0.336, 0.77, 0.042), X(0.338, 0.745, 0.054)], 0.0013, 0.0008, arm, 0.7);
    // intercostal nerves under each rib
    for (const rb of meta.ribs.filter(r => r.side === s)) {
      const n = +rb.level.slice(1); if (n < 2) continue;
      const v = vt[rb.level];
      const pts = [V(0, v.y, v.canal), ...rb.pts.filter((_, i) => i % 2 === 0).map(p => V(p[0], p[1] - 0.007, p[2]))];
      add(pts, 0.0016, 0.0009, 3);
    }
    // lumbar plexus and femoral nerve
    const lp = X(0.05, 1.02, -0.004);
    for (const n of ['L1', 'L2', 'L3', 'L4']) add([...root(n, s), lp], 0.0022, 0.0026, fem);
    add([lp, X(0.068, 0.96, 0.03), X(0.085, 0.9, 0.065), X(0.092, 0.8, 0.062), X(0.096, 0.66, 0.046), X(0.098, 0.58, 0.04)], 0.003, 0.0018, fem, 0.05);
    add([X(0.092, 0.8, 0.062), X(0.08, 0.66, 0.02), X(0.076, 0.52, 0.0), X(0.082, 0.32, 0.004), X(0.086, 0.1, 0.014), X(0.09, 0.035, 0.06)], 0.0016, 0.0011, fem, 0.2);
    // sciatic nerve: L4 to S3 roots, down the back of the thigh, splitting above the knee
    const sj = X(0.058, 0.95, -0.07);
    for (const n of ['L4', 'L5']) add([...root(n, s), X(0.045, 0.99, -0.045), sj], 0.0026, 0.0032, leg);
    for (const [yy, zz] of [[0.975, -0.08], [0.955, -0.088], [0.935, -0.094]]) add([V(0, yy, zz + 0.01), X(0.022, yy, zz), sj], 0.0024, 0.003, leg, 0.02);
    const split = X(0.1, 0.545, -0.032);
    add([sj, X(0.078, 0.915, -0.076), X(0.095, 0.85, -0.07), X(0.1, 0.72, -0.048), X(0.1, 0.62, -0.038), split], 0.0046, 0.0038, leg, 0.06);
    add([split, X(0.1, 0.48, -0.036), X(0.1, 0.32, -0.04), X(0.095, 0.16, -0.03), X(0.084, 0.078, -0.013), X(0.09, 0.03, 0.04), X(0.088, 0.016, 0.1), X(0.09, 0.012, 0.14)], 0.0032, 0.0014, leg, 0.5);
    add([X(0.09, 0.03, 0.04), X(0.112, 0.022, 0.07), X(0.118, 0.013, 0.12)], 0.0014, 0.0009, leg, 0.95);
    add([split, X(0.118, 0.51, -0.028), X(0.136, 0.455, -0.008), X(0.122, 0.36, 0.018), X(0.114, 0.2, 0.022), X(0.108, 0.07, 0.026), X(0.104, 0.04, 0.08), X(0.1, 0.022, 0.13)], 0.0026, 0.0012, leg, 0.5);
    for (let i = 0; i < 4; i++) add([X(0.104, 0.042, 0.07), X(0.092 + i * 0.01, 0.025, 0.11), X(0.088 + i * 0.012, 0.016, 0.14 - i * 0.008)], 0.0009, 0.0006, leg, 1.0);
  }
  // fine branches grown off every main path (detail, deterministic)
  const R = rng(91), twigs = [];
  for (const p of P) {
    if (p.id === 0 || p.r1 < 0.0012) continue;
    const c = new THREE.CatmullRomCurve3(p.pts), len = c.getLength();
    for (let d = 0.02 + R() * 0.02; d < len - 0.01; d += 0.022 + R() * 0.02) {
      const u = d / len, o = c.getPointAt(u), tan = c.getTangentAt(u);
      const side = V(R() - 0.5, R() - 0.5, R() - 0.5).cross(tan).normalize();
      const L = 0.014 + R() * 0.03;
      const a = o.clone().addScaledVector(side, L * 0.5).addScaledVector(tan, L * 0.5);
      const b = a.clone().addScaledVector(side, L * 0.5).addScaledVector(tan, L * 0.4).add(V((R() - .5) * .006, (R() - .5) * .006, (R() - .5) * .006));
      const t0 = p.t0 + d;
      twigs.push({ pts: [o, a, b], r0: 0.0011, r1: 0.0004, id: p.id, t0 });
      if (R() < 0.55) {
        const s2 = V(R() - 0.5, R() - 0.5, R() - 0.5).cross(side).normalize();
        twigs.push({ pts: [a, a.clone().addScaledVector(s2, L * 0.35).addScaledVector(side, L * 0.25)], r0: 0.0007, r1: 0.0003, id: p.id, t0: t0 + L * 0.5 });
      }
    }
  }
  return P.concat(twigs);
}

function tube(path, radial = 6) {
  const c = new THREE.CatmullRomCurve3(path.pts), len = c.getLength();
  const seg = Math.max(4, Math.ceil(len / 0.005));
  const g = new THREE.TubeGeometry(c, seg, 1, radial, false);
  const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
  const t = new Float32Array(pos.count), id = new Float32Array(pos.count).fill(path.id);
  const pts = c.getSpacedPoints(seg);
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), k = Math.round(u * seg), r = path.r0 + (path.r1 - path.r0) * u;
    const ctr = pts[k];
    pos.setXYZ(i, ctr.x + nrm.getX(i) * r, ctr.y + nrm.getY(i) * r, ctr.z + nrm.getZ(i) * r);
    t[i] = path.t0 + u * len;
  }
  g.setAttribute('aT', new THREE.BufferAttribute(t, 1));
  g.setAttribute('aPath', new THREE.BufferAttribute(id, 1));
  g.deleteAttribute('uv');
  return g;
}

const NERVE_VS = `
attribute float aT; attribute float aPath;
uniform float uPain,uReach,uPathA,uLocal,uRelief; uniform vec3 uCenter;
varying float vT; varying float vPath; varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main(){ vT=aT; vPath=aPath;
  float m=step(abs(aPath-uPathA),.5)*smoothstep(uReach+.03,uReach-.05,aT);
  float l=step(.001,uLocal)*smoothstep(uLocal,uLocal*.2,distance((modelMatrix*vec4(position,1.)).xyz,uCenter));
  vec3 p=position+normal*uPain*max(m,l)*(.0022-.0012*uRelief);
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz;
  vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`;
const NERVE_FS = `
uniform float uTime,uPain,uRelief,uReach,uPathA,uLocal,uOpacity; uniform vec3 uCenter;
varying float vT; varying float vPath; varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 calm=vec3(.12,.62,.86);
  float slow=1.-.65*uRelief;
  float pulse=pow(.5+.5*sin(vT*38.-uTime*4.2*slow),10.);
  vec3 col=calm*(.55+2.4*pulse);
  float match=step(abs(vPath-uPathA),.5);
  float wave=pow(.5+.5*sin(vT*30.-uTime*7.),5.);
  float travel=match*uPain*smoothstep(uReach+.03,uReach-.05,vT)*(.6+.9*wave);
  float local=uPain*smoothstep(uLocal,uLocal*.2,distance(vW,uCenter))*step(.001,uLocal)*(.7+.6*wave);
  float hot=clamp(max(travel,local),0.,1.);
  vec3 red=vec3(1.,.16,.07)*(2.4+3.0*wave);
  vec3 cool=vec3(.3,.95,1.)*(1.4+1.6*pulse);
  col=mix(col,mix(red,cool,uRelief),hot);
  float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
  col*=1.+fr*.8;
  gl_FragColor=vec4(col,uOpacity);
}`;

const GLASS_VS = `
varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`;
const GLASS_FS = `
uniform float uScan,uPain,uRelief,uTime; uniform vec3 uCenter;
varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main(){
  float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6);
  float iso=smoothstep(.46,.5,abs(fract(vW.y*55.)-.5))*.5;
  float band=exp(-pow((vW.y-uScan)*90.,2.));
  float near=smoothstep(.13,.0,distance(vW,uCenter));
  float heat=uPain*(1.-uRelief)*near, calm=uPain*uRelief*near;
  vec3 c=vec3(.45,.8,1.)*(fr*.42+.008+iso*fr*.25)+vec3(.35,.95,1.)*band*.5+vec3(1.,.28,.16)*heat*.35+vec3(.3,.9,1.)*calm*.15;
  float a=1.;
  gl_FragColor=vec4(c,a);
}`;

export async function mountScan(host, { data = '../data/' } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a212a); // tone-maps to the section's #09111A
  scene.fog = new THREE.Fog(0x1a212a, 3.2, 7);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20);

  const { body, bones, skull, meta } = await loadMeshes(data);
  const rig = new THREE.Group(); scene.add(rig);

  // skeleton: ivory with a clearcoat, lit by the room probe plus a cyan rim and warm key
  const boneMat = new THREE.MeshPhysicalMaterial({ color: 0xbcb4a2, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: 0xbfe9f2, envMapIntensity: 0.3 });
  rig.add(new THREE.Mesh(bones, boneMat));
  if (skull) { const sm = boneMat.clone(); sm.color.setRGB(0.62, 0.6, 0.56); sm.vertexColors = true; rig.add(new THREE.Mesh(skull, sm)); }
  const ribGeo = [];
  for (const r of meta.ribs) {
    const pts = r.pts.map(p => V(...p));
    ribGeo.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0042, 7, false));
    const end = pts[pts.length - 1];
    if (+r.level.slice(1) <= 10) ribGeo.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([end, V(end.x * 0.55, end.y + 0.006, end.z + 0.004), V(r.side * 0.012, end.y + 0.02, 0.098)]), 10, 0.0036, 6, false));
  }
  ribGeo.push(new THREE.CapsuleGeometry(0.014, 0.15, 6, 12).scale(1.4, 1, 0.5).translate(0, 1.33, 0.1));
  const ribMesh = new THREE.Mesh(mergeGeometries(ribGeo), boneMat); rig.add(ribMesh);

  // nerves
  const paths = nervePaths(meta);
  const ng = mergeGeometries(paths.map(p => tube(p, p.r0 > 0.002 ? 8 : 5)));
  const U = { uTime: { value: 0 }, uPain: { value: 0 }, uRelief: { value: 0 }, uReach: { value: 0 }, uPathA: { value: -9 }, uLocal: { value: 0 }, uCenter: { value: V(0, -9, 0) }, uOpacity: { value: 1 } };
  const nerveMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: NERVE_VS, fragmentShader: NERVE_FS });
  rig.add(new THREE.Mesh(ng, nerveMat));
  const xray = nerveMat.clone(); xray.uniforms = { ...U, uOpacity: { value: 0.28 } };
  xray.transparent = true; xray.depthWrite = false; xray.depthFunc = THREE.GreaterDepth; xray.blending = THREE.AdditiveBlending;
  const xm = new THREE.Mesh(ng, xray); xm.renderOrder = 2; rig.add(xm);

  // glass body
  const GU = { uScan: { value: -1 }, uPain: U.uPain, uRelief: U.uRelief, uTime: U.uTime, uCenter: U.uCenter };
  const glass = new THREE.ShaderMaterial({ uniforms: GU, vertexShader: GLASS_VS, fragmentShader: GLASS_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const gm = new THREE.Mesh(body, glass); gm.renderOrder = 3; rig.add(gm);

  // pain hotspot glow
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff4a2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
  glow.renderOrder = 4; rig.add(glow);

  // scanner: a ring with ticks and a faint slice disc at the level being imaged
  const scanner = new THREE.Group(); rig.add(scanner);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  scanner.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 160).rotateX(Math.PI / 2), ringMat));
  const ticks = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, l = i % 6 ? 0.04 : 0.09; ticks.push(new THREE.BoxGeometry(l, 0.004, 0.006).translate(1 + l / 2 + 0.02, 0, 0).rotateY(a)); }
  scanner.add(new THREE.Mesh(mergeGeometries(ticks), ringMat));
  const discMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uA; varying vec2 vU; void main(){ float r=length(vU); float g=smoothstep(.97,1.,fract(r*10.))+smoothstep(.985,1.,fract(atan(vU.y,vU.x)/6.2832*48.)); gl_FragColor=vec4(vec3(.3,.9,1.)*(g*.5+.05)*uA*(1.-r),1.); }' });
  scanner.add(new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), discMat));
  scanner.visible = false;

  // platform with machined rings
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 96), new THREE.MeshPhysicalMaterial({ color: 0x0b1520, metalness: 0.3, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.08 }));
  plat.position.y = -0.016; // no platform: the body floats as a cut-out
  const lines = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.41, 96, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vU; void main(){ float r=length(vU); float g=smoothstep(.9,1.,fract(r*60.))*.25+smoothstep(.99,1.,fract(atan(vU.y,vU.x)/6.2832*120.))*.15; gl_FragColor=vec4(vec3(.3,.85,1.)*g,1.); }' }));
  lines.position.y = 0.0005;

  const key = new THREE.DirectionalLight(0xfff1de, 0.9); key.position.set(1.5, 2.5, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fdcff, 1.4); rim.position.set(-1.8, 1.8, -2.2); scene.add(rim);

  // post: bloom so the nerves and the scan line glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.4, 1.7);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  // ---------- state ----------
  const S = { area: null, phase: 'idle', t0: 0, view: { ...IDLE, t: IDLE.t.clone() }, cur: { t: IDLE.t.clone(), d: IDLE.d, ry: IDLE.ry }, drag: 0, dragV: 0 };
  const api = { onFrame: null, anchors: {} };
  function size() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(host); size();

  api.select = (k) => {
    const a = AREAS[k]; S.area = k; S.phase = 'pain'; S.t0 = performance.now();
    S.view = { t: a.view.t.clone(), d: a.view.d, ry: a.view.ry }; S.drag = 0;
    U.uCenter.value.copy(a.center); U.uPathA.value = a.paths.length ? a.paths[0] : -9; U.uLocal.value = a.local;
    U.uRelief.value = 0; U.uPain.value = 0; U.uReach.value = 0;
    glow.position.copy(a.center); scanner.visible = true;
    scanner.position.set(a.center.x, a.center.y, a.center.z); scanner.scale.setScalar(a.ring);
    if (reduce) { U.uPain.value = 1; U.uReach.value = 2; }
  };
  api.relieve = () => { if (S.phase !== 'pain') return; S.phase = 'relief'; S.t1 = performance.now(); if (reduce) U.uRelief.value = 1; };
  api.reset = () => { S.area = null; S.phase = 'idle'; S.view = { ...IDLE, t: IDLE.t.clone() }; scanner.visible = false; U.uPain.value = 0; U.uRelief.value = 0; glow.material.opacity = 0; };

  // drag to turn the body
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, d: S.drag }; renderer.domElement.setPointerCapture(e.pointerId); });
  renderer.domElement.addEventListener('pointermove', e => { if (down) S.drag = down.d + (e.clientX - down.x) * 0.008; });
  addEventListener('pointerup', () => { down = null; });
  renderer.domElement.style.touchAction = 'pan-y';

  const tmp = new THREE.Vector3();
  let last = performance.now(), visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) U.uTime.value += dt;
    const k = reduce ? 1 : 1 - Math.pow(0.0025, dt);
    const idleSpin = S.phase === 'idle' && !down && !reduce ? Math.sin(now / 5200) * 0.35 : 0;
    S.cur.t.lerp(S.view.t, k); S.cur.d += (S.view.d * Math.max(1, (S.phase === 'idle' ? 0.78 : 0.95) / camera.aspect) - S.cur.d) * k; S.cur.ry += (S.view.ry + S.drag + idleSpin - S.cur.ry) * k;
    rig.rotation.y = S.cur.ry;
    camera.position.set(S.cur.t.x * 0.0 + 0, S.cur.t.y + S.cur.d * 0.08, S.cur.d);
    // aim at the target as it sits after the rig's rotation
    tmp.copy(S.cur.t).applyAxisAngle(V(0, 1, 0), S.cur.ry);
    camera.position.x = tmp.x; camera.position.z = tmp.z + S.cur.d;
    camera.lookAt(tmp);
    if (S.phase !== 'idle' && !reduce) {
      const t = (now - S.t0) / 1000;
      U.uPain.value = Math.min(1, t / 0.6);
      U.uReach.value = Math.min(2.2, Math.max(0, t - 0.3) * 0.55);
      if (S.phase === 'relief') U.uRelief.value = Math.min(1, (now - S.t1) / 1600);
      GU.uScan.value = S.area ? AREAS[S.area].center.y + Math.sin(t * 1.6) * AREAS[S.area].ring * 0.6 : -1;
    }
    if (S.area) {
      const pain = U.uPain.value, rel = U.uRelief.value;
      glow.material.color.setRGB(1 - 0.75 * rel, 0.29 + 0.6 * rel, 0.16 + 0.84 * rel);
      glow.material.opacity = pain * (1.0 - 0.55 * rel) * (reduce ? 1 : 0.8 + 0.2 * Math.sin(now / 180));
      glow.scale.setScalar(AREAS[S.area].ring * (0.9 - 0.3 * rel));
      ringMat.opacity = 0.55 * pain; discMat.uniforms.uA.value = pain;
    }
    // project hotspot anchors for the HTML buttons
    const w = host.clientWidth, h = host.clientHeight;
    for (const [name, a] of Object.entries(AREAS)) {
      tmp.copy(a.hot).applyMatrix4(rig.matrixWorld).project(camera);
      api.anchors[name] = { x: (tmp.x * 0.5 + 0.5) * w, y: (-tmp.y * 0.5 + 0.5) * h, on: tmp.z < 1 };
    }
    composer.render();
    if (api.onFrame) api.onFrame();
  }
  requestAnimationFrame(frame);
  api._ = { bloom, gm, xm, renderer, scene, boneMat, composer, camera, rig, S };
  window.__scanReady = true; window.__scan = api;
  return api;
}
