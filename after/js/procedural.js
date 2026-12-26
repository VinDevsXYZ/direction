// Procedural geometry and textures for Fernhollow. No image files: every surface is generated.
import * as THREE from 'three';

// ---------- noise ----------
function hash3(x, y, z) {
  let h = x * 374761393 + y * 668265263 + z * 1274126177;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = t => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0,0,0), c(1,0,0), xf), l(c(0,1,0), c(1,1,0), xf), yf),
           l(l(c(0,0,1), c(1,0,1), xf), l(c(0,1,1), c(1,1,1), xf), yf), zf);
}
export function fbm3(x, y, z, oct = 4) {
  let a = 0.5, s = 0, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
  return s;
}
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, n, color, rmax, alpha, seed = 1) {
  const r = rng(seed); g.fillStyle = color;
  for (let i = 0; i < n; i++) { g.globalAlpha = alpha * r(); g.beginPath(); g.arc(r() * w, r() * h, r() * rmax + 0.3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

export function woodTex(light = 0, planksN = 6) { // oak planks running along x; light 0..1 bleaches toward pale oak
  return canvasTex(2048, 1024, (g, w, h) => {
    const planks = planksN, ph = h / planks, r = rng(7);
    for (let p = 0; p < planks; p++) {
      const tone = 0.85 + r() * 0.25;
      for (let y = 0; y < ph; y++) {
        for (let x = 0; x < w; x += 2) {
          const gy = p * ph + y;
          const warp = fbm3(x * 0.0025, gy * 0.02, p * 3.1, 3) * 40;
          const grain = 0.5 + 0.5 * Math.sin((gy + warp) * 0.9 + fbm3(x * 0.01, gy * 0.05, p, 2) * 6);
          const v = (0.78 + grain * 0.22 * (0.6 + 0.4 * fbm3(x * 0.004, gy * 0.01, p + 9, 2))) * tone;
          const lr = 176 + (226 - 176) * light, lg = 122 + (196 - 122) * light, lb = 74 + (156 - 74) * light;
          g.fillStyle = `rgb(${(lr * v) | 0},${(lg * v) | 0},${(lb * v) | 0})`;
          g.fillRect(x, gy, 2, 1);
        }
      }
      g.fillStyle = 'rgba(40,22,10,.85)'; g.fillRect(0, p * ph, w, 3);               // plank gap
      g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(0, p * ph + 3, w, 2);         // worn arris
      for (let k = 0; k < 2; k++) { // knots
        const kx = r() * w, ky = p * ph + ph * (0.3 + r() * 0.4), kr = 10 + r() * 14;
        for (let i = 6; i > 0; i--) { g.strokeStyle = `rgba(70,38,16,${0.12 * i})`; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, kr * i / 3, kr * i / 7, 0, 0, 7); g.stroke(); }
      }
    }
    speckle(g, w, h, 4000, '#3a2110', 1.2, 0.25, 3);
  });
}
export function wornTex() { // oiled, darker patches for splatting
  return canvasTex(512, 512, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = 0.55 + 0.35 * fbm3(x / 60, y / 60, 4, 4); const i = (y * w + x) * 4;
      id.data[i] = 255 * v; id.data[i + 1] = 225 * v; id.data[i + 2] = 200 * v; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  }, { repeat: true });
}
export function flourTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm3(x / 9, y / 9, 1, 3), v = 0.86 + 0.14 * n; const i = (y * w + x) * 4;
      id.data[i] = 250 * v; id.data[i + 1] = 246 * v; id.data[i + 2] = 236 * v; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  }, { repeat: true });
}
// splat map: R = flour (round puffs near boards, finger trails), G = worn oil
export function splatTex(puffs) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const [u, v, r, a] of puffs) {
      const gr = g.createRadialGradient(u * w, v * h, 0, u * w, v * h, r * w);
      gr.addColorStop(0, `rgba(255,0,0,${a})`); gr.addColorStop(0.6, `rgba(150,0,0,${a * 0.4})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(u * w, v * h, r * w, 0, 7); g.fill();
    }
    const R = rng(11); // flour grains scattered by hand
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,0,0,${R() * 0.5})`; g.fillRect(R() * w, R() * h, 1.5, 1.5); }
    for (let i = 0; i < 14; i++) { // finger trails through flour
      g.strokeStyle = 'rgba(255,0,0,.25)'; g.lineWidth = 6 + R() * 6; g.lineCap = 'round';
      g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.bezierCurveTo(x + 40, y + R() * 30, x + 80, y - 20, x + 120 + R() * 60, y + R() * 20); g.stroke();
    }
    // worn oil where hands rest: front edge and centre
    const gr = g.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, 'rgba(0,200,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { // coffee cup rings
      const x = R() * w, y = h * (0.6 + R() * 0.35), rr = 18 + R() * 8;
      g.strokeStyle = 'rgba(0,120,0,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, rr, 0.3, 5.6); g.stroke();
    }
  }, { srgb: false });
}
export function linenTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#EFE6D6'; g.fillRect(0, 0, w, h);
    const R = rng(5);
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(120,95,70,${0.05 + R() * 0.06})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(120,95,70,${0.04 + R() * 0.05})`; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(90,60,40,.12)'; g.fillRect(R() * w, R() * h, 6 + R() * 18, 1); } // slubs
    for (const x of [0.12, 0.17, 0.83, 0.88]) { g.fillStyle = 'rgba(139,94,60,.85)'; g.fillRect(x * w, 0, w * (x === 0.12 || x === 0.83 ? 0.035 : 0.012), h); }
  }, { repeat: true });
}
export function wickerTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6B4421'; g.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h; y += s / 2) for (let x = 0; x < w; x += s) {
      const off = ((y / (s / 2)) % 2) * s / 2;
      const gr = g.createLinearGradient(0, y, 0, y + s / 2);
      gr.addColorStop(0, '#9C6A36'); gr.addColorStop(0.5, '#D9A866'); gr.addColorStop(1, '#8A5A2C');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x + off + 2, y + 2, s - 4, s / 2 - 3, 6); g.fill();
    }
    speckle(g, w, h, 1500, '#3b230d', 1, 0.3, 9);
  }, { repeat: true });
}
export function chalkTag(lines) {
  return canvasTex(512, 320, (g, w, h) => {
    g.fillStyle = '#1F2421'; g.fillRect(0, 0, w, h);
    const R = rng(lines.join('').length);
    for (let i = 0; i < 30; i++) { // old chalk smears
      g.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.03})`; g.beginPath(); g.ellipse(R() * w, R() * h, 40 + R() * 90, 10 + R() * 30, R() * 3, 0, 7); g.fill();
    }
    g.fillStyle = '#F4EFE6'; g.textAlign = 'center';
    g.font = '600 92px Caveat, cursive'; g.fillText(lines[0], w / 2, 130);
    g.font = '600 120px Caveat, cursive'; g.fillStyle = '#F2C98B'; g.fillText(lines[1], w / 2, 260);
    // chalk grain: knock holes out of the strokes
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.6})`; g.fillRect(R() * w, R() * h, 1.6, 1.6); }
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#1F2421'; g.fillRect(0, 0, w, h);
  });
}
export function nataTopTex() { // custard with caramelised leopard spots
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#F6CE63'); gr.addColorStop(0.75, '#EDB548'); gr.addColorStop(1, '#C98A2E');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = rng(21);
    for (let i = 0; i < 55; i++) {
      const x = w / 2 + (R() - 0.5) * w * 0.8, y = h / 2 + (R() - 0.5) * h * 0.8, r = 6 + R() * 34;
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, 'rgba(38,16,4,.95)'); s.addColorStop(0.45, 'rgba(92,40,10,.85)'); s.addColorStop(0.8, 'rgba(170,90,25,.4)'); s.addColorStop(1, 'rgba(200,120,40,0)');
      g.fillStyle = s; g.beginPath();
      for (let a = 0; a < 6.29; a += 0.4) { const rr = r * (0.7 + 0.5 * noise3(x / 9 + Math.cos(a), y / 9 + Math.sin(a), i)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.fill();
    }
    speckle(g, w, h, 900, '#fff4cc', 1.5, 0.25, 4);
  });
}
export function nataSideTex() { // stacked puff-pastry layers, darker at the rim
  return canvasTex(1024, 128, (g, w, h) => {
    const R = rng(3);
    for (let y = 0; y < h; y++) {
      const t = y / h, base = 0.65 + 0.35 * Math.sin(y * 1.9 + R() * 0.6);
      const dark = t < 0.25 ? 0.55 + t * 1.6 : 1;
      g.fillStyle = `rgb(${(214 * base * dark) | 0},${(150 * base * dark) | 0},${(70 * base * dark) | 0})`; g.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(70,30,8,.35)'; g.fillRect(R() * w, R() * h * 0.3, 2 + R() * 10, 1); }
  }, { repeat: true });
}
export function latteTex() { // rosetta in crema
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#B97A45'); gr.addColorStop(0.85, '#8C5428'); gr.addColorStop(1, '#5E3417');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F6EBDD'; g.globalAlpha = 0.95;
    for (let i = 0; i < 7; i++) { // stacked leaves
      const y = 120 + i * 42, rw = 150 - i * 15;
      g.beginPath(); g.ellipse(w / 2, y, rw, 26 - i, 0, Math.PI, 0); g.ellipse(w / 2, y + 6, rw - 14, 18 - i, 0, 0, Math.PI, true); g.fill();
    }
    g.fillRect(w / 2 - 3, 110, 6, 330); g.beginPath(); g.ellipse(w / 2, 100, 40, 34, 0, 0, 7); g.fill();
    g.globalAlpha = 1; speckle(g, w, h, 400, '#4a2510', 1.2, 0.3, 8);
  });
}
export function plasterTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm3(x / 120, y / 120, 2, 5), m = fbm3(x / 8, y / 8, 5, 2);
      const v = 0.86 + 0.1 * n + 0.04 * m, i = (y * w + x) * 4;
      id.data[i] = 247 * v; id.data[i + 1] = 226 * v; id.data[i + 2] = 200 * v; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const R = rng(4);
    for (let i = 0; i < 40; i++) { // weathering streaks below sills
      const x = R() * w; const gr = g.createLinearGradient(x, 0, x, h);
      gr.addColorStop(0, 'rgba(90,70,50,0)'); gr.addColorStop(0.5, 'rgba(90,70,50,.06)'); gr.addColorStop(1, 'rgba(90,70,50,0)');
      g.fillStyle = gr; g.fillRect(x, 0, 3 + R() * 8, h);
    }
  }, { repeat: true });
}

// ---------- azulejos by wave function collapse ----------
// Each tile has edge sockets [top,right,bottom,left]; neighbours must match. Motifs are drawn in Fernhollow brown and caramel.
const TILES = [
  { s: [0, 0, 0, 0], draw: 'rosette' },
  { s: [1, 1, 1, 1], draw: 'cross' },
  { s: [1, 0, 1, 0], draw: 'vine' },
  { s: [0, 1, 0, 1], draw: 'vineH' },
  { s: [1, 1, 0, 0], draw: 'arcTR' },
  { s: [0, 1, 1, 0], draw: 'arcRB' },
  { s: [0, 0, 1, 1], draw: 'arcBL' },
  { s: [1, 0, 0, 1], draw: 'arcLT' },
];
function wfc(cols, rows, seed) {
  const R = rng(seed), N = TILES.length;
  const grid = Array.from({ length: cols * rows }, () => new Set([...Array(N).keys()]));
  const ok = (a, b, dir) => TILES[a].s[dir] === TILES[b].s[(dir + 2) % 4];
  const nb = i => { const x = i % cols, y = (i / cols) | 0; return [[x, y - 1, 0], [x + 1, y, 1], [x, y + 1, 2], [x - 1, y, 3]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows).map(([a, b, d]) => [b * cols + a, d]); };
  const weight = t => (t === 0 ? 2.2 : t === 1 ? 1.4 : 1);
  for (;;) {
    let best = -1, be = 1e9;
    grid.forEach((s, i) => { if (s.size > 1) { const e = s.size + R() * 0.1; if (e < be) { be = e; best = i; } } });
    if (best < 0) break;
    const opts = [...grid[best]], tot = opts.reduce((a, t) => a + weight(t), 0); let pick = R() * tot, ch = opts[0];
    for (const t of opts) { pick -= weight(t); if (pick <= 0) { ch = t; break; } }
    grid[best] = new Set([ch]);
    const stack = [best];
    while (stack.length) {
      const i = stack.pop();
      for (const [j, d] of nb(i)) {
        const before = grid[j].size;
        grid[j] = new Set([...grid[j]].filter(b => [...grid[i]].some(a => ok(a, b, d))));
        if (grid[j].size === 0) grid[j] = new Set([0]);
        if (grid[j].size < before) stack.push(j);
      }
    }
  }
  return grid.map(s => [...s][0]);
}
export function azulejoTex(cols = 12, rows = 6) {
  const S = 64, tiles = wfc(cols, rows, 1907);
  return canvasTex(cols * S, rows * S, (g) => {
    const R = rng(77);
    tiles.forEach((t, i) => {
      const x = (i % cols) * S, y = ((i / cols) | 0) * S;
      g.save(); g.translate(x, y); g.scale(S / 128, S / 128);
      const glaze = g.createLinearGradient(0, 0, 128, 128); const k = 0.96 + R() * 0.05;
      glaze.addColorStop(0, `rgb(${252 * k | 0},${244 * k | 0},${230 * k | 0})`); glaze.addColorStop(1, `rgb(${238 * k | 0},${226 * k | 0},${206 * k | 0})`);
      g.fillStyle = glaze; g.fillRect(2, 2, 124, 124);
      g.strokeStyle = '#8B5E3C'; g.fillStyle = '#8B5E3C'; g.lineWidth = 7; g.lineCap = 'round';
      const c = 64, d = TILES[t].draw; const S0 = S; { const S = 128;
      const arc = (cx, cy, a0) => { g.beginPath(); g.arc(cx, cy, c, a0, a0 + Math.PI / 2); g.stroke(); g.strokeStyle = '#D4A373'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, c - 12, a0, a0 + Math.PI / 2); g.stroke(); g.strokeStyle = '#8B5E3C'; g.lineWidth = 7; };
      if (d === 'rosette') { for (let a = 0; a < 8; a++) { g.save(); g.translate(c, c); g.rotate(a * Math.PI / 4); g.beginPath(); g.ellipse(0, -26, 9, 22, 0, 0, 7); g.fillStyle = a % 2 ? '#D4A373' : '#8B5E3C'; g.fill(); g.restore(); } g.beginPath(); g.arc(c, c, 9, 0, 7); g.fillStyle = '#4A2C17'; g.fill(); }
      if (d === 'cross') { g.beginPath(); g.moveTo(c, 0); g.lineTo(c, S); g.moveTo(0, c); g.lineTo(S, c); g.stroke(); g.beginPath(); g.arc(c, c, 18, 0, 7); g.fillStyle = '#D4A373'; g.fill(); g.stroke(); }
      if (d === 'vine' || d === 'vineH') { g.save(); if (d === 'vineH') { g.translate(c, c); g.rotate(Math.PI / 2); g.translate(-c, -c); } g.beginPath(); g.moveTo(c, 0); g.bezierCurveTo(c + 22, 40, c - 22, 88, c, S); g.stroke(); for (const [ly, s] of [[34, 1], [64, -1], [96, 1]]) { g.save(); g.translate(c, ly); g.rotate(s * 0.7); g.beginPath(); g.ellipse(s * 16, 0, 15, 6, 0, 0, 7); g.fillStyle = '#D4A373'; g.fill(); g.restore(); } g.restore(); }
      if (d === 'arcTR') arc(S, 0, Math.PI / 2);
      if (d === 'arcRB') arc(S, S, Math.PI);
      if (d === 'arcBL') arc(0, S, -Math.PI / 2);
      if (d === 'arcLT') arc(0, 0, 0);
      g.globalAlpha = 0.16; g.strokeStyle = '#7a6a58'; g.lineWidth = 0.8; // crazing in the glaze
      for (let k2 = 0; k2 < 6; k2++) { g.beginPath(); let px = R() * S, py = R() * S; g.moveTo(px, py); for (let s = 0; s < 5; s++) { px += (R() - 0.5) * 40; py += (R() - 0.5) * 40; g.lineTo(px, py); } g.stroke(); }
      g.globalAlpha = 1; } g.restore();
      g.fillStyle = '#B9A58C'; g.fillRect(x, y, S, 1.5); g.fillRect(x, y, 1.5, S); // grout
    });
  });
}

// ---------- geometry ----------
// Croissant: one parametric surface. Bands follow the rolled triangle of dough; striations follow the bands; tips curl in.
export function croissantGeometry({ nu = 300, nv = 72, seed = 1 } = {}) {
  const pos = [], col = [], uv = [], idx = [];
  const bands = 7, A = 1.2, R0 = 1.0;
  const gold = new THREE.Color('#C77A2C'), dark = new THREE.Color('#6A300C'), pale = new THREE.Color('#E9B468'), base = new THREE.Color('#A8652C');
  const c = new THREE.Color(); const off = seed * 13.1;
  const center = t => { const ph = -A + 2 * A * t; const curl = 1 - 0.24 * Math.pow(Math.abs(2 * t - 1), 2.4); return new THREE.Vector3(Math.sin(ph) * R0 * curl, 0, -Math.cos(ph) * R0 * curl + 0.55); };
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, p = center(t), p2 = center(Math.min(1, t + 0.001)), p1 = center(Math.max(0, t - 0.001));
    const T = p2.sub(p1).normalize(), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3().crossVectors(T, U).normalize();
    const env = Math.pow(Math.sin(Math.PI * t), 0.75);
    const r0 = 0.004 + 0.42 * env;
    for (let j = 0; j <= nv; j++) {
      const th = j / nv * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
      // bands of the rolled dough wrap diagonally around the body
      const tw = t + 0.055 * Math.sin(2 * Math.PI * t);   // bands narrow toward the tips
      const u = tw * bands + 0.26 * st + 0.1 * Math.sin(th * 2) + 0.06 * (fbm3(t * 6 + off, th, 3, 2) - 0.5);
      const f = u - Math.floor(u);
      const crease = Math.exp(-Math.pow(f / 0.09, 2)) + Math.exp(-Math.pow((1 - f) / 0.09, 2));
      // shingle profile: each band rises fast from the crease, then rolls over toward the next one
      const bulge = Math.min(1, (1 - Math.exp(-f / 0.07)) * (1 - 0.42 * f) * 1.12) * (1 - Math.exp(-(1 - f) / 0.05));
      // lamination: irregular flaky ridges, parallel to the band edges, strongest on the crest
      const lam = (fbm3(f * 9 + off, th * 1.5, t * 30, 3) - 0.5) * 0.05 + Math.sin(f * Math.PI * 2 * 4 + fbm3(t * 20, th * 4, off, 2) * 4) * 0.008;
      const flake = (fbm3(t * 55 + off, th * 5, 1, 3) - 0.5) * 0.035 + (fbm3(t * 140 + off, th * 14, 4, 2) - 0.5) * 0.018 * Math.max(0, st);
      let r = r0 * (0.84 + 0.16 * bulge - 0.16 * crease + lam + flake);
      let x = ct * r, y = st * r * 0.8;
      const yb = -r0 * 0.55; if (y < yb) y = yb + (y - yb) * 0.25;
      const P = new THREE.Vector3().copy(p).addScaledVector(S, x).addScaledVector(U, y + r0 * 0.55);
      pos.push(P.x, P.y, P.z);
      const top = Math.max(0, st), bottom = Math.max(0, -st);
      c.copy(gold).lerp(dark, Math.min(1, 0.2 + 0.85 * bulge * top * (0.55 + 0.6 * env) + 0.45 * (1 - env)));
      c.lerp(pale, crease * 0.8 * (0.4 + 0.6 * top));
      // visible layers just past each crease: thin alternating light and dark lines
      const edge = Math.exp(-Math.pow((f - 0.12) / 0.08, 2));
      const layer = Math.sin(f * 150 + fbm3(t * 40, th * 6, off, 2) * 3);
      c.lerp(layer > 0 ? pale : dark, edge * 0.45 * Math.abs(layer));
      c.lerp(base, bottom * 0.55);
      const sp = fbm3(t * 30 + off, th * 2.5, 7, 3); c.multiplyScalar(0.78 + 0.4 * sp);
      col.push(c.r, c.g, c.b); uv.push(t, j / nv);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); g.center(); g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y, 0);
  return g;
}
export function croissantMaterial() {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, clearcoat: 0.28, clearcoatRoughness: 0.5, sheen: 0.25, sheenRoughness: 0.7, sheenColor: new THREE.Color('#f0b060'), side: THREE.DoubleSide });
}
// loose flakes of pastry that sit on the surface and the table
export function flakes(count, spread, seed, color = '#C98744') {
  const g = new THREE.BufferGeometry(); const R = rng(seed); const p = [], c = []; const base = new THREE.Color(color), tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const cx = (R() - 0.5) * spread, cz = (R() - 0.5) * spread * 0.6, s = 0.003 + R() * 0.007, a = R() * 6.28;
    for (let k = 0; k < 3; k++) { const aa = a + k * 2.1 + R() * 0.5; p.push(cx + Math.cos(aa) * s, 0.002 + R() * 0.004, cz + Math.sin(aa) * s); }
    tmp.copy(base).multiplyScalar(0.7 + R() * 0.6); for (let k = 0; k < 3; k++) c.push(tmp.r, tmp.g, tmp.b);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
}
// Sourdough batard: scored ear along the top, banneton flour rings, crust darkest at the ear
export function loafGeometry({ len = 1.6, seed = 2, ws = 180, hs = 100 } = {}) {
  const g = new THREE.SphereGeometry(1, ws, hs); const p = g.attributes.position; const col = []; const c = new THREE.Color();
  const crust = new THREE.Color('#B06A30'), dark = new THREE.Color('#6A3414'), light = new THREE.Color('#DDA866'), flour = new THREE.Color('#F2ECE2');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const top = Math.max(0, y);
    const cutZ = 0.18 * Math.sin(x * 1.3 + seed) - 0.05;               // the score, slightly off-centre
    const d = z - cutZ, inCut = Math.exp(-Math.pow(d / 0.07, 2)) * top * (1 - Math.pow(Math.abs(x), 6));
    const ear = Math.exp(-Math.pow((d + 0.1) / 0.06, 2)) * top * (1 - Math.pow(Math.abs(x), 6));
    let r = 1 - 0.12 * inCut + 0.07 * ear + (fbm3(x * 6 + seed, y * 6, z * 6, 3) - 0.5) * 0.04;
    x *= len * r; y = y * 0.62 * r; z = z * 0.82 * r; if (y < -0.32) y = -0.32 + (y + 0.32) * 0.2;
    p.setXYZ(i, x, y + 0.32, z);
    const rings = top * Math.max(0, Math.sin(Math.hypot(x / len, z * 1.2) * 26 + fbm3(x * 3, z * 3, seed, 2) * 3) - 0.7) * 2.4 * (1 - inCut * 2) * fbm3(x * 2 + seed, z * 2, 9, 2);
    c.copy(crust).lerp(light, inCut * 1.2).lerp(dark, ear * 1.1 + (1 - top) * 0.25);
    c.lerp(flour, Math.min(0.85, rings * 0.6 + top * 0.18 * fbm3(x * 9, z * 9, 3, 2)));
    c.multiplyScalar(0.85 + 0.3 * fbm3(x * 14, y * 14, z * 14, 2)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export function rollGeometry(seed) { // small round roll with a cross cut
  const g = new THREE.SphereGeometry(0.22, 72, 48); const p = g.attributes.position; const col = []; const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const top = Math.max(0, y / 0.22);
    const cut = (Math.exp(-Math.pow(x / 0.018, 2)) + Math.exp(-Math.pow(z / 0.018, 2))) * top;
    const k = 1 - 0.1 * cut + (fbm3(x * 30 + seed, y * 30, z * 30, 2) - 0.5) * 0.05; y *= 0.72; if (y < -0.08) y = -0.08;
    p.setXYZ(i, x * k, (y + 0.08) * k, z * k);
    c.set('#A9632E').lerp(new THREE.Color('#E2B278'), cut).lerp(new THREE.Color('#F3EEE4'), top * 0.35 * fbm3(x * 20, z * 20, seed, 2)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// Pastel de nata: fluted puff shell (lathe) + domed custard
export function nataGeometries(segs = 96) {
  const prof = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) { const t = i / steps; prof.push(new THREE.Vector2(0.36 + 0.12 * t, t * 0.2)); }          // outer wall
  prof.push(new THREE.Vector2(0.49, 0.215), new THREE.Vector2(0.46, 0.22));                                                     // rim
  for (let i = steps; i >= 0; i--) { const t = i / steps; prof.push(new THREE.Vector2(0.32 + 0.11 * t, 0.03 + t * 0.17)); }  // inner wall
  prof.push(new THREE.Vector2(0.0001, 0.03));
  prof.unshift(new THREE.Vector2(0.0001, 0));
  const shell = new THREE.LatheGeometry(prof, segs);
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) { // flutes from the tin
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    if (r > 0.3) { const k = 1 + 0.035 * Math.cos(a * 18) * Math.min(1, y * 8); p.setX(i, x * k); p.setZ(i, z * k); }
  }
  shell.computeVertexNormals();
  const top = new THREE.RingGeometry(0.0001, 0.44, segs, 8);
  const tp = top.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), r = Math.hypot(x, y); tp.setZ(i, 0.035 * (1 - Math.pow(r / 0.44, 2)) + (fbm3(x * 20, y * 20, 2, 2) - 0.5) * 0.012); }
  top.rotateX(-Math.PI / 2); top.translate(0, 0.17, 0); top.computeVertexNormals();
  return { shell, top };
}
export function cupGeometry() {
  const pts = [[0.0001, 0], [0.16, 0], [0.18, 0.02], [0.2, 0.08], [0.25, 0.26], [0.26, 0.29], [0.245, 0.29], [0.235, 0.27], [0.19, 0.08], [0.0001, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.LatheGeometry(pts, 96);
  const sp = [[0.0001, 0], [0.3, 0], [0.42, 0.03], [0.44, 0.045], [0.41, 0.04], [0.3, 0.018], [0.0001, 0.018]].map(([x, y]) => new THREE.Vector2(x, y));
  const saucer = new THREE.LatheGeometry(sp, 96);
  const handle = new THREE.TorusGeometry(0.075, 0.02, 16, 48, Math.PI * 1.25); handle.rotateZ(-Math.PI * 0.62);
  return { cup, saucer, handle };
}
