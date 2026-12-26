// Fernhollow, inside. One display per thing we bake, and what is on it is what is left today.
// Coffee is made to order at the counter, and the machine pulls and pours each one.
// Rendering: progressive path tracing (three-gpu-pathtracer) when the view is still, rasterised PBR while things move.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
import * as P from './procedural.js';

export const PRODUCTS = ['nata', 'croissant', 'sourdough', 'flatwhite'];
const MAX = { nata: 24, croissant: 12, sourdough: 8 };

export function mountCafe(host, { quality = 'auto' } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const sky = new GradientEquirectTexture(); sky.topColor.set(0xe4eef7); sky.bottomColor.set(0xd9d4ca); sky.exponent = 1.4; sky.update();
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = 1.0;
  const cam = new THREE.PerspectiveCamera(40, 2, 0.05, 60);

  const M = (o) => new THREE.MeshStandardMaterial(o);
  const PM = (o) => new THREE.MeshPhysicalMaterial(o);
  const add = (m, parent = scene) => { m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, mat, r = 0.01) => new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);

  // ---------- room: 5.6 m wide, 9 m deep, 3.2 m high ----------
  const RW = 5.6, RD = 9, RH = 3.2, X0 = -RW / 2, X1 = RW / 2, Z0 = -4.5, Z1 = 4.5;
  const terrazzo = P.canvasTex(2048, 2048, (g, w, h) => {
    g.fillStyle = '#E7E2DA'; g.fillRect(0, 0, w, h);
    const R = P.rng(19), cols = ['#B8B0A4', '#8E877D', '#CFC6B8', '#A08672', '#6E6A64', '#F2EEE7', '#C9A98A'];
    for (let i = 0; i < 26000; i++) { const x = R() * w, y = R() * h, r = 1 + Math.pow(R(), 3) * 9; g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 0.55 + R() * 0.45; g.beginPath();
      const n = 5 + (R() * 3 | 0); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + R() * 0.6, rr = r * (0.6 + R() * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    g.globalAlpha = 1;
  }, { repeat: true });
  terrazzo.repeat.set(3, 5);
  const floorRough = P.canvasTex(512, 512, (g, w, h) => { const id = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 90 + 60 * P.fbm3(x / 40, y / 40, 3, 3); const i = (y * w + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }, { srgb: false, repeat: true });
  floorRough.repeat.set(3, 5);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), PM({ map: terrazzo, roughness: 0.32, roughnessMap: floorRough, clearcoat: 0.6, clearcoatRoughness: 0.18 })));
  floor.rotation.x = -Math.PI / 2;
  const plaster = M({ color: 0xf3efe9, roughness: 0.92 });
  const wallL = add(new THREE.Mesh(new THREE.PlaneGeometry(RD, RH), plaster)); wallL.rotation.y = Math.PI / 2; wallL.position.set(X0, RH / 2, 0);
  const wallR = add(new THREE.Mesh(new THREE.PlaneGeometry(RD, RH), plaster)); wallR.rotation.y = -Math.PI / 2; wallR.position.set(X1, RH / 2, 0);
  const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), M({ color: 0xf6f4f0, roughness: 0.95 }))); ceil.rotation.x = Math.PI / 2; ceil.position.y = RH;
  // a soffit along the left wall, as in the reference
  add(box(0.7, 0.35, RD, plaster, 0)).position.set(X0 + 0.35, RH - 0.175, 0);

  // back wall with the shopfront window (oak frames in Fernhollow brown)
  const frameMat = PM({ color: 0x8b5e3c, roughness: 0.45, clearcoat: 0.3 });
  const WX0 = -2.45, WX1 = 2.45, WY0 = 0.42, WY1 = 2.75;
  const backPieces = [[X0, WX0, 0, RH], [WX1, X1, 0, RH], [WX0, WX1, 0, WY0], [WX0, WX1, WY1, RH]];
  for (const [a, b, c, d] of backPieces) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c), plaster)); m.position.set((a + b) / 2, (c + d) / 2, Z0); }
  const fW = 0.07;
  for (const x of [WX0, -0.85, 0.85, WX1]) add(box(fW, WY1 - WY0, 0.12, frameMat, 0.006)).position.set(x, (WY0 + WY1) / 2, Z0);
  for (const y of [WY0, 2.25, WY1]) add(box(WX1 - WX0, fW, 0.12, frameMat, 0.006)).position.set(0, y, Z0);
  add(box(WX1 - WX0 + 0.1, 0.04, 0.3, M({ color: 0xe9e2d6, roughness: 0.5 }), 0.008)).position.set(0, WY0 - 0.01, Z0 + 0.12);   // sill

  // ---------- outside: pavement, a bare plane tree, the building across the road ----------
  add(new THREE.Mesh(new THREE.PlaneGeometry(30, 14), M({ color: 0xc9c4bb, roughness: 0.9 }))).rotation.x = -Math.PI / 2;
  scene.children[scene.children.length - 1].position.set(0, -0.02, Z0 - 7);
  const road = add(new THREE.Mesh(new THREE.PlaneGeometry(30, 6), M({ color: 0x5d5b58, roughness: 0.85 }))); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.015, Z0 - 7);
  const brick = P.canvasTex(1024, 1024, (g, w, h) => { const R = P.rng(3); for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 24; x < w; x += 48) { const v = 0.8 + R() * 0.25; g.fillStyle = `rgb(${150 * v | 0},${82 * v | 0},${64 * v | 0})`; g.fillRect(x + 1, y + 1, 46, 14); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#b8ab9c'; g.fillRect(0, 0, w, h); }, { repeat: true });
  brick.repeat.set(6, 3);
  const opp = add(box(16, 7, 1, M({ color: 0xefe3cf, roughness: 0.9 }), 0)); opp.position.set(-1, 3.5, Z0 - 17);
  const glassDark = PM({ color: 0x2a3036, roughness: 0.08, metalness: 0.2 });
  for (let i = 0; i < 5; i++) for (let r = 0; r < 2; r++) { const wn = add(box(1.3, r ? 1.3 : 2.1, 0.06, glassDark, 0)); wn.position.set(-6 + i * 2.6, r ? 4.6 : 1.4, Z0 - 16.47); const lint = add(box(1.5, 0.12, 0.12, M({ color: 0xd8cfc2 }), 0)); lint.position.set(wn.position.x, wn.position.y + (r ? 0.72 : 1.12), Z0 - 16.45); }
  // plane tree: recursive branches, thinning by Da Vinci's rule
  { const bark = M({ color: 0x6f6458, roughness: 0.95 }); const R = P.rng(44); const pts = [];
    const branch = (p, dir, len, rad, depth) => { const q = p.clone().addScaledVector(dir, len); pts.push([p, q, rad]); if (depth === 0) return;
      const n = depth > 3 ? 2 : 3; for (let i = 0; i < n; i++) { const d = dir.clone().applyAxisAngle(new THREE.Vector3(R() - 0.5, 0, R() - 0.5).normalize(), 0.35 + R() * 0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); d.y = Math.abs(d.y) * 0.8 + 0.2; d.normalize(); branch(q, d, len * (0.68 + R() * 0.12), rad * Math.sqrt(1 / n) * 0.95, depth - 1); } };
    branch(new THREE.Vector3(-3.4, 0, Z0 - 3.2), new THREE.Vector3(0.05, 1, 0).normalize(), 2.4, 0.13, 6);
    for (const [a, b, r] of pts) { const len = a.distanceTo(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, len, 7, 1), bark); c.position.copy(a).lerp(b, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); add(c); } }

  // ---------- lighting: daylight through the window, a low winter sun, warm pendants and downlights ----------
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2); sun.position.set(-3, 5.5, -12); sun.target.position.set(0.3, 0, 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xeef2f6, 0xbfb3a4, 0.35); scene.add(hemi);
  const bulbMat = M({ color: 0xffffff, emissive: 0xffcf96, emissiveIntensity: 6 });
  const downMat = M({ color: 0xffffff, emissive: 0xfff3e2, emissiveIntensity: 5 });
  for (const z of [-3, -1.2, 0.6, 2.4]) for (const x of [-0.6, 1.3]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 24), downMat); d.position.set(x, RH - 0.005, z); scene.add(d); }
  const brass = PM({ color: 0xc9a25e, metalness: 1, roughness: 0.28 });
  const shadeMat = PM({ color: 0xf7f4ee, roughness: 0.4, side: THREE.DoubleSide });
  const pendant = (x, z, drop) => { const g = new THREE.Group(); g.position.set(x, RH, z); scene.add(g);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, drop, 6), M({ color: 0x222222 })), g).position.y = -drop / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 24), brass), g).position.y = -drop - 0.06;
    const shade = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.04, 0), new THREE.Vector2(0.22, -0.09), new THREE.Vector2(0.245, -0.1), new THREE.Vector2(0.24, -0.105)], 48), shadeMat); shade.position.y = -drop - 0.12; add(shade, g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), bulbMat); b.position.y = -drop - 0.2; g.add(b);
    const pl = new THREE.PointLight(0xffc98c, 0.9, 4, 2); pl.position.y = -drop - 0.25; g.add(pl); return g; };

  // ---------- left: oak bench with cushions ----------
  const oak = P.woodTex(0.75, 10); oak.repeat.set(1, 1);
  const oakMat = PM({ map: oak, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  add(box(0.5, 0.45, 6.2, oakMat, 0.01)).position.set(X0 + 0.25, 0.225, -0.6);
  add(box(0.08, 0.5, 6.2, oakMat, 0.01)).position.set(X0 + 0.04, 0.7, -0.6);
  const cushionCols = [0xb7bfa3, 0xe3c4ad, 0xcfd2bd, 0xd8b89c];
  for (let i = 0; i < 6; i++) { const c = add(box(0.42, 0.06, 0.9, PM({ color: 0xece4d6, roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) }), 0.025)); c.position.set(X0 + 0.27, 0.48, -3.3 + i * 1.02);
    const back = add(box(0.12, 0.38, 0.4, PM({ color: cushionCols[i % 4], roughness: 0.95, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }), 0.05)); back.position.set(X0 + 0.14, 0.72, -3.3 + i * 1.02 + 0.2); back.rotation.z = -0.18; }

  // ---------- right: the counter (fluted oak front, quartz top) ----------
  const CX = 1.75, CZ0 = -3.9, CZ1 = 2.6, CH = 1.0, CD = 0.72;
  const fl = new THREE.PlaneGeometry(CZ1 - CZ0, CH - 0.05, 1300, 1); const fp = fl.attributes.position;
  for (let i = 0; i < fp.count; i++) { const u = fp.getX(i); const f = Math.abs(Math.sin((u / 0.028) * Math.PI)); fp.setZ(i, Math.pow(f, 0.6) * 0.009); }
  fl.computeVertexNormals();
  const flute = add(new THREE.Mesh(fl, PM({ map: (() => { const t = P.woodTex(0.8, 3); t.repeat.set(3, 1); return t; })(), roughness: 0.6, clearcoat: 0.2 })));
  flute.rotation.y = -Math.PI / 2; flute.position.set(CX - 0.005, (CH - 0.05) / 2, (CZ0 + CZ1) / 2);
  add(box(CD, CH - 0.05, CZ1 - CZ0, M({ color: 0xd9c4a6, roughness: 0.8 }), 0)).position.set(CX + CD / 2, (CH - 0.05) / 2, (CZ0 + CZ1) / 2);
  const quartzTex = P.canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#F4F1EC'; g.fillRect(0, 0, w, h); const R = P.rng(8); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${150 + R() * 60 | 0},${140 + R() * 60 | 0},${130 + R() * 60 | 0},${0.25 + R() * 0.4})`; g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5); }
    g.strokeStyle = 'rgba(170,160,150,.18)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); let x = R() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (R() - 0.5) * 60; y += 40; g.lineTo(x, y); } g.stroke(); } }, { repeat: true });
  quartzTex.repeat.set(1, 4);
  const quartz = PM({ map: quartzTex, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  add(box(CD + 0.06, 0.05, CZ1 - CZ0 + 0.04, quartz, 0.008)).position.set(CX + CD / 2 - 0.03, CH - 0.025, (CZ0 + CZ1) / 2);
  add(box(CD + 0.06, CH, 0.05, quartz, 0.006)).position.set(CX + CD / 2 - 0.03, CH / 2, CZ1);          // waterfall end
  // menu boards on the right wall
  const menuTex = (title, lines) => P.canvasTex(512, 768, (g, w, h) => { g.fillStyle = '#FBFAF7'; g.fillRect(0, 0, w, h); g.fillStyle = '#4A2C17'; g.font = '800 40px Inter, sans-serif'; g.fillText(title, 40, 80);
    g.font = '500 26px Inter, sans-serif'; lines.forEach(([a, b], i) => { g.fillStyle = '#4A2C17'; g.fillText(a, 40, 160 + i * 52); g.fillStyle = '#8B5E3C'; g.textAlign = 'right'; g.fillText(b, w - 40, 160 + i * 52); g.textAlign = 'left'; }); });
  const boards = [menuTex('Coffee', [['Espresso', '1.40'], ['Flat white', '3.00'], ['Cappuccino', '2.80'], ['Galão', '2.20'], ['Filter', '2.40']]), menuTex('Bakery', [['Pastel de nata', '1.50'], ['Butter croissant', '2.20'], ['Sourdough loaf', '4.80'], ['Bolo de arroz', '1.60']])];
  boards.forEach((t, i) => { const b = add(box(0.02, 0.6, 0.4, [M({ color: 0xfbfaf7 }), M({ map: t, roughness: 0.8 }), M({ color: 0xfbfaf7 }), M({ color: 0xfbfaf7 }), M({ color: 0xfbfaf7 }), M({ color: 0xfbfaf7 })], 0)); b.position.set(X1 - 0.02, 2.05, -1.3 + i * 0.5); add(box(0.02, 0.012, 0.5, brass, 0)).position.set(X1 - 0.03, 2.37, -1.3 + i * 0.5); });
  // a door at the back of the right wall
  add(box(0.06, 2.15, 0.95, PM({ color: 0xc98a5a, roughness: 0.5, clearcoat: 0.3 }), 0.01)).position.set(X1 - 0.03, 1.075, -3.6);

  // ---------- espresso machine, grinder, cups ----------
  const chrome = PM({ color: 0xe8e8e6, metalness: 1, roughness: 0.12 });
  const black = PM({ color: 0x1c1b1a, roughness: 0.35, clearcoat: 0.5 });
  const china = PM({ color: 0xf7f4ee, roughness: 0.15, clearcoat: 0.8 });
  const EM = new THREE.Group(); EM.position.set(CX + 0.36, CH, -0.7); EM.rotation.y = Math.PI / 2; scene.add(EM);   // faces the room (-x)
  add(box(0.78, 0.42, 0.5, chrome, 0.03), EM).position.set(0, 0.32, 0.02);
  add(box(0.8, 0.06, 0.52, black, 0.02), EM).position.set(0, 0.56, 0.02);
  add(box(0.74, 0.03, 0.22, chrome, 0.01), EM).position.set(0, 0.12, -0.22);           // drip tray
  for (let i = 0; i < 9; i++) add(box(0.72, 0.004, 0.006, M({ color: 0x333333, metalness: 0.8, roughness: 0.4 }), 0), EM).position.set(0, 0.137, -0.31 + i * 0.022);
  add(box(0.8, 0.11, 0.5, chrome, 0.02), EM).position.set(0, 0.055, 0.02);
  const heads = [-0.18, 0.18];
  for (const hx of heads) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 32), chrome), EM).position.set(hx, 0.38, -0.25);
    const pf = new THREE.Group(); pf.position.set(hx, 0.33, -0.25); EM.add(pf);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.035, 32), chrome), pf);
    const h = add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.16, 16), black), pf); h.rotation.x = Math.PI / 2; h.position.set(0, 0, -0.1);
    for (const sx of [-0.012, 0.012]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.03, 10), chrome), pf).position.set(sx, -0.03, 0);
  }
  for (const gx of [-0.08, 0.08]) { const gauge = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 32), [chrome, M({ color: 0xfaf8f4 }), chrome]), EM); gauge.rotation.x = Math.PI / 2; gauge.position.set(gx, 0.47, -0.23); }
  const enamel = PM({ color: 0x8b5e3c, roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  for (const sx of [-0.4, 0.4]) add(box(0.03, 0.44, 0.5, enamel, 0.012), EM).position.set(sx, 0.33, 0.02);
  for (const sx of [-0.3, 0, 0.3]) add(new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.005, 8, 16), chrome), EM).position.set(sx, 0.645, -0.2);
  const railG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.38, 0.65, -0.2), new THREE.Vector3(0.38, 0.65, -0.2), new THREE.Vector3(0.38, 0.65, 0.24), new THREE.Vector3(-0.38, 0.65, 0.24)], true, 'catmullrom', 0.02), 64, 0.008, 8, true); add(new THREE.Mesh(railG, chrome), EM);
  for (const [bx] of [[-0.24], [-0.12], [0.12], [0.24]]) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 20), PM({ color: 0xf3efe8, roughness: 0.3 })), EM); b.rotation.x = Math.PI / 2; b.position.set(bx, 0.47, -0.235); }
  const plate = P.canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#2a2623'; g.fillRect(0, 0, w, h); g.fillStyle = '#D4A373'; g.font = '800 54px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('Fernhollow', w / 2, 66); });
  const np = add(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.05), M({ map: plate, roughness: 0.4, metalness: 0.3 })), EM); np.rotation.y = Math.PI; np.position.set(0, 0.2, -0.231); np.rotation.y = 0;
  np.position.z = -0.232; np.rotation.y = Math.PI;
  for (const fx of [-0.36, 0.36]) for (const fz of [-0.18, 0.22]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.02, 16), black), EM).position.set(fx, -0.01, fz);
  const wand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.36, 0.46, -0.2), new THREE.Vector3(0.42, 0.44, -0.26), new THREE.Vector3(0.43, 0.3, -0.3), new THREE.Vector3(0.42, 0.18, -0.31)]), 24, 0.008, 10), chrome); add(wand, EM);
  // cups warming on top
  const { cup, saucer, handle } = P.cupGeometry();
  const cupS = 0.17;
  for (let i = 0; i < 8; i++) { const c = add(new THREE.Mesh(cup, china), EM); c.scale.setScalar(cupS); c.rotation.x = Math.PI; c.position.set(-0.3 + (i % 4) * 0.2, 0.59 + 0.05 + Math.floor(i / 4) * 0.045, 0.06 + Math.floor(i / 4) * 0.06); }
  // grinder
  { const gr = new THREE.Group(); gr.position.set(CX + 0.34, CH, -1.38); scene.add(gr);
    add(box(0.18, 0.34, 0.24, black, 0.03), gr).position.y = 0.17;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.2, 32, 1, true), PM({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.01, ior: 1.4, side: THREE.DoubleSide })), gr).position.y = 0.44;
    const beans = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.12, 24), M({ color: 0x3b2314, roughness: 0.6 })); beans.position.y = 0.4; add(beans, gr); }
  // saucer stacks and a milk pitcher
  for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) { const m = add(new THREE.Mesh(saucer, china)); m.scale.setScalar(0.33); m.position.set(CX + 0.18 + s * 0.14, CH + i * 0.008, 0.35); }
  const pitcherGeo = new THREE.LatheGeometry([[0.0001, 0], [0.045, 0], [0.05, 0.04], [0.045, 0.1], [0.04, 0.12], [0.042, 0.125]].map(([x, y]) => new THREE.Vector2(x, y)), 40);

  // ---------- displays: one per baked product ----------
  const tableTop = PM({ color: 0xf6f2ec, roughness: 0.35, clearcoat: 0.5 });
  const legMat = PM({ color: 0xd8c1a0, roughness: 0.55 });
  const displays = {}; const pick = [];
  const DISP = { nata: [-0.85, 1.55], croissant: [-0.95, -0.05], sourdough: [-1.05, -1.65] };
  const TH = 0.78;
  for (const id in DISP) {
    const [x, z] = DISP[id]; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(box(1.0, 0.04, 0.7, tableTop, 0.012), g).position.y = TH - 0.02;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, TH - 0.04, 20), legMat), g).position.y = (TH - 0.04) / 2;
    const foot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.02, 40), legMat), g); foot.position.y = 0.01;
    displays[id] = { group: g, items: [], target: MAX[id], shown: MAX[id] };
    pendant(x, z, RH - TH - 1.05);
  }
  const reg = (id, m) => { m.userData.id = id; pick.push(m); };
  const T = TH + 0.002;
  // natas: real size (7.5 cm across) in a 4 x 6 grid on a white tray, 10 cm apart
  { const d = displays.nata, { shell, top } = P.nataGeometries(48);
    const tray = add(box(0.68, 0.02, 0.48, PM({ color: 0xfbf9f5, roughness: 0.2, clearcoat: 0.8 }), 0.008), d.group); tray.position.set(0, T + 0.01, 0); reg('nata', tray);
    const shellM = M({ map: P.nataSideTex(), roughness: 0.55 }), topM = PM({ map: P.nataTopTex(), roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const s = 0.077;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const it = new THREE.Group(); it.position.set((c - 2.5) * 0.1, T + 0.02, (r - 1.5) * 0.1); it.rotation.y = (r * 6 + c) * 1.7; it.scale.setScalar(s);
      const a = new THREE.Mesh(shell, shellM), b = new THREE.Mesh(top, topM); add(a, it); add(b, it); d.group.add(it); reg('nata', a); reg('nata', b); d.items.push(it); } }
  // croissants: 15 cm long, three rows of four on a parchment-lined oak tray
  { const d = displays.croissant; const geo = P.croissantGeometry({ nu: 150, nv: 40, seed: 5 }), cm = P.croissantMaterial();
    const tray = add(box(0.82, 0.025, 0.52, oakMat, 0.008), d.group); tray.position.set(0, T + 0.0125, 0); reg('croissant', tray);
    const paper = add(new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.46), PM({ color: 0xefe6d4, roughness: 0.85, sheen: 0.3 })), d.group); paper.rotation.x = -Math.PI / 2; paper.position.set(0, T + 0.026, 0);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const it = new THREE.Mesh(geo, cm); it.scale.setScalar(0.068); it.position.set((c - 1.5) * 0.18, T + 0.027, (r - 1) * 0.14); it.rotation.y = (r % 2 ? 0.15 : -0.12) + (c % 2 ? 0.08 : 0); add(it, d.group); reg('croissant', it); d.items.push(it); } }
  // sourdough: 30 cm batards in a two-tier slatted crate
  { const d = displays.sourdough; const crust = M({ vertexColors: true, roughness: 0.82 });
    const slat = PM({ color: 0xc49a6c, roughness: 0.7 });
    for (let tier = 0; tier < 2; tier++) for (let i = 0; i < 6; i++) add(box(0.86, 0.012, 0.05, slat, 0.003), d.group).position.set(0, T + 0.02 + tier * 0.22, -0.27 + i * 0.11 + (tier ? 0 : 0));
    for (const sx of [-0.44, 0.44]) { for (const sz of [-0.29, 0.29]) add(box(0.025, 0.46, 0.025, slat, 0.004), d.group).position.set(sx, T + 0.23, sz); for (const sy of [0.02, 0.24]) add(box(0.02, 0.05, 0.6, slat, 0.004), d.group).position.set(sx, T + sy + 0.02, 0); }
    const lg = [P.loafGeometry({ len: 1.5, seed: 3, ws: 96, hs: 56 }), P.loafGeometry({ len: 1.45, seed: 8, ws: 96, hs: 56 })];
    for (let tier = 0; tier < 2; tier++) for (let c = 0; c < 4; c++) { const it = new THREE.Mesh(lg[(c + tier) % 2], crust); it.scale.setScalar(0.1); it.rotation.y = Math.PI / 2 + (c % 2 ? 0.08 : -0.06); it.position.set((c - 1.5) * 0.2, T + 0.026 + tier * 0.22, 0); add(it, d.group); reg('sourdough', it); d.items.push(it); } }

  // ---------- the pour: cup, espresso, milk ----------
  const pourCup = new THREE.Group(); EM.add(pourCup);
  const pcS = add(new THREE.Mesh(saucer, china), pourCup), pcC = add(new THREE.Mesh(cup, china), pourCup), pcH = add(new THREE.Mesh(handle, china), pourCup);
  pcS.scale.setScalar(0.33); pcC.scale.setScalar(0.33); pcC.position.y = 0.006; pcH.scale.setScalar(0.33); pcH.position.set(0.083, 0.068, 0);
  const crema = new THREE.Mesh(new THREE.CircleGeometry(0.076, 40), M({ color: 0x6b3a1c, roughness: 0.3 })); crema.rotation.x = -Math.PI / 2; pourCup.add(crema);
  const art = new THREE.Mesh(new THREE.CircleGeometry(0.0765, 40), M({ map: P.latteTex(), roughness: 0.3, transparent: true, opacity: 0 })); art.rotation.x = -Math.PI / 2; pourCup.add(art);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0018, 1, 8), M({ color: 0x4a2410, roughness: 0.2 })); EM.add(stream);
  const milkStream = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 1, 10), M({ color: 0xfaf6ee, roughness: 0.3 })); EM.add(milkStream);
  const pitcher = add(new THREE.Mesh(pitcherGeo, chrome), EM);
  const steamGeo = new THREE.BufferGeometry(); const SN = 40, sp = new Float32Array(SN * 3); steamGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0, depthWrite: false })); EM.add(steam);
  const HEAD = new THREE.Vector3(heads[0], 0.137, -0.25), PICKUP = new THREE.Vector3(-0.62, -0.0, -0.32);
  const queue = []; let job = null; const hide = o => o.scale.set(1e-4, 1e-4, 1e-4);
  hide(stream); hide(milkStream); hide(pitcher); pourCup.scale.setScalar(1e-4);
  function runJob(dt) {
    if (!job && queue.length) { job = { t: 0 }; queue.shift(); setMode('raster'); api.onPour && api.onPour('start'); }
    if (!job) return false;
    job.t += dt * (reduce ? 6 : 1); const t = job.t;
    const k = (a, b) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
    pourCup.scale.setScalar(THREE.MathUtils.lerp(1e-4, 1, k(0, 0.3)));
    const slide = k(6.2, 7.4), sl = slide * slide * (3 - 2 * slide);
    pourCup.position.copy(HEAD).lerp(PICKUP, sl); pourCup.position.y = HEAD.y + Math.sin(sl * Math.PI) * 0.02;
    const shot = k(0.6, 3.2), flowing = t > 0.6 && t < 3.2;
    stream.scale.set(1, flowing ? 0.165 : 1e-4, 1); stream.position.set(HEAD.x, HEAD.y + 0.09, HEAD.z);
    const level = 0.02 + shot * 0.03 + k(4, 5.8) * 0.025;
    crema.position.set(pourCup.position.x - 0, 0, 0); crema.position.copy(pourCup.position); crema.position.y += level; crema.scale.setScalar(0.7 + level * 9);
    art.position.copy(crema.position); art.position.y += 0.0005; art.scale.copy(crema.scale); art.material.opacity = k(4.6, 5.9);
    crema.material.color.setHex(0x6b3a1c).lerp(new THREE.Color(0xc89a6a), k(4, 5.8));
    const pm = k(3.6, 4.2) * (1 - k(5.8, 6.2));
    pitcher.scale.setScalar(pm < 0.01 ? 1e-4 : pm); pitcher.position.set(HEAD.x + 0.06, HEAD.y + 0.14, HEAD.z); pitcher.rotation.z = THREE.MathUtils.lerp(0, 1.25, k(4, 4.6));
    const milk = t > 4.3 && t < 5.8;
    milkStream.scale.set(1, milk ? 0.08 : 1e-4, 1); milkStream.position.set(HEAD.x + 0.015, HEAD.y + 0.09, HEAD.z);
    steam.material.opacity = 0.45 * k(2.8, 3.2) * (1 - k(3.8, 4.2));
    for (let i = 0; i < SN; i++) { const a = (t * 1.4 + i / SN) % 1; sp[i * 3] = 0.42 + Math.sin(i * 7 + t * 3) * 0.02 * a; sp[i * 3 + 1] = 0.16 + a * 0.18; sp[i * 3 + 2] = -0.31 + Math.cos(i * 5) * 0.015 * a; }
    steamGeo.attributes.position.needsUpdate = true;
    if (t > 7.4) { if (api.onPour) api.onPour('ready'); job = null; setTimeout(() => { if (!job && !queue.length) { pourCup.scale.setScalar(1e-4); crema.scale.setScalar(1e-4); art.scale.setScalar(1e-4); dirty = true; } }, 2500); dirty = true; }
    return true;
  }
  crema.scale.setScalar(1e-4); art.scale.setScalar(1e-4);

  // ---------- path tracer ----------
  let pt = null, mode = 'raster', dirty = true, moving = 0;
  // path tracing on desktop-class machines; phones get the rasterised room lit by its own reflection probe
  const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4;
  const wantPT = quality === 'pt' || (quality === 'auto' && !coarse && cores >= 6);
  // reflection probe: render the finished room into a cube once and use it as the raster image-based light
  const probePM = new THREE.PMREMGenerator(renderer);
  const probe = (() => { scene.environment = null; const prevBg = scene.background; const rt = probePM.fromScene(scene, 0.02, 0.1, 40, { position: new THREE.Vector3(0, 1.4, 0) }); scene.background = prevBg; return rt.texture; })();
  scene.environment = probe; scene.environmentIntensity = 0.9;
  if (wantPT) {
    try {
      pt = new WebGLPathTracer(renderer);
      pt.tiles.set(2, 2); pt.minSamples = 3; pt.fadeDuration = 700; pt.renderDelay = 250; pt.bounces = 6; pt.filterGlossyFactor = 0.5;
      pt.dynamicLowRes = false; pt.renderScale = Math.min(1, 1.2 / renderer.getPixelRatio()); window.__ptScale && (pt.renderScale = window.__ptScale);
    } catch (e) { pt = null; }
  }
  function setMode(m) { mode = m; }
  let envIsSky = false;
  function useEnv(sky_) { if (sky_ === envIsSky) return; envIsSky = sky_; scene.environment = sky_ ? sky : probe; scene.environmentIntensity = sky_ ? 1.0 : 0.9; if (pt && sky_) pt.updateEnvironment(); }

  // ---------- stock ----------
  function layout(id, dt) {
    const d = displays[id]; let changed = false;
    const prev = d.shown; d.shown += Math.sign(d.target - d.shown) * Math.min(Math.abs(d.target - d.shown), reduce ? 99 : dt * 10);
    if (prev !== d.shown) changed = true;
    d.items.forEach((it, k) => { const a = THREE.MathUtils.clamp(d.shown - k, 0, 1); const base = it.userData.base || (it.userData.base = { s: it.scale.x, y: it.position.y }); const s = a <= 0 ? 1e-4 : base.s * (0.4 + 0.6 * a); it.scale.setScalar(s); it.position.y = base.y + (1 - a) * 0.12; });
    return changed;
  }

  // ---------- camera ----------
  let W = 0, H = 0, mx = 0, my = 0, smx = 0, smy = 0, visible = false, focusId = null, fz = 0, fx = 0, fzZ = 0;
  function size() { const r = host.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; renderer.setSize(W, H, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = W / H; cam.updateProjectionMatrix(); dirty = true; if (pt) pt.updateCamera(); }
  new ResizeObserver(size).observe(host); size();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(host);
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
  host.addEventListener('pointerleave', () => { mx = my = 0; });
  const FOCUS = { nata: [-0.85, 1.55], croissant: [-0.95, -0.05], sourdough: [-1.05, -1.65], flatwhite: [CX, -0.7] };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), lastCam = new THREE.Vector3(), lastLook = new THREE.Vector3();
  const anchorV = new THREE.Vector3();
  const api = {
    set(id, n) { if (displays[id]) displays[id].target = Math.max(0, Math.min(n, MAX[id])); },
    pour() { queue.push(1); },
    focus(id) { focusId = id; },
    idAt(cx, cy) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam);
      const h = ray.intersectObjects(pick, false)[0]; if (h) return h.object.userData.id;
      const em = ray.intersectObject(EM, true)[0]; return em ? 'flatwhite' : null; },
    anchor(id) { const f = FOCUS[id]; if (id === 'flatwhite') anchorV.set(CX - 0.05, 0.35, -0.7); else anchorV.set(f[0], 0.05, f[1] + 0.45); anchorV.project(cam); return { x: (anchorV.x * 0.5 + 0.5) * W, y: (-anchorV.y * 0.5 + 0.5) * H, behind: anchorV.z > 1 }; },
    onFrame: null, onPour: null,
    get samples() { return pt ? pt.samples : 0; },
  };

  const clock = new THREE.Clock(); let first = true, needsScene = true, settle = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (visible || first) {
      smx += (mx - smx) * 0.08; smy += (my - smy) * 0.08;
      const f = focusId ? FOCUS[focusId] : null;
      fz += ((f ? 1 : 0) - fz) * (reduce ? 1 : 0.07); if (f) { fx += (f[0] - fx) * 0.1; fzZ += (f[1] - fzZ) * 0.1; }
      const e = fz * fz * (3 - 2 * fz);
      camPos.set(THREE.MathUtils.lerp(0.25, fx + (focusId === 'flatwhite' ? -1.3 : 0.9), e) + smx * 0.25, THREE.MathUtils.lerp(1.6, 1.35, e) - smy * 0.12, THREE.MathUtils.lerp(5.6, fzZ + (focusId === 'flatwhite' ? 0.9 : 1.6), e));
      look.set(THREE.MathUtils.lerp(0.05, fx, e) + smx * 0.1, THREE.MathUtils.lerp(1.12, focusId === 'flatwhite' ? 1.15 : 0.82, e), THREE.MathUtils.lerp(-1.6, fzZ, e));
      cam.position.copy(camPos); cam.lookAt(look);
      const camMoved = camPos.distanceToSquared(lastCam) > 1e-7 || look.distanceToSquared(lastLook) > 1e-7; lastCam.copy(camPos); lastLook.copy(look);
      let stockMoved = false; for (const id in displays) stockMoved = layout(id, dt) || stockMoved;
      const pouring = runJob(dt);
      if (camMoved || stockMoved || pouring) { settle = 0.35; if (stockMoved || pouring) needsScene = true; }
      else settle -= dt;
      renderer.toneMappingExposure = (pt && settle <= 0 && !pouring) ? 1.25 : 1.0;
      if (pt && settle <= 0 && !pouring) {
        useEnv(true);
        if (needsScene) { pt.setScene(scene, cam); needsScene = false; }
        else if (camMoved) pt.updateCamera();
        pt.renderSample();
      } else {
        useEnv(false);
        if (pt && camMoved && !needsScene) pt.updateCamera();
        renderer.render(scene, cam);
      }
      if (api.onFrame) api.onFrame();
      if (first) { first = false; window.__cafeReady = true; }
    }
    requestAnimationFrame(frame);
  }
  frame();
  window.__cafe = { scene, cam, renderer, get pt() { return pt; } };
  return api;
}
