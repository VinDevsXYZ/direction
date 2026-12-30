// A rainy evening street in Gothenburg, drawn small in greys, then woven in gold thread by a shader.
// Sources: Gothenburg's "landshövdingehus" (a stone ground floor under two wooden ones, 1870s to 1930s)
// and the city's blue and white trams.
// Red channel = light. Green channel = the green of Tova's umbrellas.

export const ROWS = 420, GROUND = 352, WORLD = 1760;
export const X = { tram: 250, cafe: 716, office: 1090, shop: 1530 };
export const DOOR = 1506;

const R = (seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646)(4242);
const rnd = (a, b) => a + R() * (b - a);
const L = (v, a = 1) => `rgba(${Math.round(v * 255)},0,0,${a})`;
const LIME = 'rgb(210,255,0)';
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: false }); return [c, g]; };

function box(g, x, y, w, h, v, a) { g.fillStyle = L(v, a); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function grad(g, x, y, w, h, a, b, side) {
  const q = side ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
  q.addColorStop(0, L(a)); q.addColorStop(1, L(b)); g.fillStyle = q; g.fillRect(x, y, w, h);
}
function glow(g, x, y, r, v) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, L(v, .8)); q.addColorStop(.35, L(v, .28)); q.addColorStop(1, L(v, 0));
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---- parts of a house ----
function win(g, x, y, w, h, lit) { // a pair of casements with a bar across, the way old Swedish windows are made
  box(g, x - 3, y - 3, w + 6, h + 6, .62); box(g, x - 4, y + h + 3, w + 8, 2, .8);
  if (lit) { grad(g, x, y, w, h, .98, .8); box(g, x, y, w, 5, .7); // light and a curtain rail
    if (lit > 1) { box(g, x, y, 4, h, .55); box(g, x + w - 4, y, 4, h, .55); }
    if (lit > 2) { g.fillStyle = L(.25); g.beginPath(); g.arc(x + w * .3, y + h - 6, 5, 0, 7); g.fill(); box(g, x + w * .3 - 1, y + h - 6, 2, 6, .25); } // a plant on the sill
  } else { grad(g, x, y, w, h, .1, .02); g.fillStyle = L(.3, .5); g.beginPath(); g.moveTo(x + 2, y + h * .6); g.lineTo(x + w * .5, y + 2); g.lineTo(x + w * .7, y + 2); g.lineTo(x + 2, y + h * .9); g.fill(); }
  box(g, x + w / 2 - 1, y, 2, h, .6); box(g, x, y + h * .34, w, 2, .6);
}
function roof(g, x, y, w, h, v) {
  g.fillStyle = L(v); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 9, y - h); g.lineTo(x + w - 9, y - h); g.lineTo(x + w + 5, y); g.fill();
  for (let r = 0; r < h; r += 5) { const k = 14 * (r / h); for (let i = x - 5 + k + (r % 10 ? 4 : 0); i < x + w + 5 - k; i += 8) box(g, i, y - r - 5, 6, 1, v + .28), box(g, i + 6, y - r - 5, 1, 4, v + .16); }
  box(g, x + 9, y - h - 1, w - 18, 2, v + .45); box(g, x - 6, y - 1, w + 12, 3, .7); box(g, x - 6, y + 2, w + 12, 2, .12);
}
function chimney(g, x, y) { box(g, x, y - 26, 15, 28, .3); for (let r = 0; r < 26; r += 4) for (let i = 0; i < 15; i += 6) box(g, x + i + (r % 8 ? 3 : 0), y - 26 + r, 4, 1, .5); box(g, x - 2, y - 28, 19, 3, .7); }
function stone(g, x, y, w, h, v) {
  box(g, x, y, w, h, v); let row = 0;
  for (let r = 0; r < h; r += 9, row++) { box(g, x, y + r, w, 1, v * .45); for (let i = row % 2 ? 11 : 0; i < w; i += 22) { box(g, x + i, y + r, 1, 9, v * .45); box(g, x + i + 2, y + r + 2, 17, 1, v + .16); } }
}
function wood(g, x, y, w, h, v) { box(g, x, y, w, h, v); for (let i = 0; i < w; i += 5) { box(g, x + i, y, 1, h, v + .2); box(g, x + i + 1, y, 1, h, v * .5); } }
// Two wooden floors on a stone one.
function house(g, x, w, v, cols, lights, o = {}) {
  const base = GROUND - 92, f2 = base - 64, f3 = f2 - 60, gap = w / cols;
  roof(g, x, f3 - 4, w, 40, .16); (o.ch || [.25]).forEach(k => chimney(g, x + w * k, f3 - 42));
  wood(g, x, f3 - 2, w, base - f3 + 2, v);
  for (const y of [f3, f2]) { box(g, x, y + 56, w, 3, .6); box(g, x, y + 59, w, 1, .08); }
  box(g, x, f3, 4, base - f3, .55); box(g, x + w - 4, f3, 4, base - f3, .55);
  let n = 0; for (const y of [f3 + 11, f2 + 13]) for (let c = 0; c < cols; c++) win(g, Math.round(x + gap * (c + .5) - 10), y, 20, 32, lights[n++ % lights.length]);
  stone(g, x - 1, base, w + 2, 92, .24); box(g, x - 3, base - 2, w + 6, 4, .78); box(g, x - 3, base + 2, w + 6, 2, .08);
  box(g, x - 1, GROUND - 10, w + 2, 10, .16); box(g, x - 1, GROUND - 10, w + 2, 1, .5);
  if (o.pipe != null) { box(g, x + o.pipe, f3, 3, GROUND - f3, .1); box(g, x + o.pipe, f3, 1, GROUND - f3, .6); }
  return base;
}
function door(g, x, y, w, h, lit) {
  box(g, x - 4, y - 4, w + 8, h + 4, .6); box(g, x, y, w, h, .14); box(g, x, y, w, 13, lit ? .95 : .2); box(g, x, y + 13, w, 2, .6);
  if (lit) grad(g, x + 4, y + 19, w - 8, h * .42, .98, .75); else box(g, x + 4, y + 19, w - 8, h * .42, .3);
  box(g, x + 4, y + 26 + h * .42, w - 8, h * .22, .24); box(g, x + w - 6, y + h * .6, 2, 6, .95); box(g, x - 6, y + h, w + 12, 3, .55);
}
function lamp(g, x) { // a street lamp
  box(g, x, GROUND - 132, 3, 132, .1); box(g, x, GROUND - 132, 1, 132, .75); box(g, x - 3, GROUND - 12, 9, 12, .3); box(g, x - 3, GROUND - 12, 9, 1, .8);
  box(g, x, GROUND - 134, 20, 2, .7); glow(g, x + 19, GROUND - 126, 74, .75); box(g, x + 13, GROUND - 133, 12, 4, .8); box(g, x + 15, GROUND - 129, 8, 4, 1);
}
function plant(g, x, y, r) { for (let i = 0; i < r * 5; i++) { const a = rnd(0, 7), d = Math.sqrt(R()) * r; box(g, x + Math.cos(a) * d, y - r * .6 + Math.sin(a) * d * .8, 2, 1, rnd(.25, .8)); } }
export function greenDome(g, x, y, w, h) { // an open umbrella from Tova's shop. y is the bottom edge
  const p = new Path2D(); p.moveTo(x - w, y); p.quadraticCurveTo(x - w * .9, y - h, x, y - h); p.quadraticCurveTo(x + w * .9, y - h, x + w, y); for (let i = 0; i < 4; i++) p.quadraticCurveTo(x + w - w / 2 * i - w / 4, y - 4, x + w - w / 2 * (i + 1), y);
  g.fillStyle = LIME; g.fill(p); g.strokeStyle = L(0); g.lineWidth = 1.2; for (const d of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + d * w * .9, y - h * .75, x + d * w, y - 1); g.stroke(); }
}
export function greenFolded(g, x, y, h) { // hung by its handle. y is the tip at the bottom
  g.fillStyle = L(0); g.beginPath(); g.moveTo(x - h * .15 - 1.5, y - h * .8); g.lineTo(x + h * .15 + 1.5, y - h * .8); g.lineTo(x + 1.6, y + 1); g.lineTo(x - 1.6, y + 1); g.fill();
  g.fillStyle = LIME; g.beginPath(); g.moveTo(x - h * .15, y - h * .78); g.lineTo(x + h * .15, y - h * .78); g.lineTo(x + .8, y); g.lineTo(x - .8, y); g.fill(); box(g, x - .5, y - h, 1.4, h * .22, .1);
}
function umbrellaSign(g, x, y) { // hangs over Tova's door
  box(g, x, y - 12, 20, 2, .85); box(g, x + 4, y - 10, 1, 5, .7); box(g, x + 16, y - 10, 1, 5, .7);
  box(g, x + 9, y + 5, 2, 10, .95); box(g, x + 9, y + 14, 5, 2, .95); g.fillStyle = L(0); g.beginPath(); g.arc(x + 10, y + 6, 15, Math.PI, 0); g.fill(); greenDome(g, x + 10, y + 5, 13, 13);
}

function street() {
  const [c, g] = make(WORLD, ROWS);
  // far roofs
  for (let x = -20; x < WORLD; x += 0) { const w = Math.round(rnd(54, 110)), h = Math.round(rnd(120, 176)); box(g, x, GROUND - h, w, h, .07); box(g, x, GROUND - h, w, 1, .38); for (let i = x + 8; i < x + w - 8; i += 13) for (let y = GROUND - h + 12; y < GROUND - 30; y += 17) if (R() < .24) box(g, i, y, 5, 7, rnd(.4, .75)); x += w; }

  // the square with the tram stop
  house(g, 8, 104, .2, 3, [1, 0, 2, 0, 3, 0], { ch: [.6] }); win(g, 26, GROUND - 74, 26, 42, 0); door(g, 72, GROUND - 70, 24, 67, 0);
  house(g, 392, 118, .26, 4, [0, 2, 0, 3, 1, 0, 0, 2], { ch: [.2, .7], pipe: 0 }); win(g, 408, GROUND - 74, 26, 42, 1); win(g, 446, GROUND - 74, 26, 42, 0); door(g, 482, GROUND - 70, 22, 67, 0);
  lamp(g, 132); lamp(g, 364);
  // the shelter: a flat roof, glass at the back, a bench
  box(g, 164, GROUND - 84, 172, 7, .74); box(g, 164, GROUND - 77, 172, 2, .1); glow(g, 250, GROUND - 74, 80, .5);
  for (const i of [170, 222, 276, 328]) { box(g, i, GROUND - 77, 3, 77, .12); box(g, i, GROUND - 77, 1, 77, .8); }
  for (const i of [173, 225, 279]) { grad(g, i, GROUND - 74, i === 173 ? 49 : 49, 62, .34, .14); box(g, i + 6, GROUND - 70, 1, 50, .5); }
  box(g, 230, GROUND - 24, 40, 3, .8); box(g, 234, GROUND - 21, 2, 21, .5); box(g, 264, GROUND - 21, 2, 21, .5);
  box(g, 344, GROUND - 100, 2, 100, .8); g.fillStyle = L(.95); g.beginPath(); g.arc(345, GROUND - 104, 10, 0, 7); g.fill(); box(g, 339, GROUND - 107, 12, 3, .1); box(g, 339, GROUND - 102, 12, 2, .1);

  // the café, one big window you can see into
  house(g, 560, 266, .3, 7, [0, 3, 0, 1, 0, 2, 0, 1, 0, 0, 3, 0, 2, 0], { ch: [.15, .55, .85], pipe: 262 });
  box(g, 584, GROUND - 78, 158, 66, .62); grad(g, 588, GROUND - 74, 150, 58, .96, .66);
  for (const i of [626, 664, 702]) box(g, i, GROUND - 74, 2, 58, .5);
  box(g, 592, GROUND - 48, 32, 2, .3); for (let i = 0; i < 6; i++) box(g, 594 + i * 5, GROUND - 53, 3, 5, .35); box(g, 592, GROUND - 62, 32, 2, .3); for (let i = 0; i < 5; i++) box(g, 595 + i * 6, GROUND - 68, 4, 6, .28); // shelves
  for (const i of [642, 684, 720]) { box(g, i - 7, GROUND - 32, 15, 2, .2); box(g, i, GROUND - 30, 2, 14, .2); g.fillStyle = L(.22); g.beginPath(); g.arc(i - 11, GROUND - 39, 4, 0, 7); g.fill(); box(g, i - 15, GROUND - 35, 8, 13, .28); }
  for (const i of [645, 683]) { box(g, i, GROUND - 74, 1, 12, .2); g.fillStyle = L(.3); g.beginPath(); g.arc(i + .5, GROUND - 60, 5, Math.PI, 0); g.fill(); }
  door(g, 762, GROUND - 74, 28, 71, 1);
  for (let i = 0; i < 26; i++) { g.fillStyle = L(i % 2 ? .92 : .2); g.beginPath(); g.moveTo(580 + i * 8.5, GROUND - 90); g.lineTo(588.5 + i * 8.5, GROUND - 90); g.lineTo(586.5 + i * 8.9 - 2, GROUND - 74); g.lineTo(578 + i * 8.9 - 2, GROUND - 74); g.fill(); } // striped awning
  lamp(g, 536); lamp(g, 858);

  // the office: brick and tall windows
  { const x = 906, w = 368, t = GROUND - 244; box(g, x, t, w, 244, .2); for (let r = 0; r < 244; r += 4) for (let i = (r % 8 ? 4 : 0); i < w; i += 8) box(g, x + i, t + r, 6, 1, .34);
    box(g, x - 4, t - 5, w + 8, 6, .75); box(g, x - 4, t + 1, w + 8, 3, .06);
    for (let f = 0; f < 3; f++) for (let c2 = 0; c2 < 8; c2++) { const wx = x + 14 + c2 * 44, wy = t + 14 + f * 54, lit = R() < .36; box(g, wx - 2, wy - 2, 36, 42, .6); if (lit) { grad(g, wx, wy, 32, 38, .95, .7); box(g, wx + 4, wy + 26, 13, 2, .2); box(g, wx + 6, wy + 18, 9, 7, .25); } else grad(g, wx, wy, 32, 38, .14, .03); box(g, wx + 15, wy, 2, 38, .55); box(g, wx, wy + 11, 32, 1, .55); }
    stone(g, x - 2, GROUND - 74, w + 4, 74, .28); box(g, x - 4, GROUND - 76, w + 8, 4, .8);
    for (const i of [922, 966, 1010, 1168, 1212]) { box(g, i - 2, GROUND - 62, 36, 46, .6); grad(g, i, GROUND - 60, 32, 42, i === 1168 ? .9 : .16, i === 1168 ? .6 : .04); box(g, i + 15, GROUND - 60, 2, 42, .55); }
    box(g, 1056, GROUND - 74, 82, 74, .5); grad(g, 1060, GROUND - 68, 74, 68, .97, .72); for (const i of [1078, 1096, 1114]) box(g, i, GROUND - 68, 2, 68, .45); box(g, 1048, GROUND - 82, 98, 8, .82); box(g, 1048, GROUND - 74, 98, 2, .08); // glass doors and a canopy
  }
  lamp(g, 1300);

  // Tova's shop
  house(g, 1394, 58, .18, 2, [0, 1, 0, 0], { ch: [.5] }); win(g, 1412, GROUND - 74, 22, 42, 0);
  house(g, 1452, 172, .34, 5, [0, 0, 2, 0, 1, 3, 0, 0, 2, 0], { ch: [.3, .8], pipe: 168 });
  box(g, 1532, GROUND - 82, 88, 70, .8); grad(g, 1536, GROUND - 78, 80, 62, 1, .86); box(g, 1536, GROUND - 68, 46, 1.4, .1);
  door(g, 1492, GROUND - 76, 28, 73, 1); umbrellaSign(g, 1514, GROUND - 78); glow(g, 1576, GROUND - 46, 100, .4);
  for (let i = 0; i < 5; i++) greenFolded(g, 1541 + i * 9, GROUND - 38, 28);
  box(g, 1470, GROUND - 14, 16, 14, .4); box(g, 1470, GROUND - 14, 16, 1, .9); plant(g, 1478, GROUND - 16, 11);
  lamp(g, 1660); house(g, 1690, 90, .2, 3, [0, 0, 1, 0, 0, 0], { ch: [.4] });

  // pavement
  grad(g, 0, GROUND, WORLD, 9, .5, .28); box(g, 0, GROUND, WORLD, 1, .8); for (let i = 0; i < WORLD; i += 26) box(g, i, GROUND + 1, 1, 7, .15); box(g, 0, GROUND + 9, WORLD, 2, .7); box(g, 0, GROUND + 11, WORLD, ROWS - GROUND, .05);
  return c;
}

// ---- people, 1.75 m next to a 2.1 m door ----
export const FW = 56, FH = 98, FR = 8, KINDS = 12;
const COAT = [.05, 1, .5, .05, .82, .34, .05, .62, 1, .05, .42, .86], UMB = [1, .08, .62, .92, .36, 1];
export function person(g, k, f, open, lent) { // drawn in a frame, feet at the bottom, facing right. open null: standing indoors
  const cx = 20, y = FH - 2, coat = COAT[k], rim = coat > .5 ? .05 : .95, still = f < 0, t = f / FR * Math.PI * 2;
  const s = still ? 0 : Math.sin(t), b = still ? 0 : Math.round(Math.abs(Math.sin(t)) * -1.6 + 1.2), tall = [0, 4, -3, 2, 5, -5][k % 6], top = y - 57 - tall + b;
  const poly = (v, p) => { g.fillStyle = L(v); g.beginPath(); p.forEach(([x, q], i) => i ? g.lineTo(x, q) : g.moveTo(x, q)); g.fill(); };
  const leg = (d, v) => { const kx = cx + 5 + d * 5, fx = cx + 4 + d * 10, up = Math.max(0, -d) * 3; poly(v, [[cx + 2, y - 23], [cx + 8, y - 23], [kx + 3, y - 11], [fx + 4, y - 3 - up], [fx, y - 3 - up], [kx - 2, y - 11]]); poly(v > .5 ? .9 : .7, [[fx - 1, y - 4 - up], [fx + 5, y - 4 - up], [fx + 9, y - 1 - up], [fx + 9, y - up], [fx - 1, y - up]]); };
  leg(-s, k % 3 ? .06 : .5); leg(s, k % 3 ? .5 : .85);
  const hem = k % 4 === 2 ? y - 14 : y - 20, sway = still ? 0 : s * 1.2; // coat
  poly(rim, [[cx, top + 13], [cx + 11, top + 13], [cx + 14 + sway, hem + 1], [cx - 4 + sway, hem + 1]]);
  poly(coat, [[cx + 1, top + 14], [cx + 10, top + 14], [cx + 13 + sway, hem], [cx - 3 + sway, hem]]);
  if (k % 5 === 0) for (let i = 0; i < 4; i++) box(g, cx + 5, top + 19 + i * 5, 2, 2, rim); else if (k % 5 === 2) box(g, cx - 2, top + 28, 14, 2, rim);
  if (k % 4 === 1 && (open || k % 3 !== 1)) { box(g, cx - 10, top + 28, 10, 13, rim); box(g, cx - 9, top + 29, 8, 11, coat > .5 ? .9 : .5); poly(rim, [[cx, top + 15], [cx + 1, top + 15], [cx - 5, top + 28], [cx - 6, top + 28]]); } // a bag
  box(g, cx + 3, top + 9, 5, 5, .9); box(g, cx + 1, top, 10, 11, 1); box(g, cx + 11, top + 5, 1, 3, 1); // neck, face, nose
  const hair = k % 3 ? .06 : .55; poly(hair, [[cx - 1, top + (k % 2 ? 12 : 6)], [cx - 1, top], [cx + 2, top - 3], [cx + 9, top - 3], [cx + 11, top + 2], [cx + 4, top + 2], [cx + 3, top + 6]]);
  if (k % 4 === 3) { box(g, cx - 1, top - 4, 12, 4, .9); box(g, cx + 3, top - 7, 4, 3, .9); } // a hat with a bobble
  box(g, cx + 7, top + 5, 1, 2, .05); box(g, cx, top + 12, 11, 3, k % 2 ? 1 : .4); // eye, scarf
  if (open) {
    const ux = cx + 13, uy = top - 7, v = UMB[k % 6], u2 = v > .5 ? .08 : .95;
    box(g, ux, uy - 12, 1, 42, .95); box(g, cx + 7, top + 25, 7, 4, coat > .5 ? .85 : .5); box(g, cx + 11, top + 24, 4, 4, 1);
    const dome = v2 => { g.fillStyle = L(v2); g.beginPath(); g.moveTo(ux - 21, uy + 1); g.quadraticCurveTo(ux - 19, uy - 17, ux, uy - 18); g.quadraticCurveTo(ux + 19, uy - 17, ux + 21, uy + 1); for (let i = 0; i < 4; i++) g.quadraticCurveTo(ux + 21 - 10.5 * i - 5.2, uy - 4, ux + 21 - 10.5 * (i + 1), uy + 1); g.fill(); };
    if (lent) { box(g, ux, uy - 21, 1, 4, 1); g.lineWidth = 2.4; g.strokeStyle = L(0); greenDome(g, ux + .5, uy + 1, 21, 20); return; }
    dome(v); g.save(); g.clip(); if (k % 3 === 1) { g.fillStyle = L(u2); for (const i of [-1, 1]) { g.beginPath(); g.moveTo(ux, uy - 18); g.quadraticCurveTo(ux + i * 5, uy - 15, ux + i * 2, uy + 1); g.lineTo(ux + i * 11, uy + 1); g.quadraticCurveTo(ux + i * 12, uy - 13, ux, uy - 18); g.fill(); } } g.restore();
    g.strokeStyle = L(v > .5 ? .1 : .95); g.lineWidth = 1; for (const d of [-10.5, 0, 10.5]) { g.beginPath(); g.moveTo(ux + .5, uy - 17); g.quadraticCurveTo(ux + d * .95, uy - 13, ux + d + .5, uy - 1); g.stroke(); }
    if (v < .5) { g.strokeStyle = L(.95); g.beginPath(); g.moveTo(ux - 21, uy + 1); g.quadraticCurveTo(ux - 19, uy - 17, ux, uy - 18); g.quadraticCurveTo(ux + 19, uy - 17, ux + 21, uy + 1); g.stroke(); }
    box(g, ux, uy - 21, 1, 4, 1);
  } else { // no umbrella. A newspaper, a bag, or just shoulders up
    const h = open === null ? 2 : k % 3, a = coat > .5 ? .9 : .55;
    if (h === 2) { poly(rim, [[cx - 2, top + 9], [cx + 13, top + 9], [cx + 13, top + 17], [cx - 2, top + 17]]); poly(coat, [[cx - 1, top + 10], [cx + 12, top + 10], [cx + 12, top + 17], [cx - 1, top + 17]]); box(g, cx + 7, top + 27, 8, 4, a); box(g, cx + 14, top + 27, 3, 4, 1); }
    else {
      poly(0, [[cx + 6, top + 17], [cx + 14, top + 17], [cx + 19, top - 5], [cx + 13, top - 6]]); poly(a, [[cx + 7, top + 17], [cx + 12, top + 18], [cx + 17, top - 3], [cx + 14, top - 4]]); box(g, cx + 13, top - 7, 5, 4, 1);
      if (h === 0) { poly(0, [[cx - 9, top - 6], [cx + 21, top - 12], [cx + 22, top - 6], [cx - 8, top]]); poly(1, [[cx - 7, top - 5], [cx + 20, top - 10], [cx + 20, top - 7], [cx - 7, top - 2]]); for (let i = 0; i < 4; i++) box(g, cx - 3 + i * 6, top - 5 - i, 3, 1, .1); }
      else { poly(0, [[cx - 7, top - 15], [cx + 19, top - 18], [cx + 20, top - 5], [cx - 6, top - 3]]); poly(.72, [[cx - 5, top - 13], [cx + 17, top - 16], [cx + 18, top - 7], [cx - 4, top - 5]]); box(g, cx + 4, top - 12, 5, 4, .1); }
    }
  }
}
function sheet() { // every walk, once, so a crowd is cheap. A dark edge keeps people clear of the walls
  const [c, g] = make(FW * (FR + 1) * 2, FH * KINDS * 2), [one, o] = make(FW, FH), [ink, i] = make(FW, FH);
  for (let k = 0; k < KINDS; k++) for (let lent = 0; lent < 2; lent++) for (let op = 0; op < 2; op++) for (let f = 0; f <= FR; f++) {
    o.clearRect(0, 0, FW, FH); person(o, k, f === FR ? -1 : f, !!op, !!lent);
    i.globalCompositeOperation = 'source-over'; i.clearRect(0, 0, FW, FH); i.drawImage(one, 0, 0); i.globalCompositeOperation = 'source-in'; i.fillStyle = L(.0); i.fillRect(0, 0, FW, FH);
    const x = FW * (f + op * (FR + 1)), y = FH * (k + lent * KINDS);
    g.save(); g.beginPath(); g.rect(x, y, FW, FH); g.clip(); for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(ink, x + a, y + b); g.drawImage(one, x, y); g.restore();
  }
  return c;
}
function tramCar() {
  const [c, g] = make(330, 96);
  for (let i = 0; i < 3; i++) { const x = i * 110; box(g, x + 2, 12, 106, 72, .82); box(g, x + 2, 52, 106, 26, .3); box(g, x + 2, 51, 106, 2, .95); grad(g, x + 7, 20, 96, 28, 1, .85); for (let k = 0; k < 5; k++) box(g, x + 5 + k * 24, 18, 3, 32, .5); for (let k = 0; k < 4; k++) if ((k + i) % 3) { g.fillStyle = L(.2); g.beginPath(); g.arc(x + 20 + k * 24, 36, 4, 0, 7); g.fill(); box(g, x + 15 + k * 24, 40, 10, 8, .28); } box(g, x + 36, 18, 22, 60, .6); box(g, x + 38, 20, 8, 56, .92); box(g, x + 48, 20, 8, 56, .92); box(g, x + 14, 82, 30, 8, .12); box(g, x + 66, 82, 30, 8, .12); box(g, x + 4, 8, 102, 5, .5); if (i < 2) box(g, x + 106, 16, 6, 64, .14); }
  box(g, 150, 0, 2, 8, .8); box(g, 142, 0, 18, 1, .9); box(g, 322, 60, 5, 5, 1); g.fillStyle = L(.95); g.fillRect(300, 13, 22, 5);
  return c;
}

const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform sampler2D T;uniform vec2 S;uniform vec2 C;uniform float K,G,X,Q,W,U;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n(p);p=p*2.03+7.1;k*=.5;}return a;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float by(vec2 a){return b2(.25*a)*.0625+b2(.5*a)*.25+b2(a);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y);vec2 c=floor(px/K);          // which stitch
 vec2 w=c+vec2(X,Q);                                                          // where it is in the world
 vec4 t=vec4(0.);float g=G;float l=0.,m=0.;
 if(w.y<g+11.){vec2 uv=vec2(c.x+.5,w.y+.5)/C;t=(w.y<0.)?vec4(0.):texture2D(T,vec2(uv.x,uv.y));l=t.r;m=t.g;}
 else{                                                                        // the wet road mirrors the street
  float d=w.y-g-11.;float j=(n(vec2(w.x*.03,w.y*.5-U*.7))-.5)*(2.+d*.12);
  float my=g+4.-d*1.35;vec2 uv=vec2(c.x+.5+floor(j),max(my,0.)+.5)/C;t=texture2D(T,uv);
  l=t.r*(.8-d*.004)*(.7+.6*n(vec2(w.x*.02,w.y*.35)));m=t.g*.7;
  l+=.16*smoothstep(.7,.9,n(vec2(w.x*.05,w.y*.8)));
 }
 // sky, only where nothing was drawn
 if(t.a<.5&&w.y<g){vec2 q=vec2((w.x*.35+c.x*.65)*.0085+U*.004,w.y*.017);float f=fb(q+fb(q*1.7+3.)*1.3);
  float e=fb(q*3.1+9.);float sky=smoothstep(.42,.86,f)*.72+smoothstep(.5,.9,f*e*2.1)*.35;
  sky*=smoothstep(g-90.,g-300.,w.y)*.65+.35;l=max(l,sky+.05);}
 // keep the words readable
 vec2 z=(px/S-vec2(.5,.27))*vec2(1.35,2.5);if(W>0.)l*=1.-W*smoothstep(1.05,.5,length(z))*smoothstep(g-150.,g-215.,w.y);
 // weave: stitches two wide, pulled out of line by a hair
 vec2 s=vec2(floor((c.x+floor(mod(c.y,2.)))*.5),c.y);float th=by(s)*.78+h(s)*.22;
 float on=step(th*.94+.035,l);vec2 q=fract(px/K);
 float shade=mix(.76,1.1,1.-q.y)*(.93+.14*h(s+3.));
 vec3 blue=mix(vec3(.016,.165,.47),vec3(.05,.27,.66),clamp(l*1.1,0.,1.)*.5)*(.95+.07*mod(c.y,2.));
 vec3 gold=mix(vec3(.63,.47,.28),vec3(.98,.86,.62),smoothstep(.25,1.,l))*shade;
 vec3 o=mix(blue,gold,on);
 if(m>.45)o=vec3(.66,1.,.33)*mix(.86,1.08,1.-q.y);
 gl_FragColor=vec4(o,1.);
}`;

export function start(canvas, still) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const k of 'T S C K G X Q W U'.split(' ')) u[k] = gl.getUniformLocation(pr, k);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const bg = street(), ppl = sheet(), car = tramCar();
  let [low, g] = make(8, 8), cols = 8, cell = 2, dpr = 1, vw = 1, vh = 1;
  const S = {
    cam: X.shop, camTo: X.shop, ground: .86, groundTo: .86, calm: 1, calmTo: 1, rain: 1, rainTo: 1, walkers: [], crowd: [], extra: [], onArrive: null, follow: null, flow: null, time: 0, still,
    look(x, gr, calm) { S.camTo = x; if (gr != null) S.groundTo = gr; if (calm != null) S.calmTo = calm; S.follow = null; if (still) { S.cam = S.camTo; S.ground = S.groundTo; S.calm = S.calmTo; } },
    at(x, y) { return [(x - S.left) * cell / dpr, (GROUND - y - S.up) * cell / dpr]; }, // world to page
    left: 0, up: 0, cellCss: () => cell / dpr,
  };
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); vw = Math.round(canvas.clientWidth * dpr); vh = Math.round(canvas.clientHeight * dpr);
    canvas.width = vw; canvas.height = vh; const css = canvas.clientWidth < 720 ? 1.72 : Math.max(1.75, canvas.clientHeight / 430); cell = Math.max(1, Math.round(css * dpr)); cols = Math.ceil(vw / cell) + 1;
    low.width = cols; low.height = ROWS; g.imageSmoothingEnabled = false; gl.viewport(0, 0, vw, vh);
  }
  // the crowds that are always there
  const add = (x, o) => S.crowd.push({ x, k: S.crowd.length * 5 % KINDS, open: true, dir: 1, sp: 0, ...o });
  for (let i = 0; i < 24; i++) { const x = 58 + i * 15.6 + rnd(-5, 5); add(x, { open: i % 6 === 2, dir: R() < .66 ? 1 : -1, y: [2, 6, 10][i % 3] }); }
  add(748, { open: false, dir: 1, y: 3 }); add(782, { open: false, dir: 1, y: 6 }); add(812, { open: false, dir: -1, y: 4 }); add(850, { open: true, dir: -1, y: 5 });
  add(1040, { open: false, dir: 1, y: 4 }); add(1078, { open: false, dir: 1, y: 3 }); add(1112, { open: true, dir: -1, y: 5 }); add(1150, { open: false, dir: -1, y: 3 }); add(1186, { open: false, dir: 1, y: 6 });
  for (let i = 0; i < 6; i++) add(rnd(400, 1420), { open: i % 3 === 0, sp: rnd(.4, .62), dir: R() < .5 ? 1 : -1, range: [400, 1420], y: 7 });
  S.crowd.sort((a, b) => (a.y || 3) - (b.y || 3));
  for (const p of S.crowd) p.own = p.open;
  const drops = Array.from({ length: 420 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(.8, 1.25), l: Math.round(rnd(7, 16)) })), hits = [];

  function draw(p, t) {
    const x = Math.round(p.x - S.left), y = GROUND + (p.y || 3); if (x < -60 || x > cols + 60) return;
    const moving = p.sp > 0, f = moving ? Math.floor((p.x * (p.dir > 0 ? 1 : -1) / 5.2 % FR + FR) % FR) : FR;
    const sx = FW * (f + (p.open ? FR + 1 : 0)), sy = FH * (p.k + (p.lent ? KINDS : 0));
    if (p.dir < 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(ppl, sx, sy, FW, FH, -25, y - FH + 2, FW, FH); g.restore(); } else g.drawImage(ppl, sx, sy, FW, FH, x - 25, y - FH + 2, FW, FH);
    if (!p.open && S.rain > .1 && !p.inside) for (let i = 0; i < 3; i++) { const q = (t * 2.3 + p.k * .37 + p.x * .013 + i / 3) % 1, tx = x - 10 + (i * 11 + Math.floor(t * 2.3 + p.k + i / 3) * 7) % 24; if (q < .5) { const hy = y - 68 - [0, 4, -3, 2, 5, -5][p.k % 6] - (p.k % 3 === 1 ? 10 : 0); box(g, tx - q * 7, hy - q * 7, 1, 1, 1); box(g, tx + q * 7, hy - q * 7, 1, 1, 1); } } // rain landing on them
  }
  let flowT = .4, last = 0, tramX = -400, tramWait = 2;
  function frame(ms) {
    const now = ms / 1000, dt = Math.min(.05, now - last || .016); last = now; const t = S.time += still ? 0 : dt, f = dt * 60;
    if (canvas.clientWidth * dpr - vw > 1 || vw - canvas.clientWidth * dpr > 1 || Math.abs(vh - canvas.clientHeight * dpr) > 1) size();
    const ease = 1 - Math.pow(.955, f); if (S.follow) S.camTo = S.follow();
    S.cam += (S.camTo - S.cam) * ease; S.ground += (S.groundTo - S.ground) * (1 - Math.pow(.93, f)); S.calm += (S.calmTo - S.calm) * ease; S.rain += (S.rainTo - S.rain) * (1 - Math.pow(.985, f));
    const half = vw / cell / 2; S.left = Math.round(Math.max(0, Math.min(WORLD - half * 2, S.cam - half))); S.up = Math.round(GROUND - S.ground * vh / cell);
    g.clearRect(0, 0, cols, ROWS); g.drawImage(bg, S.left, 0, cols, ROWS, 0, 0, cols, ROWS);
    const inside = (wx, v, hair) => { const x = Math.round(wx - S.left); if (x < -40 || x > cols + 40) return; g.fillStyle = L(v); g.beginPath(); g.moveTo(x, GROUND - 50); g.lineTo(x + 12, GROUND - 50); g.lineTo(x + 15, GROUND - 17); g.lineTo(x - 3, GROUND - 17); g.fill(); box(g, x + 1, GROUND - 61, 10, 12, .42); box(g, x + 2, GROUND - 60, 8, 10, .97); box(g, x, GROUND - 64, 12, 5, hair); box(g, x, GROUND - 60, 3, 9, hair); };
    for (const [x, v, h] of [[634, .1, .1], [656, .3, .06], [672, .06, .35], [694, .2, .06], [712, .08, .08]]) inside(x, v, h); // stuck in the café, looking at the rain
    inside(1596, .06, .06); if (S.mum) inside(1560, .42, .3); // Tova behind the counter, and her mum
    { const x = Math.round(1536 - S.left); if (x > -90 && x < cols) { box(g, x, GROUND - 34, 80, 18, .16); box(g, x, GROUND - 35, 80, 2, .95);  box(g, x - 4, GROUND - 16, 88, 4, .8); } }
    // the tram comes, waits, and goes
    if (!still) { if (tramX < -330) { tramWait -= dt; if (tramWait < 0) { tramX = -329; tramWait = 5; } } else if (tramX > 78 && tramX < 84 && tramWait > 0) tramWait -= dt; else { tramX += f * (tramX < 84 ? Math.max(.25, (84 - tramX) / 60) : Math.min(4, (tramX - 80) / 26 + .2)); if (tramX > 520) { tramX = -400; tramWait = 7; } } } else tramX = 82;
    const inFront = () => { const x = Math.round(tramX - S.left); if (x > -340 && x < cols && tramX > -330 && tramX < 520) { const a = tramX > 390 ? Math.max(0, 1 - (tramX - 390) / 130) : 1; g.globalAlpha = a; g.drawImage(car, x, GROUND - 88); g.globalAlpha = 1; } };
    inFront();
    for (const p of S.crowd) { if (p.sp && !still) { p.x += p.sp * p.dir * f; if (p.x < p.range[0]) p.dir = 1; if (p.x > p.range[1]) p.dir = -1; } draw(p, t); }
    if (S.flow && !still) { // the page's numbers, as people on the street
      flowT -= dt; if (flowT < 0 && S.walkers.length < 46) { flowT = 1 / S.flow.rate * rnd(.6, 1.4); S.walkers.push({ flow: true, x: Math.max(1120, S.left - 40), k: Math.floor(rnd(0, KINDS)), open: false, dir: 1, sp: rnd(1.1, 1.6), y: rnd(2, 8), sees: R() < S.flow.see, clicks: R() < S.flow.click, buys: R() < S.flow.buy }); }
    }
    for (const p of S.walkers) {
      if (p.gone) continue; if (p.wait > 0) { p.wait -= dt; continue; }
      if (p.hold > 0) { p.hold -= dt; if (p.inside) { if (p.hold <= 0) { p.inside = false; p.lent = p.open = p.buys; p.done = true; p.dir = R() < .6 ? 1 : -1; } continue; } const sp = p.sp; p.sp = 0; draw(p, t); p.sp = sp; if (p.hold <= 0) { if (p.clicks) { p.dir = -1; p.toDoor = true; } else p.done = true; } continue; }
      p.x += p.sp * p.dir * f; draw(p, t);
      if (p.flow) {
        if (!p.done && p.sees && !p.toDoor && p.x >= 1566) { p.x = 1566; p.hold = 1; }
        if (p.toDoor && !p.done && p.x <= DOOR) { p.x = DOOR; p.hold = 1.2; p.inside = true; }
        if (p.x > WORLD + 30 || p.done && p.x < S.left - 60) p.gone = true; continue;
      }
      if (p.dir > 0 && p.x >= DOOR && !p.lent) { p.lent = p.open = true; p.dir = p.back; p.sp = rnd(1, 1.4); p.x = DOOR; S.onArrive && S.onArrive(); }
      if (p.lent && (p.x > WORLD + 20 || p.x < DOOR - 420)) p.gone = true;
    }
    if (S.walkers.length > 60) S.walkers = S.walkers.filter(p => !p.gone); else if (S.flow) S.walkers = S.walkers.filter(p => !p.gone);
    // rain
    if (S.rain > .02 && !still) {
      const n = Math.round(drops.length * Math.min(1, cols / 700) * S.rain);
      for (let i = 0; i < n; i++) { const d = drops[i]; d.y += .0165 * d.s * f; d.x -= .0016 * f; if (d.y > 1) { if (hits.length < 90) hits.push([Math.floor(d.x * cols) + S.left, GROUND + rnd(1, 30), 0]); d.y = -rnd(0, .2); d.x = rnd(0, 1.15); } const x = Math.round(d.x * cols), y = Math.round(d.y * (GROUND + 20)); box(g, x, y, 1, d.l, 1); }
      for (let i = hits.length; i--;) { const q = hits[i]; q[2] += dt * 5; if (q[2] > 1) { hits.splice(i, 1); continue; } const x = Math.round(q[0] - S.left), r = Math.round(1 + q[2] * 3); box(g, x - r, q[1], 1, 1, 1); box(g, x + r, q[1], 1, 1, 1); if (q[2] < .4) box(g, x, q[1] - 2, 1, 2, 1); }
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, low);
    gl.uniform2f(u.S, vw, vh); gl.uniform2f(u.C, cols, ROWS); gl.uniform1f(u.K, cell); gl.uniform1f(u.G, GROUND); gl.uniform1f(u.X, S.left); gl.uniform1f(u.Q, S.up); gl.uniform1f(u.W, S.calm); gl.uniform1f(u.U, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    S.after && S.after();
  }
  let run = true;
  const loop = ms => { if (!run) return; frame(ms); requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => { const was = run; run = !document.hidden; if (run && !was) { last = performance.now() / 1000; requestAnimationFrame(loop); } });
  size(); requestAnimationFrame(loop);
  return S;
}

export function week(S, from, n, days, trip) { // n people leave a place and walk to the shop
  S.walkers = Array.from({ length: n }, (_, i) => ({ x: from - 40 + rnd(0, 80), k: Math.floor(rnd(0, KINDS)), open: false, dir: 1, back: R() < .5 ? 1 : -1, sp: (DOOR - from) / (trip * 60) * rnd(.92, 1.12), wait: i / n * days, y: rnd(1, 7) }));
}
