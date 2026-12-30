// Small woven pictures of the cup and the puddle, in the same gold thread as the street.
const V = v => `rgb(${Math.round(v * 255)},0,0)`, LIME = 'rgb(210,255,0)';
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function umbrella(g, x, tip, h, a, cup) { // folded, tip down. a leans it
  g.save(); g.translate(x, tip); g.rotate(a); const w = h * .15;
  g.fillStyle = V(.95); g.fillRect(-1.5, -h * 1.12, 3, h * .2); g.strokeStyle = V(.95); g.lineWidth = 4; g.beginPath(); g.arc(-h * .05, -h * 1.13, h * .05, 0, Math.PI, true); g.stroke(); // handle
  const body = new Path2D(`M${-w} ${-h * .93}Q${-w * 1.25} ${-h * .55} -2.5 ${-h * .1}L2.5 ${-h * .1}Q${w * 1.25} ${-h * .55} ${w} ${-h * .93}Q0 ${-h * 1.0} ${-w} ${-h * .93}Z`);
  g.fillStyle = V(.05); g.save(); g.translate(0, 0); g.lineWidth = 6; g.strokeStyle = V(0); g.stroke(body); g.fill(body); g.restore();
  g.save(); g.clip(body); for (let i = 0; i < 6; i++) { const u = -w * 1.2 + i * w * .42; g.fillStyle = V([.95, .42, .8, .3, .7, .5][i]); g.beginPath(); g.moveTo(u, -h); g.quadraticCurveTo(u * 1.1, -h * .5, u * .12, -h * .08); g.lineTo(u * .12 + 2, -h * .08); g.quadraticCurveTo((u + w * .42) * 1.1, -h * .5, u + w * .36, -h); g.fill(); } g.restore();
  g.fillStyle = V(1); g.fillRect(-w * .82, -h * .62, w * 1.6, h * .035); g.fillStyle = V(.95); g.fillRect(-1.5, -h * .12, 3, h * .12);
  if (cup) { const c = h * .11; g.fillStyle = V(0); g.beginPath(); g.moveTo(-c - 3, -c * 1.75); g.lineTo(c + 3, -c * 1.75); g.lineTo(c * .72 + 3, 5); g.lineTo(-c * .72 - 3, 5); g.fill(); g.fillStyle = LIME; g.beginPath(); g.moveTo(-c, -c * 1.55); g.lineTo(c, -c * 1.55); g.lineTo(c * .72, 2); g.lineTo(-c * .72, 2); g.fill(); g.fillStyle = V(.02); g.fillRect(-c * .9, -c * 1.28, c * 1.8, 1.6); }
  g.restore();
}
function floor(g, w, y, h) { const q = g.createLinearGradient(0, y, 0, h); q.addColorStop(0, V(.34)); q.addColorStop(1, V(.14)); g.fillStyle = q; g.fillRect(0, y, w, h - y); g.fillStyle = V(.75); g.fillRect(0, y, w, 1); g.fillStyle = V(.06); for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(w / 2 + (i - 4) * 26, y + 1); g.lineTo(w / 2 + (i - 4) * 26 + 1.2, y + 1); g.lineTo(w / 2 + (i - 4) * 58 + 2.4, h); g.lineTo(w / 2 + (i - 4) * 58, h); g.fill(); } for (const k of [.22, .55]) g.fillRect(0, y + (h - y) * k, w, 1.4); }
function puddle(g, x, y, r) { g.fillStyle = V(0); g.beginPath(); g.ellipse(x, y, r + 3, r * .26 + 3, 0, 0, 7); g.fill(); g.fillStyle = V(.9); g.beginPath(); g.ellipse(x, y, r, r * .26, 0, 0, 7); g.fill(); g.strokeStyle = V(.1); g.lineWidth = 1.4; for (const k of [.72, .42, .16]) { g.beginPath(); g.ellipse(x, y, r * k, r * .26 * k, 0, 0, 7); g.stroke(); } }
function drop(g, x, y, r) { g.fillStyle = V(0); g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill(); g.fillStyle = V(1); g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r, y); g.lineTo(x, y - r * 2.6); g.lineTo(x + r, y); g.fill(); }
function wall(g, w, y) { const q = g.createRadialGradient(w * .5, y * .5, 4, w * .5, y * .5, w * .62); q.addColorStop(0, V(.3)); q.addColorStop(1, V(.04)); g.fillStyle = q; g.fillRect(0, 0, w, y); g.fillStyle = V(.4); g.fillRect(0, y - 7, w, 1); }

const DRAW = {
  // the cup itself, big enough to understand
  cup(g, w, h) { const y = h * (h > w ? .64 : .84); wall(g, w, y); floor(g, w, y, h); umbrella(g, w * .5, y - 1, h * (h > w ? .56 : .76), .1, true); for (const [a, b] of [[.33, .3], [.67, .22], [.7, .5]]) drop(g, w * a, h * b, 2.2); },
  puddle(g, w, h) { const y = h * .6; wall(g, w, y); floor(g, w, y, h); puddle(g, w * .32, h * .84, w * .17); puddle(g, w * .7, h * .87, w * .2); umbrella(g, w * .32, h * .8, h * .74, -.12); umbrella(g, w * .7, h * .83, h * .78, .14); drop(g, w * .5, h * .74, 2.4); },
  film(g, w, h) { DRAW.puddle(g, w, h); const a = w * .16, b = h * .1, c = w * .68, d = h * .8, k = 16; g.fillStyle = V(0); g.globalAlpha = .55; g.fillRect(0, 0, a, h); g.fillRect(a + c, 0, w, h); g.fillRect(a, 0, c, b); g.fillRect(a, b + d, c, h); g.globalAlpha = 1; g.fillStyle = V(1); for (const [x, y, sx, sy] of [[a, b, 1, 1], [a + c, b, -1, 1], [a, b + d, 1, -1], [a + c, b + d, -1, -1]]) { g.fillRect(Math.min(x, x + k * sx), y - 1, k, 3); g.fillRect(x - 1, Math.min(y, y + k * sy), 3, k); } g.fillStyle = LIME; g.beginPath(); g.arc(a + 14, b + 14, 4, 0, 7); g.fill(); },
  two(g, w, h) { const y = h * .62; wall(g, w, y); floor(g, w, y, h); puddle(g, w * .26, h * .86, w * .2); umbrella(g, w * .26, h * .82, h * .76, -.06); umbrella(g, w * .74, h * .88, h * .8, .06, true); g.fillStyle = V(.9); g.fillRect(w * .5 - .5, h * .1, 1, h * .8); },
  cups(g, w, h) { const y = h * .56; wall(g, w, y); floor(g, w, y, h); const bx = w * .18, bw = w * .64, by = h * .56; g.fillStyle = V(0); g.fillRect(bx - 3, by - 24, bw + 6, h * .34 + 27); g.fillStyle = V(.12); g.fillRect(bx, by - 4, bw, 8); g.fillStyle = LIME; for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = bx + bw * (.08 + i * .185) + (r ? 0 : 5), yy = by - 17 + r * 9; g.fillStyle = V(0); g.fillRect(x - 1.5, yy - 1.5, bw * .13 + 3, 16); g.fillStyle = LIME; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + bw * .13, yy); g.lineTo(x + bw * .11, yy + 13); g.lineTo(x + bw * .02, yy + 13); g.fill(); } g.fillStyle = V(.72); g.fillRect(bx, by + 5, bw, h * .29); g.fillStyle = V(.98); g.fillRect(bx, by + 5, bw, 2); g.fillStyle = V(.3); g.fillRect(bx + bw * .38, by + h * .12, bw * .24, 5); },
  bin(g, w, h) { const y = h * .6; wall(g, w, y); floor(g, w, y, h); puddle(g, w * .5, h * .88, w * .28); for (const [x, a, k] of [[.42, -.24, .66], [.58, .22, .68], [.46, -.08, .74], [.54, .08, .7]]) umbrella(g, w * x, h * .84, h * k, a); const bx = w * .36, bw = w * .28; g.fillStyle = V(0); g.fillRect(bx - 3, h * .46 - 3, bw + 6, h * .4 + 5); g.fillStyle = V(.62); g.fillRect(bx, h * .46, bw, h * .4); g.fillStyle = V(1); g.fillRect(bx, h * .46, bw, 3); g.fillStyle = V(.2); for (let i = 1; i < 7; i++) g.fillRect(bx + bw * i / 7, h * .52, 1.4, h * .32); },
};
const kept = {};
export function pic(kind, w, h) { // w and h in stitches
  const id = kind + w + h; if (kept[id]) return kept[id].cloneNode ? copy(kept[id]) : kept[id];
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
