// The Fernhollow croissant as a component: transparent canvas, image-based lighting, idle float, cursor tilt,
// falling flakes, and a hop when a croissant goes into the bag.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { croissantGeometry, croissantMaterial, rng } from './procedural.js';

export function mountCroissant(host) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // image-based lighting
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 1.25, 4.6); cam.lookAt(0, 0.28, 0);

  const key = new THREE.DirectionalLight(0xfff0dc, 2.6); key.position.set(-2.5, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc98a, 1.6); rim.position.set(3, 1.5, -3); scene.add(rim);
  const fill = new THREE.HemisphereLight(0xfff6ea, 0x8b5e3c, 0.35); scene.add(fill);

  const rig = new THREE.Group(); scene.add(rig);
  const geo = croissantGeometry({ nu: 360, nv: 84, seed: 3 });
  const mesh = new THREE.Mesh(geo, croissantMaterial()); mesh.rotation.y = -0.35; rig.add(mesh);

  // soft contact shadow, drawn once
  const sh = document.createElement('canvas'); sh.width = sh.height = 256; const sg = sh.getContext('2d');
  const gr = sg.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(74,44,23,.42)'); gr.addColorStop(1, 'rgba(74,44,23,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.18; scene.add(shadow);

  // flakes that drift off the croissant
  const N = 60, R = rng(4);
  const fg = new THREE.BufferGeometry(); const fp = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) { seeds.push({ x: (R() - 0.5) * 1.8, z: (R() - 0.5) * 0.8, s: 0.15 + R() * 0.35, o: R() * 10 }); }
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flakeMat = new THREE.PointsMaterial({ color: 0xc98744, size: 0.035, transparent: true, opacity: 0.85, depthWrite: false });
  const flk = new THREE.Points(fg, flakeMat); scene.add(flk);

  let w = 0, h = 0;
  function size() { const r = host.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(host); size();

  let tx = 0, ty = 0, hop = 0, visible = true;
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5); ty = ((e.clientY - r.top) / r.height - 0.5); });
  host.addEventListener('pointerleave', () => { tx = ty = 0; });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
  const api = { hop() { hop = 1; } };

  const clock = new THREE.Clock();
  let lastDraw = 0;
  function frame(now) {
    if (document.hidden || !visible || now - lastDraw < 32) { requestAnimationFrame(frame); return; }   // ~30 fps, nothing when off screen
    lastDraw = now;
    const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), 0.05);
    if (visible) {
      const spin = reduce ? 0 : t * 0.25;
      rig.rotation.y += ((spin + tx * 0.9) - rig.rotation.y) * 0.06;
      rig.rotation.x += ((ty * 0.35) - rig.rotation.x) * 0.06;
      const bob = reduce ? 0 : Math.sin(t * 1.3) * 0.04;
      hop = Math.max(0, hop - dt * 2.4);
      const hp = Math.sin((1 - hop) * Math.PI) * (hop > 0 ? 0.28 : 0);
      rig.position.y = bob + hp; rig.rotation.z = hp * 0.4;
      shadow.scale.setScalar(1 - (bob + hp) * 0.8); shadow.material.opacity = 1 - (bob + hp) * 1.4;
      for (let i = 0; i < N; i++) { const s = seeds[i]; const k = ((t * s.s + s.o) % 3) / 3; fp[i * 3] = s.x + Math.sin(t + s.o) * 0.05; fp[i * 3 + 1] = 0.6 - k * 0.85; fp[i * 3 + 2] = s.z; }
      fg.attributes.position.needsUpdate = true; flakeMat.opacity = reduce ? 0 : 0.8;
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__croissantReady = true;
  return api;
}
