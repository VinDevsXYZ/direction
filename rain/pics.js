// Small woven pictures: who is wet, who isn't, and where the green umbrellas are.
import { person, FW, FH } from './scene.js';
const V = v => `rgb(${Math.round(v * 255)},0,0)`, LIME = 'rgb(210,255,0)';
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function back(g, w, y, h, glow = .5) { const q = g.createRadialGradient(w * glow, y * .6, 4, w * glow, y * .6, w * .6); q.addColorStop(0, V(.26)); q.addColorStop(1, V(.03)); g.fillStyle = q; g.fillRect(0, 0, w, y); g.fillStyle = V(.8); g.fillRect(0, y, w, 1); const f = g.createLinearGradient(0, y, 0, h); f.addColorStop(0, V(.4)); f.addColorStop(1, V(.16)); g.fillStyle = f; g.fillRect(0, y + 1, w, h - y); }
function rain(g, w, h, dry = []) { g.fillStyle = V(.95); for (let i = 0; i < w * h / 210; i++) { const x = Math.floor(hash(i, 1) * w), y = Math.floor(hash(i, 2) * h), l = 4 + Math.floor(hash(i, 3) * 6); if (dry.some(d => Math.abs(x - d[0]) < d[1] && y + l > d[2])) continue; g.fillRect(x, y, 1, l); } }
// one person, feet at y. A dark edge keeps them clear of the wall
function who(g, x, y, k, s, green, flip, open = green) {
  const c = document.createElement('canvas'); c.width = Math.ceil(FW * s) + 8; c.height = Math.ceil(FH * s) + 8; const o = c.getContext('2d'); o.translate(4, 4); o.scale(s, s); person(o, k, -1, open, green);
  const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const q = e.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = V(0); q.fillRect(0, 0, e.width, e.height);
  g.save(); g.translate(x, y - FH * s - 3); if (flip) g.scale(-1, 1); g.translate(-26 * s - 4, 0); for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [1, 1], [-1, 1]]) g.drawImage(e, a, b); g.drawImage(c, 0, 0); g.restore();
}
function rail(g, x, y, w, h, n) { // green umbrellas hanging on a rail, handles up
  g.fillStyle = V(1); g.fillRect(x - w / 2 - 8, y, w + 16, 2); g.fillRect(x - w / 2 - 8, 0, 1, y); g.fillRect(x + w / 2 + 7, 0, 1, y);
  for (let i = 0; i < n; i++) { const u = x - w / 2 + (i + .5) * w / n, r = 3.2, t = y + 2; g.strokeStyle = V(0); g.lineWidth = 5; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(u - r, t + 1, r, Math.PI, 0); g.lineTo(u, t + h * .26); g.stroke(); g.strokeStyle = V(1); g.lineWidth = 1.8; }
    const q = h * .1; g.fillStyle = V(0); g.beginPath(); g.moveTo(u - q - 2, t + h * .2); g.lineTo(u + q + 2, t + h * .2); g.lineTo(u + 2.5, t + h * .92); g.lineTo(u - 2.5, t + h * .92); g.fill();
    g.fillStyle = LIME; g.beginPath(); g.moveTo(u - q, t + h * .24); g.lineTo(u, t + h * .2); g.lineTo(u + q, t + h * .24); g.lineTo(u + 1, t + h * .9); g.lineTo(u - 1, t + h * .9); g.fill(); g.fillStyle = V(0); g.fillRect(u - .5, t + h * .26, 1, h * .5); g.fillRect(u - q, t + h * .5, q * 2, 1.4); g.fillStyle = V(1); g.fillRect(u - .5, t + h * .9, 1, h * .1); }
}
const DRAW = {
  // what Tova lends
  one(g, w, h) { const tall = h > w, y = tall ? h * .64 : h * .93; back(g, w, y, h, tall ? .5 : .68); if (tall) { rain(g, w, y, [[w * .56, 32, 10]]); who(g, w * .5, y + 2, 0, 1.19, true); } else { rain(g, w, h, [[w * .72, 19, 8]]); who(g, w * .28, y + 1, 4, .84, false); who(g, w * .7, y + 1, 0, .84, true); } },
  wet(g, w, h) { const y = h * .9; back(g, w, y, h); rain(g, w, h); [[.13, 3], [.3, 8], [.48, 4], [.66, 9], [.84, 2]].forEach(([x, k], i) => who(g, w * x, y + 2 + i % 2, k, .88, false, i % 2)); },
  two(g, w, h) { const y = h * .92; back(g, w, y, h, .75); rain(g, w, h, [[w * .76, 20, 10]]); who(g, w * .26, y + 2, 4, .92, false); who(g, w * .74, y + 2, 0, .92, true); g.fillStyle = V(0); g.fillRect(w * .5 - 2, 0, 4, h); g.fillStyle = V(1); g.fillRect(w * .5 - .5, 0, 1, h); },
  rail(g, w, h) { const y = h * .92; back(g, w, y, h); rail(g, w * .5, h * .1, w * .76, h * .76, 8); },
  door(g, w, h) { const y = h * .92; back(g, w, y, h, .3); const dx = w * .1, dw = w * .52; g.fillStyle = V(.8); g.fillRect(dx - 4, 8, dw + 8, y - 8); g.fillStyle = V(1); g.fillRect(dx, 12, dw, y - 12); [[.2, 6], [.4, 9], [.6, 1], [.8, 2]].forEach(([x, k]) => who(g, dx + dw * x, y + 1, k, .84, false, false, null)); g.fillStyle = V(0); g.fillRect(dx + dw + 4, 0, 3, h); g.save(); g.beginPath(); g.rect(dx + dw + 8, 0, w, h); g.clip(); rain(g, w, h); g.restore(); },
  coffee(g, w, h) { const y = h * .8; back(g, w, y - 30, h); g.fillStyle = V(0); g.fillRect(0, y - 2, w, h); g.fillStyle = V(.55); g.fillRect(0, y, w, h); g.fillStyle = V(1); g.fillRect(0, y, w, 2);
    for (let i = 0; i < 9; i++) { const x = w * (.1 + i * .1), c = 7.5; g.strokeStyle = V(1); g.lineWidth = 1.4; for (const d of [-3, 2]) { g.beginPath(); g.moveTo(x + d, y - 21); g.quadraticCurveTo(x + d + 5, y - 27, x + d, y - 33); g.quadraticCurveTo(x + d - 5, y - 39, x + d + 1, y - 44 - i % 3 * 3); g.stroke(); } g.lineWidth = 2; g.beginPath(); g.arc(x + c, y - 10, 3.6, -1.5, 1.5); g.stroke(); g.fillStyle = V(1); g.beginPath(); g.moveTo(x - c, y - 16); g.lineTo(x + c, y - 16); g.lineTo(x + c * .62, y - 2); g.lineTo(x - c * .62, y - 2); g.fill(); g.fillStyle = V(.05); g.fillRect(x - c + 2, y - 15, c * 2 - 4, 2); g.fillStyle = V(1); g.fillRect(x - c - 1, y - 2, c * 2 + 2, 2); } },
  filmdoor(g, w, h) { DRAW.film(g, w, h, 'door'); },
  film(g, w, h, what = 'wet') { DRAW[what](g, w, h); const a = w * .16, b = h * .08, c = w * .68, d = h * .86, k = 16; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, a, h); g.fillRect(a + c, 0, w, h); g.fillStyle = V(1); for (const [x, y, sx, sy] of [[a, b, 1, 1], [a + c, b, -1, 1], [a, b + d, 1, -1], [a + c, b + d, -1, -1]]) { g.fillRect(Math.min(x, x + k * sx), y - 1, k, 3); g.fillRect(x - 1, Math.min(y, y + k * sy), 3, k); } },
};
const kept = {};
export function pic(kind, w, h) { // w and h in stitches
  const id = kind + w + '-' + h; if (kept[id]) return copy(kept[id]);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = V(0); g.fillRect(0, 0, w, h); DRAW[kind](g, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, l = p[i] / 255, lime = p[i + 1] > 128, sx = (x + y % 2) >> 1, t = (B4[(sx & 3) + (y & 3) * 4] + .5) / 16 * .82 + hash(sx, y) * .16, on = l > t * .94 + .03, k = y % 2 ? .93 : 1;
    const o = lime ? [168, 255, 84] : on ? [160 + 90 * l, 120 + 98 * l, 72 + 84 * l] : [5 + 6 * l, 43 + 18 * l, 121 + 26 * l]; p[i] = o[0] * k; p[i + 1] = o[1] * k; p[i + 2] = o[2] * k; p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); kept[id] = c; return copy(c);
}
function copy(c) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); n.className = 'pic'; n.setAttribute('aria-hidden', 'true'); return n; }
